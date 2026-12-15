import crypto from "crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import User from "../models/User.js";

const OTP_EXPIRY_MINUTES = 5;
const RESET_TOKEN_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_WAIT_SECONDS = 60;

const getTransporter = () => {
  const emailUser = process.env.EMAIL_USER?.trim();
  const appPassword = process.env.EMAIL_APP_PASSWORD?.replace(/\s/g, "");

  if (!emailUser || !appPassword) {
    throw new Error("Gmail email configuration is missing.");
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: appPassword,
    },
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
};

const hashValue = (value) => {
  if (!process.env.OTP_HASH_SECRET) {
    throw new Error("OTP_HASH_SECRET is missing from .env");
  }

  return crypto
    .createHmac("sha256", process.env.OTP_HASH_SECRET)
    .update(value)
    .digest("hex");
};

const safeCompare = (first, second) => {
  if (!first || !second || first.length !== second.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(first, "hex"),
    Buffer.from(second, "hex"),
  );
};

// STEP 1: Send OTP to customer's email
export const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required.",
      });
    }

    const user = await User.findOne({
      email,
      role: "user",
    }).select("+resetOtpLastSentAt");

    // Do not reveal whether an account exists.
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists, an OTP will be sent.",
      });
    }

    if (user.resetOtpLastSentAt) {
      const elapsed = Date.now() - user.resetOtpLastSentAt.getTime();

      if (elapsed < RESEND_WAIT_SECONDS * 1000) {
        return res.status(429).json({
          success: false,
          message: "Please wait before requesting another OTP.",
        });
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();

    user.resetOtpHash = hashValue(`${email}:${otp}`);
    user.resetOtpExpires = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000,
    );
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = new Date();

    await user.save();

    try {
      const transporter = getTransporter();

      await transporter.sendMail({
        from: `"Shopora" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Shopora Password Reset OTP",
        text: `Your Shopora password reset OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
        html: `
                    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;border:1px solid #eee;border-radius:12px;">
                        <h2 style="color:#111827;">Shopora Password Reset</h2>
                        <p>Use the OTP below to reset your password.</p>
                        <h1 style="letter-spacing:8px;color:#2563eb;">${otp}</h1>
                        <p>This OTP expires in 5 minutes.</p>
                        <p style="color:#777;">If you did not request this, you can ignore this email.</p>
                    </div>
                `,
      });
    } catch (emailError) {
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpAttempts = 0;
      user.resetOtpLastSentAt = null;
      await user.save();

      console.error("OTP email error:", emailError);

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "If an account exists, an OTP will be sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again.",
    });
  }
};

// STEP 2: Verify customer's OTP
export const verifyResetOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email and 6-digit OTP.",
      });
    }

    const user = await User.findOne({
      email,
      role: "user",
    }).select("+resetOtpHash +resetOtpExpires +resetOtpAttempts");

    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP.",
      });
    }

    if (user.resetOtpExpires.getTime() < Date.now()) {
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpAttempts = 0;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "OTP has expired. Request a new OTP.",
      });
    }

    if (user.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      user.resetOtpHash = null;
      user.resetOtpExpires = null;
      user.resetOtpAttempts = 0;
      await user.save();

      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new OTP.",
      });
    }

    const submittedHash = hashValue(`${email}:${otp}`);

    if (!safeCompare(user.resetOtpHash, submittedHash)) {
      user.resetOtpAttempts += 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetTokenHash = hashValue(resetToken);
    user.resetTokenExpires = new Date(
      Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000,
    );

    // OTP can only be used once.
    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.resetOtpAttempts = 0;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      resetToken,
    });
  } catch (error) {
    console.error("OTP verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify OTP.",
    });
  }
};

// STEP 3: Save customer's new password
export const resetPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const resetToken = req.body.resetToken;
    const newPassword = req.body.newPassword;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, reset token and new password are required.",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const user = await User.findOne({
      email,
      role: "user",
    }).select("+resetTokenHash +resetTokenExpires");

    if (!user || !user.resetTokenHash || !user.resetTokenExpires) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset request.",
      });
    }

    if (user.resetTokenExpires.getTime() < Date.now()) {
      user.resetTokenHash = null;
      user.resetTokenExpires = null;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please start again.",
      });
    }

    const submittedHash = hashValue(resetToken);

    if (!safeCompare(user.resetTokenHash, submittedHash)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset token.",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);

    user.resetOtpHash = null;
    user.resetOtpExpires = null;
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = null;
    user.resetTokenHash = null;
    user.resetTokenExpires = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password.",
    });
  }
};
