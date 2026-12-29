// Local browser tests can submit an empty token. NestJS still decides whether to accept it.
export const SKIP_CAPTCHA_TOKEN =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_E2E_SKIP_CAPTCHA === "true";
