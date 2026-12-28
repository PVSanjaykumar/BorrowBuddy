
const express = require("express");

const {
  getMyWallet,
  getWalletTransactions,
  addDemoMoney,
} = require("../controllers/walletController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// All wallet routes require authentication
router.use(protect);

// Get logged-in user's wallet
router.get("/", getMyWallet);

// Get wallet transaction history
router.get("/transactions", getWalletTransactions);

// Add demo money to wallet
router.post("/add-demo-money", addDemoMoney);

module.exports = router;
