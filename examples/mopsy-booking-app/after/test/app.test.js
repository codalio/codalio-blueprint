// Tests for the confirmed rules (R1-R6) in docs/prd. They run against the real server and database.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';

let server, base, dana, marcus, owner;

async function freePort() {
  const probe = createServer().listen(0);
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

async function call(token, method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { /* not JSON: data stays null and the assertion fails */ }
  return { status: res.status, data, text };
}

const login = async (email, password) => (await call('', 'POST', '/api/login', { email, password })).data.token;
const clean = (changes = {}) => ({ date: '2027-03-01', address: '1 Test Street', door_code: '1234', note: 'Test note', rooms: 3, deep_clean: false, ...changes });

async function book(token, changes) {
  const { status, data } = await call(token, 'POST', '/api/bookings', clean(changes));
  assert.equal(status, 200);
  return data.number;
}

before(async () => {
  const port = await freePort();
  base = `http://localhost:${port}`;
  const env = { ...process.env, PORT: String(port) };
  delete env.APP_SECRET;
  server = spawn(process.execPath, ['server/server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  for await (const line of server.stdout) if (String(line).includes('running on')) break;
  dana = await login('dana@example.com', 'demo-dana');
  marcus = await login('marcus@example.com', 'demo-marcus');
  owner = await login('owner@example.com', 'demo-owner');
});
after(() => server.kill());

// R1
test('a customer can open their own booking', async () => {
  const { status, data } = await call(dana, 'GET', '/api/bookings/1042');
  assert.equal(status, 200);
  assert.equal(data.door_code, '5518');
});

test("a customer cannot open someone else's booking or its invoice", async () => {
  for (const url of ['/api/bookings/1043', '/api/bookings/1043/invoice']) {
    const { status, text } = await call(dana, 'GET', url);
    assert.equal(status, 404);
    assert.doesNotMatch(text, /Alder|4471|away all week/);
  }
});

test('a customer sees only their own bookings in the list', async () => {
  const { data } = await call(marcus, 'GET', '/api/bookings');
  assert.ok(data.some((b) => b.number === 1043));
  assert.ok(data.every((b) => b.user_id === 3));
});

test('a customer can cancel their own booking', async () => {
  const number = await book(dana);
  assert.equal((await call(dana, 'DELETE', `/api/bookings/${number}`)).status, 200);
  assert.equal((await call(dana, 'GET', `/api/bookings/${number}`)).status, 404);
});

test("a customer cannot cancel someone else's booking", async () => {
  assert.equal((await call(dana, 'DELETE', '/api/bookings/1043')).status, 404);
  assert.equal((await call(marcus, 'GET', '/api/bookings/1043')).status, 200);
});

test("the owner can still open a customer's booking", async () => {
  assert.equal((await call(owner, 'GET', '/api/bookings/1043')).status, 200);
});

// R2
test('a customer cannot make themselves the owner', async () => {
  const { status } = await call(marcus, 'PATCH', '/api/me', { name: 'Marcus Webb', role: 'owner' });
  assert.equal((await call(marcus, 'GET', '/api/me')).data.role, 'customer');
  assert.equal((await call(marcus, 'GET', '/api/customers')).status, 403);
  assert.equal(status, 400);
});

test('a customer cannot change their own discount or account number', async () => {
  await call(marcus, 'PATCH', '/api/me', { loyalty: 1 });
  await call(marcus, 'PATCH', '/api/me', { id: 50 });
  const { status, data } = await call(marcus, 'GET', '/api/me');
  assert.equal(status, 200);
  assert.equal(data.loyalty, 0);
  assert.equal(data.id, 3);
});

test('a customer can still change their name', async () => {
  assert.equal((await call(dana, 'PATCH', '/api/me', { name: 'Dana R' })).status, 200);
  const { data } = await call(dana, 'GET', '/api/me');
  assert.equal(data.name, 'Dana R');
  assert.equal(data.email, 'dana@example.com');
});

// R3
test('the owner can see the customer list', async () => {
  const { status, data } = await call(owner, 'GET', '/api/customers');
  assert.equal(status, 200);
  assert.ok(data.some((row) => row.name === 'Marcus Webb' && row.door_code === '4471'));
});

test('customers and logged-out visitors cannot see the customer list', async () => {
  const asCustomer = await call(dana, 'GET', '/api/customers');
  assert.equal(asCustomer.status, 403);
  assert.doesNotMatch(asCustomer.text, /door_code|Alder/);
  assert.equal((await call('', 'GET', '/api/customers')).status, 401);
});

test('a login signed with the old built-in secret is refused', async () => {
  const forged = '1.' + createHmac('sha256', 'mopsy-secret-123').update('1').digest('hex');
  assert.equal((await call(forged, 'GET', '/api/customers')).status, 401);
});

// R4
test('the booking and the invoice show the same price, with the discount', async () => {
  const cases = [
    [dana, { rooms: 3, deep_clean: false }, 121.5],
    [dana, { rooms: 3, deep_clean: true }, 170.1],
    [marcus, { rooms: 3, deep_clean: false }, 135],
    [marcus, { rooms: 5, deep_clean: true }, 259],
  ];
  for (const [who, changes, price] of cases) {
    const number = await book(who, changes);
    assert.equal((await call(who, 'GET', `/api/bookings/${number}`)).data.total, price);
    assert.equal((await call(who, 'GET', `/api/bookings/${number}/invoice`)).data.total, price);
  }
});

// R5
test('a cancelled booking number is never given out again', async () => {
  const first = await book(dana);
  const second = await book(dana);
  await call(dana, 'DELETE', `/api/bookings/${first}`);
  await call(dana, 'DELETE', `/api/bookings/${second}`);
  assert.ok((await book(marcus)) > second);
});

test("cancelling a booking never removes someone else's", async () => {
  const older = await book(dana);
  const newer = await book(dana);
  await call(dana, 'DELETE', `/api/bookings/${older}`);
  const theirs = await book(marcus, { address: 'Marcus new home' });
  await call(dana, 'DELETE', `/api/bookings/${newer}`);
  const { status, data } = await call(marcus, 'GET', `/api/bookings/${theirs}`);
  assert.equal(status, 200);
  assert.equal(data.address, 'Marcus new home');
});

// R6
test('1 and 20 rooms are accepted', async () => {
  await book(dana, { rooms: 1 });
  await book(dana, { rooms: 20 });
});

test('a booking that breaks the rules is refused with a reason and not saved', async () => {
  const count = async () => (await call(dana, 'GET', '/api/bookings')).data.length;
  const start = await count();
  const bad = [
    ...[0, 21, -50, 2.5, 'abc', '', null, undefined].map((rooms) => [{ rooms }, /rooms/i]),
    ...['', null, undefined, 'soon', '2027-02-30'].map((date) => [{ date }, /date/i]),
    ...['', '   ', null, undefined, {}].map((address) => [{ address }, /address/i]),
  ];
  for (const [changes, reason] of bad) {
    const { status, data } = await call(dana, 'POST', '/api/bookings', clean(changes));
    assert.equal(status, 400, `should refuse ${JSON.stringify(changes)}`);
    assert.match(data.error, reason);
  }
  assert.equal(await count(), start);
});

test('door code and note are optional', async () => {
  const number = await book(dana, { door_code: undefined, note: undefined });
  assert.equal((await call(dana, 'GET', `/api/bookings/${number}`)).data.door_code, '');
});
