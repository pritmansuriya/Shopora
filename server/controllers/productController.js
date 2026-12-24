import Product from "../models/Product.js";
import fs from "fs/promises";
import path from "path";
import { configureCloudinary } from "../config/cloudinary.js";
import { getUploadDirectory } from "../utils/uploadDirectory.js";
import {
  APPAREL_AND_SHOE_CATEGORIES,
  fetchApparelAndShoeProducts,
  getApparelAndShoeCategories,
} from "../utils/dummyJsonProducts.js";

// ==========================================
// IMAGE HELPERS
// ==========================================

// Get local uploaded image path.
// External DummyJSON image URLs are not local files.
const getImagePath = (url) => {
  if (!url?.startsWith("/uploads/products/")) {
    return null;
  }

  const filename = path.basename(url);

  return path.join(getUploadDirectory(), "products", filename);
};

// Delete locally uploaded or Cloudinary images.
const deleteImageFiles = async (images = []) => {
  for (const image of images) {
    try {
      if (image.publicId) {
        const result = await configureCloudinary().uploader.destroy(
          image.publicId,
          { resource_type: "image" },
        );

        if (result.result !== "ok" && result.result !== "not found") {
          console.error("Cloudinary image deletion failed:", result);
        }

        continue;
      }

      const imagePath = getImagePath(image.url);

      if (!imagePath) continue;

      await fs.unlink(imagePath);
    } catch (error) {
      if (error.code !== "ENOENT") {
        console.error("Image deletion error:", error);
      }
    }
  }
};

// Convert Multer uploaded images into Product schema format.
const getUploadedImages = (files = []) => {
  return files.map((file) => ({
    url: file.path || `/uploads/products/${file.filename}`,
    ...(file.publicId ? { publicId: file.publicId } : {}),
  }));
};

// Convert external image URLs into Product schema format.
const getExternalImages = (images = []) => {
  if (!Array.isArray(images)) return [];

  return images
    .filter((url) => typeof url === "string" && url.trim() !== "")
    .map((url) => ({
      url: url.trim(),
    }));
};

// ==========================================
// GET ALL PRODUCTS
// ==========================================

export const getProducts = async (req, res) => {
  try {
    const {
      search = "",
      category,
      catalog,
      status,
      page = 1,
      limit = 10,
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);

    const perPage = Math.min(100, Math.max(1, Number(limit) || 10));

    const filter = {};

    filter.$or = [
      { publishAt: null },
      { publishAt: { $lte: new Date() } },
      { publishAt: { $exists: false } },
    ];

    // Search products by name, SKU and brand.
    if (search.trim()) {
      filter.$or = [
        {
          name: {
            $regex: search.trim(),
            $options: "i",
          },
        },
        {
          sku: {
            $regex: search.trim(),
            $options: "i",
          },
        },
        {
          brand: {
            $regex: search.trim(),
            $options: "i",
          },
        },
      ];
    }

    if (catalog === "clothing-and-shoes") {
      filter.category = {
        $in: category
          ? getApparelAndShoeCategories(category)
          : APPAREL_AND_SHOE_CATEGORIES,
      };
    } else if (category) {
      filter.category = category;
    }

    if (status) {
      filter.status = status;
    }

    const total = await Product.countDocuments(filter);

    const products = await Product.find(filter)
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * perPage)
      .limit(perPage);

    res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// GET SINGLE PRODUCT
// ==========================================

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid product ID",
    });
  }
};

// ==========================================
// CREATE PRODUCT (ADMIN)
// ==========================================

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      compareAtPrice = 0,
      category,
      brand = "",
      sku,
      stock,
      status = "active",
      displayPriority = 0,
      publishAt = null,
    } = req.body;

    if (
      !name?.trim() ||
      !description?.trim() ||
      !category?.trim() ||
      !sku?.trim()
    ) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Please fill all required fields",
      });
    }

    const sellingPrice = Number(price);
    const originalPrice = Number(compareAtPrice);
    const availableStock = Number(stock);

    if (
      !Number.isFinite(sellingPrice) ||
      sellingPrice < 0 ||
      !Number.isFinite(originalPrice) ||
      originalPrice < 0 ||
      !Number.isInteger(availableStock) ||
      availableStock < 0
    ) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Please enter valid price and stock values",
      });
    }

    if (originalPrice > 0 && originalPrice < sellingPrice) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message:
          "Original price must be greater than or equal to selling price",
      });
    }

    if (!["active", "inactive"].includes(status)) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Invalid product status",
      });
    }

    // Manually added products require uploaded images.
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one product image",
      });
    }

    if (req.files.length > 5) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Maximum 5 product images are allowed",
      });
    }

    const normalizedSku = sku.trim().toUpperCase();

    const existingProduct = await Product.findOne({
      sku: normalizedSku,
    });

    if (existingProduct) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(409).json({
        success: false,
        message: "SKU already exists",
      });
    }

    const priority = Number(displayPriority);

    if (!Number.isInteger(priority) || priority < 0) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Invalid display priority",
      });
    }

    const scheduleDate = publishAt ? new Date(publishAt) : null;

    if (publishAt && Number.isNaN(scheduleDate.getTime())) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Invalid publication date",
      });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price: sellingPrice,
      compareAtPrice: originalPrice,
      category: category.trim(),
      brand: brand.trim(),
      sku: normalizedSku,
      stock: availableStock,
      images: getUploadedImages(req.files),
      status,
      displayPriority: priority,
      publishAt: scheduleDate,
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    await deleteImageFiles(getUploadedImages(req.files));

    res.status(500).json({
      success: false,
      message: error.code === 11000 ? "SKU already exists" : error.message,
    });
  }
};

// ==========================================
// UPDATE PRODUCT (ADMIN)
// ==========================================

