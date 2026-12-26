import { DateRange } from "react-day-picker";
import { minimumStayPeriods, weekendMinimumStayRule } from "@/data/stayRulesConfig";
import { MinimumStayViolation, RoomNightAvailabilityCheck } from "@/types/availability";
import { getStayNightDates, isDateWithinInclusiveRange } from "./roomPricing";

export const isStayRangeComplete = (dateRange: Pick<DateRange, "from" | "to">): boolean => {
  if (!dateRange.from || !dateRange.to) return false;
  return dateRange.to.getTime() !== dateRange.from.getTime();
};

export const countStayNightsWithinPeriod = (
  checkIn: Date,
  checkOut: Date,
  periodStart: string,
  periodEnd: string
): number => {
  return getStayNightDates(checkIn, checkOut).filter(night =>
    isDateWithinInclusiveRange(night, periodStart, periodEnd)
  ).length;
};

/** Pass `roomNumber` to apply that room's own minimum (`roomOverrides`), if it has one. */
export const getMinimumStayViolation = (
  dateRange: Pick<DateRange, "from" | "to">,
  roomNumber?: number
): MinimumStayViolation | null => {
  if (!isStayRangeComplete(dateRange) || !dateRange.from || !dateRange.to) {
    return null;
  }

  const totalNights = getStayNightDates(dateRange.from, dateRange.to).length;

  for (const period of minimumStayPeriods) {
    const nightsInPeriod = countStayNightsWithinPeriod(
      dateRange.from,
      dateRange.to,
      period.start,
      period.end
    );

    const rule = (roomNumber != null && period.roomOverrides?.[roomNumber]) || period;

    if (nightsInPeriod > 0 && totalNights < rule.minNights) {
      return { period, nightsInPeriod, message: rule.message };
    }
  }

  return null;
};

/**
 * Warning for a 1-night Friday or Saturday stay (see `weekendMinimumStayRule`).
 * Returns null when the stay can't be extended to 2 nights:
 * - Friday: Saturday is booked (Thursday doesn't count, so Friday alone is then fine);
 * - Saturday: both Friday and Sunday are booked.
 * Unknown availability counts as free.
 */
export const getWeekendMinimumStayWarning = (
  roomNumber: number,
  dateRange: Pick<DateRange, "from" | "to">,
  isRoomNightAvailable?: RoomNightAvailabilityCheck
): string | null => {
  const rule = weekendMinimumStayRule;
  if (!dateRange.from || !rule.roomNumbers.includes(roomNumber)) return null;

  const nights = getStayNightDates(dateRange.from, dateRange.to);
  if (nights.length >= rule.minNights) return null;

  const night = nights[0];
  if (!night || !rule.weekdays.includes(night.getDay())) return null;

  const SATURDAY = 6;
  const nightAfter = new Date(night.getFullYear(), night.getMonth(), night.getDate() + 1);
  const nightBefore = new Date(night.getFullYear(), night.getMonth(), night.getDate() - 1);
  const extensionNights = night.getDay() === SATURDAY ? [nightBefore, nightAfter] : [nightAfter];
  const canExtend = extensionNights.some(
    date => isRoomNightAvailable?.(roomNumber, date) !== false
  );

  return canExtend ? rule.message : null;
};
