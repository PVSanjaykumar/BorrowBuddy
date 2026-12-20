
const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      default: null
    },

    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRequest",
      default: null
    },

    category: {
      type: String,
      enum: [
        "fraud",
        "misleading_listing",
        "inappropriate_content",
        "user_misconduct",
        "borrowing_issue",
        "other"
      ],
      required: true
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },

    status: {
      type: String,
      enum: ["pending", "under_review", "resolved", "dismissed"],
      default: "pending"
    },

    adminNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Report", reportSchema);
