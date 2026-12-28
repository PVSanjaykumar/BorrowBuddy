const mongoose = require("mongoose");
const Wallet = require("../models/Wallet");
const WalletTransaction = require("../models/WalletTransaction");

// GET LOGGED-IN USER'S WALLET
const getMyWallet = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({
      user: req.user._id,
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    res.status(200).json({
      success: true,
      wallet: {
        balance: wallet.balance,
        currency: wallet.currency,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET WALLET TRANSACTION HISTORY
const getWalletTransactions = async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({
      user: req.user._id,
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    const transactions = await WalletTransaction.find({
      wallet: wallet._id,
    })
      .populate("borrowRequest", "status startDate endDate")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

// ADD DEMO MONEY TO WALLET
const addDemoMoney = async (req, res, next) => {
  let session;

  try {
    session = await mongoose.startSession();
    const { amount } = req.body;

    if (
      typeof amount !== "number" ||
      !Number.isInteger(amount) ||
      amount <= 0 ||
      amount > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid amount between ₹1 and ₹1,00,000",
      });
    }

    if (process.env.DEMO_WALLET_ENABLED !== "true") {
      return res.status(403).json({
        success: false,
        message: "Demo wallet funding is currently disabled",
      });
    }

    let updatedWallet;

    await session.withTransaction(async () => {
      const wallet = await Wallet.findOneAndUpdate(
        {
          user: req.user._id,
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
        const error = new Error(
          "Wallet not found or maximum wallet balance exceeded",
        );
        error.statusCode = 400;
        throw error;
      }

      await WalletTransaction.create(
        [
          {
            wallet: wallet._id,
            type: "credit",
            category: "demo_funding",
            amount,
            balanceAfter: wallet.balance,
            description: "Demo money added to wallet",
            idempotencyKey: `demo-funding-${require("crypto").randomUUID()}`,
          },
        ],
        { session },
      );

      updatedWallet = wallet;
    });

    return res.status(200).json({
      success: true,
      message: `₹${amount} demo money added successfully`,
      wallet: {
        balance: updatedWallet.balance,
        currency: updatedWallet.currency,
      },
    });
  } catch (error) {
    next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  getMyWallet,
  getWalletTransactions,
  addDemoMoney,
};
