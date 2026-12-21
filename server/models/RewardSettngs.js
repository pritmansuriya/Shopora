
import mongoose from "mongoose";

const rewardSettingsSchema = new mongoose.Schema(
  {
    // ==========================================
    // SETTINGS IDENTIFIER
    // ==========================================

    key: {
      type: String,
      default: "default",
      unique: true,
      required: true,
    },

    // ==========================================
    // REWARD SYSTEM STATUS
    // ==========================================

    isEnabled: {
      type: Boolean,
      default: true,
    },

    // ==========================================
    // POINTS EARNING RULE
    // ==========================================

    // Example: Earn 1 point for every ₹100 spent.
    earnPointsPerAmount: {
      type: Number,
      default: 100,
      min: 1,
    },

    pointsEarnedPerMount: {
      type: Number,
      default: 5,
      min: 0,
    },

    pointsPerRupee: {
      type: Number,
      default: 1,
      min: 0.01,
    },

    // Minimum points requried for redeemption
    minimumRedeemPoints: {
      type: Number,
      default: 50,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Minimum redeem points must be a whole number.",
      },
    },

    // Maximum 20% of eligible order amount.
    maximumRedeemPercentage: {
      type: Number,
      default: 20,
      min: 1,
      max: 100,
    },

    // Minimum order amount requried for redeemption.
    minimumOrderAmount: {
      type: Number,
      default: 299,
      min: 0,
    },

    // Registraction bonus.
    registractionBonusPoints: {
      type: Number,
      default: 50,
      min: 0,
    },

    // Verified product review bonus.
    verifiedReviewBonusPoints: {
      type: Number,
      default: 20,
      min: 0,
    },
  },
  { timestamps: true}
 );

 const RewardSettings = mongoose.model(
  "RewardSettings",
  rewardSettingsSchema
 );

export default RewardSettings;
