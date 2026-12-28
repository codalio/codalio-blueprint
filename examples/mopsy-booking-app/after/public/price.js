// The only place the price rule lives. The quote, the booking and the invoice all use it.
// Works in whole cents so the total is always exact.
export function priceOf({ rooms, deepClean, loyalty }) {
  let cents = 6000 + rooms * 2500;
  if (deepClean) cents = (cents * 14) / 10;
  if (loyalty) cents = (cents * 9) / 10;
  return Math.round(cents) / 100;
}
