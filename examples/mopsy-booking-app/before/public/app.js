const page = document.getElementById('page');
const nav = document.getElementById('nav');
let me = null;

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n) => '$' + n.toFixed(2);

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function go(url) {
  history.pushState({}, '', url);
  render();
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="/"]');
  if (link) { e.preventDefault(); go(link.getAttribute('href')); }
});
window.addEventListener('popstate', render);

function quote(rooms, deep) {
  let total = 60 + rooms * 25;
  if (deep) total = total * 1.4;
  if (me.loyalty) total = total * 0.9;
  return total;
}

function loginPage() {
  nav.innerHTML = '';
  page.innerHTML = `<h1>Log in to your bookings</h1><form class="card">
    <label>Email<input name="email" value="dana@example.com"></label>
    <label>Password<input name="password" type="password"></label>
    <button>Log in</button><p id="error"></p></form>`;
  page.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const { token } = await api('/api/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(e.target))) });
      localStorage.setItem('token', token);
      go('/');
    } catch (err) { document.getElementById('error').textContent = err.message; }
  };
}

async function homePage() {
  const bookings = await api('/api/bookings');
  page.innerHTML = `<h1>Hi ${esc(me.name.split(' ')[0])}, here are your bookings</h1>` +
    bookings.map((b) => `<div class="card"><div class="row"><span>Booking ${b.number}</span><b>${esc(b.date)}</b></div>
      <div class="actions"><a class="button" href="/booking/${b.number}">See details</a></div></div>`).join('') +
    '<p><a href="/new">Book another clean</a></p>';
}

async function bookingPage(number) {
  const b = await api('/api/bookings/' + number);
  page.innerHTML = `<h1>Booking ${b.number}</h1><div class="card">
    <div class="row"><span>Customer</span><b>${esc(b.customer)}</b></div>
    <div class="row"><span>Date</span><b>${esc(b.date)}</b></div>
    <div class="row"><span>Address</span><b>${esc(b.address)}</b></div>
    <div class="row"><span>Door code</span><b>${esc(b.door_code)}</b></div>
    <div class="row"><span>Note for the cleaner</span><b>${esc(b.note)}</b></div>
    <div class="row"><span>Price</span><b>${money(b.total)}</b></div></div>
    <div class="actions"><a class="button" href="/invoice/${b.number}">See invoice</a><button class="quiet">Cancel booking</button></div>`;
  page.querySelector('button').onclick = async () => {
    try { await api('/api/bookings/' + number, { method: 'DELETE' }); } catch {}
    page.innerHTML = '<p class="message">Your booking is cancelled.</p>';
  };
}

async function invoicePage(number) {
  const inv = await api(`/api/bookings/${number}/invoice`);
  page.innerHTML = `<h1>Invoice for booking ${inv.number}</h1><div class="card">
    <div class="row"><span>Date</span><b>${esc(inv.date)}</b></div>
    <div class="row"><span>Rooms</span><b>${inv.rooms}</b></div>
    <div class="row"><span>Total due</span><b>${money(inv.total)}</b></div></div>`;
}

function newPage() {
  page.innerHTML = `<h1>Book a clean</h1><form class="card">
    <label>Date<input name="date" type="date"></label>
    <label>Address<input name="address"></label>
    <label>Door code<input name="door_code"></label>
    <label>Note for the cleaner<input name="note"></label>
    <label>Rooms<input name="rooms" type="number" value="3"></label>
    <label><input name="deep_clean" type="checkbox">Deep clean</label>
    <p class="message">Your price: <b id="quote"></b></p><button>Book it</button></form>`;
  const form = page.querySelector('form');
  const show = () => { document.getElementById('quote').textContent = money(quote(Number(form.rooms.value), form.deep_clean.checked)); };
  form.oninput = show;
  show();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const body = { ...Object.fromEntries(new FormData(form)), rooms: Number(form.rooms.value), deep_clean: form.deep_clean.checked };
    const { number } = await api('/api/bookings', { method: 'POST', body: JSON.stringify(body) });
    go('/booking/' + number);
  };
}

async function customersPage() {
  const rows = await api('/api/customers');
  page.innerHTML = `<h1>All customers</h1><div class="card"><table><tr><th>Name</th><th>Email</th><th>Address</th><th>Door code</th></tr>${
    rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.address)}</td><td>${esc(r.door_code)}</td></tr>`).join('')}</table></div>`;
}

async function render() {
  try { me = await api('/api/me'); } catch { return loginPage(); }
  nav.innerHTML = `<a href="/">My bookings</a>${me.role === 'owner' ? '<a href="/customers">Customers</a>' : ''}<span>${esc(me.name)}</span>`;
  const [, name, id] = location.pathname.split('/');
  try {
    if (name === 'booking') await bookingPage(id);
    else if (name === 'invoice') await invoicePage(id);
    else if (name === 'new') newPage();
    else if (name === 'customers') await customersPage();
    else await homePage();
  } catch (err) { page.innerHTML = `<p class="message">${esc(err.message)}</p>`; }
}
render();
