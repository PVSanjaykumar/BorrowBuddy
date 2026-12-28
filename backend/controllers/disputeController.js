const mongoose = require("mongoose");

const BorrowRequest = require("../models/BorrowRequest");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");
const Payment = require("../models/Payment");

// Submit evidence or a response to an open dispute
const submitDisputeEvidence = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, attachments = [] } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing request ID",
      });
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide an explanation of up to 1000 characters",
      });
    }

    if (!Array.isArray(attachments) || attachments.length > 5) {
      return res.status(400).json({
        success: false,
        message: "You can submit a maximum of 5 evidence attachments",
      });
    }

    const safeAttachments = attachments.filter(
      (path) =>
        typeof path === "string" &&
        path.length <= 500 &&
        path.startsWith("/uploads/") &&
        !path.includes(".."),
    );

    if (safeAttachments.length !== attachments.length) {
      return res.status(400).json({
        success: false,
        message: "Invalid evidence attachment URL",
      });
    }

    const request = await BorrowRequest.findById(id);

    if (request && request.disputeEvidence.length >= 20) {
      return res.status(400).json({
        success: false,
        message: "Maximum 20 evidence submissions allowed for this dispute",
      });
    }

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    const userId = req.user._id.toString();

    const isBorrower = request.borrower.toString() === userId;
    const isOwner = request.owner.toString() === userId;

    if (!isBorrower && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not part of this dispute",
      });
    }

    if (request.status !== "disputed" || request.disputeStatus !== "open") {
      return res.status(400).json({
        success: false,
        message: "This dispute is not open",
      });
    }

    // Atomic update: evidence can only be added while the dispute is open.
    const updatedRequest = await BorrowRequest.findOneAndUpdate(
      {
        _id: id,
        status: "disputed",
        disputeStatus: "open",
        $expr: {
          $lt: [{ $size: { $ifNull: ["$disputeEvidence", []] } }, 20],
        },
      },
      {
        $push: {
          disputeEvidence: {
            submittedBy: req.user._id,
            message: message.trim(),
            attachments: safeAttachments,
            submittedAt: new Date(),
          },
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedRequest) {
      return res.status(400).json({
        success: false,
        message: "This dispute has already been resolved",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Dispute evidence submitted successfully",
      evidence: updatedRequest.disputeEvidence,
    });
  } catch (error) {
    console.error("Submit dispute evidence error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit dispute evidence",
    });
  }
};

// View dispute details
const getDisputeDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing request ID",
      });
    }

    const request = await BorrowRequest.findById(id)
      .populate("borrower", "name email")
      .populate("owner", "name email")
      .populate("disputeEvidence.submittedBy", "name");

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing request not found",
      });
    }

    const userId = req.user._id.toString();

    const isBorrower = request.borrower?._id?.toString() === userId;

    const isOwner = request.owner?._id?.toString() === userId;

    const isAdmin = req.user.role === "admin";

    if (!isBorrower && !isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    if (request.disputeStatus === "none" || !request.disputeStatus) {
      return res.status(400).json({
        success: false,
        message: "No dispute exists for this request",
      });
    }

    return res.status(200).json({
      success: true,
      dispute: {
        requestId: request._id,
        status: request.disputeStatus,
        reason: request.disputeReason,
        evidence: request.disputeEvidence,
        resolution: request.disputeResolution,
        adminDecisionNotes: request.adminDecisionNotes,
        resolvedAt: request.disputeResolvedAt,
      },
    });
  } catch (error) {
    console.error("Get dispute details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dispute details",
    });
  }
};

// Get all open disputes for the admin dashboard
const getOpenDisputes = async (req, res) => {
  try {
    const disputes = await BorrowRequest.find({
      status: "disputed",
      disputeStatus: "open",
    })
      .populate("item", "title images")
      .populate("borrower", "name email")
      .populate("owner", "name email")
      .populate("disputeEvidence.submittedBy", "name")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: disputes.length,
      disputes,
    });
  } catch (error) {
    console.error("Get open disputes error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve open disputes",
    });
  }
};

