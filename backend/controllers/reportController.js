const mongoose = require("mongoose");

const Report = require("../models/Report");
const User = require("../models/User");
const Item = require("../models/Item");
const BorrowRequest = require("../models/BorrowRequest");

// Submit a report
const createReport = async (req, res) => {
  try {
    const { reportedUser, item, request, category, description } = req.body;

    // At least one report target is required
    if (!reportedUser && !item && !request) {
      return res.status(400).json({
        success: false,
        message: "Select a user, item, or borrowing request to report",
      });
    }

    if (!category || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category and description are required",
      });
    }

    // Validate supplied IDs
    const ids = [reportedUser, item, request].filter(Boolean);

    if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({
        success: false,
        message: "Invalid report reference ID",
      });
    }

    // Prevent reporting yourself
    if (reportedUser && reportedUser === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot report yourself",
      });
    }

    // Check referenced records exist
    if (reportedUser && !(await User.exists({ _id: reportedUser }))) {
      return res.status(404).json({
        success: false,
        message: "Reported user not found",
      });
    }

    if (item && !(await Item.exists({ _id: item }))) {
      return res.status(404).json({
        success: false,
        message: "Reported item not found",
      });
    }

    if (request) {
      const borrowingRequest = await BorrowRequest.findById(request);

      if (!borrowingRequest) {
        return res.status(404).json({
          success: false,
          message: "Borrowing request not found",
        });
      }

      const isParticipant =
        borrowingRequest.borrower.toString() === req.user._id.toString() ||
        borrowingRequest.owner.toString() === req.user._id.toString();

      if (!isParticipant) {
        return res.status(403).json({
          success: false,
          message: "You cannot report an unrelated borrowing request",
        });
      }
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: reportedUser || null,
      item: item || null,
      request: request || null,
      category,
      description,
    });

    res.status(201).json({
      success: true,
      message: "Report submitted successfully",
      report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get reports submitted by the logged-in user
const getMyReports = async (req, res) => {
  try {
    const reports = await Report.find({
      reporter: req.user._id,
    })
      .populate("reportedUser", "name email")
      .populate("item", "title")
      .populate("request", "status startDate endDate")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Admin: Get all reports
const getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "name email")
      .populate("reportedUser", "name email")
      .populate("item", "title")
      .populate("request", "status startDate endDate")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Admin: Update report status
const updateReportStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;

    const allowedStatuses = [
      "pending",
      "under_review",
      "resolved",
      "dismissed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report status",
      });
    }

    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found",
      });
    }

    if (adminNotes !== undefined) {
      if (typeof adminNotes !== "string" || adminNotes.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Admin notes must be a string under 1000 characters",
        });
      }

      report.adminNotes = adminNotes.trim();
    }

    report.status = status;

    await report.save();

    res.status(200).json({
      success: true,
      message: "Report updated successfully",
      report,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createReport,
  getMyReports,
  getAllReports,
  updateReportStatus,
};
