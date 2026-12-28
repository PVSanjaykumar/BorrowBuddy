const Item = require("../models/Item");
const User = require("../models/User");
const BorrowRequest = require("../models/BorrowRequest");
const reverseGeocodeCache = new Map();
const cloudinary = require("../config/cloudinary");

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "borrowbuddy/items",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      },
    );

    stream.end(file.buffer);
  });
};

const deleteCloudinaryImage = async (imageUrl) => {
  try {
    if (!imageUrl.startsWith("https://res.cloudinary.com/")) {
      return;
    }

    const url = new URL(imageUrl);
    const parts = url.pathname.split("/");
    const uploadIndex = parts.indexOf("upload");

    if (uploadIndex === -1) return;

    let publicIdParts = parts.slice(uploadIndex + 1);

    if (/^v\d+$/.test(publicIdParts[0])) {
      publicIdParts.shift();
    }

    const lastPart = publicIdParts.pop();

    if (!lastPart) return;

    publicIdParts.push(lastPart.replace(/\.[^.]+$/, ""));

    const publicId = publicIdParts.join("/");

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });

    console.log("Cloudinary deletion result:", result.result);
  } catch (error) {
    console.error("Cloudinary image deletion failed:", error.message);
  }
};

// @desc    Create a new item listing
// @route   POST /api/items
// @access  Private
const createItem = async (req, res, next) => {
  const uploadedImages = [];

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
      latitude,
      longitude,
    } = req.body;

    const hasLatitude = latitude !== undefined && latitude !== "";
    const hasLongitude = longitude !== undefined && longitude !== "";

    if (hasLatitude !== hasLongitude) {
      return res.status(400).json({
        success: false,
        message: "Both latitude and longitude are required",
      });
    }

    if (hasLatitude && hasLongitude) {
      const lat = Number(latitude);
      const lng = Number(longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid GPS coordinates",
        });
      }
    }
    // Create item using the authenticated user's ID
    for (const file of req.files || []) {
      const result = await uploadToCloudinary(file);
      uploadedImages.push(result);
    }

    const imagePaths = uploadedImages.map((image) => image.secure_url);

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
      location:
        latitude !== undefined && longitude !== undefined
          ? {
              type: "Point",
              coordinates: [Number(longitude), Number(latitude)],
            }
          : undefined,
      images: imagePaths,
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Item listed successfully",
      item,
    });
  } catch (error) {
    for (const image of uploadedImages) {
      await cloudinary.uploader
        .destroy(image.public_id, {
          resource_type: "image",
        })
        .catch((cleanupError) => {
          console.error("Cloudinary cleanup failed:", cleanupError.message);
        });
    }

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

    const priceChanged =
      (req.body.dailyPrice !== undefined &&
        Number(req.body.dailyPrice) !== item.dailyPrice) ||
      (req.body.refundableDeposit !== undefined &&
        Number(req.body.refundableDeposit) !== item.refundableDeposit);

    if (priceChanged) {
      const activeRequest = await BorrowRequest.exists({
        item: item._id,
        status: {
          $in: [
            "pending",
            "approved",
            "paid",
            "borrowed",
            "return_requested",
            "disputed",
          ],
        },
      });

      if (activeRequest) {
        return res.status(409).json({
          success: false,
          message:
            "Cannot change pricing while active borrowing requests exist",
        });
      }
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

    // Validate price fields before updating
    for (const field of ["dailyPrice", "refundableDeposit"]) {
      if (req.body[field] !== undefined) {
        const rawValue = req.body[field];

        if (
          (typeof rawValue !== "string" && typeof rawValue !== "number") ||
          String(rawValue).trim() === ""
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field}`,
          });
        }

        const value = Number(rawValue);
        const maxValue = field === "dailyPrice" ? 100000 : 500000;

        if (!Number.isSafeInteger(value) || value < 0 || value > maxValue) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field}. Enter a valid whole-rupee amount.`,
          });
        }

        req.body[field] = value;
      }
    }

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        item[field] = req.body[field];
      }
    });

    // Validate and save GPS coordinates
    const hasLatitude = req.body.latitude !== undefined;
    const hasLongitude = req.body.longitude !== undefined;

    if (hasLatitude !== hasLongitude) {
      return res.status(400).json({
        success: false,
        message: "Both latitude and longitude are required",
      });
    }

    if (hasLatitude && hasLongitude) {
      const latitude = Number(req.body.latitude);
      const longitude = Number(req.body.longitude);

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid GPS coordinates",
        });
      }

      item.location = {
        type: "Point",
        coordinates: [longitude, latitude],
      };
    }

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

    const activeRequest = await BorrowRequest.exists({
      item: item._id,
      status: {
        $in: [
          "pending",
          "approved",
          "paid",
          "borrowed",
          "return_requested",
          "disputed",
        ],
      },
    });

    if (activeRequest) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete an item with active borrowing requests",
      });
    }

    // Delete the database record first
    await item.deleteOne();

    // Remove associated uploaded images
    // Remove associated Cloudinary images
    await Promise.all(
      (item.images || []).map((imageUrl) => deleteCloudinaryImage(imageUrl)),
    );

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

    if (isAvailable) {
      const activeRequest = await BorrowRequest.exists({
        item: item._id,
        status: {
          $in: [
            "pending",
            "approved",
            "paid",
            "borrowed",
            "return_requested",
            "disputed",
          ],
        },
      });

      if (activeRequest) {
        return res.status(409).json({
          success: false,
          message:
            "Cannot make this item available while active borrowing requests exist",
        });
      }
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

// @desc Get nearby available items
// @route GET /api/items/nearby
// @access Public

const getNearbyItems = async (req, res, next) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radius = Number(req.query.radius) || 10;

    if (
      req.query.latitude === undefined ||
      req.query.longitude === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required",
      });
    }

    if (!Number.isFinite(radius) || radius <= 0 || radius > 100) {
      return res.status(400).json({
        success: false,
        message: "Radius must be between 0 and 100 km",
      });
    }

    const items = await Item.aggregate([
      {
        $geoNear: {
          near: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
          key: "location",
          distanceField: "distanceMeters",
          maxDistance: radius * 1000,
          spherical: true,
          query: {
            isAvailable: true,
          },
        },
      },
      {
        $addFields: {
          distanceKm: {
            $round: [{ $divide: ["$distanceMeters", 1000] }, 2],
          },
        },
      },
    ]);

    // Populate lender details
    await Item.populate(items, {
      path: "owner",
      select: "name city locality averageRating totalReviews",
    });

    res.status(200).json({
      success: true,
      count: items.length,
      radius,
      items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Convert GPS coordinates into a readable address
// @route GET /api/items/reverse-geocode
// @access Public
const reverseGeocode = async (req, res, next) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (
      req.query.latitude === undefined ||
      req.query.longitude === undefined ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid coordinates are required",
      });
    }

    const cacheKey = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;

    if (reverseGeocodeCache.has(cacheKey)) {
      return res.status(200).json({
        success: true,
        address: reverseGeocodeCache.get(cacheKey),
      });
    }

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
      {
        headers: {
          "User-Agent": "BorrowBuddy/1.0",
        },
      },
    );

    if (!response.ok) {
      throw new Error("Address lookup service is unavailable");
    }

    const data = await response.json();
    const address = data.address || {};

    const result = {
      city:
        address.city ||
        address.town ||
        address.municipality ||
        address.village ||
        "",
      locality:
        address.suburb ||
        address.neighbourhood ||
        address.quarter ||
        address.city_district ||
        "",
      pinCode: address.postcode || "",
    };

    reverseGeocodeCache.set(cacheKey, result);

    res.status(200).json({
      success: true,
      address: result,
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
  getNearbyItems,
  reverseGeocode,
};
