import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";
import { razorpay } from "../services/razorpay.js";
import crypto from "node:crypto";

const PLANS = Object.freeze({
  basic: { amount: 100, credits: 150 },
  pro: { amount: 500, credits: 650 },
});

export const createOrder = async (req, res) => {
  try {
    const { planId } = req.body || {};
    const plan = PLANS[planId];
    if (!plan) return res.status(400).json({ message: "Select a valid paid plan." });

    const order = await razorpay.orders.create({
      amount: plan.amount * 100,
      currency: "INR",
      receipt: `careerbit_${req.userId}_${Date.now()}`,
      notes: { userId: String(req.userId), planId },
    });

    await Payment.create({
      userId: req.userId,
      planId,
      amount: plan.amount,
      credits: plan.credits,
      razorpayOrderId: order.id,
      status: "created",
    });
    return res.status(201).json(order);
  } catch (error) {
    console.error("createOrder failed:", error.message);
    return res.status(502).json({ message: "Unable to create payment order." });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Payment verification fields are required." });
    }
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ message: "Payment verification is not configured." });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, userId: req.userId });
    if (!payment) return res.status(404).json({ message: "Payment order not found for this user." });
    if (payment.status === "paid") {
      const user = await User.findById(req.userId);
      return res.json({ success: true, alreadyProcessed: true, user });
    }

    const expected = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest();
    const received = Buffer.from(String(razorpay_signature), "hex");
    if (received.length !== expected.length || !crypto.timingSafeEqual(expected, received)) {
      return res.status(400).json({ message: "Invalid payment signature." });
    }

    const claimed = await Payment.findOneAndUpdate(
      { _id: payment._id, status: "created" },
      { $set: { status: "paid", razorpayPaymentId: razorpay_payment_id } },
      { new: true }
    );
    if (!claimed) return res.status(409).json({ message: "Payment is already being processed." });

    const user = await User.findByIdAndUpdate(
      payment.userId, { $inc: { credits: payment.credits } }, { new: true }
    );
    if (!user) return res.status(404).json({ message: "User account not found." });
    return res.json({ success: true, message: "Payment verified and credits added.", user });
  } catch (error) {
    console.error("verifyPayment failed:", error.message);
    return res.status(500).json({ message: "Unable to verify payment." });
  }
};

// DEMO MODE: Add credits without collecting payment.
// This must only be enabled in local development.
export const activateDemoPlan = async (req, res) => {
  try {
    if (
      process.env.NODE_ENV === "production" ||
      process.env.DEMO_CREDIT_TOPUP_ENABLED !== "true"
    ) {
      return res.status(403).json({
        message: "Demo credit activation is disabled.",
      });
    }

    const plans = {
      basic: { amount: 100, credits: 150 },
      pro: { amount: 500, credits: 650 },
    };

    const { planId } = req.body || {};
    const plan = plans[planId];

    if (!plan) {
      return res.status(400).json({
        message: "Invalid plan selected.",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $inc: { credits: plan.credits } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "User account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      demo: true,
      message: `${plan.credits} demo credits added successfully.`,
      user,
    });
  } catch (error) {
    console.error("Demo credit activation error:", error);

    return res.status(500).json({
      message: "Unable to add demo credits.",
    });
  }
};
