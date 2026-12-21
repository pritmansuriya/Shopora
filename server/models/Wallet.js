import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    // ==========================================
    // USER INFORMATION
    // ==========================================

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    // ==========================================
    // WALLET BALANCE
    // ==========================================

    balance: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsDebt: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ==========================================
    // REWARD POINTS
    // ==========================================

    pointsBalance: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Reward points must be a whole number.",
      },
    },

    totalEarnedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalRedeemedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    totalReversedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ==========================================
    // WALLET STATUS
    // ==========================================

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

// ==========================================
// INDEXES
// ==========================================

walletSchema.index({ user: 1 }, { unique: true });

const Wallet = mongoose.model("Wallet", walletSchema);

export default Wallet;
