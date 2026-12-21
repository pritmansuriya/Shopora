import express from "express";

import { getMyWallet,
         getMyWalletTransactions,
         redeemWalletPoints,
 } from "../controllers/walletController.js";

 import { protectUser } from "../middleware/userAuthMiddleware.js";

 const router = express.Router();

 router.get("/", protectUser, getMyWallet);

 router.get("/transactions", protectUser, getMyWalletTransactions);

 router.post("/redeem-points", protectUser, redeemWalletPoints);

 export default router;