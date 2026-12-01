export const AREAS = ["Trabajo", "Aprendizaje", "Casa", "Salud", "Mente"] as const;
export type Area = (typeof AREAS)[number];

export const MOODS = [
  { value: 1, label: "Mal", emoji: "😞" },
  { value: 2, label: "Regular", emoji: "😕" },
  { value: 3, label: "Bien", emoji: "🙂" },
  { value: 4, label: "Muy bien", emoji: "😊" },
  { value: 5, label: "Excelente", emoji: "😄" },
] as const;

export const WATER_GOAL_ML = 2500;
export const SLEEP_GOAL_MIN = 480;
