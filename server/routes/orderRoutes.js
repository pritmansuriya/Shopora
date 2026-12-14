import express from "express";

import {
  createOrder,
  getAllOrders,
  getOrderById,
  getMyOrders,
  getMyOrderById,
  getOrderStats,
  getDashboardAnalytics,
  updateOrderStatus,
  cancelOrder,
  updateTrackingDetails,
} from "../controllers/orderController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";
import { protectUser } from "../middleware/userAuthMiddleware.js";

const router = express.Router();

// ======================================
// CUSTOMER ROUTES
// ======================================

// Create order
router.post("/", protectUser, createOrder);

// Get logged-in customer's orders
router.get("/my-orders", protectUser, getMyOrders);

// Get one order belonging to logged-in customer
router.get("/my-orders/:id", protectUser, getMyOrderById);

// Cancel customer's own order
router.patch("/my-orders/:id/cancel", protectUser, cancelOrder);

// ======================================
// ADMIN ROUTES
// ======================================

// Order statistics
router.get("/stats", protectAdmin, getOrderStats);

// Dashboard analytics
router.get("/dashboard", protectAdmin, getDashboardAnalytics);

// Get all orders
router.get("/", protectAdmin, getAllOrders);

// Get single order details
router.get("/:id", protectAdmin, getOrderById);

// Update order status
router.patch("/:id/status", protectAdmin, updateOrderStatus);

// Update tracking details
router.patch("/:id/tracking", protectAdmin, updateTrackingDetails);

// Cancel order (admin)
router.patch("/:id/cancel", protectAdmin, cancelOrder);

export default router;
