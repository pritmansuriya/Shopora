import mongoose from "mongoose";
import Order from "../models/Order.js";
import createNotification from "../utils/createNotification.js";

const RETURN_WINDOW_DAYS = 7;

const RETURN_REASONS = [
  "Damaged Product",
  "Wrong Product",
  "Product Not as Described",
  "Quality Issue",
  "Size or Fit Issue",
  "Other",
];

const RETURN_STATUSES = [
  "Approved",
  "Rejected",
  "Pickup Scheduled",
  "Received",
  "Inspected",
  "Completed",
];

const REFUND_STATUSES = ["Processing", "Refunded", "Failed"];

const getUserId = (req) => req.userId || req.user?._id || req.user?.id || null;

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const makeReturnNumber = () =>
  `RET-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

const notifySafely = async (notification) => {
  try {
    await createNotification(notification);
  } catch (error) {
    console.error("Return notification error:", error);
  }
};

// ==========================================
// 1. CUSTOMER - REQUEST PRODUCT RETURN
// POST /api/returns/:orderId
// ==========================================

export const requestReturn = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { orderId } = req.params;

    const { productId, quantity, reason, description = "" } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in to request a return.",
      });
    }

    if (!isValidId(orderId) || !isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or product ID.",
      });
    }

    const requestedQuantity = Number(quantity);

    if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid return quantity.",
      });
    }

    if (!RETURN_REASONS.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid return reason.",
      });
    }

    if (typeof description !== "string" || description.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Description must be 1000 characters or fewer.",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      user: userId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.orderStatus !== "Delivered" || !order.deliveredAt) {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders can be returned.",
      });
    }

    const deliveryDate = new Date(order.deliveredAt);
    const returnDeadline = new Date(
      deliveryDate.getTime() + RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );

    if (new Date() > returnDeadline) {
      return res.status(400).json({
        success: false,
        message: "The 7-day return period has expired.",
      });
    }

    const orderItem = order.items.find(
      (item) => item.product.toString() === productId,
    );

    if (!orderItem) {
      return res.status(404).json({
        success: false,
        message: "This product does not belong to the order.",
      });
    }

    // Count quantities already requested for this product.
    // Rejected requests do not reserve return quantity.
    const alreadyRequested = order.returns
      .filter(
        (item) =>
          item.product.toString() === productId &&
          item.returnStatus !== "Rejected",
      )
      .reduce((total, item) => total + item.quantity, 0);

    const remainingQuantity = orderItem.quantity - alreadyRequested;

    if (requestedQuantity > remainingQuantity) {
      return res.status(400).json({
        success: false,
        message: `You can return only ${remainingQuantity} more item(s).`,
      });
    }

    // Allocate the order discount proportionally.
    // Shipping charges are not included in the product refund.
    const discountPerItem =
      order.subtotal > 0
        ? (order.discount || 0) /
          order.items.reduce(
            (total, item) => total + item.price * item.quantity,
            0,
          )
        : 0;

    const refundPerItem = Math.max(0, orderItem.price * (1 - discountPerItem));

    const refundAmount =
      Math.round(refundPerItem * requestedQuantity * 100) / 100;

    const returnRequest = {
      returnNumber: makeReturnNumber(),
      product: orderItem.product,
      productName: orderItem.name,
      productImage: orderItem.image || "",
      quantity: requestedQuantity,
      price: orderItem.price,
      reason,
      description: description.trim(),
      returnStatus: "Requested",
      refundAmount,
      refundStatus: "Pending",
      requestedAt: new Date(),
    };

    order.returns.push(returnRequest);

    await order.save();

    const savedReturn = order.returns[order.returns.length - 1];

    await Promise.all([
      notifySafely({
        recipientType: "Admin",
        type: "RETURN_REQUESTED",
        title: "New Return Request",
        message: `A return has been requested for order ${order.orderNumber}.`,
        link: "/admin/returns",
        relatedOrder: order._id,
      }),

      notifySafely({
        recipientType: "User",
        recipient: order.user,
        type: "RETURN_REQUESTED",
        title: "Return Request Submitted",
        message: `Your return request ${savedReturn.returnNumber} has been submitted.`,
        link: "/my-orders",
        relatedOrder: order._id,
      }),
    ]);

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      returnRequest: savedReturn,
    });
  } catch (error) {
    console.error("Request Return Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to submit return request.",
    });
  }
};

// ==========================================
// 2. CUSTOMER - GET MY RETURN REQUESTS
// GET /api/returns/my-returns
// ==========================================

export const getMyReturns = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in.",
      });
    }

    const orders = await Order.find({
      user: userId,
      "returns.0": { $exists: true },
    })
      .select("orderNumber returns createdAt")
      .sort({ createdAt: -1 })
      .lean();

    const returns = orders.flatMap((order) =>
      (order.returns || []).map((item) => ({
        ...item,
        orderId: order._id,
        orderNumber: order.orderNumber,
      })),
    );

    returns.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));

    return res.status(200).json({
      success: true,
      count: returns.length,
      returns,
    });
  } catch (error) {
    console.error("Get My Returns Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your return requests.",
    });
  }
};

// ==========================================
// 3. ADMIN - GET ALL RETURN REQUESTS
// GET /api/returns/admin/all
// ==========================================

export const getAllReturns = async (req, res) => {
  try {
    const {
      status = "",
      refundStatus = "",
      search = "",
      page = 1,
      limit = 10,
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (currentPage - 1) * pageLimit;

    const filter = {
      "returns.0": { $exists: true },
    };

    if (status) {
      filter.returns = {
        $elemMatch: { returnStatus: status },
      };
    }

    if (refundStatus) {
      filter.returns = {
        ...filter.returns,
        $elemMatch: {
          ...(status ? { returnStatus: status } : {}),
          refundStatus,
        },
      };
    }

    if (search.trim()) {
      const regex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      filter.$or = [
        { orderNumber: regex },
        { "customer.name": regex },
        { "customer.email": regex },
        { "returns.returnNumber": regex },
        { "returns.productName": regex },
      ];
    }

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Order.countDocuments(filter),
    ]);

    const returns = orders.flatMap((order) =>
      (order.returns || [])
        .filter((item) => {
          if (status && item.returnStatus !== status) return false;
          if (refundStatus && item.refundStatus !== refundStatus) return false;
          return true;
        })
        .map((item) => ({
          ...item,
          orderId: order._id,
          orderNumber: order.orderNumber,
          customer: order.customer,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
        })),
    );

    return res.status(200).json({
      success: true,
      returns,
      pagination: {
        currentPage,
        totalPages: Math.ceil(totalOrders / pageLimit),
        totalOrders,
        limit: pageLimit,
      },
    });
  } catch (error) {
    console.error("Get All Returns Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch return requests.",
    });
  }
};

// ==========================================
// 4. ADMIN - APPROVE OR REJECT RETURN
// PATCH /api/returns/admin/:orderId/:returnId
// ==========================================

export const reviewReturn = async (req, res) => {
  try {
    const { orderId, returnId } = req.params;
    const { action, adminNote = "" } = req.body;

    if (!isValidId(orderId) || !isValidId(returnId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or return ID.",
      });
    }

    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Action must be approve or reject.",
      });
    }

    if (typeof adminNote !== "string" || adminNote.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be 1000 characters or fewer.",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const returnRequest = order.returns.id(returnId);

    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: "Return request not found.",
      });
    }

    if (returnRequest.returnStatus !== "Requested") {
      return res.status(400).json({
        success: false,
        message: "This return request has already been reviewed.",
      });
    }

    returnRequest.adminNote = adminNote.trim();

    if (action === "approve") {
      returnRequest.returnStatus = "Approved";
      returnRequest.refundStatus = "Pending";
      returnRequest.approvedAt = new Date();
    } else {
      returnRequest.returnStatus = "Rejected";
      returnRequest.refundStatus = "Not Applicable";
      returnRequest.refundAmount = 0;
    }

    await order.save();

    await notifySafely({
      recipientType: "User",
      recipient: order.user,
      type: action === "approve" ? "RETURN_APPROVED" : "RETURN_REJECTED",
      title:
        action === "approve"
          ? "Return Request Approved"
          : "Return Request Rejected",
      message: `Your return request ${returnRequest.returnNumber} has been ${action}d.`,
      link: "/my-orders",
      relatedOrder: order._id,
    });

    return res.status(200).json({
      success: true,
      message: `Return request ${action}d successfully.`,
      returnRequest,
    });
  } catch (error) {
    console.error("Review Return Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review return request.",
    });
  }
};

// ==========================================
// 5. ADMIN - UPDATE RETURN STATUS
// PATCH /api/returns/admin/:orderId/:returnId/status
// ==========================================

export const updateReturnStatus = async (req, res) => {
  try {
    const { orderId, returnId } = req.params;
    const { returnStatus, adminNote = "" } = req.body;

    if (!isValidId(orderId) || !isValidId(returnId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or return ID.",
      });
    }

    if (!RETURN_STATUSES.includes(returnStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid return status.",
      });
    }

    if (typeof adminNote !== "string" || adminNote.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be 1000 characters or fewer.",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const returnRequest = order.returns.id(returnId);

    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: "Return request not found.",
      });
    }

    const transitions = {
      Approved: ["Pickup Scheduled"],
      "Pickup Scheduled": ["Received"],
      Received: ["Inspected"],
      Inspected: ["Completed"],
    };

    if (!transitions[returnRequest.returnStatus]?.includes(returnStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change return from ${returnRequest.returnStatus} to ${returnStatus}.`,
      });
    }

    if (
      returnStatus === "Completed" &&
      returnRequest.refundStatus !== "Refunded"
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete the refund before completing the return.",
      });
    }

    returnRequest.returnStatus = returnStatus;

    if (adminNote.trim()) {
      returnRequest.adminNote = adminNote.trim();
    }

    if (returnStatus === "Completed") {
      returnRequest.completedAt = new Date();
    }

    await order.save();

    await notifySafely({
      recipientType: "User",
      recipient: order.user,
      type: "RETURN_STATUS_UPDATED",
      title: "Return Status Updated",
      message: `Your return ${returnRequest.returnNumber} is now ${returnStatus}.`,
      link: "/my-orders",
      relatedOrder: order._id,
    });

    return res.status(200).json({
      success: true,
      message: "Return status updated successfully.",
      returnRequest,
    });
  } catch (error) {
    console.error("Update Return Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update return status.",
    });
  }
};

