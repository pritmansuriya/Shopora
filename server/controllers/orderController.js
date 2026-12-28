import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Coupon from "../models/Coupon.js";
import {
  awardOrderRewardPoints,
  debitWalletForOrder,
  redeemOrderRewardPoints,
} from "../services/walletService.js";
import createNotification from "../utils/createNotification.js";
import sendOrderConfirmationEmail, {
  sendOrderDeliveredEmail,
} from "../utils/sendOrderConfirmationEmail.js";
import { recalculateUserMembership } from "../services/membershipService.js";
// Allowed order statuses
const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

// Allowed status transitions
const STATUS_TRANSITIONS = {
  Pending: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
  Confirmed: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
  Processing: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
  Shipped: ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
  Delivered: ["Pending", "Confirmed", "Shipped", "Delivered"],
  Cancelled: [],
};

// Get logged-in customer ID
const getUserId = (req) => {
  return req.userId || req.user?._id || req.user?.id || null;
};

// Validate MongoDB ObjectId
const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

// Escape search text before using it in a regex
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Get product image URL
const getProductImage = (product) => {
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images[0].url || "";
  }

  return "";
};

const sendOrderPlacementNotifications = async (order) => {
  try {
    await Promise.all([
      createNotification({
        recipientType: "User",
        recipient: order.user,
        type: "ORDER_PLACED",
        title: "Order Placed Successfully!",
        message: `Your order ${order.orderNumber} has been placed successfully.`,
        link: "/my-orders",
        relatedOrder: order._id,
      }),
      createNotification({
        recipientType: "Admin",
        type: "NEW_ORDER",
        title: "New Order Received!",
        message: `A new order ${order.orderNumber} has been placed.`,
        link: "/admin/orders",
        relatedOrder: order._id,
      }),
    ]);
  } catch (notificationError) {
    console.error("Order Notification Error:", notificationError.message);
  }

  try {
    await sendOrderConfirmationEmail(order);
    console.log(`Order confirmation email sent to ${order.customer.email}`);
  } catch (emailError) {
    console.error("Order Confirmation Email Error:", emailError.message);
  }
};

// Restore stock when an order is cancelled
const restoreOrderStock = async (order, session) => {
  for (const item of order.items) {
    await Product.updateOne(
      { _id: item.product },
      { $inc: { stock: item.quantity } },
      { session },
    );
  }
};

// ==========================================
// 1. CREATE ORDER - CUSTOMER
// POST /api/orders
// ==========================================

