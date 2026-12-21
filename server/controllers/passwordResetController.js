
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Resend } from "resend";
import User from "../models/User.js";

const OTP_EXPIRY_MINUTES = 5;
const RESET_TOKEN_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_WAIT_SECONDS = 60;

// =====================================
// RESEND EMAIL CLIENT
// =====================================

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing from environment variables.");
  }

  return new Resend(apiKey);
};

// =====================================
// HASH VALUE
// =====================================

const hashValue = (value) => {
  const secret = process.env.OTP_HASH_SECRET;

  if (!secret) {
    throw new Error("OTP_HASH_SECRET is missing from environment variables.");
  }

  return crypto
    .createHmac("sha256", secret)
    .update(value)
    .digest("hex");
};

// =====================================
// SAFE HASH COMPARISON
// =====================================

const safeCompare = (first, second) => {
  if (!first || !second || first.length !== second.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(first, "hex"),
      Buffer.from(second, "hex")
    );
  } catch {
    return false;
  }
};

// =====================================
// SEND PASSWORD RESET OTP
// =====================================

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
    });

    // Generic response prevents revealing whether an account exists.
    const genericMessage =
      "If an account exists with this email, a password reset OTP will be sent.";

    if (!user) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    // =====================================
    // RESEND COOLDOWN
    // =====================================

    if (user.resetOtpLastSentAt) {
      const elapsedSeconds =
        (Date.now() - new Date(user.resetOtpLastSentAt).getTime()) / 1000;

      if (elapsedSeconds < RESEND_WAIT_SECONDS) {
        const remainingSeconds = Math.ceil(
          RESEND_WAIT_SECONDS - elapsedSeconds
        );

        return res.status(429).json({
          success: false,
          message: `Please wait ${remainingSeconds} seconds before requesting another OTP.`,
        });
      }
    }

    // =====================================
    // GENERATE OTP
    // =====================================

    const otp = crypto.randomInt(100000, 1000000).toString();

    user.resetOtpHash = hashValue(`${email}:${otp}`);
    user.resetOtpExpires = new Date(
      Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
    );
    user.resetOtpAttempts = 0;
    user.resetOtpLastSentAt = new Date();

    await user.save();

    // =====================================
    // SEND EMAIL USING RESEND
    // =====================================

    try {
      const resend = getResendClient();

      const { data, error } = await resend.emails.send({
        from:
          process.env.EMAIL_FROM ||
          "Shopora <onboarding@resend.dev>",

        to: [email],

        subject: "Shopora Password Reset OTP",

        text: `Your Shopora password reset OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,

        html: `
          <div style="
            font-family: Arial, sans-serif;
            max-width: 500px;
            margin: auto;
            padding: 25px;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
          ">
            <h2 style="color: #111827;">Shopora Password Reset</h2>

            <p style="color: #4b5563;">
              We received a request to reset your Shopora account password.
            </p>

            <p style="color: #4b5563;">
              Your verification OTP is:
            </p>

            <div style="
              background: #f3f4f6;
              padding: 18px;
              text-align: center;
              border-radius: 8px;
              margin: 20px 0;
            ">
              <h1 style="
                color: #111827;
                letter-spacing: 8px;
                margin: 0;
              ">
                ${otp}
              </h1>
            </div>

            <p style="color: #dc2626;">
              This OTP expires in 5 minutes.
            </p>

            <p style="color: #6b7280; font-size: 13px;">
              If you did not request a password reset, please ignore this email.
              Never share your OTP with anyone.
            </p>

            <hr style="border: 0; border-top: 1px solid #e5e7eb;" />

            <p style="color: #9ca3af; font-size: 12px;">
              © ${new Date().getFullYear()} Shopora. All rights reserved.
            </p>
          </div>
        `,
      });

      if (error) {
        throw new Error(error.message || "Resend email delivery failed.");
      }

      console.log("OTP email accepted by Resend:", data?.id);

    } catch (emailError) {
      // Clear OTP data if email sending fails.
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      user.resetOtpAttempts = undefined;
      user.resetOtpLastSentAt = undefined;

      await user.save();

      console.error("Resend email error:", emailError.message);

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP email. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again.",
    });
  }
};

// =====================================
// VERIFY RESET OTP
// =====================================

export const verifyResetOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required.",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit OTP.",
      });
    }

    const user = await User.findOne({
      email,
      role: "user",
    }).select(
      "+resetOtpHash +resetOtpExpires +resetOtpAttempts"
    );

    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP.",
      });
    }

    // =====================================
    // CHECK OTP EXPIRY
    // =====================================

    if (new Date(user.resetOtpExpires).getTime() < Date.now()) {
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      user.resetOtpAttempts = undefined;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    // =====================================
    // CHECK MAXIMUM ATTEMPTS
    // =====================================

    if ((user.resetOtpAttempts || 0) >= MAX_OTP_ATTEMPTS) {
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      user.resetOtpAttempts = undefined;
      await user.save();

      return res.status(429).json({
        success: false,
        message: "Maximum OTP attempts reached. Please request a new OTP.",
      });
    }

    // =====================================
    // VERIFY OTP
    // =====================================

    const enteredOtpHash = hashValue(`${email}:${otp}`);

    if (!safeCompare(user.resetOtpHash, enteredOtpHash)) {
      user.resetOtpAttempts = (user.resetOtpAttempts || 0) + 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again.",
        attemptsRemaining: Math.max(
          0,
          MAX_OTP_ATTEMPTS - user.resetOtpAttempts
        ),
      });
    }

    // =====================================
    // GENERATE RESET TOKEN
    // =====================================

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetTokenHash = hashValue(resetToken);

    user.resetTokenExpires = new Date(
      Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
    );

    // Clear OTP after successful verification.
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    user.resetOtpAttempts = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      resetToken,
    });

  } catch (error) {
    console.error("Verify OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify OTP. Please try again.",
    });
  }
};

// =====================================
// RESET PASSWORD
// =====================================

export const resetPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const resetToken = req.body.resetToken?.trim();
    const newPassword = req.body.newPassword;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, reset token and new password are required.",
      });
    }

    if (newPassword.length < 8) {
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
        message: "Invalid or expired reset token.",
      });
    }

    // =====================================
    // CHECK RESET TOKEN EXPIRY
    // =====================================

    if (new Date(user.resetTokenExpires).getTime() < Date.now()) {
      user.resetTokenHash = undefined;
      user.resetTokenExpires = undefined;
      await user.save();

      return res.status(400).json({
        success: false,
        message: "Reset token has expired. Please start again.",
      });
    }

    // =====================================
    // VERIFY RESET TOKEN
    // =====================================

    const enteredTokenHash = hashValue(resetToken);

    if (!safeCompare(user.resetTokenHash, enteredTokenHash)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset token.",
      });
    }

    // =====================================
    // UPDATE PASSWORD
    // =====================================

    user.password = await bcrypt.hash(newPassword, 12);

    // Clear all reset data.
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    user.resetOtpAttempts = undefined;
    user.resetOtpLastSentAt = undefined;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in with your new password.",
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again.",
    });
  }
};
