const mongoose = require("mongoose");
const BorrowRequest = require("../models/BorrowRequest");
const Payment = require("../models/Payment");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");

const payForBorrowRequest = async (req, res, next) => {
  let session;

  try {
    session = await mongoose.startSession();
    const { requestId } = req.params;
    let paymentResult;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid borrowing request ID",
      });
    }

    await session.withTransaction(async () => {
      const request = await BorrowRequest.findById(requestId).session(session);

      if (!request) {
        const error = new Error("Borrowing request not found");
        error.statusCode = 404;
        throw error;
      }

      if (request.borrower.toString() !== req.user._id.toString()) {
        const error = new Error("Only the borrower can make this payment");
        error.statusCode = 403;
        throw error;
      }

      if (request.borrower.toString() === request.owner.toString()) {
        const error = new Error("A user cannot pay for their own item");
        error.statusCode = 400;
        throw error;
      }

      if (request.status !== "approved") {
        const error = new Error("Only approved requests can be paid");
        error.statusCode = 400;
        throw error;
      }

      const existingPayment = await Payment.findOne({
        borrowRequest: request._id,
      }).session(session);

      if (existingPayment) {
        const error = new Error("This borrowing request has already been paid");
        error.statusCode = 409;
        throw error;
      }

      // Calculate rental days using calendar dates.
      const start = new Date(request.startDate);
      const end = new Date(request.endDate);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
      ) {
        const error = new Error("Invalid rental dates");
        error.statusCode = 400;
        throw error;
      }

      const startDay = Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate(),
      );

      const endDay = Date.UTC(
        end.getUTCFullYear(),
        end.getUTCMonth(),
        end.getUTCDate(),
      );

      const rentalDays = Math.ceil((endDay - startDay) / (1000 * 60 * 60 * 24));

      if (rentalDays < 1) {
        const error = new Error("Invalid rental duration");
        error.statusCode = 400;
        throw error;
      }

      const rentalAmount = rentalDays * request.dailyPrice;
      const refundableDeposit = request.refundableDeposit;
      const totalAmount = rentalAmount + refundableDeposit;

      if (totalAmount !== rentalAmount + refundableDeposit) {
        const error = new Error("Payment amount calculation mismatch");
        error.statusCode = 400;
        throw error;
      }

      if (
        !Number.isSafeInteger(request.dailyPrice) ||
        request.dailyPrice < 0 ||
        request.dailyPrice > 100000 ||
        !Number.isSafeInteger(refundableDeposit) ||
        refundableDeposit < 0 ||
        refundableDeposit > 500000 ||
        !Number.isSafeInteger(rentalDays) ||
        rentalDays < 1 ||
        !Number.isSafeInteger(rentalAmount) ||
        rentalAmount < 0 ||
        !Number.isSafeInteger(totalAmount) ||
        totalAmount <= 0
      ) {
        const error = new Error("Invalid payment amount");
        error.statusCode = 400;
        throw error;
      }

      // Deduct the total amount from the borrower's wallet.
      const borrowerWallet = await Wallet.findOneAndUpdate(
        {
          user: request.borrower,
          balance: { $gte: totalAmount },
        },
        {
          $inc: { balance: -totalAmount },
        },
        {
          new: true,
          session,
        },
      );

      if (!borrowerWallet) {
        const error = new Error("Insufficient wallet balance");
        error.statusCode = 400;
        throw error;
      }

      // Credit rental earnings to the lender.
      if (rentalAmount > 0) {
        const lenderWallet = await Wallet.findOneAndUpdate(
          {
            user: request.owner,
            balance: { $lte: 10000000 - rentalAmount },
          },
          {
            $inc: { balance: rentalAmount },
          },
          {
            new: true,
            session,
          },
        );

        if (!lenderWallet) {
          const error = new Error("Lender wallet not found");
          error.statusCode = 404;
          throw error;
        }

        await WalletTransaction.create(
          [
            {
              wallet: lenderWallet._id,
              type: "credit",
              category: "rental_earning",
              amount: rentalAmount,
              balanceAfter: lenderWallet.balance,
              borrowRequest: request._id,
              description: "Rental earnings received",
              idempotencyKey: `rental-earning-${request._id}`,
            },
          ],
          { session },
        );
      }

      // Record the borrower's rental debit.
      if (rentalAmount > 0) {
        await WalletTransaction.create(
          [
            {
              wallet: borrowerWallet._id,
              type: "debit",
              category: "rental_payment",
              amount: rentalAmount,
              balanceAfter: borrowerWallet.balance + refundableDeposit,
              borrowRequest: request._id,
              description: "Rental payment",
              idempotencyKey: `rental-payment-${request._id}`,
            },
          ],
          { session },
        );
      }

      // Record the refundable deposit separately.
      if (refundableDeposit > 0) {
        await WalletTransaction.create(
          [
            {
              wallet: borrowerWallet._id,
              type: "debit",
              category: "deposit_hold",
              amount: refundableDeposit,
              balanceAfter: borrowerWallet.balance,
              borrowRequest: request._id,
              description: "Refundable deposit held",
              idempotencyKey: `deposit-hold-${request._id}`,
            },
          ],
          { session },
        );
      }

      const [payment] = await Payment.create(
        [
          {
            borrowRequest: request._id,
            borrower: request.borrower,
            owner: request.owner,
            rentalAmount,
            refundableDeposit,
            totalAmount,
            status: "paid",
          },
        ],
        { session },
      );

      request.rentalDays = rentalDays;
      request.rentalAmount = rentalAmount;
      request.totalAmount = totalAmount;
      request.paymentStatus = "paid";
      request.paidAt = new Date();
      request.depositStatus = refundableDeposit > 0 ? "held" : "not_required";
      request.status = "paid";

      await request.save({ session });

      paymentResult = {
        payment,
        request,
        borrowerBalance: borrowerWallet.balance,
      };
    });

    if (!paymentResult) {
      throw new Error("Payment transaction was not completed");
    }

    return res.status(200).json({
      success: true,
      message: "Demo wallet payment successful",
      payment: paymentResult.payment,
      request: paymentResult.request,
      walletBalance: paymentResult.borrowerBalance,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;

    if (statusCode >= 500) {
      console.error("Payment processing error:", error);
    }

    return res.status(statusCode).json({
      success: false,
      message:
        statusCode >= 500
          ? "Payment failed due to a server error"
          : error.message,
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  payForBorrowRequest,
};
