import { verifyToken } from "../utils/jwt.js";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });

  // Only token problems are 401. A DB failure below must surface as 5xx —
  // returning 401 there made clients drop an otherwise valid session.
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }

  let user;
  try {
    user = await User.findById(payload.id).select("-password");
  } catch (err) {
    return next(err);
  }
  if (!user || !user.isActive) return res.status(401).json({ success: false, message: "Invalid session" });
  req.user = user;
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    next();
  };
}
