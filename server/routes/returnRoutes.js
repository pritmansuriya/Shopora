import exprrss from "express";

import { requestReturn,
        getMyReturns,
        getAllReturns,
        reviewReturn,
        updateReturnStatus,
        updateRefundStatus,
 } from "../controllers/returnController.js";

 import { protectAdmin } from "../middleware/adminAuthMiddleware.js";
 import { protectUser } from "../middleware/userAuthMiddleware.js";

 const router = exprrss.Router();

//  CUSTOMER ROUTES

router.post("/:orderId", protectUser, requestReturn);

router.get("/my-returns", protectUser, getMyReturns);

// ADMIN ROUTES

router.get("/admin/all", protectAdmin, getAllReturns);

router.patch(
    "/admin/:orderId/:returnId",
    protectAdmin,
    reviewReturn
);

router.patch(
    "/admin/:orderId/:returnId/status",
    protectAdmin,
    updateReturnStatus
);

router.patch(
    "/admin/:orderId/:returnId/refund",
    protectAdmin,
    updateRefundStatus,
);

export default router;