export const USER_ROLES = Object.freeze({
  USER: "USER",
  ADMIN: "ADMIN",
});

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
});

export const AUTH_CONFIG = Object.freeze({
  BCRYPT_SALT_ROUNDS: 12,
  REFRESH_COOKIE_NAME: "refreshToken",
});
