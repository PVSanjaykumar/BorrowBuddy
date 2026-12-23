const express = require("express");

const { getAdminDashboard, getAdminUsers, getAdminListings, getAdminRequests } =
  require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const admin = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/dashboard", protect, admin, getAdminDashboard);

router.get("/users", protect, admin, getAdminUsers);

router.get("/listings", protect, admin, getAdminListings);

router.get("/requests", protect, admin, getAdminRequests);

module.exports = router;