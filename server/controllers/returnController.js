
import mongoose from "mongoose";
import Order from "../models/Order.js";

import {
  creditWalletRefund,
  reverseOrderRewardPoints,
} from "../services/walletService.js";

import createNotification from "../utils/createNotification.js";

// ==========================================
// CONSTANTS
// ==========================================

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

const REFUND_STATUSES = [
  "Processing",
  "Refunded",
  "Failed",
];

const REFUND_METHODS = [
  "Wallet",
  "Original Payment Method",
];

// ==========================================
// COMMON HELPERS
// ==========================================

const getUserId = (req) =>
  req.userId || req.user?._id || req.user?.id || null;

const getAdminId = (req) =>
  req.admin?._id || req.admin?.id || req.adminId || null;

const isValidId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const makeReturnNumber = () => {
  const randomPart = Math.floor(
    100000 + Math.random() * 900000
  );

  return `RET-${Date.now()}-${randomPart}`;
};

const roundMoney = (amount) =>
  Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

const notifySafely = async (notificationData) => {
  try {
    await createNotification(notificationData);
  } catch (error) {
    console.error("Return notification error:", error.message);
  }
};

const getReturnRequest = (order, returnId) => {
  if (!order || !returnId) return null;

  return order.returns.id(returnId) || null;
};

const getReturnResponse = (order, returnRequest) => ({
  orderId: order._id,
  orderNumber: order.orderNumber,
  customer: order.customer,
  return: returnRequest,
});

// ==========================================
// CALCULATE REFUND AMOUNT
// ==========================================

/*
  Shipping is not refunded.

  Coupon discount and wallet discount are allocated
  proportionally across the merchandise items.

  This ensures the refund amount is consistent with
  the reward-eligible merchandise amount.
*/

const calculateReturnRefund = (order, item, quantity) => {
  const subtotal = Number(order.subtotal || 0);

  if (subtotal <= 0) {
    throw new Error("Invalid order subtotal.");
  }

  const totalDiscount = Math.min(
    subtotal,
    Math.max(
      0,
      Number(order.discount || 0) +
        Number(order.walletDiscount || 0)
    )
  );

  const eligibleMerchandiseAmount = Math.max(
    0,
    subtotal - totalDiscount
  );

  const itemGrossAmount =
    Number(item.price || 0) * Number(quantity);

  const refundRatio =
    eligibleMerchandiseAmount / subtotal;

  return roundMoney(itemGrossAmount * refundRatio);
};

// ==========================================
// 1. CUSTOMER REQUEST RETURN
// POST /api/returns/:orderId
// ==========================================

