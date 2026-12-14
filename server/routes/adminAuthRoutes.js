import express from "express";

import {
  adminLogin,
  adminLogout,
  getAdminProfile,
} from "../controllers/adminAuthController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

router.post("/login", adminLogin);

router.post("/logout", adminLogout);

router.get("/me", protectAdmin, getAdminProfile);

export default router;
