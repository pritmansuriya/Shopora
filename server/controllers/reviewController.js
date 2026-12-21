
import mongoose from "mongoose";

import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { awardVerifiedReviewBonus } from "../services/walletService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ======================================
// CREATE CUSTOMER REVIEW
// ======================================
export const createReview = async (req, res) => {
  try {
    const { productId, rating, title, comment } = req.body;

    if (!isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const numericRating = Number(rating);

    if (
      !Number.isInteger(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (!title?.trim() || !comment?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Review title and comment are required",
      });
    }

    if (title.trim().length > 100 || comment.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Review title or comment is too long",
      });
    }

    const product = await Product.findById(productId);

    if (!product || product.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Verify that this customer purchased and received this product.
    const deliveredOrder = await Order.findOne({
      user: req.userId,
      orderStatus: "Delivered",
      "items.product": productId,
    }).sort({ createdAt: -1 });

    if (!deliveredOrder) {
      return res.status(403).json({
        success: false,
        message: "You can review this product only after receiving it",
      });
    }

    const existingReview = await Review.findOne({
      user: req.userId,
      product: productId,
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    const images = (req.files || []).map(
      (file) => `/uploads/reviews/${file.filename}`
    );

    const review = await Review.create({
      user: req.userId,
      product: productId,
      order: deliveredOrder._id,
      rating: numericRating,
      title: title.trim(),
      comment: comment.trim(),
      images,
      isVerifiedPurchase: true,
      status: "Pending",
    });

    try {
      await awardVerifiedReviewBonus({
        userId: req.userId,
        reviewId: review._id,
      });
    }
    catch (rewardError) {
      console.error("Review reward points error:", rewardError);
    }

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully. It will appear after admin approval.",
      review,
    });
  } catch (error) {
    console.error("Create review error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to submit review",
    });
  }
};

// ======================================
// GET APPROVED REVIEWS FOR A PRODUCT
// ======================================
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {
      product: productId,
      status: "Approved",
    };

    const [reviews, totalReviews, ratingSummary] = await Promise.all([
      Review.find(filter)
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Review.countDocuments(filter),

      Review.aggregate([
        { $match: { product: new mongoose.Types.ObjectId(productId), status: "Approved" } },
        {
          $group: {
            _id: null,
            averageRating: { $avg: "$rating" },
            totalReviews: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = ratingSummary[0] || {
      averageRating: 0,
      totalReviews: 0,
    };

    return res.json({
      success: true,
      summary: {
        averageRating: Number(summary.averageRating.toFixed(1)),
        totalReviews: summary.totalReviews,
      },
      pagination: {
        page,
        limit,
        totalReviews,
        totalPages: Math.ceil(totalReviews / limit),
      },
      reviews,
    });
  } catch (error) {
    console.error("Get product reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch product reviews",
    });
  }
};

// ======================================
// GET LOGGED-IN CUSTOMER'S REVIEWS
// ======================================
export const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      user: req.userId,
    })
      .populate("product", "name images price")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Get my reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your reviews",
    });
  }
};

// ======================================
// ADMIN: GET ALL REVIEWS
// ======================================
export const getAllReviews = async (req, res) => {
  try {
    const { status, search } = req.query;

    const filter = {};

    if (["Pending", "Approved", "Rejected"].includes(status)) {
      filter.status = status;
    }

    let reviews = await Review.find(filter)
      .populate("user", "name email")
      .populate("product", "name images price")
      .populate("order", "orderNumber orderStatus")
      .sort({ createdAt: -1 });

    if (search?.trim()) {
      const searchTerm = search.trim().toLowerCase();

      reviews = reviews.filter((review) => {
        const customerName = review.user?.name?.toLowerCase() || "";
        const customerEmail = review.user?.email?.toLowerCase() || "";
        const productName = review.product?.name?.toLowerCase() || "";
        const reviewTitle = review.title?.toLowerCase() || "";

        return (
          customerName.includes(searchTerm) ||
          customerEmail.includes(searchTerm) ||
          productName.includes(searchTerm) ||
          reviewTitle.includes(searchTerm)
        );
      });
    }

    const counts = await Review.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    };

    counts.forEach((item) => {
      summary.total += item.count;

      if (item._id === "Pending") summary.pending = item.count;
      if (item._id === "Approved") summary.approved = item.count;
      if (item._id === "Rejected") summary.rejected = item.count;
    });

    return res.json({
      success: true,
      summary,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Get all reviews error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch reviews",
    });
  }
};

// ======================================
// ADMIN: APPROVE OR REJECT REVIEW
// ======================================
export const updateReviewStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be Approved or Rejected",
      });
    }

    const review = await Review.findByIdAndUpdate(
      id,
      {
        status,
        moderatedAt: new Date(),
      },
      { new: true, runValidators: true }
    );

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.json({
      success: true,
      message: `Review ${status.toLowerCase()} successfully`,
      review,
    });
  } catch (error) {
    console.error("Update review status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update review status",
    });
  }
};

// ======================================
// ADMIN: DELETE REVIEW
// ======================================
export const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findByIdAndDelete(id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    return res.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("Delete review error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete review",
    });
  }
};
