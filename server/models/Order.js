
import mongoose from "mongoose";
import { number } from "zod";

// ==========================================
// ORDER ITEM SCHEMA
// ==========================================

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    sku: {
      type: String,
      default: "",
    },
  },
  { _id: false },
);

// ==========================================
// SHIPPING ADDRESS SCHEMA
// ==========================================

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    addressLine1: {
      type: String,
      required: true,
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    postalCode: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      default: "India",
      trim: true,
    },
  },
  { _id: false },
);

// ==========================================
// ORDER STATUS HISTORY
// ==========================================

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    changedBy: {
      type: String,
      enum: ["Admin", "Customer", "System"],
      default: "System",
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

// ==========================================
// RETURN REQUEST SCHEMA
// ==========================================

const returnRequestSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      unique: true,
      sparse: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    productName: {
      type: String,
      required: true,
      trim: true,
    },

    productImage: {
      type: String,
      default: "",
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    reason: {
      type: String,
      enum: [
        "Damaged Product",
        "Wrong Product",
        "Product Not as Described",
        "Quality Issue",
        "Size or Fit Issue",
        "Other",
      ],
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    returnStatus: {
      type: String,
      enum: [
        "Requested",
        "Approved",
        "Rejected",
        "Pickup Scheduled",
        "Received",
        "Inspected",
        "Completed",
      ],
      default: "Requested",
    },

    // ======================================
    // REFUND INFORMATION
    // ======================================

    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundStatus: {
      type: String,
      enum: [
        "Not Applicable",
        "Pending",
        "Processing",
        "Refunded",
        "Failed",
      ],
      default: "Not Applicable",
    },

    // Admin chooses refund destination.
    refundMethod: {
      type: String,
      enum: [
        "Wallet",
        "Original Payment Method",
      ],
      default: null,
    },

    // True only when money was credited to Shopora Wallet.
    walletRefunded: {
      type: Boolean,
      default: false,
    },

    // ======================================
    // REWARD POINT REVERSAL
    // ======================================

    pointsReversed: {
      type: Number,
      default: 0,
      min: 0,
    },

    pointsReversalProcessed: {
      type: Boolean,
      default: false,
    },

    // ======================================
    // ADMIN INFORMATION
    // ======================================

    adminNote: {
      type: String,
      trim: true,
      default: "",
    },

    requestedAt: {
      type: Date,
      default: Date.now,
    },

    approvedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    refundCompletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

// ==========================================
// MAIN ORDER SCHEMA
// ==========================================

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    customer: {
      name: {
        type: String,
        required: true,
        trim: true,
      },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
    },

    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one product.",
      },
    },

    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },

    // ======================================
    // ORDER AMOUNT
    // ======================================

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    shippingCost: {
      type: Number,
      default: 0,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },

    couponCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // ======================================
    // SHOPORA WALLET
    // ======================================

    // Reward points spent on this order.
    redeemedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Rupee discount generated by redeemed points.
    walletDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Actual wallet money used for checkout.
    walletAmountUsed: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ======================================
    // REWARD POINTS
    // ======================================

    // Points awarded after successful delivery and payment.
    earnedPoints: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Eligible merchandise value used for reward calculation.
    rewardEligibleAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Total points reversed across all completed returns.
    rewardPointsReversed: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Prevents duplicate reward-point awarding.
    rewardPointsAwardedAt: {
      type: Date,
      default: null,
    },

   // MEMBERSHIP
    membershipTierAtReward: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipTier",
      default: null,
    },

    membershipTierNameAtReward: {
      type: String,
      default: "",
    },

    membershipRewardMultipiler: {
      type: Number,
      default: 1,
      min: 0,
    },

    // ======================================
    // PAYMENT INFORMATION
    // ======================================

    paymentMethod: {
      type: String,
      enum: ["COD", "Online"],
      default: "COD",
    },

    paymentStatus: {
      type: String,
      enum: [
        "Pending",
        "Paid",
        "Failed",
        "Refunded",
      ],
      default: "Pending",
    },

    // ======================================
    // ORDER STATUS
    // ======================================

    orderStatus: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    // ======================================
    // TRACKING INFORMATION
    // ======================================

    trackingNumber: {
      type: String,
      trim: true,
      default: "",
    },

    courierName: {
      type: String,
      trim: true,
      default: "",
    },

    trackingUrl: {
      type: String,
      trim: true,
      default: "",
    },

    shippedAt: {
      type: Date,
      default: null,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    // ======================================
    // STATUS HISTORY
    // ======================================

    statusHistory: {
      type: [statusHistorySchema],
      default: () => [
        {
          status: "Pending",
          note: "Order placed",
          changedBy: "System",
          changedAt: new Date(),
        },
      ],
    },

    adminNote: {
      type: String,
      trim: true,
      default: "",
    },

    customerNote: {
      type: String,
      trim: true,
      default: "",
    },

    // ======================================
    // RETURN REQUESTS
    // ======================================

    returns: {
      type: [returnRequestSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// ==========================================
// GENERATE ORDER NUMBER
// ==========================================

orderSchema.pre("validate", function () {
  if (!this.orderNumber) {
    const randomPart = Math.floor(
      100000 + Math.random() * 900000,
    );

    this.orderNumber = `SHP-${Date.now()}-${randomPart}`;
  }
});

// ==========================================
// INDEXES
// ==========================================

orderSchema.index({
  orderStatus: 1,
  createdAt: -1,
});

orderSchema.index({
  "customer.email": 1,
  createdAt: -1,
});

orderSchema.index({
  user: 1,
  createdAt: -1,
});

// ==========================================
// EXPORT MODEL
// ==========================================

const Order = mongoose.model("Order", orderSchema);

export default Order;