export const requestReturn = async (req, res) => {
  const userId = getUserId(req);
  const { orderId } = req.params;

  const {
    productId,
    quantity,
    reason,
    description = "",
  } = req.body;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Customer authentication required.",
    });
  }

  if (!isValidId(orderId) || !isValidId(productId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order or product ID.",
    });
  }

  const requestedQuantity = Number(quantity);

  if (
    !Number.isInteger(requestedQuantity) ||
    requestedQuantity < 1
  ) {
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

  if (
    typeof description !== "string" ||
    description.length > 1000
  ) {
    return res.status(400).json({
      success: false,
      message: "Description must not exceed 1000 characters.",
    });
  }

  const session = await mongoose.startSession();

  let savedOrder;
  let savedReturn;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        user: userId,
      }).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      if (
        order.orderStatus !== "Delivered" ||
        !order.deliveredAt
      ) {
        throw new Error(
          "Only delivered orders can be returned."
        );
      }

      const returnDeadline =
        new Date(order.deliveredAt).getTime() +
        RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;

      if (Date.now() > returnDeadline) {
        throw new Error(
          `Returns are allowed only within ${RETURN_WINDOW_DAYS} days of delivery.`
        );
      }

      const item = order.items.find(
        (orderItem) =>
          String(orderItem.product) === String(productId)
      );

      if (!item) {
        throw new Error(
          "This product does not belong to the order."
        );
      }

      const alreadyRequestedQuantity = (
        order.returns || []
      ).reduce((total, returnItem) => {
        if (
          String(returnItem.product) !== String(productId) ||
          returnItem.returnStatus === "Rejected"
        ) {
          return total;
        }

        return total + Number(returnItem.quantity || 0);
      }, 0);

      const remainingQuantity =
        Number(item.quantity) - alreadyRequestedQuantity;

      if (requestedQuantity > remainingQuantity) {
        throw new Error(
          `Only ${remainingQuantity} item(s) are available for return.`
        );
      }

      const refundAmount = calculateReturnRefund(
        order,
        item,
        requestedQuantity
      );

      const newReturn = {
        returnNumber: makeReturnNumber(),
        product: item.product,
        productName: item.name,
        productImage: item.image || "",
        quantity: requestedQuantity,
        price: item.price,
        reason,
        description: description.trim(),
        returnStatus: "Requested",
        refundAmount,
        refundStatus: "Pending",
        refundMethod: null,
        walletRefunded: false,
        pointsReversed: 0,
        pointsReversalProcessed: false,
        requestedAt: new Date(),
      };

      order.returns.push(newReturn);

      await order.save({ session });

      savedOrder = order;
      savedReturn = order.returns[
        order.returns.length - 1
      ];
    });

    await notifySafely({
      recipientType: "admin",
      type: "RETURN_REQUESTED",
      title: "New Return Request",
      message: `A customer requested a return for order ${savedOrder.orderNumber}.`,
      link: "/admin/returns",
      relatedOrder: savedOrder._id,
      relatedProduct: savedReturn.product,
    });

    await notifySafely({
      recipientType: "user",
      recipient: userId,
      type: "RETURN_REQUESTED",
      title: "Return Request Submitted",
      message: `Your return request ${savedReturn.returnNumber} has been submitted.`,
      link: "/my-orders",
      relatedOrder: savedOrder._id,
      relatedProduct: savedReturn.product,
    });

    return res.status(201).json({
      success: true,
      message: "Return request submitted successfully.",
      data: getReturnResponse(savedOrder, savedReturn),
    });
  } catch (error) {
    console.error("Request Return Error:", error);

    const clientErrors = [
      "Order not found.",
      "Only delivered orders can be returned.",
      `Returns are allowed only within ${RETURN_WINDOW_DAYS} days of delivery.`,
      "This product does not belong to the order.",
      "Invalid order subtotal.",
    ];

    const isClientError =
      clientErrors.includes(error.message) ||
      error.message.startsWith("Only ") ||
      error.message.startsWith("Returns are allowed");

    return res.status(isClientError ? 400 : 500).json({
      success: false,
      message: error.message || "Unable to submit return request.",
    });
  } finally {
    await session.endSession();
  }
};

// ==========================================
// 2. CUSTOMER GET MY RETURNS
// GET /api/returns/my-returns
// ==========================================

export const getMyReturns = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Customer authentication required.",
      });
    }

    const orders = await Order.find({
      user: userId,
      "returns.0": { $exists: true },
    })
      .sort({ createdAt: -1 })
      .select(
        "orderNumber customer items orderStatus paymentStatus returns createdAt"
      )
      .lean();

    const returns = [];

    for (const order of orders) {
      for (const returnRequest of order.returns || []) {
        returns.push({
          ...returnRequest,
          orderId: order._id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          customer: order.customer,
        });
      }
    }

    returns.sort(
      (a, b) =>
        new Date(b.requestedAt || b.createdAt) -
        new Date(a.requestedAt || a.createdAt)
    );

    return res.status(200).json({
      success: true,
      count: returns.length,
      data: returns,
    });
  } catch (error) {
    console.error("Get My Returns Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch your returns.",
    });
  }
};