export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const {
      name,
      description,
      price,
      compareAtPrice,
      category,
      brand,
      sku,
      stock,
      status,
      displayPriority,
      publishAt,
    } = req.body;

    const newImageCount = req.files?.length || 0;
    const replaceImages = req.body.replaceImages === "true" && newImageCount > 0;
    const existingImageCount = replaceImages ? 0 : product.images.length;

    if (existingImageCount + newImageCount > 5) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "A product can have a maximum of 5 images",
      });
    }

    const nextPrice = price !== undefined ? Number(price) : product.price;

    const nextCompareAtPrice =
      compareAtPrice !== undefined
        ? Number(compareAtPrice)
        : product.compareAtPrice;

    const nextStock = stock !== undefined ? Number(stock) : product.stock;

    if (
      !Number.isFinite(nextPrice) ||
      nextPrice < 0 ||
      !Number.isFinite(nextCompareAtPrice) ||
      nextCompareAtPrice < 0 ||
      !Number.isInteger(nextStock) ||
      nextStock < 0
    ) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Invalid price or stock value",
      });
    }

    if (nextCompareAtPrice > 0 && nextCompareAtPrice < nextPrice) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message:
          "Original price must be greater than or equal to selling price",
      });
    }

    if (status !== undefined && !["active", "inactive"].includes(status)) {
      await deleteImageFiles(getUploadedImages(req.files));

      return res.status(400).json({
        success: false,
        message: "Invalid product status",
      });
    }

    if (displayPriority !== undefined) {
      const priority = Number(displayPriority);

      if (!Number.isInteger(priority) || priority < 0) {
        await deleteImageFiles(getUploadedImages(req.files));

        return res.status(400).json({
          success: false,
          message: "Invalid display priority",
        });
      }

      product.displayPriority = priority;
    }

    if (publishAt !== undefined) {
      if (publishAt === "" || publishAt === null) {
        product.publishAt = null;
      } else {
        const scheduleDate = new Date(publishAt);

        if (Number.isNaN(scheduleDate.getTime())) {
          await deleteImageFiles(getUploadedImages(req.files));

          return res.status(400).json({
            success: false,
            message: "Invalid publication date",
          });
        }

        product.publishAt = scheduleDate;
      }
    }

    if (sku !== undefined) {
      const normalizedSku = sku.trim().toUpperCase();

      const duplicate = await Product.findOne({
        sku: normalizedSku,
        _id: { $ne: product._id },
      });

      if (duplicate) {
        await deleteImageFiles(getUploadedImages(req.files));

        return res.status(409).json({
          success: false,
          message: "SKU already exists",
        });
      }

      product.sku = normalizedSku;
    }

    if (name !== undefined) {
      product.name = name.trim();
    }

    if (description !== undefined) {
      product.description = description.trim();
    }

    if (category !== undefined) {
      product.category = category.trim();
    }

    if (brand !== undefined) {
      product.brand = brand.trim();
    }

    product.price = nextPrice;
    product.compareAtPrice = nextCompareAtPrice;
    product.stock = nextStock;

    if (status !== undefined) {
      product.status = status;
    }

    const uploadedImages = getUploadedImages(req.files);
    const replacedImages = replaceImages
      ? product.images.map((image) => ({
          url: image.url,
          publicId: image.publicId,
        }))
      : [];

    if (replaceImages) {
      product.images = uploadedImages;
    } else {
      product.images.push(...uploadedImages);
    }

    await product.save();
    await deleteImageFiles(replacedImages);

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    await deleteImageFiles(getUploadedImages(req.files));

    res.status(500).json({
      success: false,
      message: error.code === 11000 ? "SKU already exists" : error.message,
    });
  }
};

// ==========================================
// DELETE PRODUCT (ADMIN)
// ==========================================

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const images = product.images;

    await product.deleteOne();

    // Deletes local images only; external URLs are ignored.
    await deleteImageFiles(images);

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// IMPORT DUMMYJSON PRODUCTS (ADMIN)
// ==========================================

export const importDummyProducts = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.body.limit) || 30));

    const products = await fetchApparelAndShoeProducts();
    const productsToImport = products.slice(0, limit);

    let inserted = 0;
    let skipped = 0;

    for (const item of productsToImport) {
      const images = getExternalImages(
        item.images?.length ? item.images : [item.thumbnail],
      );

      if (images.length === 0) {
        skipped++;
        continue;
      }

      const product = {
        name: item.title,
        description: item.description,
        price: Number(item.price),
        compareAtPrice: Math.round(Number(item.price) * 1.2),
        category: item.category,
        brand: item.brand || "Generic",
        sku: `DUMMY-${item.id}`,
        stock: Math.max(0, Math.floor(Number(item.stock) || 0)),
        images,
        status: "active",
      };

      const result = await Product.updateOne(
        { sku: product.sku },
        { $setOnInsert: product },
        { upsert: true },
      );

      if (result.upsertedCount > 0) {
        inserted++;
      } else {
        skipped++;
      }
    }

    res.status(200).json({
      success: true,
      message: "DummyJSON import completed",
      inserted,
      skipped,
      totalFetched: products.length,
    });
  } catch (error) {
    console.error("DummyJSON import error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET NEW ARRIVALS

export const getNewArrivals = async (req, res) => {
  try {
    const now = new Date();

    const products = await Product.find({
      status: "active",
      stock: { $gt: 0 },

      $or: [
        { publishAt: null },
        { publishAt: { $lte: now } },
        { publishAt: { $exists: false } },
      ],
    })
      .sort({
        displayPriority: -1,
        createdAt: -1,
      })
      .limit(8);

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("New arrivals error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch new arrivals",
    });
  }
};
