import jwt from "jsonwebtoken";

function tokenLifetime() {
  const raw = process.env.JWT_EXPIRES_IN;
  if (!raw) return "7d";
  // Env values are always strings; jsonwebtoken/ms reads a bare number as
  // milliseconds (JWT_EXPIRES_IN=3600 would expire in 3.6s). Treat bare
  // numbers as seconds so "3600" means one hour, as operators expect.
  const value = raw.trim();
  return /^\d+$/.test(value) ? `${value}s` : value;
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
