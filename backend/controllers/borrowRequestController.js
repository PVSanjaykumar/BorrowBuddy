const mongoose = require("mongoose");
const BorrowRequest = require("../models/BorrowRequest");
const Item = require("../models/Item");
const createNotification = require("../utils/createNotification");

// Create a borrowing request
const createBorrowRequest = async (req, res, next) => {
  try {
    const { itemId, startDate, endDate, message } = req.body;

    if (
      message !== undefined &&
      (typeof message !== "string" || message.trim().length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Message must be text and cannot exceed 500 characters",
      });
    }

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

    if (
      !Number.isSafeInteger(item.dailyPrice) ||
      item.dailyPrice < 0 ||
      item.dailyPrice > 100000 ||
      !Number.isSafeInteger(item.refundableDeposit) ||
      item.refundableDeposit < 0 ||
      item.refundableDeposit > 500000
    ) {
      return res.status(400).json({
        success: false,
        message: "Item has invalid pricing information",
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
      status: {
        $in: ["approved", "paid", "borrowed", "return_requested", "disputed"],
      },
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
      message: message?.trim() || "",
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
        status: {
          $in: ["approved", "paid", "borrowed", "return_requested", "disputed"],
        },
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

      approvedRequest = request;
    });

    await createNotification({
      recipient: approvedRequest.borrower,
      sender: req.user._id,
      request: approvedRequest._id,
      type: "request_approved",
      message: "Your borrowing request has been approved!",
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

    if (request.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to reject this request",
      });
    }

    const rejectedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: request._id,
        owner: req.user._id,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!rejectedRequest) {
      return res.status(409).json({
        success: false,
        message: "This request has already been updated",
      });
    }

    await createNotification({
      recipient: rejectedRequest.borrower,
      sender: req.user._id,
      request: rejectedRequest._id,
      type: "request_rejected",
      message: "Your borrowing request has been rejected.",
    });

    return res.status(200).json({
      success: true,
      message: "Borrowing request rejected successfully",
      request: rejectedRequest,
    });
  } catch (error) {
    console.error("Reject request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reject borrowing request due to a server error",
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

    if (request.borrower.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this request",
      });
    }

    const cancelledRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: request._id,
        borrower: req.user._id,
        status: "pending",
      },
      {
        $set: {
          status: "cancelled",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!cancelledRequest) {
      return res.status(409).json({
        success: false,
        message: "This request has already been updated",
      });
    }

    await createNotification({
      recipient: cancelledRequest.owner,
      sender: req.user._id,
      request: cancelledRequest._id,
      type: "request_cancelled",
      message: "A borrower has cancelled their request.",
    });

    return res.status(200).json({
      success: true,
      message: "Borrowing request cancelled successfully",
      request: cancelledRequest,
    });
  } catch (error) {
    console.error("Cancel request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel borrowing request due to a server error",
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

    if (request.borrower.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the borrower can request the return",
      });
    }

    const updatedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: request._id,
        borrower: req.user._id,
        status: "borrowed",
      },
      {
        $set: {
          status: "return_requested",
          returnRequestedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedRequest) {
      return res.status(409).json({
        success: false,
        message: "This borrowing request has already been updated",
      });
    }

    await createNotification({
      recipient: updatedRequest.owner,
      sender: req.user._id,
      request: updatedRequest._id,
      type: "item_returned",
      message:
        "The borrower has requested an item return. Please inspect and confirm.",
    });

    return res.status(200).json({
      success: true,
      message: "Return request sent to the lender for confirmation",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Return request error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit return request due to a server error",
    });
  }
};

