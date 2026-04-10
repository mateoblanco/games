import { createHmac, randomUUID, timingSafeEqual } from "crypto";

export const GUEST_ID_COOKIE_NAME = "guest_id";
export const GUEST_DAILY_PLAYS_COOKIE_NAME = "guest_daily_plays";
export const GUEST_ID_PREFIX = "guest:";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
const GUEST_DAILY_PLAYS_RETENTION_DAYS = 14;

const getGuestCookieSigningSecret = (): string => {
  const secret = process.env.GUEST_COOKIE_SIGNING_SECRET ?? process.env.CLERK_SECRET_KEY;

  if (!secret) {
    throw new Error("Missing GUEST_COOKIE_SIGNING_SECRET or CLERK_SECRET_KEY for guest cookie signing");
  }

  return secret;
};

const createCookieSignature = (cookieName: string, payload: string): string => {
  return createHmac("sha256", getGuestCookieSigningSecret())
    .update(`${cookieName}:${payload}`)
    .digest("base64url");
};

const signCookieValue = (cookieName: string, payload: string): string => {
  const signature = createCookieSignature(cookieName, payload);
  return `${payload}.${signature}`;
};

const verifySignedCookieValue = (cookieName: string, signedValue: string | undefined): string | null => {
  if (!signedValue) {
    return null;
  }

  const separatorIndex = signedValue.lastIndexOf(".");
  if (separatorIndex <= 0 || separatorIndex === signedValue.length - 1) {
    return null;
  }

  const payload = signedValue.slice(0, separatorIndex);
  const signature = signedValue.slice(separatorIndex + 1);
  const expectedSignature = createCookieSignature(cookieName, payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (signatureBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) {
    return null;
  }

  return payload;
};

const parseCookieHeader = (cookieHeader: string | null): Map<string, string> => {
  const cookies = new Map<string, string>();

  if (!cookieHeader) {
    return cookies;
  }

  cookieHeader.split(";").forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) return;

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    if (!key) return;

    try {
      cookies.set(key, decodeURIComponent(rawValue));
    } catch {
      cookies.set(key, rawValue);
    }
  });

  return cookies;
};

const serializeCookie = (params: {
  name: string;
  value: string;
  maxAgeSeconds?: number;
}): string => {
  const parts = [
    `${params.name}=${encodeURIComponent(params.value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];

  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }

  if (params.maxAgeSeconds) {
    parts.push(`Max-Age=${params.maxAgeSeconds}`);
  }

  return parts.join("; ");
};

const parseDateKey = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
};

export const buildGuestDailyPlayKey = (params: {
  gameType: "TRIVIA" | "CROSSWORD" | "MINI_CROSSWORD";
  locale: string;
  dateKey: string;
}): string => `${params.gameType}|${params.locale}|${params.dateKey}`;

export const readGuestIdFromRequest = (request: Request): string | null => {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const guestId = verifySignedCookieValue(GUEST_ID_COOKIE_NAME, cookies.get(GUEST_ID_COOKIE_NAME));

  if (!guestId || !guestId.startsWith(GUEST_ID_PREFIX)) {
    return null;
  }

  return guestId;
};

export const createGuestId = (): string => `${GUEST_ID_PREFIX}${randomUUID()}`;

export const isGuestActorId = (actorId: string): boolean => actorId.startsWith(GUEST_ID_PREFIX);

export const createGuestIdSetCookieHeader = (guestId: string): string =>
  serializeCookie({
    name: GUEST_ID_COOKIE_NAME,
    value: signCookieValue(GUEST_ID_COOKIE_NAME, guestId),
    maxAgeSeconds: COOKIE_MAX_AGE_SECONDS,
  });

const parseGuestDailyPlayEntries = (value: string | null): string[] => {
  if (!value) {
    return [];
  }

  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
};

const pruneGuestDailyPlayEntries = (entries: string[], now = new Date()): string[] => {
  const cutoff = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  cutoff.setUTCDate(cutoff.getUTCDate() - GUEST_DAILY_PLAYS_RETENTION_DAYS);

  return entries.filter((entry) => {
    const [, , dateKey] = entry.split("|");
    const parsedDate = parseDateKey(dateKey ?? "");
    if (!parsedDate) {
      return false;
    }

    return parsedDate >= cutoff;
  });
};

export const readGuestDailyPlaysFromRequest = (request: Request): Set<string> => {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const payload = verifySignedCookieValue(
    GUEST_DAILY_PLAYS_COOKIE_NAME,
    cookies.get(GUEST_DAILY_PLAYS_COOKIE_NAME)
  );
  const entries = parseGuestDailyPlayEntries(payload);
  return new Set(pruneGuestDailyPlayEntries(entries));
};

export const createGuestDailyPlaysSetCookieHeader = (entries: Iterable<string>): string => {
  const serializedEntries = Array.from(new Set(entries)).join(",");

  return serializeCookie({
    name: GUEST_DAILY_PLAYS_COOKIE_NAME,
    value: signCookieValue(GUEST_DAILY_PLAYS_COOKIE_NAME, serializedEntries),
    maxAgeSeconds: COOKIE_MAX_AGE_SECONDS,
  });
};
