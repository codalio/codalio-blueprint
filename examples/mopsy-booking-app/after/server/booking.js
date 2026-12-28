const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// Checks a new booking. Returns { error } with a message for the customer, or { booking }.
export function readBooking(body) {
  const { date, address, door_code, note, rooms, deep_clean } = body ?? {};
  if (!isDate(date)) return { error: 'Please choose a date' };
  if (typeof address !== 'string' || !address.trim()) return { error: 'Please enter an address' };
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 20) return { error: 'Rooms must be a whole number from 1 to 20' };
  return {
    booking: {
      date, address: address.trim(), rooms,
      doorCode: String(door_code ?? ''), note: String(note ?? ''), deepClean: deep_clean ? 1 : 0,
    },
  };
}
