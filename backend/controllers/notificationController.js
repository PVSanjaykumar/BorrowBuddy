const BorrowRequest = require("../models/BorrowRequest");
const Notification = require("../models/Notification");

// GET ALL NOTIFICATIONS
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id
    })
      .populate("sender", "name")
      .populate("request", "status startDate endDate")
      .sort({ createdAt: -1 });

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false
    });

    res.status(200).json({
      success: true,
      count: notifications.length,
      unreadCount,
      notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// MARK ONE NOTIFICATION AS READ
const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// MARK ALL NOTIFICATIONS AS READ
const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user._id,
        isRead: false
      },
      {
        $set: { isRead: true }
      }
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



const getNavbarCounts = async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      pendingBorrowings,
      pendingLending,
      unreadBorrowingUpdates,
      unreadLendingUpdates,
      unreadNotifications,
    ] = await Promise.all([
      // Requests sent by me awaiting a response
      BorrowRequest.countDocuments({
        borrower: userId,
        status: "pending",
      }),

      // Requests received by me awaiting my decision
      BorrowRequest.countDocuments({
        owner: userId,
        status: "pending",
      }),

      // Unread updates about my borrowing requests
      Notification.countDocuments({
        recipient: userId,
        isRead: false,
        type: {
          $in: [
            "request_approved",
            "request_rejected",
            "item_handed_over",
            "item_returned",
          ],
        },
      }),

      // Unread cancellation updates about my listings
      Notification.countDocuments({
        recipient: userId,
        isRead: false,
        type: "request_cancelled",
      }),

      // All unread notifications
      Notification.countDocuments({
        recipient: userId,
        isRead: false,
      }),
    ]);

    res.status(200).json({
      success: true,
      counts: {
        borrowings: pendingBorrowings + unreadBorrowingUpdates,
        lending: pendingLending + unreadLendingUpdates,
        notifications: unreadNotifications,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


module.exports = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getNavbarCounts,
};
