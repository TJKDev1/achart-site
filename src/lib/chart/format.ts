// Number and time formats shared by the charts and the pages around them.
const oneDecimal = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** 96,631.9 */
export const formatPrice = (value: number): string => oneDecimal.format(value);
/** 25,000 */
export const formatWhole = (value: number): string => whole.format(value);

/** A real minus sign for negatives and a plus for the rest: +450, −1,350. */
export function signed(value: number, format: (v: number) => string = formatWhole, unit = ""): string {
  return `${value >= 0 ? "+" : "−"}${unit}${format(Math.abs(value))}`;
}

/** +1.92% */
export const formatPercent = (value: number): string => signed(value, (v) => v.toFixed(2)) + "%";

const hours = (d: Date) => `${String(d.getUTCHours()).padStart(2, "0")}:00`;
// Stryker disable next-line StringLiteral: getUTCMonth is 0..11, so the fallback never shows
const day = (d: Date) => `${d.getUTCDate()} ${months[d.getUTCMonth()] ?? ""}`;

/** A time-axis label: the date at midnight, the hour otherwise. */
export function axisTimeLabel(time: number): string {
  const d = new Date(time);
  return d.getUTCHours() === 0 ? day(d) : hours(d);
}

/** 9 Dec 13:00, with `gap` between the date and the hour. */
export function dateTimeLabel(time: number, gap = " "): string {
  const d = new Date(time);
  return `${day(d)}${gap}${hours(d)}`;
}
