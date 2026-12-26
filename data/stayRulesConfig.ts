import { MinimumStayPeriod, WeekendMinimumStayRule } from "../types/availability";

/**
 * Minimum stay rules for special date ranges.
 * Applies to any stay with at least one charged night inside [start, end] (inclusive), where `end` is the
 * LAST NIGHT of the period, not the checkout day. The whole stay counts toward the minimum, including nights
 * outside the period (e.g. 31.12 → 03.01 is 3 nights and is allowed).
 *
 * New Year: the nights of 30.12 – 03.01 are the holiday nights; 04.01 is the checkout day.
 * A stay that starts on 04.01 is therefore not subject to the 3-night minimum. Room 1 needs only 2 nights.
 */
export const minimumStayPeriods: MinimumStayPeriod[] = [
  {
    start: "2026-12-30",
    end: "2027-01-03",
    minNights: 3,
    message:
      "На новорічні дати (30.12.2026 – 04.01.2027) мінімальний термін бронювання — 3 ночі. Будь ласка, оберіть довший період.",
    roomOverrides: {
      1: {
        minNights: 2,
        message:
          "На новорічні дати (30.12.2026 – 04.01.2027) мінімальний термін бронювання номера №1 — 2 ночі, інших номерів — 3 ночі. Будь ласка, оберіть довший період.",
      },
    },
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
