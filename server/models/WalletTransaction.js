
import mongoose from "mongoose";

const walletTransactionSchema = new mongoose.Schema(
  {
    // ==========================================
    // WALLET INFORMATION
    // ==========================================

    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ==========================================
    // TRANSACTION TYPE
    // ==========================================

    transactionType: {
      type: String,
      enum: [
        "WALLET_CREDIT",
        "WALLET_DEBIT",
        "WALLET_REFUND",
        "ADMIN_CREDIT",
        "ADMIN_DEBIT",
        "POINTS_EARNED",
        "POINTS_REDEEMED",
        "POINTS_REVERSED",
        "POINTS_REFUNDED",
      ],
      required: true,
    },

    // ==========================================
    // MONEY AMOUNT
    // ==========================================

    amount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ==========================================
    // REWARD POINTS
    // ==========================================

    points: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Points must be a whole number.",
      },
    },

    // ==========================================
    // TRANSACTION DIRECTION
    // ==========================================

    direction: {
      type: String,
      enum: ["CREDIT", "DEBIT"],
      required: true,
    },

    // ==========================================
    // DESCRIPTION
    // ==========================================

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      required: true,
    },

    // ==========================================
    // ORDER REFERENCE
    // ==========================================

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },

    // ==========================================
    // ADMIN REFERENCE
    // ==========================================

    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ==========================================
    // DUPLICATE TRANSACTION PREVENTION
    // ==========================================

    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
      unique: true,
      sparse: true,
    },

    // ==========================================
    // BALANCE AFTER TRANSACTION
    // ==========================================

    balanceAfter: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsBalanceAfter: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Points balance must be a whole number.",
      },
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// INDEXES
// ==========================================

walletTransactionSchema.index({
  user: 1,
  createdAt: -1,
});

walletTransactionSchema.index({
  wallet: 1,
  createdAt: -1,
});

// ==========================================
// EXPORT MODEL
// ==========================================

const WalletTransaction = mongoose.model(
  "WalletTransaction",
  walletTransactionSchema
);

export default WalletTransaction;
