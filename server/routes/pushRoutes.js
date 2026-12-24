import express from "express";

import { registerPushToken,
         removePushToken,
         getMyPushTokens,
 } from "../controllers/pushController.js";

 import { protectUser } from "../middleware/userAuthMiddleware.js";

 const router = express.Router();

 router.post("/register", protectUser, registerPushToken);

 router.delete("/remove", protectUser, removePushToken);

router.get("/my-tokens", protectUser, getMyPushTokens);

export default router;