export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const {
      customer,
      items,
      shippingAddress,
      paymentMethod,
      customerNote,
      couponCode,
      useWalletBalance,
      redeemPoints = 0,
    } = req.body;

    if (
      !customer?.name?.trim() ||
      !customer?.email?.trim() ||
      !customer?.phone?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide complete customer details.",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    if (items.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Too many different products in one order.",
      });
    }

    const requiredAddressFields = [
      "fullName",
      "phone",
      "addressLine1",
      "city",
      "state",
      "postalCode",
    ];

    const missingAddress = requiredAddressFields.some(
      (field) => !shippingAddress?.[field]?.toString().trim(),
    );

    if (missingAddress) {
      return res.status(400).json({
        success: false,
        message: "Please provide a complete shipping address.",
      });
    }

    const selectedPaymentMethod = paymentMethod || "COD";

    if (!["COD", "Online"].includes(selectedPaymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }

    const userId = getUserId(req);

    if (!userId || !isValidId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Please log in to place an order.",
      });
    }

    const registeredUser = await User.findById(userId).select("email").lean();

    if (!registeredUser?.email) {
      return res.status(400).json({
        success: false,
        message: "Registereed email address not found.",
      });
    }

    const registeredEmail = registeredUser.email.trim().toLowerCase();

    // Combine duplicate product IDs
    const productQuantities = new Map();

    for (const item of items) {
      const productId = item.product || item.productId;
      const quantity = Number(item.quantity);

      if (!isValidId(productId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
        return res.status(400).json({
          success: false,
          message: "Invalid product quantity.",
        });
      }

      const id = productId.toString();

      productQuantities.set(id, (productQuantities.get(id) || 0) + quantity);

      if (productQuantities.get(id) > 100) {
        return res.status(400).json({
          success: false,
          message: "Maximum quantity per product is 100.",
        });
      }
    }

    let createdOrder;

    // ORDER TRANSACTION
    await session.withTransaction(async () => {
      const orderItems = [];
      let subtotal = 0;

      for (const [productId, quantity] of productQuantities) {
        const product = await Product.findOne({
          _id: productId,
          status: "active",
        }).session(session);

        if (!product) {
          throw new Error(`Product ${productId} is unavailable.`);
        }

        if (product.stock < quantity) {
          throw new Error(
            `Insufficient stock for ${product.name}. Available: ${product.stock}`,
          );
        }

        const price = Number(product.price);

        if (!Number.isFinite(price) || price < 0) {
          throw new Error(`Invalid price for ${product.name}.`);
        }

        subtotal += price * quantity;

        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            status: "active",
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          {
            returnDocument: "after",
            session,
          },
        );

        if (!updatedProduct) {
          throw new Error(
            `Stock changed for ${product.name}. Please try again.`,
          );
        }

        orderItems.push({
          product: product._id,
          name: product.name,
          image: getProductImage(product),
          price,
          quantity,
          sku: product.sku || "",
        });
      }

      const shippingCost = subtotal >= 999 ? 0 : 50;

      let discount = 0;
      let appliedCoupon = null;
      let appliedCouponCode = "";

      // Coupon validation
      if (couponCode?.trim()) {
        const normalizedCode = couponCode.trim().toUpperCase();

        const coupon = await Coupon.findOne({
          code: normalizedCode,
        }).session(session);

        if (!coupon) {
          throw new Error("Invalid coupon code.");
        }

        if (!coupon.isActive) {
          throw new Error("This coupon is inactive.");
        }

        if (new Date(coupon.expiryDate) <= new Date()) {
          throw new Error("This coupon has expired.");
        }

        if (
          coupon.usageLimit !== null &&
          coupon.usedCount >= coupon.usageLimit
        ) {
          throw new Error("This coupon usage limit has been reached.");
        }

        if (subtotal < coupon.minimumOrderAmount) {
          throw new Error(
            `Minimum order amount for this coupon is ₹${coupon.minimumOrderAmount}.`,
          );
        }

        if (coupon.discountType === "percentage") {
          discount = (subtotal * coupon.discountValue) / 100;
        } else {
          discount = coupon.discountValue;
        }

        if (coupon.maximumDiscount !== null) {
          discount = Math.min(discount, coupon.maximumDiscount);
        }

        discount = Math.min(discount, subtotal);
        discount = Math.round(discount * 100) / 100;

        const updatedCoupon = await Coupon.findOneAndUpdate(
          {
            _id: coupon._id,
            isActive: true,
            expiryDate: { $gt: new Date() },
            $expr: {
              $or: [
                { $eq: ["$usageLimit", null] },
                { $lt: ["$usedCount", "$usageLimit"] },
              ],
            },
          },
          {
            $inc: { usedCount: 1 },
          },
          {
            returnDocument: "after",
            session,
          },
        );

        if (!updatedCoupon) {
          throw new Error("This coupon is no longer available.");
        }

        appliedCoupon = coupon._id;
        appliedCouponCode = coupon.code;
      }

      const totalAmount = Math.max(
        0,
        Math.round((subtotal + shippingCost - discount) * 100) / 100,
      );

      const order = new Order({
        user: userId,

        customer: {
          name: customer.name.trim(),
          email: registeredEmail,
          phone: customer.phone.trim(),
        },

        items: orderItems,

        shippingAddress: {
          fullName: shippingAddress.fullName.trim(),
          phone: shippingAddress.phone.trim(),
          email: shippingAddress.email?.trim() || "",
          addressLine1: shippingAddress.addressLine1.trim(),
          addressLine2: shippingAddress.addressLine2?.trim() || "",
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          postalCode: shippingAddress.postalCode.trim(),
          country: shippingAddress.country?.trim() || "India",
        },

        subtotal,
        shippingCost,
        discount,
        coupon: appliedCoupon,
        couponCode: appliedCouponCode,
        totalAmount,

        paymentMethod: selectedPaymentMethod,
        paymentStatus: "Pending",
        orderStatus: "Pending",

        customerNote: customerNote?.trim() || "",
      });

      await order.save({ session });

    //  REDEEM REWARD POINTS

    const requestedPoints = Number(redeemPoints || 0);

    if (
      !Number.isSafeInteger(requestedPoints) ||
      requestedPoints < 0
    ) {
      throw new Error("Invalid reward points requested.");
    }

    const rewardResult = await redeemOrderRewardPoints({
      userId,
      requestedPoints,
      eligibleAmount: Math.max(
        0,
        Number(order.subtotal || 0) -
          Number(order.discount || 0)
      ),
      order,
      session,
    });

    order.redeemedPoints = rewardResult.redeemedPoints;
    order.walletDiscount = rewardResult.walletDiscount;

    // Amount after coupon and reward-points discount.
    const amountAfterRewards = Math.max(
      0,
      Number(totalAmount) - rewardResult.walletDiscount
    );

    // APPLY CASH WALLET BALANCE
    if (useWalletBalance === true) {
      order.walletAmountUsed = await debitWalletForOrder({
        userId,
        order,
        amountDue: amountAfterRewards,
        session,
      });
    }
    else {
      order.walletAmountUsed = 0;
    }

    // FINAL PAYABLE AMOUNT

    order.totalAmount = Math.max(
      0,
      Math.round(
        (amountAfterRewards - order.walletAmountUsed) * 100
      ) / 100
    );
      await order.save({ session });

      createdOrder = order;
    });

    // These are best-effort side effects; they must not delay checkout success.
    void sendOrderPlacementNotifications(createdOrder);

    // =====================================
    // SUCCESS RESPONSE
    // =====================================

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order: createdOrder,
    });
  } catch (error) {
    console.error("Create Order Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create order.",
    });
  } finally {
    await session.endSession();
  }
};

