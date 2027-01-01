import express from "express";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";

import {
  getAIAdminSettings,
  updateAISettings,
  getAIAnalytics,
  getAIConversations,
} from "../controllers/adminAIController.js";

const router = express.Router();

router.use(protectAdmin);

router.get("/settings", getAIAdminSettings);
router.put("/settings", updateAISettings);

router.get("/analytics", getAIAnalytics);
router.get("/conversactions", getAIConversations);

export default router;