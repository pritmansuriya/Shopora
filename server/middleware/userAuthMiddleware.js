import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protectUser = async (req, res, next) => {
  try {
    // Get customer authentication cookie
    const token = req.cookies?.shoporaUserToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please log in to continue",
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.USER_JWT_SECRET);

    // Find authenticated customer
    const user = await User.findById(decoded.id).select("_id status role");

    // Check customer account
    if (!user || user.status !== "active" || user.role !== "user") {
      return res.status(401).json({
        success: false,
        message: "User authentication failed",
      });
    }

    // Attach customer information to request
    req.userId = user._id;
    req.user = user;

    next();
  } catch (error) {
    console.error("User authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired user session",
    });
  }
};
