import express from "express";

import {
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  toggleCouponStatus,
  validateCoupon,
} from "../controllers/couponController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

router.post("/", protectAdmin, createCoupon);

router.get("/", protectAdmin, getAllCoupons);
router.get("/:id", protectAdmin, getCouponById);

router.put("/:id", protectAdmin, updateCoupon);

router.delete("/:id", protectAdmin, deleteCoupon);

router.patch("/:id/toggle", protectAdmin, toggleCouponStatus);

router.post("/validate", validateCoupon);

export default router;
