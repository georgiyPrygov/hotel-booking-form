import { MinimumStayPeriod, WeekendMinimumStayRule } from "../types/availability";

/**
 * Minimum stay rules for special date ranges.
 * Applies only to charged nights that fall inside [start, end] (inclusive).
 * Nights outside this window (e.g. 29.12 or the night of 02.01) use regular pricing and do not count toward the minimum.
 */
export const minimumStayPeriods: MinimumStayPeriod[] = [
  {
    start: "2026-12-30",
    end: "2027-01-01",
    minNights: 3,
    message:
      "На новорічні дати (30.12.2026 – 01.01.2027) мінімальний термін бронювання — 3 ночі. Будь ласка, оберіть довший період.",
  },
];

/**
 * Weekend rule: a single-night stay on one of `weekdays` (0 = Sunday … 6 = Saturday) shows a warning
 * on the inquiry form. Not shown for Friday when Saturday is booked, or for Saturday when both Friday and Sunday are booked.
 */
export const weekendMinimumStayRule: WeekendMinimumStayRule = {
  roomNumbers: [7],
  weekdays: [5, 6],
  minNights: 2,
  message:
    "На вихідні (п'ятниця та субота) мінімальний термін бронювання коттеджу — 2 ночі. Неділю можна забронювати на 1 ніч.",
};
