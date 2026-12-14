import express from "express";

import {
    createReview,
    getProductReviews,
    getMyReviews,
    getAllReviews,
    updateReviewStatus,
    deleteReview,
} from "../controllers/reviewController.js";

import { protectUser } from "../middleware/userAuthMiddleware.js";
import { protectAdmin } from "../middleware/adminAuthMiddleware.js";
import reviewUpload from "../middleware/reviewUploadMiddleware.js";

const router = express.Router();

router.get("/product/:productId", getProductReviews);

router.post("/", protectUser, reviewUpload.array("images", 5), createReview);

router.get("/my", protectUser, getMyReviews);

router.get("/admin", protectAdmin, getAllReviews);

router.patch("/admin/:id/status", protectAdmin, updateReviewStatus);

router.delete("/admin/:id", protectAdmin, deleteReview);

export default router;