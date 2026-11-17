export function calculateFee(checkIn, checkOut = new Date()) {
  const elapsedMs = Math.max(0, new Date(checkOut).getTime() - new Date(checkIn).getTime());
  const hours = Math.max(1, Math.ceil(elapsedMs / (60 * 60 * 1000)));
  // Demo tariff: ₹30 for the first started hour, then ₹20 per additional started hour.
  return hours === 1 ? 30 : 30 + (hours - 1) * 20;
}
