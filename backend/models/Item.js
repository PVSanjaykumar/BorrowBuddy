const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Item title is required"],
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 1000,
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Electronics",
        "Books",
        "Tools",
        "Sports",
        "Furniture",
        "Travel",
        "Others",
      ],
    },

    condition: {
      type: String,
      enum: ["New", "Like New", "Good", "Fair"],
      default: "Good",
    },

    images: {
      type: [String],
      default: [],
      validate: [
        {
          validator: (images) => images.length <= 5,
          message: "An item cannot have more than 5 images",
        },
        {
          validator: (images) =>
            images.every(
              (image) =>
                typeof image === "string" &&
                (image.startsWith("https://res.cloudinary.com/") ||
                  (image.startsWith("/uploads/items/") &&
                    !image.includes(".."))),
            ),
          message: "Invalid item image URL",
        },
      ],
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    locality: {
      type: String,
      required: true,
      trim: true,
    },

    pinCode: {
      type: String,
      required: true,
      trim: true,
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: undefined,
        validate: {
          validator: function (coordinates) {
            if (coordinates === undefined) return true;

            return (
              Array.isArray(coordinates) &&
              coordinates.length === 2 &&
              Number.isFinite(coordinates[0]) &&
              Number.isFinite(coordinates[1]) &&
              coordinates[0] >= -180 &&
              coordinates[0] <= 180 &&
              coordinates[1] >= -90 &&
              coordinates[1] <= 90
            );
          },
          message: "Invalid GPS coordinates",
        },
      },
    },

    dailyPrice: {
      type: Number,
      default: 0,
      min: 0,
      max: 100000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Daily price must be a whole rupee amount",
      },
    },

    refundableDeposit: {
      type: Number,
      default: 0,
      min: 0,
      max: 500000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Refundable deposit must be a whole rupee amount",
      },
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    bookingVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);
itemSchema.index({ location: "2dsphere" });
const Item = mongoose.model("Item", itemSchema);

module.exports = Item;
