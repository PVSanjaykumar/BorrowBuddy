const mongoose = require("mongoose");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const generateToken = require("../utils/generateToken");

// @desc Register a new user
// @route POST /api/auth/register
// @access Public

const registerUser = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { name, email, password, phone, city, locality, pinCode } = req.body;

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 50 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid name, email, or password",
      });
    }

    const optionalFields = {
      phone,
      city,
      locality,
      pinCode,
    };

    for (const [field, value] of Object.entries(optionalFields)) {
      if (value !== undefined && typeof value !== "string") {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }
    }

    if (
      phone?.length > 20 ||
      city?.length > 100 ||
      locality?.length > 100 ||
      pinCode?.length > 10
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more profile fields exceed the allowed length",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    let user;

    await session.withTransaction(async () => {
      const [createdUser] = await User.create(
        [
          {
            name,
            email: normalizedEmail,
            password,
            phone,
            city,
            locality,
            pinCode,
          },
        ],
        { session },
      );

      await Wallet.create(
        [
          {
            user: createdUser._id,
            balance: 5000,
            currency: "INR",
          },
        ],
        { session },
      );

      user = createdUser;
    });

    if (!user) {
      throw new Error("User registration transaction was not completed");
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message:
        "Registration successful. Your demo wallet has been created with ₹5,000.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    next(error);
  } finally {
    await session.endSession();
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length === 0 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Find user and explicitly include password
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Compare entered password with hashed password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate JWT
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        city: req.user.city,
        locality: req.user.locality,
        pinCode: req.user.pinCode,
        profileImage: req.user.profileImage,
        role: req.user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, city, locality, pinCode } = req.body;

    const locationFields = {
      city: 100,
      locality: 100,
      pinCode: 10,
    };

    for (const [field, maxLength] of Object.entries(locationFields)) {
      const value = req.body[field];

      if (
        value !== undefined &&
        (typeof value !== "string" || value.trim().length > maxLength)
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }
    }

    const updates = {};

    for (const field of ["name", "phone", "city", "locality", "pinCode"]) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields provided",
      });
    }

    if (
      name !== undefined &&
      (typeof name !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 50)
    ) {
      return res.status(400).json({
        success: false,
        message: "Name must contain between 2 and 50 characters",
      });
    }

    if (
      phone !== undefined &&
      (typeof phone !== "string" || phone.length > 20)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number",
      });
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        locality: user.locality,
        pinCode: user.pinCode,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
};