// ==========================================
// 3. ADMIN GET ALL RETURNS
// GET /api/returns/admin/all
// ==========================================

export const getAllReturns = async (req, res) => {
  try {
    const {
      status,
      refundStatus,
      search = "",
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(
      100,
      Math.max(1, Number(limit) || 10)
    );

    const orders = await Order.find({
      "returns.0": { $exists: true },
    })
      .sort({ createdAt: -1 })
      .select(
        "orderNumber customer items orderStatus paymentStatus returns createdAt"
      )
      .lean();

    let returns = [];

    for (const order of orders) {
      for (const returnRequest of order.returns || []) {
        returns.push({
          ...returnRequest,
          orderId: order._id,
          orderNumber: order.orderNumber,
          orderStatus: order.orderStatus,
          paymentStatus: order.paymentStatus,
          customer: order.customer,
        });
      }
    }

    if (status) {
      returns = returns.filter(
        (item) => item.returnStatus === status
      );
    }

    if (refundStatus) {
      returns = returns.filter(
        (item) => item.refundStatus === refundStatus
      );
    }

    if (search.trim()) {
      const searchText = search.trim().toLowerCase();

      returns = returns.filter((item) => {
        const searchable = [
          item.returnNumber,
          item.orderNumber,
          item.productName,
          item.customer?.name,
          item.customer?.email,
          item.customer?.phone,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchable.includes(searchText);
      });
    }

    returns.sort(
      (a, b) =>
        new Date(b.requestedAt || b.createdAt) -
        new Date(a.requestedAt || a.createdAt)
    );

    const total = returns.length;
    const startIndex = (pageNumber - 1) * limitNumber;

    const paginatedReturns = returns.slice(
      startIndex,
      startIndex + limitNumber
    );

    return res.status(200).json({
      success: true,
      count: paginatedReturns.length,
      total,
      page: pageNumber,
      limit: limitNumber,
      totalPages: Math.ceil(total / limitNumber),
      data: paginatedReturns,
    });
  } catch (error) {
    console.error("Get All Returns Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch return requests.",
    });
  }
};

// ==========================================
// 4. ADMIN APPROVE OR REJECT RETURN
// PATCH /api/returns/admin/:orderId/:returnId
// ==========================================

export const reviewReturn = async (req, res) => {
  const { orderId, returnId } = req.params;

  const {
    status,
    returnStatus,
    adminNote = "",
    refundMethod,
  } = req.body;

  const selectedStatus = returnStatus || status;

  if (!isValidId(orderId) || !isValidId(returnId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order or return ID.",
    });
  }

  if (!["Approved", "Rejected"].includes(selectedStatus)) {
    return res.status(400).json({
      success: false,
      message: "Status must be Approved or Rejected.",
    });
  }

  if (
    refundMethod &&
    !REFUND_METHODS.includes(refundMethod)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid refund method.",
    });
  }

  try {
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const returnRequest = getReturnRequest(order, returnId);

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

    if (
      selectedStatus === "Approved" &&
      !refundMethod
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a refund method.",
      });
    }

    returnRequest.returnStatus = selectedStatus;
    returnRequest.adminNote = String(adminNote).trim();

    if (selectedStatus === "Approved") {
      returnRequest.approvedAt = new Date();
      returnRequest.refundMethod = refundMethod;
      returnRequest.refundStatus = "Pending";
    } else {
      returnRequest.refundStatus = "Not Applicable";
      returnRequest.refundMethod = null;
    }

    await order.save();

    await notifySafely({
      recipientType: "user",
      recipient: order.user,
      type: "RETURN_UPDATED",
      title:
        selectedStatus === "Approved"
          ? "Return Request Approved"
          : "Return Request Rejected",
      message:
        selectedStatus === "Approved"
          ? `Your return request ${returnRequest.returnNumber} has been approved.`
          : `Your return request ${returnRequest.returnNumber} has been rejected.`,
      link: "/my-orders",
      relatedOrder: order._id,
      relatedProduct: returnRequest.product,
    });

    return res.status(200).json({
      success: true,
      message: `Return request ${selectedStatus.toLowerCase()} successfully.`,
      data: getReturnResponse(order, returnRequest),
    });
  } catch (error) {
    console.error("Review Return Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review return request.",
    });
  }
};