// Admin makes the final dispute decision
const resolveDispute = async (req, res) => {
  let session;

  try {
    const { id } = req.params;
    const { decision, notes = "" } = req.body;

    if (typeof decision !== "string" || typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid dispute resolution data",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing request ID",
      });
    }

    if (!["refund", "forfeit"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be refund or forfeit",
      });
    }

    if (typeof notes !== "string" || notes.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Decision notes cannot exceed 1000 characters",
      });
    }

    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      const request = await BorrowRequest.findById(id).session(session);

      if (!request) {
        const error = new Error("Borrowing request not found");
        error.statusCode = 404;
        throw error;
      }

      if (request.status !== "disputed" || request.disputeStatus !== "open") {
        const error = new Error("This dispute is not open");
        error.statusCode = 400;
        throw error;
      }

      if (request.depositStatus !== "held") {
        const error = new Error("Refundable deposit is not held");
        error.statusCode = 400;
        throw error;
      }

      const payment = await Payment.findOne({
        borrowRequest: request._id,
      }).session(session);

      if (
        !payment ||
        !["paid", "disputed"].includes(payment.status) ||
        payment.depositRefundedAt
      ) {
        const error = new Error(
          "Payment is not eligible for dispute resolution",
        );
        error.statusCode = 400;
        throw error;
      }

      // Confirm that the payment belongs to this borrowing request.
      if (
        payment.borrower.toString() !== request.borrower.toString() ||
        payment.owner.toString() !== request.owner.toString()
      ) {
        const error = new Error(
          "Payment participants do not match the borrowing request",
        );
        error.statusCode = 400;
        throw error;
      }

      // Verify the deposit amount in both records.
      const amount = payment.refundableDeposit;

      if (
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        amount > 500000 ||
        !Number.isSafeInteger(request.refundableDeposit) ||
        amount !== request.refundableDeposit
      ) {
        const error = new Error(
          "Invalid or mismatched refundable deposit amount",
        );
        error.statusCode = 400;
        throw error;
      }

      const recipient =
        decision === "refund" ? request.borrower : request.owner;

      // Atomically claim the open dispute before transferring the money.
      const now = new Date();

      const updatedRequest = await BorrowRequest.findOneAndUpdate(
        {
          _id: request._id,
          status: "disputed",
          disputeStatus: "open",
          depositStatus: "held",
        },
        {
          $set: {
            disputeStatus: "resolved",
            disputeResolution: decision,
            adminDecisionNotes: notes.trim(),
            disputeResolvedBy: req.user._id,
            disputeResolvedAt: now,
            depositStatus: decision === "refund" ? "refunded" : "forfeited",
            status: "completed",
            paymentStatus: "paid",
            ...(decision === "refund" ? { depositRefundedAt: now } : {}),
          },
        },
        {
          new: true,
          session,
        },
      );

      if (!updatedRequest) {
        const error = new Error("This dispute has already been resolved");
        error.statusCode = 400;
        throw error;
      }

      const wallet = await Wallet.findOneAndUpdate(
        {
          user: recipient,
          balance: { $lte: 10000000 - amount },
        },
        {
          $inc: { balance: amount },
        },
        {
          new: true,
          session,
        },
      );

      if (!wallet) {
        const error = new Error("Recipient wallet not found");
        error.statusCode = 404;
        throw error;
      }

      await WalletTransaction.create(
        [
          {
            wallet: wallet._id,
            type: "credit",
            category:
              decision === "refund" ? "deposit_refund" : "deposit_forfeiture",
            amount,
            balanceAfter: wallet.balance,
            borrowRequest: request._id,
            description:
              decision === "refund"
                ? "Refundable deposit returned after admin dispute review"
                : "Refundable deposit forfeited to lender after admin dispute review",
            idempotencyKey: `dispute-resolution-${request._id}`,
          },
        ],
        { session },
      );

      payment.status = "completed";

      if (decision === "refund") {
        payment.depositRefundedAt = now;
      }

      await payment.save({ session });

      result = {
        amount,
        recipientBalance: wallet.balance,
      };
    });

    if (!result) {
      throw new Error("Dispute resolution transaction was not completed");
    }

    return res.status(200).json({
      success: true,
      message:
        decision === "refund"
          ? "Deposit refunded to borrower successfully"
          : "Deposit forfeited to lender successfully",
      decision,
      amount: result.amount,
      recipientBalance: result.recipientBalance,
    });
  } catch (error) {
    console.error("Resolve dispute error:", error);

    const statusCode = error.statusCode || 500;

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode >= 500
          ? "Unable to resolve dispute due to a server error"
          : error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  submitDisputeEvidence,
  getDisputeDetails,
  getOpenDisputes,
  resolveDispute,
};
