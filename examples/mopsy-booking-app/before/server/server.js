import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { db, checkPassword } from './db.js';
import { makeToken, requireLogin } from './auth.js';

const app = express();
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

// Update my profile
app.patch('/api/me', requireLogin, (req, res) => {
  const fields = Object.keys(req.body).filter((key) => key in req.user);
  for (const field of fields) {
    db.prepare(`UPDATE users SET ${field} = ? WHERE id = ?`).run(req.body[field], req.user.id);
  }
  res.json({ ok: true });
});

app.get('/api/bookings', requireLogin, (req, res) => {
  res.json(db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY number').all(req.user.id));
});

app.get('/api/bookings/:number', requireLogin, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE number = ?').get(Number(req.params.number));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  const user = db.prepare('SELECT name, loyalty FROM users WHERE id = ?').get(booking.user_id);
  let total = 60 + booking.rooms * 25;
  if (booking.deep_clean) total = total * 1.4;
  if (user.loyalty) total = total * 0.9;
  res.json({ ...booking, customer: user.name, total });
});

app.post('/api/bookings', requireLogin, (req, res) => {
  const { date, address, door_code, note, rooms, deep_clean } = req.body;
  const count = db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
  const number = 1041 + count;
  db.prepare('INSERT INTO bookings VALUES (?,?,?,?,?,?,?,?)')
    .run(number, req.user.id, date, address, door_code, note, rooms, deep_clean ? 1 : 0);
  res.json({ number });
});

app.delete('/api/bookings/:number', requireLogin, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE number = ?').get(Number(req.params.number));
  if (!booking || booking.user_id !== req.user.id) return res.status(404).json({ error: 'Booking not found' });
  db.prepare('DELETE FROM bookings WHERE number = ?').run(booking.number);
  res.json({ ok: true });
});

app.get('/api/bookings/:number/invoice', requireLogin, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE number = ? AND user_id = ?')
    .get(Number(req.params.number), req.user.id);
  if (!booking) return res.status(404).json({ error: 'Invoice not found' });
  let total = 60 + booking.rooms * 25;
  if (booking.deep_clean) total = total * 1.4;
  res.json({ number: booking.number, date: booking.date, rooms: booking.rooms, total });
});

// Owner dashboard (the button only shows for the owner)
app.get('/api/customers', requireLogin, (req, res) => {
  res.json(db.prepare(`
    SELECT u.name, u.email, b.number, b.date, b.address, b.door_code
    FROM users u JOIN bookings b ON b.user_id = u.id ORDER BY b.number
  `).all());
});

app.get('/{*page}', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Mopsy demo running on http://localhost:${port}`));
