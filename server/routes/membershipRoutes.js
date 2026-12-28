import express from "express";
import { protectUser } from "../middleware/userAuthMiddleware.js";

import { getMembershipTiers,
         getMyMembership,
         getMyMembershipHistory,
 } from "../controllers/membershipController.js";

 const router = express.Router();

 router.get("/tiers", getMembershipTiers);

 router.get("/my", protectUser, getMyMembership);
 router.get("/history", protectUser, getMyMembershipHistory);

 export default router;