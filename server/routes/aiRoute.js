import express from "express";
import { rateLimit }  from "express-rate-limit";

import { protectUser } from "../middleware/userAuthMiddleware.js";

import {
    chatWithAI,
    getChatHistory,
    clearChatHistory,
} from "../controllers/aiController.js";

const router = express.Router();

const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AI_RATE_LIMIT) || 20,
    standardHeaders: false,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many AI requests. Please try again later.",
    },
});

router.use(protectUser);

router.post("/chat", aiLimiter, chatWithAI);
router.get("/history", getChatHistory);
router.delete("/history", clearChatHistory);

export default router;