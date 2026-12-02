/**
 * The human-friendly lead reference, e.g. `NOC-7F3K9Q` (ADR-0050): shown on
 * the contact form's receipt and used across the desk. No 0/O/1/I.
 */
export const makeRef = (): string => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `NOC-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("")}`;
};
