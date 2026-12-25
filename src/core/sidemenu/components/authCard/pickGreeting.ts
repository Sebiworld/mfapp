const COMMON_GREETINGS = [
  "Hallo",
  "Grüß dich",
  "Bonjour",
  "Tachchen",
  "Moin",
  "Hej",
];

const RARE_GREETINGS = [
  "Hallöchen",
  "Hola",
  "Salve",
  "Ahoj",
  "Olá",
  "Hei",
  "Salam",
  "Namaste",
  "Konnichiwa",
  "Shalom",
  "Merhaba",
];

/** Share of visits greeted with one of the rarer words. */
const RARE_CHANCE = 0.08;

/**
 * Greetings that only fit a part of the day.
 * @param hour Hour of the day, 0 to 23.
 * @returns Additional common and rare greetings.
 */
const greetingsOfHour = (
  hour: number
): { common: string[]; rare: string[] } => {
  if (hour < 12) {
    return { common: ["Guten Morgen"], rare: ["Buongiorno", "Gumo"] };
  }

  if (hour < 18) {
    return { common: ["Guten Tag"], rare: ["G'day", "Good afternoon"] };
  }

  return {
    common: [
      "Guten Abend",
      "N' Abend",
      "Bonsoir",
      "Bonna sera",
      "Boa noite",
      "Goedenavond",
      "Good evening",
    ],
    rare: [],
  };
};

/**
 * Chooses a random greeting that fits the time of day.
 * @param hour Hour of the day, 0 to 23.
 * @returns The greeting, without name and punctuation.
 */
export const pickGreeting = (hour: number): string => {
  const extra = greetingsOfHour(hour);
  const pool =
    Math.random() < RARE_CHANCE
      ? [...RARE_GREETINGS, ...extra.rare]
      : [...COMMON_GREETINGS, ...extra.common];

  return pool[Math.floor(Math.random() * pool.length)];
};
