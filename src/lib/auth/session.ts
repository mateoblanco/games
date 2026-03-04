export const SESSION_COOKIE_NAME = "session_user_id";

export const getCookieValue = (cookieHeader: string | null, cookieName: string): string | null => {
  if (!cookieHeader) {
    return null;
  }

  const cookieParts = cookieHeader.split(";");

  for (const cookiePart of cookieParts) {
    const [rawKey, ...rawValue] = cookiePart.split("=");
    const key = rawKey?.trim();

    if (key === cookieName) {
      return decodeURIComponent(rawValue.join("="));
    }
  }

  return null;
};
