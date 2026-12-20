const mongoose = require("mongoose");
const BorrowRequest = require("../models/BorrowRequest");
const Item = require("../models/Item");
const createNotification = require("../utils/createNotification");

// Create a borrowing request
const createBorrowRequest = async (req, res, next) => {
  try {
    const { itemId, startDate, endDate, message } = req.body;

    // Check required fields
    if (!itemId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Item ID, start date and end date are required",
      });
    }

    // Validate item ID
    if (!/^[0-9a-fA-F]{24}$/.test(itemId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Validate dates
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing dates",
      });
    }

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: "End date must be after start date",
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (start < today) {
      return res.status(400).json({
        success: false,
        message: "Past borrowing dates are not allowed",
      });
    }

    // Find the requested item
    const item = await Item.findById(itemId);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    if (!item.isAvailable) {
      return res.status(400).json({
        success: false,
        message: "This item is currently unavailable",
      });
    }

    // Prevent borrowing your own item
    if (item.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot borrow your own item",
      });
    }

    // Check for overlapping approved bookings
    const overlappingRequest = await BorrowRequest.findOne({
      item: item._id,
      status: "approved",
      startDate: { $lt: end },
      endDate: { $gt: start },
    });

    if (overlappingRequest) {
      return res.status(409).json({
        success: false,
        message: "Item is already booked for these dates",
      });
    }

    // Create the request
    const borrowRequest = await BorrowRequest.create({
      item: item._id,
      borrower: req.user._id,
      owner: item.owner,
      startDate: start,
      endDate: end,
      message: message || "",
      dailyPrice: item.dailyPrice,
      refundableDeposit: item.refundableDeposit,
      depositStatus: item.refundableDeposit > 0 ? "pending" : "not_required",
    });

    await createNotification({
      recipient: borrowRequest.owner,
      sender: req.user._id,
      request: borrowRequest._id,
      type: "new_request",
      message: `${req.user.name} sent you a borrowing request`,
    });

    res.status(201).json({
      success: true,
      message: "Borrowing request sent successfully",
      borrowRequest,
    });
  } catch (error) {
    next(error);
  }
};

