import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { db, checkPassword } from './db.js';
import { makeToken, requireLogin } from './auth.js';
import { readBooking } from './booking.js';
import { priceOf } from '../public/price.js';

const app = express();
app.disable('x-powered-by');
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
app.use(express.json());
app.use(express.static(publicDir));

app.post('/api/login', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(req.body.email));
  if (!user || !checkPassword(String(req.body.password), user.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  res.json({ token: makeToken(user.id) });
});

app.get('/api/me', requireLogin, (req, res) => res.json(req.user));

// Update my profile. Only name and email: nobody can change their own role or discount.
app.patch('/api/me', requireLogin, (req, res) => {
  const changes = Object.entries(req.body ?? {});
  const allowed = changes.every(([key, value]) => ['name', 'email'].includes(key) && typeof value === 'string' && value.trim());
  if (!changes.length || !allowed) return res.status(400).json({ error: 'You can only change your name and email' });
  const { name, email } = { ...req.user, ...req.body };
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name, email, req.user.id);
  res.json({ ok: true });
});

app.get('/api/bookings', requireLogin, (req, res) => {
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY number').all(req.user.id));
});

// The price the booking and the invoice both show
const totalFor = (booking, user) => priceOf({ rooms: booking.rooms, deepClean: booking.deep_clean, loyalty: user.loyalty });

// Customers can open their own bookings. The owner can open any.
app.get('/api/bookings/:number', requireLogin, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE number = ?').get(Number(req.params.number));
  const allowed = booking && (booking.user_id === req.user.id || req.user.role === 'owner');
  if (!allowed) return res.status(404).json({ error: 'Booking not found' });
  const user = db.prepare('SELECT name, loyalty FROM users WHERE id = ?').get(booking.user_id);
  res.json({ ...booking, customer: user.name, total: totalFor(booking, user) });
});

app.post('/api/bookings', requireLogin, (req, res) => {
  const { error, booking } = readBooking(req.body);
  if (error) return res.status(400).json({ error });
  const { lastInsertRowid } = db.prepare(`
    INSERT INTO bookings (user_id, date, address, door_code, note, rooms, deep_clean) VALUES (?,?,?,?,?,?,?)
  `).run(req.user.id, booking.date, booking.address, booking.doorCode, booking.note, booking.rooms, booking.deepClean);
  res.json({ number: Number(lastInsertRowid) });
});

app.delete('/api/bookings/:number', requireLogin, (req, res) => {
  const { changes } = db.prepare('DELETE FROM bookings WHERE number = ? AND user_id = ?')
    .run(Number(req.params.number), req.user.id);
  if (!changes) return res.status(404).json({ error: 'Booking not found' });
  res.json({ ok: true });
});

app.get('/api/bookings/:number/invoice', requireLogin, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE number = ? AND user_id = ?')
    .get(Number(req.params.number), req.user.id);
  if (!booking) return res.status(404).json({ error: 'Invoice not found' });
  res.json({ number: booking.number, date: booking.date, rooms: booking.rooms, total: totalFor(booking, req.user) });
});

// Owner dashboard
app.get('/api/customers', requireLogin, (req, res) => {
  if (req.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can see this page' });
  res.json(db.prepare(`
    SELECT u.name, u.email, b.number, b.date, b.address, b.door_code
    FROM users u JOIN bookings b ON b.user_id = u.id ORDER BY b.number
  `).all());
});

app.get('/{*page}', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Mopsy demo running on http://localhost:${port}`));
