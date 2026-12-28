const express = require("express");
const { body } = require("express-validator");

const { protect } = require("../middleware/authMiddleware");

const {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
} = require("../controllers/authController");
const validateRequest = require("../middleware/validateMiddleware");

const router = express.Router();

const { rateLimit } = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

// POST /api/auth/register
router.post(
  "/register",
  authLimiter,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage("Name must contain 2 to 50 characters"),

    body("email")
      .trim()
      .isEmail()
      .withMessage("Enter a valid email address")
      .normalizeEmail(),

    body("password")
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage("Password must contain 8 to 72 characters"),

    body("phone")
      .optional()
      .trim()
      .isMobilePhone("any")
      .withMessage("Enter a valid phone number"),

    body("city").optional().trim().isLength({ max: 100 }),

    body("locality").optional().trim().isLength({ max: 100 }),

    body("pinCode").optional().trim().isLength({ max: 10 }),
  ],
  validateRequest,
  registerUser,
);

router.post(
  "/login",
  authLimiter,
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Enter a valid email address")
      .normalizeEmail(),

    body("password").notEmpty().withMessage("Password is required"),
  ],
  validateRequest,
  loginUser,
);

router.get("/me", protect, getMe);

router.put(
  "/profile",
  protect,
  [
    body("name")
      .optional()
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage("Name must contain 2 to 50 characters"),

    body("phone")
      .optional()
      .trim()
      .isMobilePhone("any")
      .withMessage("Enter a valid phone number"),

    body("city").optional().trim().isLength({ max: 100 }),

    body("locality").optional().trim().isLength({ max: 100 }),

    body("pinCode").optional().trim().isLength({ max: 10 }),
  ],
  validateRequest,
  updateProfile,
);

module.exports = router;
