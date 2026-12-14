import express from "express";

import {
  getProducts,
  getProductById,
  getNewArrivals,
  importDummyProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import upload from "../middleware/uploadMiddleware.js";
import { protectAdmin } from "../middleware/adminAuthMiddleware.js";

const router = express.Router();

// PUBLIC ROUTES
router.get("/", getProducts);

// New Arrivals must be before /:id
router.get("/new-arrivals", getNewArrivals);

router.get("/:id", getProductById);

// ADMIN PROTECTED ROUTES
router.post("/import-dummy", protectAdmin, importDummyProducts);

router.post("/", protectAdmin, upload.array("images", 5), createProduct);

router.put("/:id", protectAdmin, upload.array("images", 5), updateProduct);

router.delete("/:id", protectAdmin, deleteProduct);

export default router;
