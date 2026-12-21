
import mongoose from "mongoose";

import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";
import RewardSettings from "../models/RewardSettngs.js";

// ==========================================
// GET AUTHENTICATED CUSTOMER ID
// ==========================================
const getAuthenticatedUserId = (req) => {
    return (
        req.userId ||
        req.user?._id ||
        req.user?.id ||
        req.user?.userId ||
        null
    );
};

// ==========================================
// GET OR CREATE CUSTOMER WALLET
// ==========================================
const getOrCreateWallet = async (userId) => {
    const wallet = await Wallet.findOneAndUpdate(
        { user: userId },
        {
            $setOnInsert: {
                user: userId,
            },
        },
        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
        }
    );

    return wallet;
};

// ==========================================
// GET OR CREATE REWARD SETTINGS
// ==========================================
const getSettings = async () => {
    let settings = await RewardSettings.findOne({
        key: "default",
    });

    if (!settings) {
        try {
            settings = await RewardSettings.create({
                key: "default",
            });
        } catch (error) {
            if (error.code !== 11000) throw error;

            settings = await RewardSettings.findOne({
                key: "default",
            });
        }
    }

    return settings;
};

// ==========================================
// GET MY WALLET
// GET /api/wallet
// ==========================================
export const getMyWallet = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Customer authentication required.",
            });
        }

        const wallet = await getOrCreateWallet(userId);

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: "Wallet not found.",
            });
        }

        if (!wallet.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your wallet is currently inactive.",
            });
        }

        return res.status(200).json({
            success: true,
            wallet: {
                _id: wallet._id,
                user: wallet.user,
                balance: Number(wallet.balance || 0),
                pointsBalance: Number(wallet.pointsBalance || 0),
                totalEarnedPoints: Number(
                    wallet.totalEarnedPoints || 0
                ),
                totalRedeemedPoints: Number(
                    wallet.totalRedeemedPoints || 0
                ),
                totalReversedPoints: Number(
                    wallet.totalReversedPoints || 0
                ),
                pointsDebt: Number(wallet.pointsDebt || 0),
                isActive: wallet.isActive,
                createdAt: wallet.createdAt,
                updatedAt: wallet.updatedAt,
            },
        });
    } catch (error) {
        console.error("Get wallet error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch wallet.",
        });
    }
};

// ==========================================
// GET MY WALLET TRANSACTIONS
// GET /api/wallet/transactions
// ==========================================
export const getMyWalletTransactions = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Customer authentication required.",
            });
        }

        const page = Math.max(
            1,
            Number.parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            100,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
        );

        const wallet = await getOrCreateWallet(userId);

        const filter = {
            user: userId,
            wallet: wallet._id,
        };

        const [transactions, total] = await Promise.all([
            WalletTransaction.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate(
                    "order",
                    "orderNumber totalAmount orderStatus"
                ),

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
        console.error("Get wallet transactions error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch wallet transactions.",
        });
    }
};

// ==========================================
// REWARD POINT REDEMPTION PREVIEW
// POST /api/wallet/redeem-points
// ==========================================
export const redeemWalletPoints = async (req, res) => {
    try {
        const userId = getAuthenticatedUserId(req);

        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({
                success: false,
                message: "Customer authentication required.",
            });
        }

        // Accept both requestedPoints and points.
        const requestedPoints = Number(
            req.body.requestedPoints ?? req.body.points
        );

        const orderAmount = Number(req.body.orderAmount);

        if (
            !Number.isSafeInteger(requestedPoints) ||
            requestedPoints <= 0 ||
            !Number.isFinite(orderAmount) ||
            orderAmount <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid points and order amount.",
            });
        }

        const [wallet, settings] = await Promise.all([
            getOrCreateWallet(userId),
            getSettings(),
        ]);

        if (!wallet || !wallet.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your wallet is currently inactive.",
            });
        }

        if (!settings || !settings.isEnabled) {
            return res.status(400).json({
                success: false,
                message:
                    "Reward point redemption is currently disabled.",
            });
        }

        if (
            !Number.isFinite(settings.pointsPerRupee) ||
            settings.pointsPerRupee <= 0
        ) {
            return res.status(500).json({
                success: false,
                message: "Reward conversion settings are invalid.",
            });
        }

        if (orderAmount < Number(settings.minimumOrderAmount || 0)) {
            return res.status(400).json({
                success: false,
                message: `Minimum eligible order amount is ₹${settings.minimumOrderAmount}.`,
            });
        }

        if (requestedPoints < settings.minimumRedeemPoints) {
            return res.status(400).json({
                success: false,
                message: `Minimum redemption is ${settings.minimumRedeemPoints} points.`,
            });
        }

        if (requestedPoints > wallet.pointsBalance) {
            return res.status(400).json({
                success: false,
                message: "Insufficient reward points.",
            });
        }

        // Example: 10 points = ₹1.
        const rupeesPerPoint = 1 / settings.pointsPerRupee;

        const maximumDiscount = Number(
            (
                (orderAmount * settings.maximumRedeemPercentage) /
                100
            ).toFixed(2)
        );

        const maximumPointsAllowed = Math.floor(
            maximumDiscount / rupeesPerPoint
        );

        const pointsToRedeem = Math.min(
            requestedPoints,
            wallet.pointsBalance,
            maximumPointsAllowed
        );

        if (pointsToRedeem < settings.minimumRedeemPoints) {
            return res.status(400).json({
                success: false,
                message: "Order amount is too low for redemption.",
            });
        }

        const walletDiscount = Number(
            (pointsToRedeem * rupeesPerPoint).toFixed(2)
        );

        const remainingPoints =
            wallet.pointsBalance - pointsToRedeem;

        // Return fields at the top level for Checkout.jsx.
        // Also retain preview for compatibility with older frontend code.
        return res.status(200).json({
            success: true,
            message: "Reward redemption calculated successfully.",

            requestedPoints,
            pointsToRedeem,
            availablePoints: wallet.pointsBalance,
            walletDiscount,
            remainingPoints,

            preview: {
                requestedPoints,
                pointsToRedeem,
                availablePoints: wallet.pointsBalance,
                walletDiscount,
                remainingPoints,
            },

            note:
                "Points are not deducted until the order is successfully placed.",
        });
    } catch (error) {
        console.error("Redeem points preview error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to calculate reward redemption.",
        });
    }
};
