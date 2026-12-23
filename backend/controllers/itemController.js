const Item = require("../models/Item");
const User = require("../models/User");
const BorrowRequest = require("../models/BorrowRequest");

// @desc    Create a new item listing
// @route   POST /api/items
// @access  Private
const createItem = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      condition,
      dailyPrice,
      refundableDeposit,
      city,
      locality,
      pinCode,
    } = req.body;
    // Create item using the authenticated user's ID
    const imagePaths = req.files
      ? req.files.map((file) => `/uploads/items/${file.filename}`)
      : [];

    const item = await Item.create({
      title,
      description,
      category,
      condition,
      dailyPrice,
      refundableDeposit,
      city,
      locality,
      pinCode,
      images: imagePaths,
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Item listed successfully",
      item,
    });
  } catch (error) {
    next(error);
  }
};

const getItems = async (req, res, next) => {
  try {
    const { search, category, city, locality, pinCode, condition, sort } =
      req.query;

    // Pagination
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 6));

    const skip = (page - 1) * limit;

    const filter = { isAvailable: true };

    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (category) filter.category = category;
    if (city) filter.city = new RegExp(`^${city}$`, "i");
    if (locality) filter.locality = new RegExp(`^${locality}$`, "i");
    if (pinCode) filter.pinCode = pinCode;
    if (condition) filter.condition = condition;

    let sortOption = { createdAt: -1 };

    if (sort === "price_low") {
      sortOption = { dailyPrice: 1 };
    } else if (sort === "price_high") {
      sortOption = { dailyPrice: -1 };
    }

    const [items, totalItems] = await Promise.all([
      Item.find(filter)
        .populate("owner", "name city locality averageRating totalReviews")
        .sort(sortOption)
        .skip(skip)
        .limit(limit),

      Item.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: items.length,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalItems / limit),
        totalItems,
        limit,
      },
      items,
    });
  } catch (error) {
    next(error);
  }
};

// Get one item using its ID
const getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      "owner",
      "name city locality averageRating totalReviews",
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    res.status(200).json({
      success: true,
      item,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      "owner",
      "name averageRating totalReviews",
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    // Check whether the logged-in user owns this item
    if (item.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot update someone else's item",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "condition",
      "dailyPrice",
      "refundableDeposit",
      "city",
      "locality",
      "pinCode",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        item[field] = req.body[field];
      }
    });

    const updatedItem = await item.save();

    res.status(200).json({
      success: true,
      message: "Item updated successfully",
      item: updatedItem,
    });
  } catch (error) {
    next(error);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(
      "owner",
      "name averageRating totalReviews",
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    // Only the owner can delete the listing
    if (item.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete someone else's item",
      });
    }

    await item.deleteOne();

    res.status(200).json({
      success: true,
      message: "Item deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

const getMyListings = async (req, res, next) => {
  try {
    const items = await Item.find({
      owner: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    next(error);
  }
};

const updateItemAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;

    // Validate the input
    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
    }

    const item = await Item.findById(req.params.id).populate(
      "owner",
      "name averageRating totalReviews",
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    // Only the owner can change availability
    if (item.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify this item",
      });
    }

    item.isAvailable = isAvailable;

    await item.save();

    res.status(200).json({
      success: true,
      message: "Item availability updated successfully",
      isAvailable: item.isAvailable,
    });
  } catch (error) {
    next(error);
  }
};

const getRecommendedItems = async (req, res, next) => {
  try {
    const userId = req.user._id;
    console.log("Logged-in user:", {
      id: req.user._id,
      city: req.user.city,
      locality: req.user.locality,
    });

    const historyCount = await BorrowRequest.countDocuments({
      borrower: userId,
      status: { $in: ["borrowed", "completed"] },
    });

    console.log("Borrowing history count:", historyCount);

    // 1. Find the user's completed and borrowed history
    const borrowingHistory = await BorrowRequest.find({
      borrower: userId,
      status: { $in: ["borrowed", "completed"] },
    }).populate("item", "title category");

    // 2. Identify frequently borrowed categories
    const categoryCounts = {};

    borrowingHistory.forEach((request) => {
      if (request.item?.category) {
        const category = request.item.category;
        categoryCounts[category] = (categoryCounts[category] || 0) + 1;
      }
    });

    const preferredCategories = Object.keys(categoryCounts);

    // 3. Get available items belonging to other users
    const items = await Item.find({
      isAvailable: true,
      owner: { $ne: userId },
    }).populate("owner", "name city locality averageRating totalReviews");

    // 4. Calculate recommendation scores
    const recommendations = items
      .filter((item) => item.owner)
      .map((item) => {
        let score = 0;
        const reasons = [];

        // Previous borrowing category
        if (preferredCategories.includes(item.category)) {
          score += 40;
          reasons.push("Matches your interests");
        }

        // Same locality
        if (
          req.user.locality &&
          item.locality?.toLowerCase() === req.user.locality.toLowerCase()
        ) {
          score += 25;
          reasons.push("Same locality");
        }

        // Same city
        if (
          req.user.city &&
          item.city?.toLowerCase() === req.user.city.toLowerCase()
        ) {
          score += 15;
          reasons.push("Same city");
        }

        // Similar keywords from previous borrowed items
        const previousTitles = borrowingHistory
          .map((request) => request.item?.title || "")
          .join(" ")
          .toLowerCase();

        const itemText = `${item.title} ${item.description}`.toLowerCase();

        const keywords = previousTitles
          .split(/\s+/)
          .filter((word) => word.length >= 4);

        const hasKeywordMatch = keywords.some((word) =>
          itemText.includes(word),
        );

        if (hasKeywordMatch) {
          score += 10;
          reasons.push("Similar to previously borrowed items");
        }

        // Lender rating
        if (item.owner.averageRating >= 4) {
          score += 10;
          reasons.push("Highly rated lender");
        }

        return {
          ...item.toObject(),
          recommendationScore: score,
          recommendationReasons: reasons,
        };
      });

    // 5. Sort by highest recommendation score
    recommendations.sort(
      (a, b) => b.recommendationScore - a.recommendationScore,
    );

    res.status(200).json({
      success: true,
      count: recommendations.length,
      items: recommendations.slice(0, 12),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createItem,
  getItems,
  getItemById,
  updateItem,
  deleteItem,
  getMyListings,
  updateItemAvailability,
  getRecommendedItems,
};
