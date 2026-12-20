
const express = require("express");

const {
  createReport,
  getMyReports,
  getAllReports,
  updateReportStatus
} = require("../controllers/reportController");

const { protect } = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const router = express.Router();

// User routes
router.post("/", protect, createReport);
router.get("/my-reports", protect, getMyReports);

// Admin routes
router.get("/admin", protect, admin, getAllReports);

router.patch(
  "/admin/:id",
  protect,
  admin,
  updateReportStatus
);

module.exports = router;
