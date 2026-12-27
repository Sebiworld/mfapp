import dayjs, { Dayjs } from "dayjs";

/** Format of the birthday in the account data, e.g. `17.05.1990`. */
const BACKEND_DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

/** Earliest birthday the backend accepts. */
export const MIN_BIRTHDATE = dayjs("1900-01-01");

/**
 * Turns the birthday of the account data into the value of the date picker.
 * @param value Birthday as `d.m.Y`.
 * @returns The day, or `null` without a birthday.
 */
export const toPickerDate = (value: string | undefined): Dayjs | null => {
  const match = BACKEND_DATE.exec(value ?? "");

  if (!match) {
    return null;
  }

  const [, day, month, year] = match;

  return dayjs(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
};

/**
 * Turns the picked day into the Unix time the API takes. Noon keeps the day in the server's time zone.
 * @param date Picked day, or `null`.
 * @returns Seconds since 1970, or `null` without a date.
 */
export const toBirthdateTimestamp = (date: Dayjs | null): number | null =>
  date ? Date.UTC(date.year(), date.month(), date.date(), 12) / 1000 : null;

/**
 * Tells whether a picked day can be a birthday: a complete date between 1900 and today.
 * @param date Picked day, or `null` for none.
 * @returns `true` for no date or a possible one.
 */
export const isPossibleBirthdate = (date: Dayjs | null): boolean =>
  date === null ||
  (date.isValid() &&
    !date.isBefore(MIN_BIRTHDATE, "day") &&
    !date.isAfter(dayjs(), "day"));
