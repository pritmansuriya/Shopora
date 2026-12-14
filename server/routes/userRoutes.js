import express from "express";

import {
  getAllCustomers,
  updateProfile,
} from "../controllers/userController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";
import { protectUser } from "../middleware/userAuthMiddleware.js";

const router = express.Router();

// Admin: Get all customers
router.get("/customers", protectAdmin, getAllCustomers);

// User: Update own profile
router.put("/profile", protectUser, updateProfile);

export default router;
