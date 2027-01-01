// The place of the day: which day it is, and the row of days somebody has played. Works without a page, for the tests.
/** Days since the first of January 1970, where the player is. */
export const dayNow = () => {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
};
/** In Telegram the phone trembles a little. The rules also run without a page. */
export const feelWin = () => {
  if (typeof between === "undefined") return;
  between.won?.();
  between.feel?.("win");
};
/** The part of a save that this needs. */
interface Row {
  /** The day that was won last, and how many in a row. */
  day: number;
  row: number;
}
/**
 * Call it with every win of a place of the day, before the save is stored. `day` is the day the place belongs to, not the one on the clock: a
 * game notes it when the place is opened, so a win after midnight counts for the evening before, and the new day is still to be played.
 * "first" win of that day, or won "again". "late" changes nothing: a newer day is done already.
 */
export const wonDay = (today: Row, day: number): "first" | "again" | "late" => {
  feelWin();
  if (today.day === day) return "again";
  /* a day that hasn't come yet is from a clock that was wrong once, and must not stop the row for ever */
  if (day < today.day && today.day <= dayNow()) return "late";
  /* a damaged save may know the day and not the row */
  today.row = today.day === day - 1 ? (today.row || 0) + 1 : 1;
  today.day = day;
  return "first";
};