const getSentRequests = async (req, res, next) => {
  try {
    const requests = await BorrowRequest.find({
      borrower: req.user._id,
    })
      .populate("item", "title images dailyPrice refundableDeposit")
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

const getReceivedRequests = async (req, res, next) => {
  try {
    const requests = await BorrowRequest.find({
      owner: req.user._id,
    })
      .populate("item", "title images dailyPrice refundableDeposit")
      .populate("borrower", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

// APPROVE BORROWING REQUEST
const approveBorrowRequest = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let approvedRequest;

    await session.withTransaction(async () => {
      const request = await BorrowRequest.findById(req.params.id).session(
        session,
      );

      if (!request) {
        const error = new Error("Borrowing request not found");
        error.statusCode = 404;
        throw error;
      }

      // Only the item owner can approve
      if (request.owner.toString() !== req.user._id.toString()) {
        const error = new Error(
          "You are not authorized to approve this request",
        );
        error.statusCode = 403;
        throw error;
      }

      if (request.status !== "pending") {
        const error = new Error("Only pending requests can be approved");
        error.statusCode = 400;
        throw error;
      }

      // Update the item document to serialize approvals for this item
      const item = await Item.findOneAndUpdate(
        { _id: request.item },
        { $inc: { bookingVersion: 1 } },
        { new: true, session },
      );

      if (!item) {
        const error = new Error("Item not found");
        error.statusCode = 404;
        throw error;
      }

      if (!item.isAvailable) {
        const error = new Error("This item is currently unavailable");
        error.statusCode = 400;
        throw error;
      }

      // Check whether another approved request overlaps these dates
      const overlappingRequest = await BorrowRequest.findOne({
        _id: { $ne: request._id },
        item: request.item,
        status: "approved",
        startDate: { $lt: request.endDate },
        endDate: { $gt: request.startDate },
      }).session(session);

      if (overlappingRequest) {
        const error = new Error(
          "This item already has an approved booking during these dates",
        );
        error.statusCode = 409;
        throw error;
      }

      request.status = "approved";
      await request.save({ session });

      await createNotification({
        recipient: request.borrower,
        sender: req.user._id,
        request: request._id,
        type: "request_approved",
        message: "Your borrowing request has been approved!",
      });

      approvedRequest = request;
    });

    res.status(200).json({
      success: true,
      message: "Borrowing request approved successfully",
      request: approvedRequest,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to approve request",
    });
  } finally {
    await session.endSession();
  }
};

// REJECT BORROWING REQUEST
const rejectBorrowRequest = async (req, res) => {
  try {
    const request = await BorrowRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    // Only the item owner can reject
    if (request.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to reject this request",
      });
    }

    if (request.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be rejected",
      });
    }

    request.status = "rejected";
    await request.save();

    await createNotification({
      recipient: request.borrower,
      sender: req.user._id,
      request: request._id,
      type: "request_rejected",
      message: "Your borrowing request has been rejected.",
    });

    res.status(200).json({
      success: true,
      message: "Borrowing request rejected successfully",
      request,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const cancelBorrowRequest = async (req, res) => {
  try {
    const request = await BorrowRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    // Only the borrower who created the request can cancel it
    if (request.borrower.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this request",
      });
    }

    // Only pending requests can be cancelled
    if (request.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending requests can be cancelled",
      });
    }

    request.status = "cancelled";
    await request.save();

    await createNotification({
      recipient: request.owner,
      sender: req.user._id,
      request: request._id,
      type: "request_cancelled",
      message: "A borrower has cancelled their request.",
    });

    res.status(200).json({
      success: true,
      message: "Borrowing request cancelled successfully",
      request,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const markAsReturned = async (req, res) => {
  try {
    const request = await BorrowRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    // Only the borrower can confirm return
    if (request.borrower.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the borrower can confirm the return",
      });
    }

    if (request.status !== "borrowed") {
      return res.status(400).json({
        success: false,
        message: "Only borrowed items can be marked as returned",
      });
    }

    request.status = "completed";
    request.returnedAt = new Date();

    await request.save();

    await createNotification({
      recipient: request.owner,
      sender: req.user._id,
      request: request._id,
      type: "item_returned",
      message: "The borrower has confirmed that the item was returned.",
    });

    res.status(200).json({
      success: true,
      message: "Item return confirmed. Transaction completed.",
      request,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const markAsBorrowed = async (req, res) => {
  try {
    const request = await BorrowRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    // Only the lender can confirm handover
    if (request.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the lender can confirm handover",
      });
    }

    if (request.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Only approved requests can be marked as borrowed",
      });
    }

    // Prevent handover before booking start date
    if (new Date() < request.startDate) {
      return res.status(400).json({
        success: false,
        message: "Handover cannot be confirmed before the booking start date",
      });
    }

    request.status = "borrowed";
    request.handedOverAt = new Date();

    await request.save();

    await createNotification({
      recipient: request.borrower,
      sender: req.user._id,
      request: request._id,
      type: "item_handed_over",
      message: "The lender has confirmed that your item was handed over.",
    });

    res.status(200).json({
      success: true,
      message: "Item handover confirmed successfully",
      request,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL BORROWING REQUESTS FOR THE LOGGED-IN USER
const getMyBorrowings = async (req, res) => {
  try {
    const requests = await BorrowRequest.find({
      borrower: req.user._id,
    })
      .populate(
        "item",
        "title images category city locality dailyPrice refundableDeposit",
      )
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// GET ALL LENDING REQUESTS FOR THE LOGGED-IN USER
const getMyLending = async (req, res) => {
  try {
    const requests = await BorrowRequest.find({
      owner: req.user._id,
    })
      .populate(
        "item",
        "title images category city locality dailyPrice refundableDeposit",
      )
      .populate("borrower", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const [
      totalBorrowings,
      pendingRequests,
      activeBorrowings,
      completedBorrowings,
      totalLendingRequests,
      myListings,
    ] = await Promise.all([
      // All requests sent by this user
      BorrowRequest.countDocuments({
        borrower: userId,
      }),

      // Pending requests received by this user
      BorrowRequest.countDocuments({
        owner: userId,
        status: "pending",
      }),

      // Requests approved or currently borrowed
      BorrowRequest.countDocuments({
        borrower: userId,
        status: { $in: ["approved", "borrowed"] },
      }),

      // Completed borrowing transactions
      BorrowRequest.countDocuments({
        borrower: userId,
        status: "completed",
      }),

      // All requests received for this user's items
      BorrowRequest.countDocuments({
        owner: userId,
      }),

      // Total listings created by this user
      Item.countDocuments({
        owner: userId,
      }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalBorrowings,
        pendingRequests,
        activeBorrowings,
        completedBorrowings,
        totalLendingRequests,
        myListings,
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
  createBorrowRequest,
  getSentRequests,
  getReceivedRequests,
  approveBorrowRequest,
  rejectBorrowRequest,
  cancelBorrowRequest,
  markAsBorrowed,
  markAsReturned,
  getMyBorrowings,
  getMyLending,
  getDashboardStats,
};
