import { DateRange, Matcher } from "react-day-picker";
import { AvailabilityResponse, GuestInfo, StayDate } from "../types/availability";
import { isNightAvailableForBooking } from "../lib/utils/availabilityNight";

export const useDateValidation = (
  monthlyAvailability: AvailabilityResponse | null,
  currentMonth: Date,
  selectedRange: DateRange | undefined,
  getCompletelyOccupiedDates: () => Date[],
  isMirador?: boolean,
  guestInfo?: GuestInfo
) => {
  const availabilityOptions = { isMirador, guestInfo };
  // Helper function to check if a date is before today
  const startOfDay = (date: Date): Date => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const isDateBeforeToday = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const compareDate = new Date(date);
    compareDate.setHours(0, 0, 0, 0);
    return compareDate.getTime() < today.getTime();
  };
  // Check if a date range contains any occupied dates (checkout logic)
  const isRangeValid = (startDate: Date, endDate: Date): boolean => {
    if (!monthlyAvailability?.data) return false;

    // Create a list of all dates in the stay period (excluding checkout day)
    const stayDates: StayDate[] = [];

    // eslint-disable-next-line prefer-const
    let currentDate = new Date(startDate);
    const endDateTime = endDate.getTime();

    while (currentDate.getTime() < endDateTime) {
      stayDates.push({
        year: currentDate.getFullYear(),
        month: currentDate.getMonth() + 1, // Convert to 1-based
        day: currentDate.getDate(),
      });

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    for (const stayDate of stayDates) {
      const night = new Date(stayDate.year, stayDate.month - 1, stayDate.day);
      if (!isNightAvailableForBooking(night, monthlyAvailability.data, availabilityOptions)) {
        return false;
      }
    }

    return true;
  };

  /**
   * Walk consecutive bookable nights from check-in; each allows checkout on the following morning.
   * A checkout day may be "occupied" (no new check-in that night) — that is fine.
   */
  const getAllowedCheckoutDates = (startDate: Date): Date[] => {
    if (!monthlyAvailability?.data) return [];

    const allowed: Date[] = [];
    const cursor = startOfDay(startDate);
    const maxScanDays = 800;

    for (let i = 0; i < maxScanDays; i++) {
      if (!isNightAvailableForBooking(cursor, monthlyAvailability.data, availabilityOptions)) {
        break;
      }

      const checkout = new Date(cursor);
      checkout.setDate(checkout.getDate() + 1);
      allowed.push(startOfDay(checkout));

      cursor.setDate(cursor.getDate() + 1);
    }

    return allowed;
  };

  const findFirstAllowedCheckoutDate = (startDate: Date): Date | null => {
    const allowed = getAllowedCheckoutDates(startDate);
    return allowed.length > 0 ? allowed[allowed.length - 1] : null;
  };

  /**
   * Past and fully booked dates. While picking a checkout, valid checkout days are enabled even if booked,
   * and everything after the last possible checkout is disabled.
   */
  const getAllDisabledDates = (): Matcher[] => {
    const completelyOccupied = getCompletelyOccupiedDates();

    // Get past dates (before today) - simplified approach
    const pastDates: Date[] = [];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // Add all past dates for current month
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      const date = new Date(year, month, day);
      if (isDateBeforeToday(date)) {
        pastDates.push(date);
      }
    }

    // Add all past dates for next month (if showing 2 months)
    const nextYear = year;
    const nextMonth = month + 1;
    if (nextMonth <= 11) {
      const daysInNextMonth = new Date(nextYear, nextMonth + 1, 0).getDate();
      for (let day = 1; day <= daysInNextMonth; day++) {
        const date = new Date(nextYear, nextMonth, day);
        if (isDateBeforeToday(date)) {
          pastDates.push(date);
        }
      }
    }

    // If we're in range selection mode, exclude start date and next day from disabled dates
    if (selectedRange?.from && !selectedRange.to) {
      const startDate = selectedRange.from;
      const allowedCheckoutDates = getAllowedCheckoutDates(startDate);
      const lastCheckout = allowedCheckoutDates[allowedCheckoutDates.length - 1];
      const allowedCheckoutTimes = new Set(allowedCheckoutDates.map(date => date.getTime()));
      const startTime = startOfDay(startDate).getTime();

      // Keep only dates that must stay disabled; drop any date that is check-in or a valid checkout
      const disabledDates = [...pastDates, ...completelyOccupied].filter(date => {
        const dateTime = startOfDay(date).getTime();
        if (dateTime === startTime) return false;
        if (allowedCheckoutTimes.has(dateTime)) return false;
        return true;
      });

      return lastCheckout ? [...disabledDates, { after: lastCheckout }] : disabledDates;
    }

    return [...pastDates, ...completelyOccupied];
  };

  return {
    isRangeValid,
    getAllowedCheckoutDates,
    findFirstAllowedCheckoutDate,
    getAllDisabledDates,
  };
};
