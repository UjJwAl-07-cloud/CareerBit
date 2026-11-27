
import express from "express";
import { isAuth } from "../middlewares/auth.middleware.js";
import {
  activateDemoPlan,
  createOrder,
  verifyPayment,
} from "../controllers/payment.controller.js";

const paymentRouter = express.Router();

paymentRouter.post("/order", isAuth, createOrder);
paymentRouter.post("/demo-activate", isAuth, activateDemoPlan);
paymentRouter.post("/verify", isAuth, verifyPayment);

export default paymentRouter;
