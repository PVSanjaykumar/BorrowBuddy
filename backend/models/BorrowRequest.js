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
      required: true,
      min: 0,
      max: 100000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Daily price must be a whole rupee amount",
      },
    },

    refundableDeposit: {
      type: Number,
      required: true,
      min: 0,
      max: 500000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Refundable deposit must be a whole rupee amount",
      },
    },

    // Payment information
    rentalDays: {
      type: Number,
      min: 1,
      default: null,
      validate: {
        validator: (value) => value === null || Number.isSafeInteger(value),
        message: "Rental days must be a whole number",
      },
    },

    rentalAmount: {
      type: Number,
      min: 0,
      max: 10000000,
      default: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Rental amount must be a whole rupee amount",
      },
    },

    totalAmount: {
      type: Number,
      min: 0,
      max: 10500000,
      default: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total amount must be a whole rupee amount",
      },
    },

    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refunded", "partially_refunded"],
      default: "unpaid",
    },

    paidAt: {
      type: Date,
      default: null,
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
        "paid",
        "borrowed",
        "return_requested",
        "disputed",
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

    returnRequestedAt: {
      type: Date,
      default: null,
    },

    returnedAt: {
      type: Date,
      default: null,
    },

    depositRefundedAt: {
      type: Date,
      default: null,
    },

    // Return dispute information
    disputeReason: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    disputeEvidence: [
      {
        submittedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },

        message: {
          type: String,
          trim: true,
          maxlength: 1000,
          required: true,
        },

        attachments: {
          type: [String],
          default: [],
          validate: [
            {
              validator: (attachments) => attachments.length <= 5,
              message: "Maximum 5 dispute attachments allowed",
            },
            {
              validator: (attachments) =>
                attachments.every(
                  (file) =>
                    typeof file === "string" &&
                    file.startsWith("/uploads/") &&
                    !file.includes(".."),
                ),
              message: "Invalid dispute attachment path",
            },
          ],
        },

        submittedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    disputeStatus: {
      type: String,
      enum: ["none", "open", "resolved"],
      default: "none",
    },

    disputeResolution: {
      type: String,
      enum: ["refund", "forfeit", null],
      default: null,
    },

    adminDecisionNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    disputeResolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    disputeResolvedAt: {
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