// ==========================================
// 5. ADMIN UPDATE RETURN STATUS
// PATCH /api/returns/admin/:orderId/:returnId/status
// ==========================================

export const updateReturnStatus = async (req, res) => {
  const { orderId, returnId } = req.params;

  const {
    status,
    returnStatus,
    adminNote,
  } = req.body;

  const selectedStatus = returnStatus || status;

  if (!isValidId(orderId) || !isValidId(returnId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order or return ID.",
    });
  }

  if (!RETURN_STATUSES.includes(selectedStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid return status.",
    });
  }

  try {
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const returnRequest = getReturnRequest(order, returnId);

    if (!returnRequest) {
      return res.status(404).json({
        success: false,
        message: "Return request not found.",
      });
    }

    const allowedTransitions = {
      Requested: ["Approved", "Rejected"],
      Approved: ["Pickup Scheduled"],
      "Pickup Scheduled": ["Received"],
      Received: ["Inspected"],
      Inspected: ["Completed"],
      Rejected: [],
      Completed: [],
    };

    const allowedNextStatuses =
      allowedTransitions[returnRequest.returnStatus] || [];

    if (!allowedNextStatuses.includes(selectedStatus)) {
      return res.status(400).json({
        success: false,
        message:
          `Cannot change return status from ${returnRequest.returnStatus} to ${selectedStatus}.`,
      });
    }

    if (
      selectedStatus === "Completed" &&
      returnRequest.refundStatus !== "Refunded"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "The refund must be completed before completing the return.",
      });
    }

    returnRequest.returnStatus = selectedStatus;

    if (typeof adminNote === "string") {
      returnRequest.adminNote = adminNote.trim();
    }

    if (selectedStatus === "Completed") {
      returnRequest.completedAt = new Date();
    }

    await order.save();

    await notifySafely({
      recipientType: "user",
      recipient: order.user,
      type: "RETURN_UPDATED",
      title: "Return Status Updated",
      message:
        `Your return ${returnRequest.returnNumber} is now ${selectedStatus}.`,
      link: "/my-orders",
      relatedOrder: order._id,
      relatedProduct: returnRequest.product,
    });

    return res.status(200).json({
      success: true,
      message: "Return status updated successfully.",
      data: getReturnResponse(order, returnRequest),
    });
  } catch (error) {
    console.error("Update Return Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update return status.",
    });
  }
};

// ==========================================
// 6. ADMIN UPDATE REFUND STATUS
// PATCH /api/returns/admin/:orderId/:returnId/refund
// ==========================================

