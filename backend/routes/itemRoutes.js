const express = require("express");

const {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  getMyListings,
  updateItemAvailability,
} = require("../controllers/itemController");

const upload = require("../middleware/uploadMiddleware");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Browse all available items
router.get("/", getItems);

// Create a new item
router.post("/", protect, upload.array("images", 5), createItem);

router.get("/my-listings", protect, getMyListings);

// View individual item
router.get("/:id", getItemById);

// Update an item
router.put("/:id", protect, updateItem);

// Delete an item
router.delete("/:id", protect, deleteItem);

router.patch("/:id/availability", protect, updateItemAvailability);

module.exports = router;
