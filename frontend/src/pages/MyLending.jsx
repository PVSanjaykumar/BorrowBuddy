import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Check,
  X,
  CalendarDays,
  IndianRupee,
  MapPin,
  Sparkles,
  UserRound,
  MessageSquare,
  ShieldCheck,
  Clock,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import ReviewForm from "../components/ReviewForm";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function MyLending() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const fetchRequests = async () => {
    try {
      setError("");
      const res = await API.get("/requests/my-lending");
      setRequests(res.data.requests || res.data.lending || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadRequests = async () => {
      try {
        const res = await API.get("/requests/my-lending");

        if (!ignore) {
          setRequests(res.data.requests || res.data.lending || []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load requests.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadRequests();

    return () => {
      ignore = true;
    };
  }, []);

  const handleAction = async (id, action) => {
    try {
      setActionLoading(`${id}-${action}`);
      await API.patch(`/requests/${id}/${action}`);
      await fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || `Unable to ${action} request.`);
    } finally {
      setActionLoading("");
    }
  };

  const reportReturnIssue = async (requestId) => {
    const reason = window.prompt(
      "Please describe the damage or issue with the returned item:",
    );

    if (!reason || !reason.trim()) return;

    try {
      setActionLoading(`${requestId}-report-return-issue`);

      await API.patch(`/requests/${requestId}/report-return-issue`, {
        reason: reason.trim(),
      });

      await fetchRequests();

      alert("Return issue reported successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to report the return issue.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const startChat = async (requestId) => {
    try {
      const response = await API.post("/chats", {
        borrowRequestId: requestId,
      });

      const chatId = response.data.chat._id;

      navigate(`/chat?chatId=${chatId}`);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to open conversation.");
    }
  };

  const statusStyles = {
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    paid: "bg-cyan-50 text-cyan-700 border-cyan-200",
    borrowed: "bg-blue-50 text-blue-700 border-blue-200",
    return_requested: "bg-amber-50 text-amber-700 border-amber-200",
    disputed: "bg-red-50 text-red-700 border-red-200",
    completed: "bg-violet-50 text-violet-700 border-violet-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const pendingCount = requests.filter(
    (request) => request.status === "pending",
  ).length;

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12">
        {/* Heading */}
        <div className="mb-9">
          <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
            <Sparkles size={15} />
            YOUR LENDING ACTIVITY
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
            My Lending
          </h1>

          <p className="text-slate-500 mt-2">
            Manage requests from people who want to borrow your items.
          </p>

          {!loading && !error && (
            <div className="flex flex-wrap gap-3 mt-4">
              <span className="inline-flex items-center gap-2 bg-violet-50 border border-violet-100 text-violet-800 px-3 py-1.5 rounded-full text-sm font-semibold">
                <Package size={15} />
                {requests.length} total requests
              </span>

              <span className="inline-flex items-center gap-2 bg-amber-50 border border-amber-100 text-amber-700 px-3 py-1.5 rounded-full text-sm font-semibold">
                <Clock size={15} />
                {pendingCount} pending
              </span>
            </div>
          )}
        </div>

        {/* Banner */}
        <div className="bg-linear-to-r from-indigo-950 via-indigo-900 to-violet-800 rounded-2xl p-5 sm:p-6 mb-8 text-white relative overflow-hidden">
          <div className="absolute -right-10 -top-16 w-48 h-48 rounded-full bg-violet-400/20 blur-2xl" />

          <div className="relative flex items-center gap-4">
            <div className="bg-white/15 border border-white/20 p-3 rounded-xl">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h2 className="font-bold text-lg">
                You're helping your community share more.
              </h2>

              <p className="text-indigo-100 text-sm mt-1">
                Review incoming requests and coordinate directly with borrowers.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <Loader message="Loading your lending requests..." />
        ) : error ? (
          <div className="bg-white border border-red-100 rounded-2xl p-8 text-center">
            <p className="text-red-600">{error}</p>

            <button
              onClick={fetchRequests}
              className="mt-5 inline-flex items-center gap-2 bg-indigo-800 hover:bg-indigo-900 text-white px-5 py-2.5 rounded-xl font-semibold"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : requests.length === 0 ? (
          /* Empty state */
          <div className="bg-white border border-indigo-100 rounded-3xl p-8 sm:p-14 text-center shadow-sm">
            <div className="mx-auto w-20 h-20 rounded-3xl bg-violet-50 border border-violet-100 flex items-center justify-center">
              <Package size={38} className="text-violet-700" />
            </div>

            <h2 className="text-2xl font-bold text-indigo-950 mt-6">
              No requests yet
            </h2>

            <p className="text-slate-500 mt-3 max-w-md mx-auto leading-6">
              When someone requests one of your listed items, their details and
              borrowing dates will appear here.
            </p>
          </div>
        ) : (
          /* Lending request cards */
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {requests.map((request) => {
              const approving = actionLoading === `${request._id}-approve`;

              const rejecting = actionLoading === `${request._id}-reject`;

              const item =
                request.item && typeof request.item === "object"
                  ? request.item
                  : null;

              const imageUrl = item?.images?.[0]
                ? item.images[0].startsWith("http")
                  ? item.images[0]
                  : `${SERVER_URL}${item.images[0]}`
                : null;

              return (
                <article
                  key={request._id}
                  className="bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-violet-100/70 hover:-translate-y-1 transition duration-300"
                >
                  {/* Item image */}
                  <div className="h-48 bg-violet-50 relative overflow-hidden">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item?.title || "Requested item"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={48} className="text-violet-300" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 border rounded-full px-3 py-1.5 text-xs font-bold capitalize shadow-sm ${
                        statusStyles[request.status] ||
                        "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>

                  <div className="p-5">
                    <h2 className="font-bold text-lg text-indigo-950">
                      {item?.title || "Item"}
                    </h2>

                    {item?.locality && (
                      <p className="flex items-center gap-2 text-sm text-slate-500 mt-2">
                        <MapPin size={15} className="text-violet-600" />
                        {item.locality}, {item.city}
                      </p>
                    )}

                    {/* Borrower */}
                    <div className="mt-4 bg-violet-50/70 border border-violet-100 rounded-xl p-4">
                      <p className="text-xs font-bold text-violet-700 tracking-wider mb-2">
                        BORROWER DETAILS
                      </p>

                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center">
                          <UserRound size={18} className="text-violet-700" />
                        </div>

                        <div>
                          <p className="font-semibold text-indigo-950 text-sm">
                            {request.borrower?.name || "Unknown"}
                          </p>
                          <p className="text-xs text-slate-500">Borrower</p>
                        </div>
                      </div>
                    </div>

                    {/* Dates */}
                    <div className="mt-4 space-y-3 text-sm">
                      <h3 className="font-bold text-indigo-950 flex items-center gap-2">
                        <CalendarDays size={17} className="text-violet-600" />
                        Requested Period
                      </h3>

                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Start date</span>
                        <strong className="text-indigo-950">
                          {formatDate(request.startDate)}
                        </strong>
                      </div>

                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">End date</span>
                        <strong className="text-indigo-950">
                          {formatDate(request.endDate)}
                        </strong>
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 text-sm">
                      <p className="flex justify-between gap-2">
                        <span className="text-slate-500 flex items-center gap-1">
                          <IndianRupee size={14} />
                          Daily price
                        </span>
                        <strong className="text-indigo-950">
                          ₹{request.dailyPrice ?? 0}
                        </strong>
                      </p>

                      <p className="flex justify-between gap-2">
                        <span className="text-slate-500">
                          Refundable deposit
                        </span>
                        <strong className="text-indigo-950">
                          ₹{request.refundableDeposit ?? 0}
                        </strong>
                      </p>
                    </div>

                    {/* Borrower message */}
                    {request.message && (
                      <div className="mt-4 border border-indigo-100 rounded-xl p-4">
                        <p className="text-xs font-bold text-violet-700 tracking-wider mb-2 flex items-center gap-2">
                          <MessageSquare size={14} />
                          BORROWER'S MESSAGE
                        </p>

                        <p className="text-sm text-slate-600 leading-6">
                          "{request.message}"
                        </p>
                      </div>
                    )}

                    {/* Chat with borrower */}
                    <button
                      onClick={() => startChat(request._id)}
                      className="w-full mt-5 flex items-center justify-center gap-2 bg-indigo-800 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold text-sm transition"
                    >
                      <MessageSquare size={17} />
                      Chat with Borrower
                    </button>

                    {/* Actions */}
                    {request.status === "pending" && (
                      <div className="flex gap-3 mt-5">
                        <button
                          onClick={() => handleAction(request._id, "approve")}
                          disabled={Boolean(actionLoading)}
                          className="flex-1 flex items-center justify-center gap-2 bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm shadow-md shadow-violet-100 transition"
                        >
                          <Check size={17} />
                          {approving ? "Approving..." : "Approve"}
                        </button>

                        <button
                          onClick={() => handleAction(request._id, "reject")}
                          disabled={Boolean(actionLoading)}
                          className="flex-1 flex items-center justify-center gap-2 border border-red-200 hover:bg-red-50 disabled:opacity-50 text-red-600 py-3 rounded-xl font-semibold text-sm transition"
                        >
                          <X size={17} />
                          {rejecting ? "Rejecting..." : "Reject"}
                        </button>
                      </div>
                    )}

                    {request.status === "approved" && (
                      <div className="mt-5 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center text-sm text-emerald-700 font-semibold">
                        <CheckCircle2 size={16} className="inline mr-2" />
                        Request approved
                      </div>
                    )}

                    {/* Confirm Handover */}
                    {request.status === "paid" && (
                      <button
                        onClick={() => handleAction(request._id, "borrowed")}
                        disabled={Boolean(actionLoading)}
                        className="w-full mt-5 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm transition"
                      >
                        <Package size={17} />
                        {actionLoading === `${request._id}-borrowed`
                          ? "Confirming Handover..."
                          : "Confirm Item Handover"}
                      </button>
                    )}

                    {/* Return Confirmation Actions */}
                    {request.status === "return_requested" && (
                      <div className="mt-5 space-y-3">
                        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center text-sm text-amber-700 font-semibold">
                          Borrower has requested to return this item. Please
                          inspect it.
                        </div>

                        <button
                          onClick={() =>
                            handleAction(request._id, "confirm-return")
                          }
                          disabled={Boolean(actionLoading)}
                          className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm transition"
                        >
                          <CheckCircle2 size={17} />
                          {actionLoading === `${request._id}-confirm-return`
                            ? "Confirming Return..."
                            : "Confirm Return & Refund Deposit"}
                        </button>

                        <button
                          onClick={() => reportReturnIssue(request._id)}
                          disabled={Boolean(actionLoading)}
                          className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 py-3 rounded-xl font-semibold text-sm transition"
                        >
                          <ShieldCheck size={17} />
                          Report Damage / Return Issue
                        </button>
                      </div>
                    )}

                    {request.status === "disputed" && (
                      <div className="mt-5 bg-red-50 border border-red-100 rounded-xl p-3 text-center text-sm text-red-700 font-semibold">
                        Return issue reported. Deposit refund is on hold.
                      </div>
                    )}

                    {request.status === "completed" && (
                      <>
                        <div className="mt-5 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center text-sm text-emerald-700 font-semibold">
                          <CheckCircle2 size={16} className="inline mr-2" />
                          Borrowing completed
                        </div>

                        <ReviewForm requestId={request._id} />
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default MyLending;
