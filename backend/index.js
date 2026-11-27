import express from 'express'
import { configDotenv } from 'dotenv'
import { connectDB } from './config/db.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import mongoose from 'mongoose';
import authRouter from './routes/auth.route.js';
import userRouter from './routes/user.route.js';
import interviewRouter from './routes/interview.route.js';
import paymentRouter from './routes/payment.router.js';

configDotenv()
const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...(process.env.CLIENT_URL || "").split(",").map((origin) => origin.trim()).filter(Boolean),
];

app.use(cors({
  origin: allowedOrigins,
  credentials:true
}))

app.use(express.json())
app.use(cookieParser())
// app.use((req, res, next) => {
//   console.log(`[${req.method}] ${req.path} - Cookies:`, req.cookies);
//   next();
// });

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "CareerBit API",
    database: mongoose.connection.readyState === 1 ? "connected" : "not_connected",
  });
});

app.use("/api/auth",authRouter)
app.use("/api/user",userRouter)
app.use("/api/interview",interviewRouter)
app.use("/api/payment",paymentRouter)
const PORT = process.env.PORT || 8000;

const server = app.listen(PORT, async () => {
  console.log(`CareerBit API listening on port ${PORT}`);
  try {
    await connectDB();
  } catch (error) {
    console.error("Database connection failed:", error.message);
  }
});

app.use((error, _req, res, _next) => {
  console.error("Unhandled API error:", error.message);
  const status = error.name === "MulterError" ? 400 : (error.status || 500);
  return res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred." : error.message,
  });
});

process.on("SIGTERM", () => server.close(() => process.exit(0)));