// ==========================================
// 2. GET ALL ORDERS - ADMIN
// GET /api/orders
// ==========================================

export const getAllOrders = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      paymentStatus = "",
      paymentMethod = "",
      page = 1,
      limit = 10,
      startDate,
      endDate,
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (currentPage - 1) * pageLimit;

    const filter = {};

    // Filter by order status
    if (status && status !== "All") {
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status.",
        });
      }

      filter.orderStatus = status;
    }

    // Filter by payment status
    if (paymentStatus) {
      filter.paymentStatus = paymentStatus;
    }

    // Filter by payment method
    if (paymentMethod) {
      filter.paymentMethod = paymentMethod;
    }

    // Search order number, name, email or phone
    if (search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");

      filter.$or = [
        { orderNumber: searchRegex },
        { "customer.name": searchRegex },
        { "customer.email": searchRegex },
        { "customer.phone": searchRegex },
      ];
    }

    // Date filters
    if (startDate || endDate) {
      filter.createdAt = {};

      if (startDate) {
        const start = new Date(startDate);

        if (Number.isNaN(start.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date.",
          });
        }

        filter.createdAt.$gte = start;
      }

      if (endDate) {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        currentPage,
        totalPages: Math.ceil(totalOrders / pageLimit),
        totalOrders,
        limit: pageLimit,
      },
    });
  } catch (error) {
    console.error("Get All Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
    });
  }
};

// ==========================================
// 3. GET SINGLE ORDER - ADMIN
// GET /api/orders/:id
// ==========================================

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findById(id).populate(
      "items.product",
      "name price sku images",
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details.",
    });
  }
};

// ==========================================
// 4. GET CUSTOMER ORDERS
// GET /api/orders/my-orders
// ==========================================

