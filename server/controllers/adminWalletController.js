
import mongoose from "mongoose";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";
import RewardSettings from "../models/RewardSettngs.js";

const isValidUserId = (userId) =>
  mongoose.Types.ObjectId.isValid(userId);

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getOrCreateWallet = (userId, session) =>
  Wallet.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    },
  );

const getOrCreateRewardSettings = () =>
  RewardSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
    },
  );

const adjustmentError = (message, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

export const getAllWallets = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10),
    );
    const filter = { role: "user" };
    const search = String(req.query.search || "").trim();

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("name email phone")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const walletList = await Wallet.find({
      user: { $in: users.map((user) => user._id) },
    }).lean();
    const walletsByUser = new Map(
      walletList.map((wallet) => [String(wallet.user), wallet]),
    );

    return res.status(200).json({
      success: true,
      wallets: users.map((user) => ({
        ...user,
        wallet: walletsByUser.get(String(user._id)) || {
          balance: 0,
          pointsBalance: 0,
          isActive: true,
        },
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin get wallets error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch customer wallets.",
    });
  }
};

export const getWalletByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const customer = await User.findOne({ _id: userId, role: "user" })
      .select("name email phone")
      .lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const wallet = await getOrCreateWallet(userId);
    const transactions = await WalletTransaction.find({
      user: userId,
      wallet: wallet._id,
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      customer,
      wallet,
      transactions,
    });
  } catch (error) {
    console.error("Admin get customer wallet error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch customer wallet.",
    });
  }
};

export const adjustWalletBalance = async (req, res) => {
  const { userId } = req.params;
  const amount = Number(req.body.amount);
  const { action, reason } = req.body;

  if (
    !isValidUserId(userId) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isSafeInteger(Math.round(amount * 100)) ||
    !["credit", "debit"].includes(action) ||
    !reason?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid customer, amount, action, and reason.",
    });
  }

  const adjustment = Math.round(amount * 100) / 100;
  const session = await mongoose.startSession();

  try {
    let updatedWallet;

    await session.withTransaction(async () => {
      const wallet = await getOrCreateWallet(userId, session);

      if (!wallet.isActive) {
        throw adjustmentError("Customer wallet is inactive.", 403);
      }

      const nextBalance =
        action === "credit"
          ? Number((wallet.balance + adjustment).toFixed(2))
          : Number((wallet.balance - adjustment).toFixed(2));

      if (nextBalance < 0) {
        throw adjustmentError("Customer has insufficient wallet balance.");
      }

      wallet.balance = nextBalance;
      await wallet.save({ session });

      await WalletTransaction.create(
        [
          {
            wallet: wallet._id,
            user: userId,
            transactionType:
              action === "credit" ? "ADMIN_CREDIT" : "ADMIN_DEBIT",
            amount: adjustment,
            direction: action === "credit" ? "CREDIT" : "DEBIT",
            description: reason.trim(),
            admin: req.admin?.id,
            balanceAfter: wallet.balance,
            pointsBalanceAfter: wallet.pointsBalance,
          },
        ],
        { session },
      );

      updatedWallet = wallet;
    });

    return res.status(200).json({
      success: true,
      message: "Wallet balance adjusted successfully.",
      wallet: updatedWallet,
    });
  } catch (error) {
    console.error("Admin wallet balance adjustment error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to adjust wallet balance.",
    });
  } finally {
    await session.endSession();
  }
};

export const adjustRewardPoints = async (req, res) => {
  const { userId } = req.params;
  const points = Number(req.body.points);
  const { action, reason } = req.body;

  if (
    !isValidUserId(userId) ||
    !Number.isSafeInteger(points) ||
    points <= 0 ||
    !["credit", "debit"].includes(action) ||
    !reason?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid customer, whole number of points, action, and reason.",
    });
  }

  const session = await mongoose.startSession();

  try {
    let updatedWallet;

    await session.withTransaction(async () => {
      const wallet = await getOrCreateWallet(userId, session);

      if (!wallet.isActive) {
        throw adjustmentError("Customer wallet is inactive.", 403);
      }

      const nextPoints =
        action === "credit"
          ? wallet.pointsBalance + points
          : wallet.pointsBalance - points;

      if (nextPoints < 0) {
        throw adjustmentError("Customer has insufficient reward points.");
      }

      wallet.pointsBalance = nextPoints;
      if (action === "credit") {
        wallet.totalEarnedPoints += points;
      } else {
        wallet.totalRedeemedPoints += points;
      }
      await wallet.save({ session });

      await WalletTransaction.create(
        [
          {
            wallet: wallet._id,
            user: userId,
            transactionType:
              action === "credit" ? "POINTS_EARNED" : "POINTS_REDEEMED",
            points,
            direction: action === "credit" ? "CREDIT" : "DEBIT",
            description: reason.trim(),
            admin: req.admin?.id,
            balanceAfter: wallet.balance,
            pointsBalanceAfter: wallet.pointsBalance,
          },
        ],
        { session },
      );

      updatedWallet = wallet;
    });

    return res.status(200).json({
      success: true,
      message: "Reward points adjusted successfully.",
      wallet: updatedWallet,
    });
  } catch (error) {
    console.error("Admin reward points adjustment error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to adjust reward points.",
    });
  } finally {
    await session.endSession();
  }
};

