import Notification from "../models/Notification.js";

const createNotification = async ({
  recipientType,
  recipient = null,
  type,
  title,
  message,
  link = "",
  relatedOrder = null,
  relatedProduct = null,
}) => {
  try {
    const notification = await Notification.create({
      recipientType,
      recipient,
      type,
      title,
      message,
      link,
      relatedOrder,
      relatedProduct,
      isRead: false,
    });

    return notification;
  } catch (error) {
    console.error("Create Notification Error:", error.message);
    return null;
  }
};

export default createNotification;
