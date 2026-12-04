/**
 * Formats a numeric amount in Ethiopian Birr (ETB).
 * Displays integer amounts cleanly without trailing `.00` and fractional amounts with 2 decimals.
 */
export const formatPrice = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })} ETB`;
};
