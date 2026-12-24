/** What to say when the text in a field cannot be read. */
export const NOT_A_LENGTH = 'Not a length. Try 12:34.';
export const NOT_A_NUMBER = 'Not a number. Try 12.5K.';
export const notWhole = (min: number, max: number) => `Type a whole number from ${min} to ${max}.`;

/** Reads a whole number between two limits. */
export function parseWhole(text: string, min: number, max: number): number | null {
  const value = Number(text.trim());
  return Number.isInteger(value) && value >= min && value <= max ? value : null;
}
