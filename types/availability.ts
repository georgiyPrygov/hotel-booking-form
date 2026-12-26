export interface AvailabilityResponse {
  success: boolean;
  data?: {
    roomNumber: number;
    roomName: string;
    availableDates: number[];
    occupiedDates: number[];
    year: number;
    month: number;
    tabTitle: string | null;
  }[];
  error?: string;
  metadata?: {
    currentMonthTab?: MonthTabInfo | null;
    nextMonthTab?: MonthTabInfo | null;
    totalRooms?: number;
  };
}

export interface RoomInfo {
  roomNumber: number;
  roomName: string;
}

/** Inclusive calendar dates (YYYY-MM-DD) for which `price` applies to each stay night. */
export interface RoomPricePeriod {
  start: string;
  end: string;
  price: number;
}

/** Shared seasonal pricing for multiple rooms — merged into each room's `pricePeriods`. */
export interface SharedRoomPricePeriod {
  start: string;
  end: string;
  prices: Partial<Record<number, number>>;
}

/**
 * If a stay includes any charged night in [start, end], the whole stay must be at least `minNights` nights long.
 */
export interface MinimumStayPeriod {
  start: string;
  end: string;
  minNights: number;
  message: string;
  /** Different minimum for specific rooms, keyed by room number. */
  roomOverrides?: Partial<Record<number, { minNights: number; message: string }>>;
}

export interface WeekendMinimumStayRule {
  roomNumbers: number[];
  /** Night weekdays the rule applies to (Date.getDay(): 0 = Sunday … 6 = Saturday). */
  weekdays: number[];
  minNights: number;
  message: string;
}

/** true = free, false = booked, null = no data loaded for that month. */
export type RoomNightAvailabilityCheck = (roomNumber: number, date: Date) => boolean | null;

export interface MinimumStayViolation {
  period: MinimumStayPeriod;
  nightsInPeriod: number;
  /** Text to show the guest (room-specific when the room has an override). */
  message: string;
}

export interface RoomConfig {
  roomNumber: number;
  roomName: string;
  name: string;
  description: string;
  /** Maximum number of paying guests (adults). Children up to 3 years stay free and are not counted. */
  maxPersons: number;
  /** Guests already included in the nightly price. */
  includedPersons: number;
  /** Nightly surcharge for each guest above `includedPersons` (up to `maxPersons`). */
  extraPersonPrice?: number;
  /** One-time fee per pet for the whole stay (not per night). */
  petPricePerStay: number;
  /** Default nightly price when no `pricePeriods` entry matches. */
  price: number;
  /** Date-specific nightly prices; if several periods match a date, the latest in config wins. */
  pricePeriods?: RoomPricePeriod[];
  images: string[];
}

export interface StayNightPriceLine {
  date: Date;
  price: number;
}

export interface RoomStayPriceSummary {
  nightlyPrices: number[];
  nightlyBreakdown: StayNightPriceLine[];
  total: number;
  nights: number;
  perNightUniform: boolean;
  minNightly: number;
  maxNightly: number;
}

export interface BookingPriceBreakdown {
  nights: number;
  /** Room price for all nights (included guests only). */
  accommodationTotal: number;
  perNightUniform: boolean;
  minNightly: number;
  maxNightly: number;
  extraPersons: number;
  extraPersonPricePerNight: number;
  extraPersonsTotal: number;
  pets: number;
  petPricePerStay: number;
  petsTotal: number;
  total: number;
}

export interface RoomPriceDisplay {
  primary: string;
  secondary?: string;
  /** Shown when nightly rates differ across the stay */
  nightlyLines?: { label: string; price: string }[];
}

export interface MonthTabInfo {
  sheetId: number;
  title: string;
  index: number;
  year: number;
  month: number;
  monthName: string;
  isCurrentMonth: boolean;
}

export interface StayDate {
  year: number;
  month: number;
  day: number;
}

export interface SkeletonLoaderProps {
  isLoading: boolean;
  isMirador?: boolean;
}

export interface AvailableRoomsProps {
  selectedRange: import("react-day-picker").DateRange | undefined;
  availableRooms: RoomInfo[];
  isLoading?: boolean;
  isMirador?: boolean;
  isRoomNightAvailable?: RoomNightAvailabilityCheck;
}

export interface ImageSliderProps {
  images: string[];
  roomName: string;
}

export interface GuestInfo {
  adults: number;
  children: number;
}

export interface DateRange {
  from: Date;
  to?: Date;
}

export interface DatesPickerProps {
  className?: string;
  isMirador?: boolean;
  onGuestsSubmit?: (guests: GuestInfo) => void;
}