export const getMyOrders = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to view your orders.",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { user: userId };

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),

      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit,
      },
    });
  } catch (error) {
    console.error("Get My Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your orders.",
    });
  }
};

// ==========================================
// 5. GET CUSTOMER SINGLE ORDER
// GET /api/orders/my-orders/:id
// ==========================================

export const getMyOrderById = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in.",
      });
    }

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      _id: id,
      user: userId,
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get Customer Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order details.",
    });
  }
};

// ==========================================
// 6. ORDER STATISTICS - ADMIN
// GET /api/orders/stats
// ==========================================

export const getOrderStats = async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $facet: {
          totalOrders: [{ $count: "count" }],

          pendingOrders: [
            { $match: { orderStatus: "Pending" } },
            { $count: "count" },
          ],

          processingOrders: [
            {
              $match: {
                orderStatus: {
                  $in: ["Confirmed", "Processing", "Shipped"],
                },
              },
            },
            { $count: "count" },
          ],

          deliveredOrders: [
            { $match: { orderStatus: "Delivered" } },
            { $count: "count" },
          ],

          cancelledOrders: [
            { $match: { orderStatus: "Cancelled" } },
            { $count: "count" },
          ],

          totalRevenue: [
            {
              $match: {
                orderStatus: "Delivered",
                paymentStatus: "Paid",
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: "$totalAmount" },
              },
            },
          ],
        },
      },
    ]);

    const result = stats[0];

    return res.status(200).json({
      success: true,
      stats: {
        totalOrders: result.totalOrders[0]?.count || 0,
        pendingOrders: result.pendingOrders[0]?.count || 0,
        processingOrders: result.processingOrders[0]?.count || 0,
        deliveredOrders: result.deliveredOrders[0]?.count || 0,
        cancelledOrders: result.cancelledOrders[0]?.count || 0,
        totalRevenue: result.totalRevenue[0]?.total || 0,
      },
    });
  } catch (error) {
    console.error("Order Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order statistics.",
    });
  }
};

// ==========================================
// 7. UPDATE ORDER STATUS - ADMIN
// PATCH /api/orders/:id/status
// ==========================================


