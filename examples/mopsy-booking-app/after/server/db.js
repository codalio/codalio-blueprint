import { DatabaseSync } from 'node:sqlite';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

export const db = new DatabaseSync(':memory:');

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 32).toString('hex');
}

export function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 32));
}

db.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE,
    password_hash TEXT, role TEXT DEFAULT 'customer', loyalty INTEGER DEFAULT 0
  );
  CREATE TABLE bookings (
    number INTEGER PRIMARY KEY AUTOINCREMENT, -- AUTOINCREMENT: a number is never reused
    user_id INTEGER, date TEXT, address TEXT,
    door_code TEXT, note TEXT, rooms INTEGER, deep_clean INTEGER DEFAULT 0
  );
`);

const addUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role, loyalty) VALUES (?,?,?,?,?,?)');
addUser.run(1, 'Olive Hart', 'owner@example.com', hashPassword('demo-owner'), 'owner', 0);
addUser.run(2, 'Dana Reyes', 'dana@example.com', hashPassword('demo-dana'), 'customer', 1);
addUser.run(3, 'Marcus Webb', 'marcus@example.com', hashPassword('demo-marcus'), 'customer', 0);
addUser.run(4, 'Ines Kwan', 'ines@example.com', hashPassword('demo-ines'), 'customer', 1);

const addBooking = db.prepare('INSERT INTO bookings VALUES (?,?,?,?,?,?,?,?)');
addBooking.run(1041, 4, '2027-01-11', '7 Harbour Lane', '9023', 'Please use the side gate.', 4, 1);
addBooking.run(1042, 2, '2027-01-12', '15 Birch Street, Unit 3', '5518', 'Cat is friendly.', 3, 0);
addBooking.run(1043, 3, '2027-01-13', '88 Alder Court', '4471', 'We are away all week. Let yourself in.', 5, 1);
