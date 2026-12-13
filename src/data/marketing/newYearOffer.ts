export const newYearStart = Date.parse("2026-12-13T00:00:00+03:00");
export const newYearEnd = Date.parse("2027-01-11T00:00:00+03:00");
export const newYearDiscounts = { entry: 5, halfYear: 9, year: 14 } as const;

export function isNewYearOfferActive() {
  const now = Date.now();
  return now >= newYearStart && now < newYearEnd;
}
