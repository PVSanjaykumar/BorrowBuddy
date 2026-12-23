const Chat = require("../models/Chat");
const Message = require("../models/Message");
const BorrowRequest = require("../models/BorrowRequest");

// 1. Create or retrieve a chat for a borrowing request
exports.createOrGetChat = async (req, res) => {
  try {
    const { borrowRequestId } = req.body;

    if (!borrowRequestId) {
      return res.status(400).json({
        success: false,
        message: "Borrow request ID is required",
      });
    }

    const request = await BorrowRequest.findById(borrowRequestId);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Borrow request not found",
      });
    }

    const userId = req.user._id.toString();
    const borrowerId = request.borrower.toString();
    const ownerId = request.owner.toString();

    if (userId !== borrowerId && userId !== ownerId) {
      return res.status(403).json({
        success: false,
        message: "You are not part of this borrowing request",
      });
    }

    let chat = await Chat.findOne({
      borrowRequest: borrowRequestId,
    }).populate("participants", "name profileImage");

    if (!chat) {
      chat = await Chat.create({
        borrowRequest: borrowRequestId,
        participants: [request.borrower, request.owner],
      });

      chat = await chat.populate("participants", "name profileImage");
    }

    return res.status(200).json({
      success: true,
      chat,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 2. Get all chats for the logged-in user
exports.getMyChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.user._id,
    })
      .populate("participants", "name profileImage")
      .populate("borrowRequest", "status item")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      chats,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 3. Get messages from a chat

exports.getMessages = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    const currentUserId = req.user._id.toString();

    const isParticipant = chat.participants.some(
      (id) => id.toString() === currentUserId,
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this chat",
      });
    }

    // Mark incoming messages as delivered when the recipient opens the chat
    const deliveryResult = await Message.updateMany(
      {
        chat: chat._id,
        sender: { $ne: req.user._id },
        deliveredTo: { $ne: req.user._id },
      },
      {
        $addToSet: {
          deliveredTo: req.user._id,
        },
      },
    );

    // Notify senders that their messages have been delivered
    if (deliveryResult.modifiedCount > 0) {
      const io = req.app.get("io");

      if (io) {
        const updatedMessages = await Message.find({
          chat: chat._id,
          sender: { $ne: req.user._id },
          deliveredTo: req.user._id,
        }).select("_id sender");

        updatedMessages.forEach((message) => {
          io.to(`user:${message.sender.toString()}`).emit("messageDelivered", {
            messageId: message._id.toString(),
            deliveredTo: [currentUserId],
          });
        });
      }
    }

    const messages = await Message.find({
      chat: chat._id,
    })
      .populate("sender", "name profileImage")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    console.error("Get messages error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 4. Mark messages as read
// 4. Mark messages as read and notify senders in real time
exports.markMessagesAsRead = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    const currentUserId = req.user._id.toString();

    const isParticipant = chat.participants.some(
      (id) => id.toString() === currentUserId,
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this chat",
      });
    }

    // Find only unread messages before updating them
    const unreadMessages = await Message.find({
      chat: chat._id,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    }).select("_id sender");

    // Mark messages as read
    await Message.updateMany(
      {
        chat: chat._id,
        sender: { $ne: req.user._id },
        readBy: { $ne: req.user._id },
      },
      {
        $addToSet: {
          readBy: req.user._id,
        },
      },
    );

    // Notify each sender immediately
    const io = req.app.get("io");

    if (io && unreadMessages.length > 0) {
      unreadMessages.forEach((message) => {
        io.to(`user:${message.sender.toString()}`).emit("messageSeen", {
          messageId: message._id.toString(),
          readBy: [currentUserId],
          chatId: chat._id.toString(),
        });
      });
    }

    // Refresh unread count on all connected sessions of this user
    if (io) {
      io.to(`user:${currentUserId}`).emit("chatUnreadUpdate");
    }

    return res.status(200).json({
      success: true,
      message: "Messages marked as read",
    });
  } catch (error) {
    console.error("Mark messages as read error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 5. Get total unread messages for the logged-in user
exports.getUnreadCount = async (req, res) => {
  try {
    // Find all chats where the logged-in user is a participant
    const chats = await Chat.find({
      participants: req.user._id,
    }).select("_id");

    const chatIds = chats.map((chat) => chat._id);

    // Count messages sent by others that the user hasn't read
    const unreadCount = await Message.countDocuments({
      chat: { $in: chatIds },
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id },
    });

    return res.status(200).json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// 6. Get last seen of the other participant in a chat
exports.getChatParticipantStatus = async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    const isParticipant = chat.participants.some(
      (id) => id.toString() === req.user._id.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this chat",
      });
    }

    const otherUserId = chat.participants.find(
      (id) => id.toString() !== req.user._id.toString(),
    );

    const User = require("../models/User");

    const otherUser = await User.findById(otherUserId).select("name lastSeen");

    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: "Chat participant not found",
      });
    }

    return res.status(200).json({
      success: true,
      participant: {
        id: otherUser._id,
        name: otherUser.name,
        lastSeen: otherUser.lastSeen,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
