import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import { awardRegistrationBonus } from "../services/walletService.js";

const COKKIE_NAME = "shoporaUserToken";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
};

const generateToken = (userId) => {
  if (!process.env.USER_JWT_SECRET) {
    throw new Error("USER_JWT_SECREt is missing in .env");
  }

  return jwt.sign({ id: userId }, process.env.USER_JWT_SECRET, {
    expiresIn: "7d",
  });
};

const setUserCookie = (res, token) => {
  res.cookie(COKKIE_NAME, token, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

const getSafeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
});

export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are requried",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 chracters",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const existingUser = await User.findOne({
      email: cleanEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      phone: phone?.trim() || "",
      password: hashedPassword,
      role: "user",
    });

    await awardRegistrationBonus({
      userId: user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Account created successfully. Please log in.",
      user: getSafeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    console.error("User registraction error:", error);

    return res.status(500).json({
      success: false,
      message: "Registraction failed. Please try again",
    });
  }
};

// LOGIN USER
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are requried",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: cleanEmail,
    }).select("+password status");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active. Please contact support",
      });
    }

    const storedPasswordIsHashed = /^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(
      user.password,
    );
    const isPasswordValid = storedPasswordIsHashed
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!storedPasswordIsHashed) {
      user.password = await bcrypt.hash(password, 12);
      await user.save();
    }

    const token = generateToken(user._id);

    setUserCookie(res, token);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("User login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// LOGOUT USER
export const logoutUser = (req, res) => {
  res.clearCookie(COKKIE_NAME, cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

// GET LOGGRD-IN USER
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user || user.status !== "active") {
      res.clearCookie(COKKIE_NAME, cookieOptions);

      return res.status(401).json({
        success: false,
        message: "User account not found or inactive",
      });
    }

    return res.status(200).json({
      success: true,
      user: getSafeUser(user),
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Unabale to fetch user profile",
    });
  }
};