export const updateOrderStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { orderStatus, note = "" } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    let updatedOrder;
    let isNewDelivery = false;

    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      const previousStatus = order.orderStatus;

      isNewDelivery =
        orderStatus === "Delivered" &&
        previousStatus !== "Delivered";

      const allowedNextStatuses =
        STATUS_TRANSITIONS[previousStatus];

      if (!allowedNextStatuses?.includes(orderStatus)) {
        throw new Error(
          `Cannot change order from ${previousStatus} to ${orderStatus}.`,
        );
      }

      if (orderStatus === "Cancelled") {
        throw new Error(
          "Use the cancel order endpoint to cancel this order.",
        );
      }

      order.orderStatus = orderStatus;

      order.statusHistory.push({
        status: orderStatus,
        note: note.trim() || `Order ${orderStatus.toLowerCase()}.`,
        changedBy: "Admin",
        changedAt: new Date(),
      });

      if (orderStatus === "Shipped") {
        order.shippedAt = new Date();
      }

      if (orderStatus === "Delivered") {
        order.deliveredAt = order.deliveredAt || new Date();

        if (order.paymentMethod === "COD") {
          order.paymentStatus = "Paid";
        }
      }

      // VIP MEMBERSHIP + REWARD POINTS
      if (
        order.orderStatus === "Delivered" &&
        order.paymentStatus === "paid"
      ) {
        // Save delivery status inside the transaction first.
        await order.save({ session });

        // Recalculate customer's lifetime spending and tier
        await recalculateUserMembership({
          userId: order.user,
          session,
          reason: "Order delivered successfully",
        });

        // Award reward points only once.
        if (!order.rewardPointsAwardedAt) {
          await awardOrderRewardPoints({
            order,
            session,
          });
        }
      }
      await order.save({ session });

      updatedOrder = order;
    });

    const order = updatedOrder;

    if (orderStatus === "Confirmed") {
      await createNotification({
        recipientType: "User",
        recipient: order.user,
        type: "ORDER_CONFIRMED",
        title: "Your Order Has Been Confirmed!",
        message: `Your order ${order.orderNumber} has been confirmed and is being prepared.`,
        link: "/my-orders",
        relatedOrder: order._id,
      });
    }

    if (orderStatus === "Shipped") {
      await createNotification({
        recipientType: "User",
        recipient: order.user,
        type: "ORDER_SHIPPED",
        title: "Your Order Has Been Shipped!",
        message: `Your order ${order.orderNumber} has been shipped and is on its way to you.`,
        link: "/my-orders",
        relatedOrder: order._id,
      });
    }

    if (orderStatus === "Delivered") {
      try {
        await createNotification({
          recipientType: "User",
          recipient: order.user,
          type: "ORDER_DELIVERED",
          title: "Your Order Has Been Delivered!",
          message: `Your order ${order.orderNumber} has been successfully delivered. Thank you for shopping with Shopora!`,
          link: "/my-orders",
          relatedOrder: order._id,
        });
      } catch (notificationError) {
        console.error(
          "Order Delivered Notification Error:",
          notificationError,
        );
      }

      if (isNewDelivery) {
        try {
          await sendOrderDeliveredEmail(order);
        } catch (emailError) {
          console.error(
            "Order Delivered Email Error:",
            emailError,
          );
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Order marked as ${orderStatus}.`,
      order,
    });
  } catch (error) {
    console.error("Update Order Status Error:", error);

    return res.status(
      error.message === "Order not found." ? 404 : 400,
    ).json({
      success: false,
      message: error.message || "Failed to update order status.",
    });
  } finally {
    await session.endSession();
  }
};


// ==========================================
// 8. CANCEL ORDER
// PATCH /api/orders/:id/cancel
// ==========================================

export const cancelOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;
    const { reason = "" } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const userId = getUserId(req);

    const isAdmin = Boolean(req.admin || req.isAdmin);

    if (!userId && !isAdmin) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    let cancelledOrder;

    await session.withTransaction(async () => {
      const filter = { _id: id };

      // Customers can only cancel their own orders
      if (!isAdmin) {
        filter.user = userId;
      }

      const order = await Order.findOne(filter).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      if (!STATUS_TRANSITIONS[order.orderStatus]?.includes("Cancelled")) {
        throw new Error(
          `This order cannot be cancelled because it is ${order.orderStatus}.`,
        );
      }

      // Restore stock for all ordered items
      await restoreOrderStock(order, session);

      order.orderStatus = "Cancelled";
      order.cancelledAt = new Date();

      order.statusHistory.push({
        status: "Cancelled",
        note: reason.trim() || "Order cancelled.",
        changedBy: isAdmin ? "Admin" : "Customer",
        changedAt: new Date(),
      });

      await order.save({ session });

      cancelledOrder = order;
    });

    if (isAdmin && cancelledOrder.user) {
      await createNotification({
        recipientType: "User",
        recipient: cancelledOrder.user,
        type: "ORDER_CANCELLED",
        title: "Your Order Has Been Cancelled",
        message: `Your order ${cancelledOrder.orderNumber} has been cancelled by the store.`,
        link: "/my-orders",
        relatedOrder: cancelledOrder._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    console.error("Cancel Order Error:", error);

    const statusCode = error.message === "Order not found." ? 404 : 400;

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to cancel order.",
    });
  } finally {
    await session.endSession();
  }
};

// 9. Dashboard Analytics

export const getDashboardAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);

    const [
      totalOrders,
      totalProducts,
      totalCustomers,
      revenueResult,
      recentOrders,
      salesResult,
      topProductResult,
    ] = await Promise.all([
      Order.countDocuments(),

      Product.countDocuments(),

      User.countDocuments({ role: "user" }),

      Order.aggregate([
        {
          $match: {
            orderStatus: "Delivered",
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.find().sort({ createdAt: -1 }).limit(5).lean(),

      Order.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            orderStatus: "Delivered",
            paymentStatus: "Paid",
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            sales: { $sum: "$totalAmount" },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.aggregate([
        {
          $match: {
            orderStatus: { $ne: "Cancelled" },
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.name",
            sold: { $sum: "$items.quantity" },
            revenue: {
              $sum: {
                $multiply: ["$items.price", "$items.quantity"],
              },
            },
            averagePrice: { $avg: "$items.price" },
          },
        },
        { $sort: { sold: -1 } },
        { $limit: 4 },
      ]),
    ]);

    const dateParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);

    const dateValues = {};

    dateParts.forEach((part) => {
      if (part.type !== "literal") {
        dateValues[part.type] = Number(part.value);
      }
    });

    const todayUTC = Date.UTC(
      dateValues.year,
      dateValues.month - 1,
      dateValues.day,
    );

    const salesMap = new Map(salesResult.map((item) => [item._id, item.sales]));

    const salesData = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(todayUTC - (6 - index) * 24 * 60 * 60 * 1000);

      const dateKey = date.toISOString().slice(0, 10);

      return {
        day: date.toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: "UTC",
        }),
        sales: salesMap.get(dateKey) || 0,
      };
    });

    const formattedOrders = recentOrders.map((order) => ({
      _id: order._id,
      id: order.orderNumber || `#${order._id.toString().slice(-8)}`,
      customer: order.customer?.name || "Unknown Customer",
      email: order.customer?.email || "",
      product:
        order.items?.length > 1
          ? `${order.items[0].name} + ${order.items.length - 1} more`
          : order.items?.[0]?.name || "No Product",
      amount: order.totalAmount || 0,
      status: order.orderStatus || "Pending",
      createdAt: order.createdAt,
    }));

    const productColors = [
      "bg-violet-500",
      "bg-blue-50",
      "bg-pink-500",
      "bg-amber-500",
    ];

    const maxSold = Math.max(
      1,
      ...topProductResult.map((product) => product.sold),
    );

    const formattedToProducts = topProductResult.map((product, index) => ({
      name: product._id,
      category: "Shopora Product",
      price: Math.round(product.averagePrice || 0),
      sold: product.sold,
      revenue: product.revenue,
      percentage: Math.round((product.sold / maxSold) * 100),
      color: productColors[index % productColors.length],
    }));

    const activities = recentOrders.slice(0, 4).map((order) => {
      const status = order.orderStatus || "Pending";

      return {
        title:
          status === "Delivered"
            ? "Order delivered"
            : status === "Cancelled"
              ? "Order cancelled"
              : "New order received ",
        description: `${order.orderNumber || "Order"} - ${order.customer?.name || "Customer"}`,
        time: order.createdAt,
        status,
      };
    });

    return res.status(200).json({
      success: true,
      stats: {
        totalRevenue: revenueResult[0]?.total || 0,
        totalOrders,
        totalProducts,
        totalCustomers,
      },
      salesData,
      recentOrders: formattedOrders,
      topProducts: formattedToProducts,
      activities,
    });
  } catch (error) {
    console.error("Dashboard Analytics Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard analytics.",
    });
  }
};

// 10. UPDATE TRACKING DETAILS

export const updateTrackingDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const { trackingNumber, courierName, trackingUrl } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (
      !trackingNumber?.trim() ||
      !courierName?.trim() ||
      !trackingUrl?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Tracking number, courier name and tracking URL are requried.",
      });
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(trackingUrl.trim());
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid tracking URL.",
      });
    }

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({
        success: false,
        message: "Tracking URL must use HTTP or HTTPS.",
      });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (["Cancelled", "Delivered"].includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Tracking details cannot be changed for a ${order.orderStatus.toLowerCase()} order.`,
      });
    }

    order.trackingNumber = trackingNumber.trim();
    order.courierName = courierName.trim();
    order.trackingUrl = parsedUrl.toString();

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Tracking details updated successfully.",
      order,
    });
  } catch (error) {
    console.error("Update Tracking Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update tracking details.",
    });
  }
};
