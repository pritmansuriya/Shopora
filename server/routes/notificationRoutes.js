import express from "express";

import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  deleteNotification,
  deleteAllNotifications,
} from "../controllers/notificationController.js";

import { protectAdmin } from "../middleware/adminAuthMiddleware.js";
import { protectUser } from "../middleware/userAuthMiddleware.js";

const adminRouter = express.Router();
const userRouter = express.Router();

const setAdminRecipient = (req, res, next) => {
  req.notificationRecipientType = "Admin";
  next();
};

const setUserRecipient = (req, res, next) => {
  req.notificationRecipientType = "User";
  next();
};

adminRouter.use(protectAdmin, setAdminRecipient);

adminRouter.get("/unread-count", getUnreadNotificationCount);
adminRouter.get("/", getNotifications);

adminRouter.patch("/read-all", markAllNotificationsAsRead);
adminRouter.patch("/:id/read", markNotificationAsRead);

adminRouter.delete("/all", deleteAllNotifications);
adminRouter.delete("/:id", deleteNotification);

userRouter.use(protectUser, setUserRecipient);

userRouter.get("/unread-count", getUnreadNotificationCount);
userRouter.get("/", getNotifications);

userRouter.patch("/read-all", markAllNotificationsAsRead);
userRouter.patch("/:id/read", markNotificationAsRead);

userRouter.delete("/all", deleteAllNotifications);
userRouter.delete("/:id", deleteNotification);

export {
  adminRouter as adminNotificationRoutes,
  userRouter as userNotificationRoutes,
};
