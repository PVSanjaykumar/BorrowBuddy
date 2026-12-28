const express = require("express");

const {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  getMyListings,
  updateItemAvailability,
  getRecommendedItems,
  getNearbyItems,
  reverseGeocode,
} = require("../controllers/itemController");

const upload = require("../middleware/uploadMiddleware");

const validateImages = require("../middleware/validateImageMiddleware");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Browse all available items
router.get("/", getItems);

// Create a new item
router.post(
  "/",
  protect,
  upload.array("images", 5),
  validateImages,
  createItem,
);

router.get("/my-listings", protect, getMyListings);

router.get("/recommended", protect, getRecommendedItems);

// Find nearby available items
router.get("/nearby", getNearbyItems);

router.get("/reverse-geocode", reverseGeocode);

// View individual item
router.get("/:id", getItemById);

// Update an item
router.put("/:id", protect, updateItem);

// Delete an item
router.delete("/:id", protect, deleteItem);

router.patch("/:id/availability", protect, updateItemAvailability);

module.exports = router;
