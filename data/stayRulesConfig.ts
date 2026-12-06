import { MinimumStayPeriod } from "../types/availability";

/**
 * Minimum stay rules for special date ranges.
 * Applies only to charged nights that fall inside [start, end] (inclusive), where `end` is the LAST NIGHT
 * of the period, not the checkout day. Nights outside this window do not count toward the minimum.
 *
 * New Year: the nights of 30.12, 31.12 and 01.01 are the holiday nights; 02.01 is the checkout day.
 * A stay that starts on 02.01 (e.g. 02.01 → 03.01) is therefore not subject to the 3-night minimum.
 */
export const minimumStayPeriods: MinimumStayPeriod[] = [
  {
    start: "2026-12-30",
    end: "2027-01-01",
    minNights: 3,
    message:
      "На новорічні дати (30.12.2026 – 02.01.2027) мінімальний термін бронювання — 3 ночі. Будь ласка, оберіть довший період.",
  },
];
