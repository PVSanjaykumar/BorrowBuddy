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
      cancelledRequests,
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

      BorrowRequest.countDocuments({ status: "cancelled" }),
    ]);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

    const monthlyActivityData = await BorrowRequest.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
            },
          },
          total: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
            },
          },
        },
      },
    ]);

    // Generate the latest six months, including zero-activity months
    const monthlyActivity = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      date.setMonth(date.getMonth() - i);

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

      const existingMonth = monthlyActivityData.find(
        (item) => item._id === monthKey,
      );

      monthlyActivity.push({
        _id: monthKey,
        total: existingMonth?.total || 0,
        completed: existingMonth?.completed || 0,
      });
    }

    res.status(200).json({
      success: true,
      dashboard: {
        users: {
          total: totalUsers,
          active: activeUsers,
        },

        listings: {
          total: totalListings,
          available: availableListings,
        },

        borrowingActivity: {
          totalRequests,
          pendingRequests,
          approvedRequests,
          activeBorrowings,
          completedTransactions,
          rejectedRequests,
          cancelledRequests,
        },

        monthlyActivity,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getAdminUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getAdminListings = async (req, res) => {
  try {
    const listings = await Item.find()
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      listings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getAdminRequests = async (req, res) => {
  try {
    const requests = await BorrowRequest.find()
      .populate("item", "title")
      .populate("borrower", "name email")
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      requests
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getAdminDashboard, getAdminUsers, getAdminListings, getAdminRequests };
