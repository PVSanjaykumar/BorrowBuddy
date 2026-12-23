
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createOrGetChat,
  getMyChats,
  getMessages,
  markMessagesAsRead,
  getUnreadCount,
  getChatParticipantStatus,
} = require("../controllers/chatController");

router.use(protect);

router.post("/", createOrGetChat);
router.get("/", getMyChats);
router.get("/unread-count", getUnreadCount);
router.get("/:chatId/participant-status", getChatParticipantStatus);
router.get("/:chatId/messages", getMessages);
router.patch("/:chatId/read", markMessagesAsRead);

module.exports = router;