const confirmReturn = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let completedRequest;

    await session.withTransaction(async () => {
      const request = await BorrowRequest.findById(req.params.id).session(
        session,
      );

      if (!request) {
        const error = new Error("Borrowing request not found");
        error.statusCode = 404;
        throw error;
      }

      // Only the lender can confirm the return
      if (request.owner.toString() !== req.user._id.toString()) {
        const error = new Error("Only the lender can confirm the return");
        error.statusCode = 403;
        throw error;
      }

      if (request.status !== "return_requested") {
        const error = new Error(
          "No pending return request is available for confirmation",
        );
        error.statusCode = 400;
        throw error;
      }

      const payment = await require("../models/Payment")
        .findOne({
          borrowRequest: request._id,
        })
        .session(session);

      if (!payment || payment.status !== "paid") {
        const error = new Error("Valid payment record not found");
        error.statusCode = 400;
        throw error;
      }

      if (
        request.depositStatus !==
          (payment.refundableDeposit > 0 ? "held" : "not_required") ||
        !Number.isSafeInteger(payment.refundableDeposit) ||
        payment.refundableDeposit < 0 ||
        payment.refundableDeposit > 500000 ||
        !Number.isSafeInteger(request.refundableDeposit) ||
        payment.refundableDeposit !== request.refundableDeposit
      ) {
        const error = new Error(
          "Deposit status or amount does not match the payment record",
        );
        error.statusCode = 400;
        throw error;
      }

      // Refund the deposit only if one was collected
      if (payment.refundableDeposit > 0) {
        const borrowerWallet =
          await require("../models/Wallet").findOneAndUpdate(
            {
              user: request.borrower,
              balance: {
                $lte: 10000000 - payment.refundableDeposit,
              },
            },
            {
              $inc: {
                balance: payment.refundableDeposit,
              },
            },
            {
              new: true,
              session,
            },
          );

        if (!borrowerWallet) {
          const error = new Error(
            "Borrower wallet not found or maximum wallet balance exceeded",
          );
          error.statusCode = 400;
          throw error;
        }

        await require("../models/WalletTransaction").create(
          [
            {
              wallet: borrowerWallet._id,
              type: "credit",
              category: "deposit_refund",
              amount: payment.refundableDeposit,
              balanceAfter: borrowerWallet.balance,
              borrowRequest: request._id,
              description: "Refundable deposit returned",
              idempotencyKey: `deposit-refund-${request._id}`,
            },
          ],
          { session },
        );
      }

      request.status = "completed";
      request.returnedAt = new Date();
      request.depositStatus =
        payment.refundableDeposit > 0 ? "refunded" : "not_required";
      request.paymentStatus = "paid";

      request.depositRefundedAt =
        payment.refundableDeposit > 0 ? new Date() : null;

      await request.save({ session });

      payment.status = "completed";
      payment.depositRefundedAt =
        payment.refundableDeposit > 0 ? new Date() : null;

      await payment.save({ session });

      completedRequest = request;
    });

    await createNotification({
      recipient: completedRequest.borrower,
      sender: req.user._id,
      request: completedRequest._id,
      type: "item_returned",
      message:
        "The lender confirmed the return. Your refundable deposit has been returned.",
    });

    return res.status(200).json({
      success: true,
      message:
        completedRequest.depositStatus === "refunded"
          ? "Return confirmed and refundable deposit refunded"
          : "Return confirmed successfully. No deposit refund was required",
      request: completedRequest,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;

    if (statusCode >= 500) {
      console.error("Confirm return error:", error);
    }

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode >= 500
          ? "Unable to confirm return due to a server error"
          : error.message,
    });
  } finally {
    await session.endSession();
  }
};

const reportReturnIssue = async (req, res) => {
  try {
    const { reason } = req.body;

    if (typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for the dispute",
      });
    }

    if (reason.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Reason cannot exceed 1000 characters",
      });
    }

    const request = await BorrowRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    if (request.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the lender can report a return issue",
      });
    }

    if (request.status !== "return_requested") {
      return res.status(400).json({
        success: false,
        message: "No pending return request to dispute",
      });
    }

    const disputedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: request._id,
        owner: req.user._id,
        status: "return_requested",
        disputeStatus: "none",
      },
      {
        $set: {
          status: "disputed",
          disputeStatus: "open",
          disputeReason: reason.trim(),
        },
        $push: {
          disputeEvidence: {
            submittedBy: req.user._id,
            message: reason.trim(),
            attachments: [],
            submittedAt: new Date(),
          },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!disputedRequest) {
      return res.status(409).json({
        success: false,
        message: "This return request has already been updated",
      });
    }

    await createNotification({
      recipient: request.borrower,
      sender: req.user._id,
      request: request._id,
      type: "item_returned",
      message: `The lender reported an issue with the returned item: ${reason.trim()}`,
    });

    return res.status(200).json({
      success: true,
      message: "Return issue reported. Deposit refund is on hold.",
      request,
    });
  } catch (error) {
    return res.status(500).json({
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

    if (request.status !== "paid" || request.paymentStatus !== "paid") {
      return res.status(400).json({
        success: false,
        message: "Borrower must complete payment before item handover",
      });
    }

    // Prevent handover before booking start date
    if (new Date() < request.startDate) {
      return res.status(400).json({
        success: false,
        message: "Handover cannot be confirmed before the booking start date",
      });
    }

    const updatedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: request._id,
        owner: req.user._id,
        status: "paid",
        paymentStatus: "paid",
        startDate: { $lte: new Date() },
      },
      {
        $set: {
          status: "borrowed",
          handedOverAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedRequest) {
      return res.status(409).json({
        success: false,
        message: "The borrowing request has already been updated",
      });
    }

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
        status: {
          $in: ["approved", "paid", "borrowed", "return_requested", "disputed"],
        },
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
  confirmReturn,
  reportReturnIssue,
  getMyBorrowings,
  getMyLending,
  getDashboardStats,
};
