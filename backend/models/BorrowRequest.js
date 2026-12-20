const mongoose = require("mongoose");

const borrowRequestSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },

    borrower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },

    endDate: {
      type: Date,
      required: [true, "End date is required"],
    },

    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    dailyPrice: {
      type: Number,
      min: 0,
      required: true,
    },

    refundableDeposit: {
      type: Number,
      required: true,
      min: 0,
    },

    depositStatus: {
      type: String,
      enum: ["not_required", "pending", "held", "refunded", "forfeited"],
      default: "pending",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "borrowed",
        "rejected",
        "cancelled",
        "completed",
      ],
      default: "pending",
    },

    handedOverAt: {
      type: Date,
      default: null,
    },
    returnedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

// Validate borrowing dates
borrowRequestSchema.pre("validate", function () {
  if (this.startDate && this.endDate && this.startDate >= this.endDate) {
    this.invalidate("endDate", "End date must be after start date");
  }
});

const BorrowRequest = mongoose.model("BorrowRequest", borrowRequestSchema);

module.exports = BorrowRequest;
