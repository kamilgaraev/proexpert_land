export const newYearStart = Date.parse("2026-12-13T00:00:00+03:00");
export const newYearEnd = Date.parse("2027-01-11T00:00:00+03:00");
export const newYearDiscounts = { halfYear: 7, year: 12 } as const;

export function isNewYearOfferActive() {
  const now = Date.now();
  return now >= newYearStart && now < newYearEnd;
}
