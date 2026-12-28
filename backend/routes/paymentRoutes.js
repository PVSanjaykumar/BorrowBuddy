const express = require("express");

const {
  payForBorrowRequest,
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// Pay for an approved borrowing request
router.post("/:requestId/pay", payForBorrowRequest);

module.exports = router;