// ==========================================
// 6. ADMIN - UPDATE REFUND STATUS
// PATCH /api/returns/admin/:orderId/:returnId/refund
// ==========================================

export const updateRefundStatus = async (req, res) => {
  try {
    const { orderId, returnId } = req.params;
    const { refundStatus, adminNote = "" } = req.body;

    if (!isValidId(orderId) || !isValidId(returnId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order or return ID.",
      });
    }

    if (!REFUND_STATUSES.includes(refundStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund status.",
      });
    }

    if (typeof adminNote !== "string" || adminNote.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Admin note must be 1000 characters or fewer.",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const returnRequest = order.returns.id(returnId);

    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: "Return request not found.",
      });
    }

    if (!["Received", "Inspected"].includes(returnRequest.returnStatus)) {
      return res.status(400).json({
        success: false,
        message:
          "The returned product must be received and inspected before refund processing.",
      });
    }

    if (
      returnRequest.refundStatus === "Refunded" ||
      returnRequest.refundStatus === "Failed"
    ) {
      return res.status(400).json({
        success: false,
        message: "This refund has already been finalized.",
      });
    }

    if (
      refundStatus === "Refunded" &&
      returnRequest.refundStatus !== "Processing"
    ) {
      return res.status(400).json({
        success: false,
        message: "Set the refund to Processing before marking it Refunded.",
      });
    }

    if (
      refundStatus === "Failed" &&
      returnRequest.refundStatus !== "Processing"
    ) {
      return res.status(400).json({
        success: false,
        message: "Only a processing refund can be marked Failed.",
      });
    }

    returnRequest.refundStatus = refundStatus;

    if (adminNote.trim()) {
      returnRequest.adminNote = adminNote.trim();
    }

    if (refundStatus === "Refunded") {
      returnRequest.refundCompletedAt = new Date();
    }

    await order.save();

    if (refundStatus === "Refunded") {
      await notifySafely({
        recipientType: "User",
        recipient: order.user,
        type: "REFUND_COMPLETED",
        title: "Refund Completed",
        message: `Your refund of ₹${returnRequest.refundAmount} for ${returnRequest.returnNumber} has been marked completed.`,
        link: "/my-orders",
        relatedOrder: order._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Refund marked as ${refundStatus}.`,
      returnRequest,
    });
  } catch (error) {
    console.error("Update Refund Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update refund status.",
    });
  }
};
