/** "2,499" or "$2499.00" to cents; NaN when it is not a price. */
export const cents = (s: string) => { const t = s.replace(/[$,\s]/g, ''); return /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(+t * 100) : NaN; };
