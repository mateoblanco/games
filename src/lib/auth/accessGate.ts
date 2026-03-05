export const ACCESS_GATE_COOKIE_NAME = "app_access_granted";

const TRUE_VALUE = "true";

export const isAccessGateEnabled = () => {
  const isEnabled = process.env.APP_ACCESS_GATE_ENABLED === TRUE_VALUE;
  const hideInDev = process.env.APP_ACCESS_GATE_DISABLE_IN_DEV === TRUE_VALUE;
  const hasPassword = Boolean(process.env.APP_ACCESS_GATE_PASSWORD);

  if (!isEnabled || !hasPassword) {
    return false;
  }

  if (process.env.NODE_ENV !== "production" && hideInDev) {
    return false;
  }

  return true;
};

export const getAccessGatePassword = () => {
  return process.env.APP_ACCESS_GATE_PASSWORD ?? "";
};
