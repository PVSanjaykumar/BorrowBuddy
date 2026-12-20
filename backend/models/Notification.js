
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRequest",
      default: null
    },

    type: {
      type: String,
      enum: [
        "new_request",
        "request_approved",
        "request_rejected",
        "request_cancelled",
        "item_handed_over",
        "item_returned"
      ],
      required: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    },

    isRead: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Helps retrieve a user's newest notifications efficiently
notificationSchema.index({
  recipient: 1,
  createdAt: -1
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

module.exports = Notification;
