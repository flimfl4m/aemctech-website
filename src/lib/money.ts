const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
/** Whole cents to "$2,499.00". private/lib/core.php has the twin. */
export const money = (cents: number): string => usd.format(cents / 100);
