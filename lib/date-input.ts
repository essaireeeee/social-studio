/**
 * Conversion entre la valeur d'un `<input type="date">` (`AAAA-MM-JJ`) et une date locale,
 * pour le calendrier de `DateField`. Midi local : un changement d'heure ne fait pas glisser
 * le jour. Une valeur vide ou invalide donne `undefined`.
 */
const INPUT_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function dateOfInput(value: string | undefined): Date | undefined {
  const match = INPUT_DATE.exec(value ?? "");
  if (!match) return undefined;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day, 12);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1;
  return valid && date.getDate() === day ? date : undefined;
}

export function inputOfDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
