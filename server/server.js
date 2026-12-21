
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";

// Routes
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import adminWalletRoutes from "./routes/adminWalletRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import returnRoutes from "./routes/returnRoutes.js";
import userAuthRoutes from "./routes/userAuthRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import couponRouter from "./routes/couponRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import {
  adminNotificationRoutes,
  userNotificationRoutes,
} from "./routes/notificationRoutes.js";
import passwordResetRoutes from "./routes/passwordResetRoutes.js";
import { getUploadDirectory } from "./utils/uploadDirectory.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({
  path: path.join(__dirname, ".env"),
});

const app = express();

// Required when deployed behind Render's proxy
app.set("trust proxy", 1);

// ==========================================
// CORS CONFIGURATION
// ==========================================

const normalizeOrigin = (origin) => {
  return origin.trim().replace(/\/+$/, "");
};

const allowedOrigins = [
  // Local development
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
  "http://localhost:5176",

  // Shopora User frontend
  "https://shopora-user.vercel.app",
  "https://shopora-user-k54cyvksw-prit23.vercel.app",

  // Shopora Admin frontend - CURRENT URL
  "https://shopora-admin-fuyhcd4w9-prit23.vercel.app",

  // Previous Admin deployments (optional)
  "https://shopora-admin-3d8ivca4h-prit23.vercel.app",
  "https://shopora-admin-delta.vercel.app",

  // Render environment variables
  ...(process.env.CLIENT_URL || "").split(","),
  ...(process.env.ADMIN_URL || "").split(","),
]
  .filter(Boolean)
  .map(normalizeOrigin);

const isShoporaAdminVercelPreview =
  /^https:\/\/shopora-admin-[a-z0-9-]+-prit23\.vercel\.app$/i;
const isShoporaUserVercelPreview =
  /^https:\/\/shopora-user-[a-z0-9-]+-prit23\.vercel\.app$/i;

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (Postman, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = normalizeOrigin(origin);

    if (
      allowedOrigins.includes(normalizedOrigin) ||
      isShoporaAdminVercelPreview.test(normalizedOrigin) ||
      isShoporaUserVercelPreview.test(normalizedOrigin)
    ) {
      return callback(null, true);
    }

    console.error("CORS blocked origin:", origin);

    return callback(
      new Error(`CORS blocked origin: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
  ],

  optionsSuccessStatus: 204,
};

// IMPORTANT: CORS must be before other middleware and routes
app.use(cors(corsOptions));

// Helmet security
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  })
);

// ==========================================
// GENERAL MIDDLEWARE
// ==========================================

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Static product uploads
app.use(
  "/uploads",
  express.static(getUploadDirectory())
);

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Shopora API is running",
    environment: process.env.NODE_ENV,
  });
});

// ==========================================
// API ROUTES
// ==========================================

// User authentication
app.use("/api/auth", userAuthRoutes);

// Password reset
app.use("/api/auth", passwordResetRoutes);

// Admin authentication
app.use("/api/admin/auth", adminAuthRoutes);

// Admin wallet management
app.use("/api/admin/wallet", adminWalletRoutes);

// Customer wallet
app.use("/api/wallet", walletRoutes);

// Products
app.use("/api/products", productRoutes);

// Orders
app.use("/api/orders", orderRouter);

// Returns
app.use("/api/returns", returnRoutes);

// Users
app.use("/api/users", userRoutes);

// Coupons
app.use("/api/coupons", couponRouter);

// Reviews
app.use("/api/reviews", reviewRoutes);

// Admin notifications
app.use("/api/admin/notifications", adminNotificationRoutes);

// User notifications
app.use("/api/user/notifications", userNotificationRoutes);

// ==========================================
// API NOT FOUND
// ==========================================

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  if (err.message?.startsWith("CORS blocked origin:")) {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
});

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Shopora server running on port ${PORT}`);
      console.log("Allowed CORS origins:");
      allowedOrigins.forEach((origin) => {
        console.log(`- ${origin}`);
      });
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();

export default app;
