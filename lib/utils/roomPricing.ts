import { DateRange } from "react-day-picker";
import { BookingPriceBreakdown, RoomPriceDisplay, RoomPricePeriod, RoomStayPriceSummary, StayNightPriceLine } from "../../types/availability";
import { getRoomConfig } from "../../data/roomsConfig";

const parseDateOnly = (iso: string): Date => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const startOfLocalDay = (date: Date): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

export const isDateWithinInclusiveRange = (date: Date, start: string, end: string): boolean => {
  const day = startOfLocalDay(date).getTime();
  const startTime = startOfLocalDay(parseDateOnly(start)).getTime();
  const endTime = startOfLocalDay(parseDateOnly(end)).getTime();
  return day >= startTime && day <= endTime;
};

export const isDateWithinPricePeriod = (date: Date, period: RoomPricePeriod): boolean => {
  return isDateWithinInclusiveRange(date, period.start, period.end);
};

/** Stay nights: check-in through the day before checkout (checkout day is not charged). */
export const getStayNightDates = (checkIn: Date, checkOut?: Date): Date[] => {
  const nights: Date[] = [];
  const cursor = startOfLocalDay(checkIn);
  const end =
    checkOut && checkOut.getTime() !== checkIn.getTime()
      ? startOfLocalDay(checkOut)
      : startOfLocalDay(new Date(checkIn.getFullYear(), checkIn.getMonth(), checkIn.getDate() + 1));

  while (cursor.getTime() < end.getTime()) {
    nights.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return nights;
};

export const getRoomNightlyPrice = (roomNumber: number, date: Date): number | null => {
  const config = getRoomConfig(roomNumber);
  if (!config) return null;

  const matching = config.pricePeriods?.filter(p => isDateWithinPricePeriod(date, p)) ?? [];
  const period = matching.length > 0 ? matching[matching.length - 1] : undefined;
  return period?.price ?? config.price;
};

export const getRoomStayPriceSummary = (
  roomNumber: number,
  dateRange: Pick<DateRange, "from" | "to">
): RoomStayPriceSummary | null => {
  if (!dateRange.from) return null;

  const nights = getStayNightDates(dateRange.from, dateRange.to);
  const nightlyBreakdown: StayNightPriceLine[] = [];

  for (const night of nights) {
    const price = getRoomNightlyPrice(roomNumber, night);
    if (price !== null) {
      nightlyBreakdown.push({ date: night, price });
    }
  }

  if (nightlyBreakdown.length === 0) return null;

  const nightlyPrices = nightlyBreakdown.map(line => line.price);
  const minNightly = Math.min(...nightlyPrices);
  const maxNightly = Math.max(...nightlyPrices);

  return {
    nightlyPrices,
    nightlyBreakdown,
    total: nightlyPrices.reduce((sum, p) => sum + p, 0),
    nights: nightlyPrices.length,
    perNightUniform: minNightly === maxNightly,
    minNightly,
    maxNightly,
  };
};

/**
 * Full stay price: room nights, extra adults above `includedPersons` (per night),
 * and pets (one-time per stay). Children up to 3 years are free and not passed in.
 */
export const getBookingPriceBreakdown = (
  roomNumber: number,
  dateRange: Pick<DateRange, "from" | "to">,
  adults: number,
  pets: number
): BookingPriceBreakdown | null => {
  const config = getRoomConfig(roomNumber);
  const summary = getRoomStayPriceSummary(roomNumber, dateRange);
  if (!config || !summary) return null;

  const paidGuests = Math.min(Math.max(adults, 0), config.maxPersons);
  const extraPersonPricePerNight = config.extraPersonPrice ?? 0;
  const extraPersons = extraPersonPricePerNight > 0 ? Math.max(0, paidGuests - config.includedPersons) : 0;
  const extraPersonsTotal = extraPersons * extraPersonPricePerNight * summary.nights;

  const petCount = Math.max(pets, 0);
  const petsTotal = petCount * config.petPricePerStay;

  return {
    nights: summary.nights,
    accommodationTotal: summary.total,
    perNightUniform: summary.perNightUniform,
    minNightly: summary.minNightly,
    maxNightly: summary.maxNightly,
    extraPersons,
    extraPersonPricePerNight,
    extraPersonsTotal,
    pets: petCount,
    petPricePerStay: config.petPricePerStay,
    petsTotal,
    total: summary.total + extraPersonsTotal + petsTotal,
  };
};

const formatNightLabel = (date: Date): string => {
  return date.toLocaleDateString("uk-UA", { day: "numeric", month: "short", year: "numeric" });
};

export const formatUahPrice = (price: number): string => {
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency: "UAH",
    minimumFractionDigits: 0,
  }).format(price);
};

export const getRoomPriceDisplayLines = (
  roomNumber: number,
  dateRange: Pick<DateRange, "from" | "to">
): RoomPriceDisplay | null => {
  const summary = getRoomStayPriceSummary(roomNumber, dateRange);
  if (!summary) return null;

  if (summary.nights === 1 || summary.perNightUniform) {
    return {
      primary: formatUahPrice(summary.minNightly),
      secondary: "/ ніч для 2х осіб",
    };
  }

  return {
    primary: formatUahPrice(summary.total),
    secondary: `за ${summary.nights} ночі`,
    nightlyLines: summary.nightlyBreakdown.map(line => ({
      label: formatNightLabel(line.date),
      price: formatUahPrice(line.price),
    })),
  };
};
