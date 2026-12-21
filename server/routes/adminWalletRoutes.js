
import express from "express";

import {
  getAllWallets,
  getWalletByUserId,
  adjustWalletBalance,
  adjustRewardPoints,
  getRewardSettings,
  updateRewardSettings,
  getWalletTransactions,
} from "../controllers/adminWalletController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

// Get all customer wallets
router.get("/", protectAdmin, getAllWallets);

// Reward settings
router.get("/settings", protectAdmin, getRewardSettings);
router.put("/settings", protectAdmin, updateRewardSettings);

// Wallet transactions
router.get("/transactions", protectAdmin, getWalletTransactions);

// Individual customer wallet
router.get("/:userId", protectAdmin, getWalletByUserId);

// Adjust wallet balance and reward points
router.patch("/:userId/balance", protectAdmin, adjustWalletBalance);
router.patch("/:userId/points", protectAdmin, adjustRewardPoints);

export default router;
