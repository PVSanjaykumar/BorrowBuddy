const express = require("express");

const {
  createBorrowRequest,
  getSentRequests,
  getReceivedRequests,
  approveBorrowRequest,
  rejectBorrowRequest,
  cancelBorrowRequest,
  markAsBorrowed,
  markAsReturned,
  confirmReturn,
  reportReturnIssue,
  getMyBorrowings,
  getMyLending,
  getDashboardStats
} = require("../controllers/borrowRequestController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Send a borrowing request
router.post("/", protect, createBorrowRequest);

router.get("/sent", protect, getSentRequests);

router.get("/received", protect, getReceivedRequests);

router.patch("/:id/approve", protect, approveBorrowRequest);
router.patch("/:id/reject", protect, rejectBorrowRequest);

router.patch("/:id/cancel", protect, cancelBorrowRequest);

router.patch("/:id/borrowed", protect, markAsBorrowed);
router.patch("/:id/returned", protect, markAsReturned);
router.patch("/:id/confirm-return", protect, confirmReturn);
router.patch("/:id/report-return-issue", protect, reportReturnIssue);

router.get("/my-borrowings", protect, getMyBorrowings);
router.get("/my-lending", protect, getMyLending);

router.get("/dashboard/stats", protect, getDashboardStats);

module.exports = router;
