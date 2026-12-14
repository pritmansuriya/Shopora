import mongoose from "mongoose";
import Notification from "../models/Notification.js";

// Get recipient information from authenticated request
const getNotificationRecipient = (req) => {
  const recipientType = req.notificationRecipientType;

  if (recipientType === "Admin") {
    return {
      recipientType: "Admin",
      recipient: null,
    };
  }

  return {
    recipientType: "User",
    recipient: req.user?._id || req.user?.id,
  };
};

// GET ALL NOTIFICATIONS
export const getNotifications = async (req, res) => {
  try {
    const recipient = getNotificationRecipient(req);

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const filter = {
      recipientType: recipient.recipientType,
      recipient: recipient.recipient,
    };

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Notification.countDocuments(filter),

      Notification.countDocuments({
        ...filter,
        isRead: false,
      }),
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalNotifications: total,
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications.",
    });
  }
};

// GET UNREAD NOTIFICATION COUNT
export const getUnreadNotificationCount = async (req, res) => {
  try {
    const recipient = getNotificationRecipient(req);

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    const unreadCount = await Notification.countDocuments({
      ...recipient,
      isRead: false,
    });

    return res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    console.error("Unread Notification Count Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get unread notification count.",
    });
  }
};

// MARK ONE NOTIFICATION AS READ
export const markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const recipient = getNotificationRecipient(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: id,
        ...recipient,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
      { returnDocument: "after" },
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification,
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const recipient = getNotificationRecipient(req);

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    await Notification.updateMany(
      {
        ...recipient,
        isRead: false,
      },
      {
        $set: {
          isRead: true,
          readAt: new Date(),
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error) {
    console.error("Mark All Notifications Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};

// DELETE ONE NOTIFICATION
export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const recipient = getNotificationRecipient(req);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: id,
      ...recipient,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Notification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notification.",
    });
  }
};

// DELETE ALL NOTIFICATIONS
export const deleteAllNotifications = async (req, res) => {
  try {
    const recipient = getNotificationRecipient(req);

    if (recipient.recipientType === "User" && !recipient.recipient) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    await Notification.deleteMany(recipient);

    return res.status(200).json({
      success: true,
      message: "All notifications deleted successfully.",
    });
  } catch (error) {
    console.error("Delete All Notifications Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete notifications.",
    });
  }
};
