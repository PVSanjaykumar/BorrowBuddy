const authRoutes = require("./routes/authRoutes");
const express = require("express");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
const itemRoutes = require("./routes/itemRoutes");
const borrowRequestRoutes = require("./routes/borrowRequestRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const adminRoutes = require("./routes/adminRoutes");
const reviewRoutes = require("./routes/reviewRoutes");



const reportRoutes = require("./routes/reportRoutes");
const chatRoutes = require("./routes/chatRoutes");

const {
  notFound,
  errorHandler
} = require("./middleware/errorMiddleware");

const app = express();

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/api/health", (req, res) => {
  const dbStatus = mongoose.connection.readyState;

  res.status(200).json({
    success: true,
    message: "BorrowBuddy API is running!",
    server: "Running",
    database: dbStatus === 1 ? "Connected" : "Disconnected"
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/items", itemRoutes);


app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.use("/api/requests", borrowRequestRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/reviews", reviewRoutes);

app.use("/api/chats", chatRoutes);

// 404 middleware
app.use(notFound);

// Centralized error handler
app.use(errorHandler);

module.exports = app;
