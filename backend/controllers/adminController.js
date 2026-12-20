
const User = require("../models/User");
const Item = require("../models/Item");
const BorrowRequest = require("../models/BorrowRequest");

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      totalListings,
      availableListings,
      totalRequests,
      pendingRequests,
      approvedRequests,
      activeBorrowings,
      completedTransactions,
      rejectedRequests,
      cancelledRequests
    ] = await Promise.all([
      User.countDocuments(),

      User.countDocuments({ isActive: true }),

      Item.countDocuments(),

      Item.countDocuments({ isAvailable: true }),

      BorrowRequest.countDocuments(),

      BorrowRequest.countDocuments({ status: "pending" }),

      BorrowRequest.countDocuments({ status: "approved" }),

      BorrowRequest.countDocuments({ status: "borrowed" }),

      BorrowRequest.countDocuments({ status: "completed" }),

      BorrowRequest.countDocuments({ status: "rejected" }),

      BorrowRequest.countDocuments({ status: "cancelled" })
    ]);

    res.status(200).json({
      success: true,
      dashboard: {
        users: {
          total: totalUsers,
          active: activeUsers
        },

        listings: {
          total: totalListings,
          available: availableListings
        },

        borrowingActivity: {
          totalRequests,
          pendingRequests,
          approvedRequests,
          activeBorrowings,
          completedTransactions,
          rejectedRequests,
          cancelledRequests
        }
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getAdminDashboard };
