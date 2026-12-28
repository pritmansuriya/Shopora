import express from "express";
import {protectAdmin } from "../middleware/adminAuthMiddleware.js";

import { getAdminMembershiptiers,
         createMembershipTier,
         updateMembershipTier,
         deleteMembershipTier,
         getMembershipCustomers,
         recalculateCustomerMembership,
 } from "../controllers/adminMembershipController.js";

 const router = express.Router();

 router.use(protectAdmin);

 router.get("/tiers", getAdminMembershiptiers);
 router.post("/tiers", createMembershipTier);
 router.put("/tiers/:id", updateMembershipTier);
 router.delete("/tiers/:id", deleteMembershipTier);

 router.get("/customers", getMembershipCustomers);

 router.post(
    "/recalculate/:userId",
    recalculateCustomerMembership
 );

 export default router;