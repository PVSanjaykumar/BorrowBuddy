const express = require("express");

const { getAdminDashboard } =
  require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/dashboard", protect, admin, getAdminDashboard);

module.exports = router;