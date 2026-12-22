"use client";

import React, { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { useAvailability } from "../../hooks/useAvailability";
import { useDateValidation } from "../../hooks/useDateValidation";
import { DatePicker } from "./components/DatePicker/DatePicker";
import { AvailableRooms } from "./components/AvailableRooms/AvailableRooms";
import styles from "./DatesPicker.module.scss";

interface DatesPickerProps {
  className?: string;
  isMirador?: boolean;
}

export const DatesPicker: React.FC<DatesPickerProps> = props => {
  // The pages are statically prerendered at build time. If the calendar were rendered on the server,
  // the HTML would carry the build day's "today" and past-day states, and React does not patch
  // mismatched attributes during hydration — so days between the deploy date and the real today
  // stayed looking bookable. Render the calendar only in the browser, where "today" is correct.
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return <div className={`${styles.datePicker} ${props.className || ""}`} style={{ minHeight: 360 }} />;
  }

  return <DatesPickerContent {...props} />;
};

const DatesPickerContent: React.FC<DatesPickerProps> = ({ className, isMirador = false }) => {
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>();
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    // Initialize to the first day of current month
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Custom hooks for data and validation
  const { monthlyAvailability, monthlyLoading, getAvailableDates, getCompletelyOccupiedDates, getRoomsForDateRange, isRoomNightAvailable } =
    useAvailability(currentMonth, undefined, isMirador);

  const { isRangeValid, getAllowedCheckoutDates, getAllDisabledDates } = useDateValidation(
    monthlyAvailability,
    currentMonth,
    selectedRange,
    getCompletelyOccupiedDates,
    isMirador
  );

  // Handle month change in date picker
  const handleMonthChange = (newMonth: Date) => {
    // Ensure we always work with the first day of the month
    const year = newMonth.getFullYear();
    const month = newMonth.getMonth();
    const firstOfNewMonth = new Date(year, month, 1);

    setCurrentMonth(firstOfNewMonth);
    // fetchMonthlyAvailability is automatically called by useAvailability hook when currentMonth changes
  };

  const isNightFree = (date: Date): boolean =>
    isRangeValid(date, new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));

  // Booked days that can still be picked as the checkout for the chosen check-in
  const checkoutOnlyDates =
    selectedRange?.from && !selectedRange.to
      ? getAllowedCheckoutDates(selectedRange.from).filter(date => !isNightFree(date))
      : [];

  // Handle date range selection with validation
  const handleRangeSelect = (range: DateRange | undefined, clickedDate: Date) => {
    if (!range) {
      setSelectedRange(undefined);

      return;
    }

    // If we already have a complete range (both from and to), reset completely on any click
    if (selectedRange?.from && selectedRange?.to) {
      setSelectedRange(undefined);

      return;
    }

    // While picking a checkout: clicking the check-in again clears it, and a day before it starts a new check-in.
    // Days after the last possible checkout are disabled, so they never get here.
    if (selectedRange?.from) {
      if (clickedDate.getTime() === selectedRange.from.getTime()) {
        setSelectedRange(undefined);

        return;
      }

      const canCheckOut = clickedDate > selectedRange.from && isRangeValid(selectedRange.from, clickedDate);
      if (!canCheckOut) {
        if (isNightFree(clickedDate)) {
          setSelectedRange({ from: clickedDate, to: undefined });
        }

        return;
      }
    }

    // If from and to are the same date, this is likely a first click or reset
    if (range.from && range.to && range.from.getTime() === range.to.getTime()) {
      const newRange = { from: range.from, to: undefined };
      setSelectedRange(newRange);

      return;
    }

    // If only from date is set, this is the start of range selection
    if (range.from && !range.to) {
      setSelectedRange(range);

      return;
    }

    // If both from and to are set and different
    if (range.from && range.to) {
      const daysDiff = Math.ceil((range.to.getTime() - range.from.getTime()) / (1000 * 60 * 60 * 24));

      // Ensure minimum 1 night stay
      if (daysDiff < 1) {
        return;
      }

      if (!isRangeValid(range.from, range.to)) {
        return;
      }

      setSelectedRange(range);
    }
  };

  const availableDates = getAvailableDates();
  const completelyOccupiedDates = getCompletelyOccupiedDates();
  const disabledDates = getAllDisabledDates();
  const availableRooms = getRoomsForDateRange(selectedRange);

  return (
    <div className={`${styles.datePicker} ${className || ""}`}>
      <DatePicker
        selectedRange={selectedRange}
        onSelect={handleRangeSelect}
        onMonthChange={handleMonthChange}
        disabled={disabledDates}
        availableDates={availableDates}
        occupiedDates={completelyOccupiedDates}
        checkoutOnlyDates={checkoutOnlyDates}
        isLoading={monthlyLoading}
        isMirador={isMirador}
      />
      <AvailableRooms
        selectedRange={selectedRange}
        availableRooms={availableRooms}
        isLoading={monthlyLoading}
        isMirador={isMirador}
        isRoomNightAvailable={isRoomNightAvailable}
      />
    </div>
  );
};
