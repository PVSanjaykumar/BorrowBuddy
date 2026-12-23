
const Review = require("../models/Review");
const BorrowRequest = require("../models/BorrowRequest");
const User = require("../models/User");

// Submit a review
const createReview = async (req, res) => {
  try {
    const { borrowRequestId, rating, comment } = req.body;
    const reviewerId = req.user._id;

    if (!borrowRequestId || !rating) {
      return res.status(400).json({
        success: false,
        message: "Transaction and rating are required."
      });
    }

    if (!Number.isInteger(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5."
      });
    }

    if (comment && comment.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Review cannot exceed 500 characters."
      });
    }

    const request = await BorrowRequest.findById(borrowRequestId);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrowing transaction not found."
      });
    }

    if (request.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Reviews are allowed only after completion."
      });
    }

    const isBorrower =
      request.borrower.toString() === reviewerId.toString();

    const isOwner =
      request.owner.toString() === reviewerId.toString();

    if (!isBorrower && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You did not participate in this transaction."
      });
    }

    const revieweeId = isBorrower
      ? request.owner
      : request.borrower;

    const review = await Review.create({
      reviewer: reviewerId,
      reviewee: revieweeId,
      borrowRequest: request._id,
      rating: Number(rating),
      comment: comment?.trim() || ""
    });

    // Recalculate the recipient's average rating
    const ratingStats = await Review.aggregate([
      {
        $match: {
          reviewee: revieweeId
        }
      },
      {
        $group: {
          _id: "$reviewee",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 }
        }
      }
    ]);

    const stats = ratingStats[0];

    await User.findByIdAndUpdate(revieweeId, {
      averageRating: Number(stats.averageRating.toFixed(1)),
      totalReviews: stats.totalReviews
    });

    res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this transaction."
      });
    }

    console.error("Create review error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit review."
    });
  }
};


// Get reviews received by a user
const getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      reviewee: req.params.userId
    })
      .populate("reviewer", "name profileImage")
      .populate("borrowRequest", "item")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      reviews
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getMyReview = async (req, res) => {
  try {
    const review = await Review.findOne({
      reviewer: req.user._id,
      borrowRequest: req.params.borrowRequestId
    });

    res.status(200).json({
      success: true,
      reviewed: Boolean(review),
      review
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


module.exports = {
  createReview,
  getUserReviews,
  getMyReview
};
