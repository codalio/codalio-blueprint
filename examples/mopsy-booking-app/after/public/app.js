import { priceOf } from '/price.js';

const page = document.getElementById('page');
const nav = document.getElementById('nav');
let me = null;

const money = (n) => '$' + n.toFixed(2);

// Builds an element. Text is always added as text, never as HTML, so customer input can't run as code.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat().map((child) => (child instanceof Node ? child : String(child ?? ''))));
  return node;
}
const link = (href, text, className = '') => el('a', { href, className }, text);
const row = (label, value) => el('div', { className: 'row' }, el('span', {}, label), el('b', {}, value));
const field = (label, props) => el('label', {}, label, el('input', props));
const message = (text) => el('p', { className: 'message' }, text);
const alertBox = () => el('p', { className: 'message', role: 'alert', hidden: true });

function showAlert(box, text) {
  box.textContent = text;
  box.hidden = false;
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// Draws the current page. Any failure is shown to the person instead of being lost.
function refresh() {
  render().catch((err) => page.replaceChildren(message(err.message)));
}

function go(url) {
  history.pushState({}, '', url);
  refresh();
}
document.addEventListener('click', (e) => {
  const clicked = e.target.closest('a[href^="/"]');
  if (clicked) { e.preventDefault(); go(clicked.getAttribute('href')); }
});
window.addEventListener('popstate', refresh);

function loginPage() {
  const error = el('p', { id: 'error' });
  const form = el('form', { className: 'card' },
    field('Email', { name: 'email', value: 'dana@example.com' }),
    field('Password', { name: 'password', type: 'password' }),
    el('button', {}, 'Log in'), error);
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const { token } = await api('/api/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      localStorage.setItem('token', token);
      go('/');
    } catch (err) { error.textContent = err.message; }
  };
  nav.replaceChildren();
  page.replaceChildren(el('h1', {}, 'Log in to your bookings'), form);
}

async function homePage() {
  const bookings = await api('/api/bookings');
  page.replaceChildren(
    el('h1', {}, `Hi ${me.name.split(' ')[0]}, here are your bookings`),
    ...bookings.map((b) => el('div', { className: 'card' },
      row(`Booking ${b.number}`, b.date),
      el('div', { className: 'actions' }, link(`/booking/${b.number}`, 'See details', 'button')))),
    el('p', {}, link('/new', 'Book another clean')));
}

async function bookingPage(number) {
  const b = await api('/api/bookings/' + number);
  const error = alertBox();
  const cancel = el('button', { className: 'quiet' }, 'Cancel booking');
  cancel.onclick = async () => {
    try {
      await api('/api/bookings/' + number, { method: 'DELETE' });
      page.replaceChildren(message('Your booking is cancelled.'));
    } catch (err) { showAlert(error, `Your booking was not cancelled. ${err.message}`); }
  };
  page.replaceChildren(
    el('h1', {}, `Booking ${b.number}`),
    el('div', { className: 'card' },
      row('Customer', b.customer), row('Date', b.date), row('Address', b.address),
      row('Door code', b.door_code), row('Note for the cleaner', b.note), row('Price', money(b.total))),
    el('div', { className: 'actions' }, link(`/invoice/${b.number}`, 'See invoice', 'button'), cancel),
    error);
}

async function invoicePage(number) {
  const inv = await api(`/api/bookings/${number}/invoice`);
  page.replaceChildren(
    el('h1', {}, `Invoice for booking ${inv.number}`),
    el('div', { className: 'card' }, row('Date', inv.date), row('Rooms', inv.rooms), row('Total due', money(inv.total))));
}

function newPage() {
  const quote = el('b', { id: 'quote' });
  const error = alertBox();
  const form = el('form', { className: 'card' },
    field('Date', { name: 'date', type: 'date', required: true }),
    field('Address', { name: 'address', required: true }),
    field('Door code', { name: 'door_code' }),
    field('Note for the cleaner', { name: 'note' }),
    field('Rooms', { name: 'rooms', type: 'number', value: 3, min: 1, max: 20, required: true }),
    el('label', {}, el('input', { name: 'deep_clean', type: 'checkbox' }), 'Deep clean'),
    el('p', { className: 'message' }, 'Your price: ', quote),
    el('button', {}, 'Book it'), error);
  const showQuote = () => {
    quote.textContent = money(priceOf({ rooms: Number(form.rooms.value), deepClean: form.deep_clean.checked, loyalty: me.loyalty }));
  };
  form.oninput = showQuote;
  showQuote();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(form)), rooms: Number(form.rooms.value), deep_clean: form.deep_clean.checked };
    try {
      const { number } = await api('/api/bookings', { method: 'POST', body: JSON.stringify(body) });
      go('/booking/' + number);
    } catch (err) { showAlert(error, `Your clean was not booked. ${err.message}`); }
  };
  page.replaceChildren(el('h1', {}, 'Book a clean'), form);
}

async function customersPage() {
  const rows = await api('/api/customers');
  const cells = (tag, values) => el('tr', {}, values.map((value) => el(tag, {}, value)));
  page.replaceChildren(
    el('h1', {}, 'All customers'),
    el('div', { className: 'card' }, el('table', {},
      cells('th', ['Name', 'Email', 'Address', 'Door code']),
      rows.map((r) => cells('td', [r.name, r.email, r.address, r.door_code])))));
}

async function render() {
  try { me = await api('/api/me'); } catch { return loginPage(); }
  nav.replaceChildren(
    link('/', 'My bookings'),
    ...(me.role === 'owner' ? [link('/customers', 'Customers')] : []),
    el('span', {}, me.name));
  const [, name, id] = location.pathname.split('/');
  if (name === 'booking') await bookingPage(id);
  else if (name === 'invoice') await invoicePage(id);
  else if (name === 'new') newPage();
  else if (name === 'customers') await customersPage();
  else await homePage();
}
refresh();
