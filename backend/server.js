require("dotenv").config();

const jwt = require("jsonwebtoken");
const User = require("./models/User");

const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Make Socket.IO available to other backend modules
app.set("io", io);

// Socket.IO JWT Authentication
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication error: Token missing"));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("Authentication service is not configured"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return next(new Error("Authentication error: Invalid user"));
    }

    socket.userId = user._id.toString();

    next();
  } catch (error) {
    next(new Error("Authentication error: Invalid or expired token"));
  }
});

const Chat = require("./models/Chat");
const Message = require("./models/Message");

// Track connected users and their active sockets
const onlineUsers = new Map();

// Track message rates per connected socket
const messageRateLimits = new Map();

const MESSAGE_LIMIT = 10;
const MESSAGE_WINDOW = 10 * 1000; // 10 seconds

// Store the last time each user disconnected
const lastSeenUsers = new Map();

const getOnlineUserIds = () => {
  return Array.from(onlineUsers.keys());
};

const broadcastOnlineUsers = () => {
  io.emit("onlineUsers", getOnlineUserIds());
};

// Socket.IO chat events
io.on("connection", (socket) => {
  console.log("Authenticated user connected:", socket.userId);

  // Clear lastSeen when the user reconnects
  User.findByIdAndUpdate(socket.userId, {
    lastSeen: null,
  }).catch((error) => {
    console.error("Unable to clear lastSeen:", error.message);
  });

  // Join the user's private notification room
  socket.join(`user:${socket.userId}`);

  // Register user connection
  if (!onlineUsers.has(socket.userId)) {
    onlineUsers.set(socket.userId, new Set());
  }

  onlineUsers.get(socket.userId).add(socket.id);

  broadcastOnlineUsers();
  socket.emit("onlineUsers", getOnlineUserIds());

  // Allow clients to request the latest online-user list
  socket.on("getOnlineUsers", () => {
    socket.emit("onlineUsers", getOnlineUserIds());
  });

  // Join an authorized chat room
  socket.on("joinChat", async (chatId, callback) => {
    try {
      if (typeof chatId !== "string") {
        return callback?.({
          success: false,
          message: "Invalid chat ID",
        });
      }

      const chat = await Chat.findById(chatId);

      if (!chat) {
        return callback?.({
          success: false,
          message: "Chat not found",
        });
      }

      const isParticipant = chat.participants.some(
        (id) => id.toString() === socket.userId,
      );

      if (!isParticipant) {
        return callback?.({
          success: false,
          message: "You are not allowed to join this chat",
        });
      }

      socket.join(chatId);

      callback?.({
        success: true,
        message: "Joined chat successfully",
      });
    } catch (error) {
      callback?.({
        success: false,
        message: "Unable to join chat",
      });
    }
  });

  socket.on("typing", (data) => {
    try {
      const { chatId, isTyping } = data || {};

      if (
        typeof chatId !== "string" ||
        typeof isTyping !== "boolean" ||
        !socket.rooms.has(chatId)
      ) {
        return;
      }

      socket.to(chatId).emit("userTyping", {
        chatId,
        userId: socket.userId,
        isTyping,
      });
    } catch (error) {
      console.error("Typing event error:", error.message);
    }
  });

  // Send a message
  socket.on("sendMessage", async (data, callback) => {
    try {
      const now = Date.now();
      const timestamps = messageRateLimits.get(socket.id) || [];

      const recentMessages = timestamps.filter(
        (timestamp) => now - timestamp < MESSAGE_WINDOW,
      );

      if (recentMessages.length >= MESSAGE_LIMIT) {
        return callback?.({
          success: false,
          message: "Too many messages. Please wait a few seconds.",
        });
      }

      recentMessages.push(now);
      messageRateLimits.set(socket.id, recentMessages);
      const { chatId, text } = data || {};

      if (
        typeof chatId !== "string" ||
        typeof text !== "string" ||
        !text.trim() ||
        text.trim().length > 2000
      ) {
        return callback?.({
          success: false,
          message: "Invalid message",
        });
      }

      const chat = await Chat.findById(chatId);

      if (!chat) {
        return callback?.({
          success: false,
          message: "Chat not found",
        });
      }

      const isParticipant = chat.participants.some(
        (id) => id.toString() === socket.userId,
      );

      if (!isParticipant) {
        return callback?.({
          success: false,
          message: "You cannot send messages in this chat",
        });
      }

      // Require the sender to join the authorized room first
      if (!socket.rooms.has(chatId)) {
        return callback?.({
          success: false,
          message: "Join the chat before sending messages",
        });
      }

      const message = await Message.create({
        chat: chatId,
        sender: socket.userId,
        text: text.trim(),
        readBy: [socket.userId],
      });

      await Chat.findByIdAndUpdate(chatId, {
        lastMessage: text.trim(),
        lastMessageAt: new Date(),
      });

      const populatedMessage = await Message.findById(message._id).populate(
        "sender",
        "name profileImage",
      );

      // Deliver to both participants in the room
      io.to(chatId).emit("newMessage", populatedMessage);

      // Check which recipients are currently connected to this chat
      const connectedSockets = await io.in(chatId).fetchSockets();

      const deliveredUserIds = [
        ...new Set(
          connectedSockets
            .map((connectedSocket) => connectedSocket.userId)
            .filter((userId) => userId && userId !== socket.userId),
        ),
      ];

      // Save delivery acknowledgement
      if (deliveredUserIds.length > 0) {
        await Message.findByIdAndUpdate(message._id, {
          $addToSet: {
            deliveredTo: { $each: deliveredUserIds },
          },
        });

        // Notify chat participants about delivery
        io.to(chatId).emit("messageDelivered", {
          messageId: message._id.toString(),
          deliveredTo: deliveredUserIds,
        });
      }

      // Notify the other participants about the new unread message
      const recipientIds = chat.participants
        .map((id) => id.toString())
        .filter((id) => id !== socket.userId);

      recipientIds.forEach((recipientId) => {
        io.to(`user:${recipientId}`).emit("chatUnreadUpdate", {
          chatId,
          senderId: socket.userId,
        });
      });

      callback?.({
        success: true,
        message: populatedMessage,
      });
    } catch (error) {
      console.error("Send message error:", error.message);

      callback?.({
        success: false,
        message: "Unable to send message",
      });
    }
  });

  socket.on("disconnect", () => {
    messageRateLimits.delete(socket.id);
    console.log("User disconnected:", socket.userId);

    const userSockets = onlineUsers.get(socket.userId);

    if (userSockets) {
      userSockets.delete(socket.id);

      // Mark offline only when all connections are closed
      if (userSockets.size === 0) {
        onlineUsers.delete(socket.userId);

        const lastSeen = new Date();

        lastSeenUsers.set(socket.userId, lastSeen);

        // Save lastSeen in MongoDB
        User.findByIdAndUpdate(socket.userId, {
          lastSeen,
        }).catch((error) => {
          console.error("Unable to save lastSeen:", error.message);
        });
      }
    }

    broadcastOnlineUsers();
  });
});

const startServer = async () => {
  try {
    await connectDB();

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Socket.IO is ready");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
