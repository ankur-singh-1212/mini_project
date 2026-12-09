import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/authRoutes.js";
import complaintRoutes from "./routes/complaintRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Behind Render's reverse proxy: trust the first proxy hop so req.ip /
// X-Forwarded-For are honoured (silences express-rate-limit ERR_ERL_UNEXPECTED_X_FORWARDED_FOR).
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
// Deployed frontend (GitHub Pages) + local dev. Set CORS_ORIGIN on the host
// (comma-separated, no trailing slash) to override these defaults.
const corsOrigins = process.env.CORS_ORIGIN?.split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors({
  origin: corsOrigins?.length ? corsOrigins : ["http://localhost:5173", "https://ankur-singh-1212.github.io"],
  credentials: true,
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

const uploadDir = path.join(process.cwd(), "src", "uploads");
app.use("/uploads", express.static(uploadDir));

app.get("/api/health", (req, res) => res.json({ success: true, status: "ok", memoryDb: false }));

app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/departments", departmentRoutes);

app.use(errorHandler);

export default app;
