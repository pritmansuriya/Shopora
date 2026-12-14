
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// =====================================
// ADMIN COOKIE OPTIONS
// =====================================

const adminCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
};

// =====================================
// ADMIN LOGIN
// =====================================

export const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        // Find active admin account
        const admin = await User.findOne({
            email: email.trim().toLowerCase(),
            role: "admin",
        }).select("+password");

        if (!admin || admin.status !== "active") {
            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials",
            });
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials",
            });
        }

        // Generate admin JWT
        const token = jwt.sign(
            {
                id: admin._id,
                role: "admin",
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d",
            }
        );

        // Set authentication cookie
        res.cookie(
            "adminToken",
            token,
            adminCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Admin login successful",
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
        });

    } catch (error) {
        console.error("Admin Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Admin login failed",
        });
    }
};

// =====================================
// ADMIN LOGOUT
// =====================================

export const adminLogout = (req, res) => {
    res.clearCookie("adminToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
    });

    return res.status(200).json({
        success: true,
        message: "Admin logged out successfully",
    });
};

// =====================================
// GET ADMIN PROFILE
// =====================================

export const getAdminProfile = async (req, res) => {
    return res.status(200).json({
        success: true,
        admin: req.admin,
    });
};
