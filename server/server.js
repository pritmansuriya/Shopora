
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";

import connectDB from "./config/db.js";

// Routes
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import returnRoutes from "./routes/returnRoutes.js";
import userAuthRoutes from "./routes/userAuthRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRouter from "./routes/orderRoutes.js";
import couponRouter from "./routes/couponRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";

import {
    adminNotificationRouts,
    userNotificationRoutes,
} from "./routes/notificationRoutes.js";

import passwordResetRoutes from "./routes/passwordResetRoutes.js";

// =====================================
// BACKEND DIRECTORY & ENVIRONMENT
// =====================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({
    path: path.join(__dirname, ".env"),
});

const app = express();

// Trust Render reverse proxy
app.set("trust proxy", 1);

// =====================================
// SECURITY MIDDLEWARE
// =====================================

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin",
        },
    })
);

// =====================================
// CORS CONFIGURATION
// =====================================

const allowedOrigins = [
    // Local User frontend
    "http://localhost:5173",

    // Local Admin frontend
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",

    // Deployed User frontend
    "https://shopora-user-k54cyvksw-prit23.vercel.app",

    // Current Production Admin frontend
    "https://shopora-admin-3d8ivca4h-prit23.vercel.app",


    // Render environment variables
    process.env.CLIENT_URL,
    process.env.ADMIN_URL,
]
    .filter(Boolean)
    .map((origin) => origin.trim().replace(/\/+$/, ""));

console.log("Allowed CORS origins:", allowedOrigins);

const corsOptions = {
    origin: (origin, callback) => {
        // Allow requests without an Origin header
        if (!origin) {
            return callback(null, true);
        }

        const normalizedOrigin = origin.trim().replace(/\/+$/, "");

        if (allowedOrigins.includes(normalizedOrigin)) {
            console.log("CORS allowed:", normalizedOrigin);
            return callback(null, true);
        }

        console.error("CORS blocked:", normalizedOrigin);
        return callback(null, false);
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
    maxAge: 86400,
};

// Register CORS before Helmet and all other middleware
app.use(cors(corsOptions));

// =====================================
// BODY PARSER
// =====================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =====================================
// COOKIE PARSER
// =====================================

app.use(cookieParser());

// =====================================
// STATIC UPLOADS
// =====================================

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// =====================================
// RATE LIMITERS
// =====================================

// Admin login rate limiter
const adminLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many admin login attempts. Try again later.",
    },
});

// User authentication rate limiter
const userAuthLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message:
            "Too many authentication attempts. Please try again after 1 minute.",
    },
});

// =====================================
// ROOT ROUTE
// =====================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Shopora API is running!",
    });
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Shopora backend is running",
    });
});

// =====================================
// USER AUTHENTICATION ROUTES
// =====================================

app.use(
    "/api/auth",
    (req, res, next) => {
        if (
            (req.path === "/login" || req.path === "/register") &&
            req.method === "POST"
        ) {
            return userAuthLimiter(req, res, next);
        }

        next();
    },
    userAuthRoutes
);

app.use("/api/auth", passwordResetRoutes);

// =====================================
// ADMIN AUTHENTICATION ROUTES
// =====================================

app.use(
    "/api/admin/auth",
    (req, res, next) => {
        if (req.path === "/login" && req.method === "POST") {
            return adminLoginLimiter(req, res, next);
        }

        next();
    },
    adminAuthRoutes
);

// =====================================
// PRODUCT ROUTES
// =====================================

app.use("/api/products", productRoutes);

// =====================================
// ORDER ROUTES
// =====================================

app.use("/api/orders", orderRouter);

app.use("/api/returns", returnRoutes);

// =====================================
// USER MANAGEMENT ROUTES
// =====================================

app.use("/api/users", userRoutes);

app.use("/api/coupons", couponRouter);

// =====================================
// NOTIFICATION ROUTES
// =====================================

app.use("/api/admin/notifications", adminNotificationRouts);

app.use("/api/user/notifications", userNotificationRoutes);

// =====================================
// REVIEW ROUTES
// =====================================

app.use("/api/reviews", reviewRoutes);

// =====================================
// 404 API FALLBACK
// =====================================

app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found",
    });
});

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {
    console.error("Server Error:", error);

    if (error.message?.startsWith("CORS blocked origin:")) {
        return res.status(403).json({
            success: false,
            message: "Origin not allowed by CORS",
        });
    }

    res.status(error.status || 500).json({
        success: false,
        message: error.message || "Internal server error",
    });
});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error(
                "JWT_SECRET is missing in environment variables"
            );
        }

        if (!process.env.USER_JWT_SECRET) {
            throw new Error(
                "USER_JWT_SECRET is missing in environment variables"
            );
        }

        await connectDB();

        app.listen(PORT, "0.0.0.0", () => {
            console.log("-----------------------------------");
            console.log("Shopora API started successfully");
            console.log(`Port: ${PORT}`);
            console.log(`User URL: ${process.env.CLIENT_URL}`);
            console.log(`Admin URL: ${process.env.ADMIN_URL}`);
            console.log("-----------------------------------");
            console.log("User Auth: /api/auth");
            console.log("Admin Auth: /api/admin/auth");
            console.log("Products: /api/products");
            console.log("Orders: /api/orders");
            console.log("Customers: /api/users/customers");
            console.log("Reviews: /api/reviews");
            console.log("Uploads: /uploads");
            console.log("-----------------------------------");
        });
    } catch (error) {
        console.error("Server Startup Error:", error.message);
        process.exit(1);
    }
};

startServer();
