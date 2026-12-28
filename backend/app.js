const authRoutes = require("./routes/authRoutes");
const express = require("express");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
const helmet = require("helmet");
const itemRoutes = require("./routes/itemRoutes");
const borrowRequestRoutes = require("./routes/borrowRequestRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

const reportRoutes = require("./routes/reportRoutes");
const chatRoutes = require("./routes/chatRoutes");

const walletRoutes = require("./routes/walletRoutes");

const paymentRoutes = require("./routes/paymentRoutes");

const disputeRoutes = require("./routes/disputeRoutes");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

// Trust Render's reverse proxy for accurate client IP detection
app.set("trust proxy", 1);
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Body parsers
app.use(express.json({ limit: "1mb" }));
app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

// Health check
app.get("/api/health", (req, res) => {
  const dbStatus = mongoose.connection.readyState;

  res.status(200).json({
    success: true,
    message: "BorrowBuddy API is running!",
    server: "Running",
    database: dbStatus === 1 ? "Connected" : "Disconnected",
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/items", itemRoutes);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/requests", borrowRequestRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/reviews", reviewRoutes);

app.use("/api/chats", chatRoutes);

app.use("/api/wallet", walletRoutes);

app.use("/api/payments", paymentRoutes);

app.use("/api/disputes", disputeRoutes);

// 404 middleware
app.use(notFound);

// Centralized error handler
app.use(errorHandler);

module.exports = app;
