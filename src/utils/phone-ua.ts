/**
 * Phones, told apart by user agent — for the request proxy, which has no
 * viewport to measure (ADR-0042).
 *
 * "Mobi" is in every phone browser's UA (iPhone Safari's `Mobile/…`, Android's
 * `Mobile Safari`, and the in-app browsers built on them) and in no tablet's:
 * iPadOS sends a desktop UA and Android tablets drop "Mobile" — MDN's
 * recommended test for a mobile device.
 */
const PHONE_UA = /Mobi/i;

export const isPhoneUserAgent = (userAgent: string | null | undefined): boolean =>
  PHONE_UA.test(userAgent ?? "");