export const updateRefundStatus = async (req, res) => {
  const { orderId, returnId } = req.params;

  const {
    refundStatus,
    status,
    externalRefundConfirmed = false,
    adminNote,
  } = req.body;

  const selectedRefundStatus = refundStatus || status;

  if (!isValidId(orderId) || !isValidId(returnId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order or return ID.",
    });
  }

  if (!REFUND_STATUSES.includes(selectedRefundStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid refund status.",
    });
  }

  const session = await mongoose.startSession();

  let savedOrder;
  let savedReturn;
  let walletRefundAmount = 0;
  let reversedPoints = 0;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      const returnRequest = getReturnRequest(order, returnId);

      if (!returnRequest) {
        throw new Error("Return request not found.");
      }

      if (
        !["Received", "Inspected"].includes(
          returnRequest.returnStatus
        )
      ) {
        throw new Error(
          "Refund can only be processed after the returned product is received."
        );
      }

      if (returnRequest.returnStatus === "Rejected") {
        throw new Error("Rejected returns cannot be refunded.");
      }

      if (!returnRequest.refundMethod) {
        throw new Error(
          "Please select a refund method before processing the refund."
        );
      }

      if (returnRequest.refundStatus === "Refunded") {
        throw new Error("This return has already been refunded.");
      }

      if (
        !["Pending", "Processing", "Failed"].includes(
          returnRequest.refundStatus
        )
      ) {
        throw new Error("This refund cannot be processed.");
      }

      if (
        selectedRefundStatus === "Refunded" &&
        returnRequest.refundMethod === "Original Payment Method" &&
        externalRefundConfirmed !== true
      ) {
        throw new Error(
          "Confirm the successful external payment refund before marking this refund as completed."
        );
      }

      if (selectedRefundStatus === "Refunded") {
        if (Number(returnRequest.refundAmount || 0) <= 0) {
          throw new Error("Invalid refund amount.");
        }

        // Wallet refund: credit wallet and mark refunded
        // inside this same MongoDB transaction.
        if (returnRequest.refundMethod === "Wallet") {
          if (returnRequest.walletRefunded) {
            throw new Error(
              "This return has already been credited to the wallet."
            );
          }

          const transaction = await creditWalletRefund({
            userId: order.user,
            orderId: order._id,
            amount: returnRequest.refundAmount,
            idempotencyKey:
              `return:${returnRequest._id}:wallet-refund`,
            session,
          });

          walletRefundAmount = Number(
            transaction.amount || returnRequest.refundAmount
          );

          returnRequest.walletRefunded = true;
        }

        returnRequest.refundStatus = "Refunded";
        returnRequest.refundCompletedAt = new Date();

        // Reverse earned points for this completed refund.
        reversedPoints = await reverseOrderRewardPoints({
          order,
          returnRequest,
          session,
        });

        if (typeof adminNote === "string") {
          returnRequest.adminNote = adminNote.trim();
        }
      } else {
        returnRequest.refundStatus = selectedRefundStatus;

        if (typeof adminNote === "string") {
          returnRequest.adminNote = adminNote.trim();
        }
      }

      await order.save({ session });

      savedOrder = order;
      savedReturn = returnRequest;
    });

    await notifySafely({
      recipientType: "user",
      recipient: savedOrder.user,
      type: "REFUND_UPDATED",
      title:
        savedReturn.refundStatus === "Refunded"
          ? "Refund Completed"
          : "Refund Status Updated",
      message:
        savedReturn.refundStatus === "Refunded"
          ? `Your refund of ₹${Number(savedReturn.refundAmount).toFixed(2)} for return ${savedReturn.returnNumber} has been completed.`
          : `Your refund for return ${savedReturn.returnNumber} is now ${savedReturn.refundStatus}.`,
      link: "/my-orders",
      relatedOrder: savedOrder._id,
      relatedProduct: savedReturn.product,
    });

    return res.status(200).json({
      success: true,
      message:
        savedReturn.refundStatus === "Refunded"
          ? "Refund completed successfully."
          : "Refund status updated successfully.",
      data: getReturnResponse(savedOrder, savedReturn),
      walletRefundAmount,
      pointsReversed: reversedPoints,
    });
  } catch (error) {
    console.error("Update Refund Status Error:", error);

    const clientErrorMessages = [
      "Order not found.",
      "Return request not found.",
      "Refund can only be processed after the returned product is received.",
      "Rejected returns cannot be refunded.",
      "Please select a refund method before processing the refund.",
      "This return has already been refunded.",
      "This refund cannot be processed.",
      "Confirm the successful external payment refund before marking this refund as completed.",
      "Invalid refund amount.",
      "This return has already been credited to the wallet.",
    ];

    const isClientError =
      clientErrorMessages.includes(error.message);

    return res.status(isClientError ? 400 : 500).json({
      success: false,
      message: error.message || "Unable to update refund status.",
    });
  } finally {
    await session.endSession();
  }
};