export const getRewardSettings = async (_req, res) => {
  try {
    const settings = await getOrCreateRewardSettings();
    return res.status(200).json({ success: true, settings });
  } catch (error) {
    console.error("Admin get reward settings error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch reward settings.",
    });
  }
};

export const getWalletTransactions = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    );
    const filter = {};

    if (req.query.userId) {
      if (!isValidUserId(req.query.userId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer ID.",
        });
      }
      filter.user = req.query.userId;
    }

    if (req.query.transactionType) {
      filter.transactionType = req.query.transactionType;
    }

    const [transactions, total] = await Promise.all([
      WalletTransaction.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      WalletTransaction.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin wallet transactions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch wallet transactions.",
    });
  }
};

export const updateRewardSettings = async (req, res) => {
  try {
    const {
      isEnabled,
      earnPointsPerAmount,
      pointsEarnedPerAmount,
      pointsPerRupee,
      minimumRedeemPoints,
      maximumRedeemPercentage,
      minimumOrderAmount,
      registrationBonusPoints,
      verifiedReviewBonusPoints,
    } = req.body;

    const updates = {};

    // ==========================================
    // ENABLE / DISABLE REWARDS
    // ==========================================

    if (isEnabled !== undefined) {
      if (typeof isEnabled !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isEnabled must be true or false.",
        });
      }

      updates.isEnabled = isEnabled;
    }

    // ==========================================
    // NUMERIC SETTINGS
    // ==========================================

    const numericFields = {
      earnPointsPerAmount,
      pointsEarnedPerAmount,
      pointsPerRupee,
      minimumRedeemPoints,
      maximumRedeemPercentage,
      minimumOrderAmount,
      registrationBonusPoints,
      verifiedReviewBonusPoints,
    };

    for (const [field, value] of Object.entries(numericFields)) {
      if (value === undefined) continue;

      const numberValue = Number(value);

      if (
        value === null ||
        value === "" ||
        !Number.isFinite(numberValue)
      ) {
        return res.status(400).json({
          success: false,
          message: `${field} must be a valid number.`,
        });
      }

      updates[field] = numberValue;
    }

    // ==========================================
    // VALIDATION
    // ==========================================

    if (
      updates.earnPointsPerAmount !== undefined &&
      updates.earnPointsPerAmount < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "earnPointsPerAmount must be at least 1.",
      });
    }

    if (
      updates.pointsEarnedPerAmount !== undefined &&
      (!Number.isSafeInteger(updates.pointsEarnedPerAmount) ||
        updates.pointsEarnedPerAmount < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "pointsEarnedPerAmount must be a non-negative whole number.",
      });
    }

    if (
      updates.pointsPerRupee !== undefined &&
      updates.pointsPerRupee <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "pointsPerRupee must be greater than 0.",
      });
    }

    if (
      updates.minimumRedeemPoints !== undefined &&
      (!Number.isSafeInteger(updates.minimumRedeemPoints) ||
        updates.minimumRedeemPoints < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "minimumRedeemPoints must be a positive whole number.",
      });
    }

    if (
      updates.maximumRedeemPercentage !== undefined &&
      (updates.maximumRedeemPercentage < 1 ||
        updates.maximumRedeemPercentage > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "maximumRedeemPercentage must be between 1 and 100.",
      });
    }

    if (
      updates.minimumOrderAmount !== undefined &&
      updates.minimumOrderAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "minimumOrderAmount cannot be negative.",
      });
    }

    if (
      updates.registrationBonusPoints !== undefined &&
      (!Number.isSafeInteger(updates.registrationBonusPoints) ||
        updates.registrationBonusPoints < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "registrationBonusPoints must be a non-negative whole number.",
      });
    }

    if (
      updates.verifiedReviewBonusPoints !== undefined &&
      (!Number.isSafeInteger(updates.verifiedReviewBonusPoints) ||
        updates.verifiedReviewBonusPoints < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "verifiedReviewBonusPoints must be a non-negative whole number.",
      });
    }

    // ==========================================
    // UPDATE DATABASE
    // ==========================================

    const settings = await RewardSettings.findOneAndUpdate(
      { key: "default" },
      {
        $set: updates,
        $setOnInsert: { key: "default" },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Reward settings updated successfully.",
      settings,
    });
  } catch (error) {
    console.error("Update reward settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update reward settings.",
    });
  }
};
