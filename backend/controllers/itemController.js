const Item = require("../models/Item");
const User = require("../models/User");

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
    const {
      search,
      category,
      city,
      locality,
      pinCode,
      condition,
      sort
    } = req.query;

    // Pagination
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 6)
    );

    const skip = (page - 1) * limit;

    const filter = { isAvailable: true };

    if (search) {
      const safeSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } }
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
        .populate("owner", "name city locality")
        .sort(sortOption)
        .skip(skip)
        .limit(limit),

      Item.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      count: items.length,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalItems / limit),
        totalItems,
        limit
      },
      items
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
      "name city locality",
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
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    // Check whether the logged-in user owns this item
    if (item.owner.toString() !== req.user._id.toString()) {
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
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    // Only the owner can delete the listing
    if (item.owner.toString() !== req.user._id.toString()) {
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
        message: "isAvailable must be true or false"
      });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found"
      });
    }

    // Only the owner can change availability
    if (item.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify this item"
      });
    }

    item.isAvailable = isAvailable;

    await item.save();

    res.status(200).json({
      success: true,
      message: "Item availability updated successfully",
      isAvailable: item.isAvailable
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
  updateItemAvailability
};
