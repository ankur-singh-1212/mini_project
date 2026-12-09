import jwt from "jsonwebtoken";

const UNIT_SECONDS = {
  ms: 1 / 1000,
  s: 1, sec: 1, secs: 1, second: 1, seconds: 1,
  m: 60, min: 60, mins: 60, minute: 60, minutes: 60,
  h: 3600, hr: 3600, hrs: 3600, hour: 3600, hours: 3600,
  d: 86400, day: 86400, days: 86400,
  w: 604800, week: 604800, weeks: 604800,
  y: 31557600, yr: 31557600, yrs: 31557600, year: 31557600, years: 31557600,
};
// A session token shorter than 5 min is never usable here — it means the
// env value is misconfigured (e.g. JWT_EXPIRES_IN=10, 10s or 10000ms, which
// all resolve to a ~10s token and log the user out right after login).
const MIN_LIFETIME_SECONDS = 300;
const DEFAULT_LIFETIME = "7d";

function tokenLifetime() {
  const raw = process.env.JWT_EXPIRES_IN;
  if (!raw) return DEFAULT_LIFETIME;

  // Env values are always strings; jsonwebtoken/ms reads a bare number as
  // milliseconds (JWT_EXPIRES_IN=3600 would expire in 3.6s). Treat bare
  // numbers as seconds so "3600" means one hour, as operators expect.
  const value = raw.trim().toLowerCase();
  let seconds = null;
  if (/^\d+$/.test(value)) {
    seconds = Number(value);
  } else {
    const match = value.match(
      /^([\d.]+)\s*(ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)$/
    );
    if (match) seconds = Number(match[1]) * UNIT_SECONDS[match[2]];
  }

  if (seconds === null || !(seconds >= MIN_LIFETIME_SECONDS)) {
    console.warn(
      `[jwt] Ignoring invalid/short JWT_EXPIRES_IN="${raw}" (resolved ${seconds}s); using default ${DEFAULT_LIFETIME}. Set it to e.g. "7d".`
    );
    return DEFAULT_LIFETIME;
  }
  return `${Math.round(seconds)}s`;
}

export function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email },
    process.env.JWT_SECRET || "dev-secret-change-me",
    { expiresIn: tokenLifetime() }
  );
}
export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
}
