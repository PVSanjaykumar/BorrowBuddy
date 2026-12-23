import { useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  Package,
  CheckCircle2,
  XCircle,
  Clock,
  Handshake,
  Sparkles,
  RefreshCw,
  Inbox,
} from "lucide-react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const fetchNotifications = async () => {
    try {
      setError("");
      const res = await API.get("/notifications");
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadNotifications = async () => {
      try {
        const res = await API.get("/notifications");

        if (!ignore) {
          setNotifications(res.data.notifications || []);
          setUnreadCount(res.data.unreadCount || 0);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load notifications.",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadNotifications();

    return () => {
      ignore = true;
    };
  }, []);

  const markAsRead = async (id) => {
    try {
      setActionLoading(id);
      await API.patch(`/notifications/${id}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification,
        ),
      );

      setUnreadCount((count) => Math.max(0, count - 1));
      window.dispatchEvent(new Event("borrowbuddy:counts-refresh"));
    } catch (err) {
      alert(err.response?.data?.message || "Unable to mark as read.");
    } finally {
      setActionLoading("");
    }
  };

  const markAllAsRead = async () => {
    try {
      setActionLoading("all");
      await API.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      );

      setUnreadCount(0);
      window.dispatchEvent(new Event("borrowbuddy:counts-refresh"));
    } catch (err) {
      alert(err.response?.data?.message || "Unable to mark all as read.");
    } finally {
      setActionLoading("");
    }
  };

  const notificationStyles = {
    request_approved: {
      icon: <CheckCircle2 size={22} />,
      color: "bg-emerald-50 text-emerald-700",
      label: "Request approved",
    },
    request_rejected: {
      icon: <XCircle size={22} />,
      color: "bg-red-50 text-red-600",
      label: "Request rejected",
    },
    new_request: {
      icon: <Bell size={22} />,
      color: "bg-blue-50 text-blue-700",
      label: "New request",
    },
    request_cancelled: {
      icon: <XCircle size={22} />,
      color: "bg-orange-50 text-orange-600",
      label: "Request cancelled",
    },
    item_handed_over: {
      icon: <Handshake size={22} />,
      color: "bg-violet-50 text-violet-700",
      label: "Item handed over",
    },
    item_returned: {
      icon: <Package size={22} />,
      color: "bg-indigo-50 text-indigo-700",
      label: "Item returned",
    },
  };

  const formatDate = (date) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-9 sm:py-12">
        {/* Page heading */}
        <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
              <Sparkles size={15} />
              YOUR ACTIVITY CENTRE
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
              Notifications
            </h1>

            <p className="text-slate-500 mt-2">
              All your BorrowBuddy updates, together in one place.
            </p>
          </div>

          {!loading && !error && unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              disabled={Boolean(actionLoading)}
              className="flex items-center gap-2 bg-white border border-violet-200 text-violet-700 hover:bg-violet-50 px-4 py-2.5 rounded-xl font-semibold text-sm disabled:opacity-50 transition"
            >
              <CheckCheck size={18} />
              {actionLoading === "all" ? "Updating..." : "Mark all as read"}
            </button>
          )}
        </div>

        {/* Notification summary */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <div className="bg-linear-to-br from-indigo-950 to-violet-800 rounded-2xl p-5 text-white relative overflow-hidden">
            <div className="absolute -right-5 -top-8 w-28 h-28 rounded-full bg-white/10" />

            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-indigo-200 text-sm font-medium">
                  Unread notifications
                </p>

                <p className="text-4xl font-extrabold mt-2">{unreadCount}</p>

                <p className="text-indigo-200 text-xs mt-2">
                  Updates waiting for your attention
                </p>
              </div>

              <div className="bg-white/15 p-3 rounded-xl">
                <Bell size={27} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">
                  Total notifications
                </p>

                <p className="text-4xl font-extrabold text-indigo-950 mt-2">
                  {notifications.length}
                </p>

                <p className="text-slate-400 text-xs mt-2">
                  Your recent platform activity
                </p>
              </div>

              <div className="bg-violet-50 text-violet-700 p-3 rounded-xl">
                <Inbox size={27} />
              </div>
            </div>
          </div>
        </div>

        {/* Notification list */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-indigo-950">
              Recent Activity
            </h2>

            {!loading && !error && (
              <span className="text-xs text-slate-400">Latest updates</span>
            )}
          </div>

          {loading ? (
            <Loader message="Loading your notifications..." />
          ) : error ? (
            <div className="bg-white border border-red-100 rounded-2xl p-8 text-center">
              <p className="text-red-600">{error}</p>

              <button
                onClick={fetchNotifications}
                className="mt-5 inline-flex items-center gap-2 bg-indigo-800 hover:bg-indigo-900 text-white px-5 py-2.5 rounded-xl font-semibold"
              >
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="bg-white border border-indigo-100 rounded-3xl p-10 sm:p-14 text-center shadow-sm">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-violet-50 border border-violet-100 flex items-center justify-center">
                <Bell size={36} className="text-violet-600" />
              </div>

              <h2 className="text-2xl font-bold text-indigo-950 mt-6">
                You're all caught up!
              </h2>

              <p className="text-slate-500 mt-2">
                New borrowing and lending activity will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => {
                const style = notificationStyles[notification.type] || {
                  icon: <Clock size={22} />,
                  color: "bg-slate-100 text-slate-600",
                  label: "Activity update",
                };

                return (
                  <article
                    key={notification._id}
                    className={`bg-white rounded-2xl border p-4 sm:p-5 flex gap-4 transition hover:shadow-md ${
                      !notification.isRead
                        ? "border-violet-200 shadow-sm"
                        : "border-slate-100"
                    }`}
                  >
                    {/* Icon */}
                    <div
                      className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${style.color}`}
                    >
                      {style.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-violet-700">
                          {style.label}
                        </span>

                        {!notification.isRead && (
                          <span className="bg-violet-100 text-violet-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            NEW
                          </span>
                        )}
                      </div>

                      <p className="font-semibold text-indigo-950 mt-1 leading-6">
                        {notification.message}
                      </p>

                      {notification.sender?.name && (
                        <p className="text-sm text-slate-500 mt-1">
                          From: {notification.sender.name}
                        </p>
                      )}

                      <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-3">
                        <Clock size={13} />
                        {formatDate(notification.createdAt)}
                      </p>

                      {!notification.isRead && (
                        <button
                          onClick={() => markAsRead(notification._id)}
                          disabled={Boolean(actionLoading)}
                          className="mt-3 text-sm font-bold text-violet-700 hover:text-indigo-900 disabled:opacity-50 transition"
                        >
                          {actionLoading === notification._id
                            ? "Updating..."
                            : "Mark as read"}
                        </button>
                      )}
                    </div>

                    {/* Unread indicator */}
                    {!notification.isRead && (
                      <span className="w-2.5 h-2.5 rounded-full bg-violet-600 shrink-0 mt-2" />
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Notifications;
