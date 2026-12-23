const express = require("express");

const {
  createReview,
  getUserReviews,
  getMyReview,
} = require("../controllers/reviewController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/", protect, createReview);

router.get("/user/:userId", getUserReviews);

router.get("/request/:borrowRequestId/mine", protect, getMyReview);

module.exports = router;
