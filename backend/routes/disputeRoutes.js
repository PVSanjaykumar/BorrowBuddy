const express = require("express");

const admin = require("../middleware/adminMiddleware");

const {
  submitDisputeEvidence,
  getDisputeDetails,
  getOpenDisputes,
  resolveDispute,
} = require("../controllers/disputeController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// Admin: view all open disputes
router.get("/admin/open", admin, getOpenDisputes);

// Admin: make the final dispute decision
router.post("/admin/:id/resolve", admin, resolveDispute);

// View dispute details
router.get("/:id", getDisputeDetails);

// Submit evidence or response
router.post("/:id/evidence", submitDisputeEvidence);

module.exports = router;