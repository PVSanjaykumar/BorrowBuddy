import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  MessageCircle,
  Send,
  Search,
  ArrowLeft,
  Circle,
  RefreshCw,
} from "lucide-react";

import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import { connectSocket, getSocket } from "../services/socket";

function Chat() {
  const [searchParams] = useSearchParams();
  const requestedChatId = searchParams.get("chatId");
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(
    () => getSocket()?.connected ?? false,
  );
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [participantLastSeen, setParticipantLastSeen] = useState(null);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Get logged-in user ID
  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await API.get("/auth/me");
        setCurrentUserId(
          response.data.user?.id ||
            response.data.user?._id ||
            response.data._id ||
            "",
        );

        console.log("Logged-in user response:", response.data);

        console.log(
          "User object:",
          JSON.stringify(response.data.user, null, 2),
        );
        console.log("User object keys:", Object.keys(response.data.user || {}));
        console.log(
          "Current user ID:",
          response.data.user?._id || response.data._id,
        );
      } catch (err) {
        console.error("Unable to load user:", err);
      }
    };

    loadUser();
  }, []);

  // Fetch conversations
  const fetchChats = async () => {
    try {
      setError("");
      const response = await API.get("/chats");
      setChats(response.data.chats || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadChats = async () => {
      try {
        const response = await API.get("/chats");

        if (!ignore) {
          const fetchedChats = response.data.chats || [];

          console.log("Fetched chats:", fetchedChats);
          console.log(
            "Chat participants:",
            fetchedChats.map((chat) => chat.participants),
          );

          setChats(fetchedChats);

          const selectedChat = requestedChatId
            ? fetchedChats.find((chat) => chat._id === requestedChatId)
            : null;

          setActiveChat(selectedChat || fetchedChats[0] || null);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load conversations.",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadChats();

    return () => {
      ignore = true;
    };
  }, [requestedChatId]);

  // Connect to Socket.IO
  // Use the globally managed Socket.IO connection
  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleOnlineUsers = (users) => {
      setOnlineUsers(users);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("onlineUsers", handleOnlineUsers);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("onlineUsers", handleOnlineUsers);
      socketRef.current = null;
    };
  }, []);

  // Select the first conversation when available

  // Fetch messages and join selected chat room
  useEffect(() => {
    if (!activeChat?._id) return;

    let ignore = false;

    const loadMessages = async () => {
      try {
        setMessagesLoading(true);

        const response = await API.get(`/chats/${activeChat._id}/messages`);

        if (!ignore) {
          setMessages(response.data.messages || []);

          await API.patch(`/chats/${activeChat._id}/read`);
          window.dispatchEvent(new Event("borrowbuddy:counts-refresh"));
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load chat messages.",
          );
        }
      } finally {
        if (!ignore) setMessagesLoading(false);
      }
    };

    loadMessages();

    const joinRoom = () => {
      socketRef.current?.emit("joinChat", activeChat._id, (result) => {
        if (!result?.success) {
          setError(result?.message || "Unable to join conversation.");
        }
      });
    };

    const socket = socketRef.current;

    if (socket?.connected) {
      joinRoom();
    } else if (socket) {
      socket.on("connect", joinRoom);
    }

    return () => {
      ignore = true;
      socket?.off("connect", joinRoom);
    };
  }, [activeChat?._id]);

  // Receive real-time messages
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;

    const handleUserTyping = (data) => {
      if (data.chatId !== activeChat?._id) return;

      if (data.userId !== currentUserId) {
        setIsOtherTyping(data.isTyping);
      }
    };

    socket.on("userTyping", handleUserTyping);

    const handleNewMessage = async (message) => {
      if (
        message.chat !== activeChat?._id &&
        message.chat?._id !== activeChat?._id
      ) {
        return;
      }

      setMessages((previous) => {
        if (previous.some((item) => item._id === message._id)) {
          return previous;
        }

        return [...previous, message];
      });

      if (message.sender?._id !== currentUserId) {
        try {
          await API.patch(`/chats/${activeChat._id}/read`);
          window.dispatchEvent(new Event("borrowbuddy:counts-refresh"));
        } catch (err) {
          console.error("Unable to mark message as read:", err);
        }
      }

      fetchChats();
    };

    socket.on("newMessage", handleNewMessage);

    const handleMessageDelivered = (data) => {
      setMessages((previous) =>
        previous.map((message) => {
          if (message._id !== data.messageId) return message;

          const existingIds = (message.deliveredTo || []).map((id) =>
            String(id._id || id),
          );

          const updatedIds = [
            ...new Set([...existingIds, ...data.deliveredTo.map(String)]),
          ];

          return {
            ...message,
            deliveredTo: updatedIds,
          };
        }),
      );
    };

    socket.on("messageDelivered", handleMessageDelivered);

    const handleMessageSeen = (data) => {
      setMessages((previous) =>
        previous.map((message) =>
          message._id === data.messageId
            ? {
                ...message,
                readBy: [
                  ...new Set([
                    ...(message.readBy || []).map((id) => String(id._id || id)),
                    ...data.readBy.map(String),
                  ]),
                ],
              }
            : message,
        ),
      );
    };

    socket.on("messageSeen", handleMessageSeen);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("userTyping", handleUserTyping);
      socket.off("messageDelivered", handleMessageDelivered);
      return () => {
        socket.off("newMessage", handleNewMessage);
        socket.off("userTyping", handleUserTyping);
        socket.off("messageDelivered", handleMessageDelivered);
        socket.off("messageSeen", handleMessageSeen);
      };
    };
  }, [activeChat?._id, currentUserId]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Find the other participant
  const getOtherParticipant = (chat) => {
    if (!currentUserId || !chat?.participants?.length) {
      return null;
    }

    return (
      chat.participants.find(
        (person) => String(person._id) !== String(currentUserId),
      ) || null
    );
  };

  const handleTyping = (value) => {
    setMessageText(value);

    const socket = socketRef.current;

    if (!socket?.connected || !activeChat?._id) return;

    socket.emit("typing", {
      chatId: activeChat._id,
      isTyping: true,
    });

    clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing", {
        chatId: activeChat._id,
        isTyping: false,
      });
    }, 1200);
  };

  // Send message
  const handleSendMessage = (e) => {
    e.preventDefault();

    const text = messageText.trim();

    clearTimeout(typingTimeoutRef.current);

    socketRef.current?.emit("typing", {
      chatId: activeChat?._id,
      isTyping: false,
    });

    const socket = socketRef.current;

    if (!text || !activeChat || sending) return;

    if (!socket?.connected) {
      setError("Chat connection lost. Please reconnect.");
      return;
    }

    setSending(true);
    setError("");

    socket.emit(
      "sendMessage",
      {
        chatId: activeChat._id,
        text,
      },
      (result) => {
        setSending(false);

        if (!result?.success) {
          setError(result?.message || "Message could not be sent.");
          return;
        }

        setMessageText("");
      },
    );
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredChats = chats.filter((chat) => {
    const person = getOtherParticipant(chat);

    return person?.name?.toLowerCase().includes(search.toLowerCase());
  });

  const otherParticipant = activeChat ? getOtherParticipant(activeChat) : null;

  const isParticipantOnline = otherParticipant
    ? onlineUsers.includes(String(otherParticipant._id))
    : false;

  // Fetch participant's last seen information
  useEffect(() => {
    if (!activeChat?._id || !otherParticipant?._id) return;

    let ignore = false;

    const fetchParticipantStatus = async () => {
      try {
        if (onlineUsers.includes(String(otherParticipant._id))) return;

        const response = await API.get(
          `/chats/${activeChat._id}/participant-status`,
        );

        if (!ignore) {
          setParticipantLastSeen(response.data.participant?.lastSeen || null);
        }
      } catch (error) {
        console.error("Unable to fetch participant status:", error);
      }
    };

    fetchParticipantStatus();

    return () => {
      ignore = true;
    };
  }, [activeChat?._id, otherParticipant?._id, onlineUsers]);

  const formatLastSeen = (date) => {
    if (!date) return "Offline";

    const lastSeenDate = new Date(date);

    if (Number.isNaN(lastSeenDate.getTime())) return "Offline";

    const now = new Date();
    const isToday = lastSeenDate.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    const isYesterday =
      lastSeenDate.toDateString() === yesterday.toDateString();

    const time = lastSeenDate.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (isToday) return `Last seen today at ${time}`;
    if (isYesterday) return `Last seen yesterday at ${time}`;

    return `Last seen ${lastSeenDate.toLocaleDateString("en-IN")} at ${time}`;
  };

  return (
    <div className="min-h-screen bg-[#F8F7FF] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="mb-7">
          <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
            <MessageCircle size={16} />
            BORROWBUDDY MESSAGING
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
            Messages
          </h1>

          <p className="text-slate-500 mt-2">
            Stay connected with your borrowing and lending partners.
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white border border-indigo-100 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-[320px_1fr] min-h-[600px]">
          {/* Conversation list */}
          <aside
            className={`border-r border-indigo-50 ${
              activeChat ? "hidden md:block" : "block"
            }`}
          >
            <div className="p-5 border-b border-indigo-50">
              <h2 className="font-bold text-indigo-950 text-lg">
                Conversations
              </h2>

              <div className="mt-4 relative">
                <Search
                  size={17}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-sm outline-none focus:border-violet-400"
                />
              </div>
            </div>

            {loading ? (
              <Loader message="Loading conversations..." />
            ) : error && chats.length === 0 ? (
              <div className="p-5 text-center">
                <button
                  onClick={fetchChats}
                  className="text-violet-700 font-semibold text-sm"
                >
                  <RefreshCw size={15} className="inline mr-1" />
                  Try Again
                </button>
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="p-7 text-center">
                <MessageCircle size={35} className="mx-auto text-violet-300" />

                <p className="font-semibold text-indigo-950 mt-3">
                  No conversations yet
                </p>

                <p className="text-sm text-slate-400 mt-1">
                  Your borrowing conversations will appear here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredChats.map((chat) => {
                  const person = getOtherParticipant(chat);
                  const selected = activeChat?._id === chat._id;

                  return (
                    <button
                      key={chat._id}
                      onClick={() => {
                        setError("");
                        setActiveChat(chat);
                      }}
                      className={`w-full text-left p-4 flex items-center gap-3 hover:bg-violet-50 transition ${
                        selected ? "bg-violet-50" : ""
                      }`}
                    >
                      <div className="w-11 h-11 shrink-0 rounded-full bg-linear-to-br from-indigo-800 to-violet-600 text-white flex items-center justify-center font-bold">
                        {person?.name?.charAt(0)?.toUpperCase() || "U"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-indigo-950 truncate">
                          {person?.name || "BorrowBuddy User"}
                        </p>

                        <p className="text-xs text-slate-500 truncate mt-1">
                          {chat.lastMessage || "Start a conversation"}
                        </p>
                      </div>

                      {selected && (
                        <Circle
                          size={9}
                          className="fill-violet-600 text-violet-600"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Chat window */}
          <section
            className={`flex flex-col min-w-0 ${
              activeChat ? "flex" : "hidden md:flex"
            }`}
          >
            {activeChat ? (
              <>
                {/* Chat header */}
                <div className="p-4 sm:p-5 border-b border-indigo-50 flex items-center gap-3">
                  <button
                    onClick={() => setActiveChat(null)}
                    className="md:hidden p-2 rounded-lg hover:bg-violet-50"
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={20} />
                  </button>

                  <div className="w-11 h-11 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center font-bold">
                    {otherParticipant?.name?.charAt(0)?.toUpperCase() || "U"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-indigo-950 truncate">
                      {otherParticipant?.name || "BorrowBuddy User"}
                    </h2>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isParticipantOnline
                            ? "bg-emerald-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {isParticipantOnline
                        ? "Online"
                        : formatLastSeen(participantLastSeen)}
                    </p>
                  </div>

                  <MessageCircle size={22} className="text-violet-600" />
                </div>

                {/* Messages */}
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-[#FCFBFF] min-h-[350px] max-h-[550px]">
                  {messagesLoading ? (
                    <Loader message="Loading messages..." />
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-12">
                      <div className="w-16 h-16 rounded-2xl bg-violet-50 flex items-center justify-center">
                        <MessageCircle size={30} className="text-violet-500" />
                      </div>

                      <h3 className="font-bold text-indigo-950 mt-4">
                        Start a conversation
                      </h3>

                      <p className="text-sm text-slate-400 mt-1">
                        Send your first message to get started.
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const senderId = message.sender?._id || message.sender;

                      const isMine = senderId?.toString() === currentUserId;

                      return (
                        <div
                          key={message._id}
                          className={`flex ${
                            isMine ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${
                              isMine
                                ? "bg-indigo-800 text-white rounded-br-sm"
                                : "bg-white border border-indigo-100 text-indigo-950 rounded-bl-sm"
                            }`}
                          >
                            {/* Sender name */}
                            <p
                              className={`text-xs font-bold mb-1 ${
                                isMine ? "text-violet-200" : "text-violet-700"
                              }`}
                            >
                              {isMine
                                ? "You"
                                : message.sender?.name ||
                                  otherParticipant?.name ||
                                  "User"}
                            </p>

                            {/* Message text */}
                            <p className="text-sm leading-6 whitespace-pre-wrap break-words">
                              {message.text}
                            </p>

                            {/* Timestamp and read status */}
                            <p
                              className={`text-[10px] mt-2 text-right ${
                                isMine ? "text-indigo-200" : "text-slate-400"
                              }`}
                            >
                              {formatTime(message.createdAt)}

                              {isMine &&
                                (() => {
                                  const recipientId = String(
                                    otherParticipant?._id || "",
                                  );

                                  const isSeen = message.readBy?.some(
                                    (id) =>
                                      String(id._id || id) === recipientId,
                                  );

                                  const isDelivered = message.deliveredTo?.some(
                                    (id) =>
                                      String(id._id || id) === recipientId,
                                  );

                                  if (isSeen) return " · Seen";
                                  if (isDelivered) return " · Delivered";

                                  return " · Sent";
                                })()}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {isOtherTyping && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-indigo-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
                        <p className="text-xs font-semibold text-violet-700 mb-1">
                          {otherParticipant?.name || "User"}
                        </p>

                        <p className="text-sm text-slate-500 italic">
                          is typing...
                        </p>
                      </div>
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>

                {/* Message input */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-4 border-t border-indigo-50 flex items-center gap-3"
                >
                  <input
                    value={messageText}
                    onChange={(e) => handleTyping(e.target.value)}
                    placeholder="Type your message..."
                    maxLength={2000}
                    className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-violet-400"
                  />

                  <button
                    type="submit"
                    disabled={
                      !messageText.trim() || sending || !socketConnected
                    }
                    className="shrink-0 bg-indigo-800 hover:bg-violet-700 text-white p-3 rounded-xl disabled:opacity-50 transition"
                    aria-label="Send message"
                  >
                    <Send size={19} />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-20 h-20 rounded-3xl bg-violet-50 flex items-center justify-center">
                  <MessageCircle size={38} className="text-violet-500" />
                </div>

                <h2 className="text-xl font-bold text-indigo-950 mt-5">
                  Your messages
                </h2>

                <p className="text-slate-500 text-sm mt-2">
                  Select a conversation to start chatting.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Chat;
