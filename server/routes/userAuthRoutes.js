import express from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
} from "../controllers/userAuthController.js";

import { protectUser } from "../middleware/userAuthMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);

router.post("/logout", protectUser, logoutUser);
router.get("/me", protectUser, getCurrentUser);

export default router;
