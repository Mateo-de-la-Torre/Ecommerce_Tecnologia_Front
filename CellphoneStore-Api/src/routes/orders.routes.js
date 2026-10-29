import { Router } from "express";
import {
  getOrders,
  getMyOrders,
  createOrder,
  updateOrder,
  deleteOrder,
} from "../services/orderServices.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = Router();

router.get(
  "/order",
  verifyToken,
  authorizeRoles("admin", "super-admin"),
  getOrders,
);
router.get("/order/me", verifyToken, getMyOrders);
router.post("/order", verifyToken, createOrder);
router.put(
  "/order/:id",
  verifyToken,
  authorizeRoles("admin", "super-admin"),
  updateOrder,
);
router.delete(
  "/order/:id",
  verifyToken,
  authorizeRoles("admin", "super-admin"),
  deleteOrder,
);

export default router;
