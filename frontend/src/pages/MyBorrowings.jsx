import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  MapPin,
  CalendarDays,
  IndianRupee,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  RefreshCw,
  MessageCircle,
} from "lucide-react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Loader from "../components/Loader";
import Footer from "../components/Footer";
import ReviewForm from "../components/ReviewForm";
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function MyBorrowings() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [payingId, setPayingId] = useState(null);

  useEffect(() => {
    let ignore = false;

    API.get("/requests/my-borrowings")
      .then((res) => {
        if (!ignore) {
          setRequests(res.data.requests || res.data.borrowings || []);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load borrowings.");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const cancelRequest = async (requestId) => {
    if (!window.confirm("Are you sure you want to cancel this request?")) {
      return;
    }

    setCancellingId(requestId);

    try {
      await API.patch(`/requests/${requestId}/cancel`);

      const res = await API.get("/requests/my-borrowings");
      setRequests(res.data.requests || res.data.borrowings || []);
    } catch (err) {
      alert(err.response?.data?.message || "Cancellation failed.");
    } finally {
      setCancellingId(null);
    }
  };

  const payForRequest = async (requestId) => {
    if (
      !window.confirm("Do you want to pay using your BorrowBuddy demo wallet?")
    ) {
      return;
    }

    setPayingId(requestId);

    try {
      const res = await API.post(`/payments/${requestId}/pay`);

      alert(res.data.message || "Payment successful!");

      const updated = await API.get("/requests/my-borrowings");
      setRequests(updated.data.requests || updated.data.borrowings || []);
    } catch (err) {
      alert(err.response?.data?.message || "Payment failed. Please try again.");
    } finally {
      setPayingId(null);
    }
  };

  const requestReturn = async (requestId) => {
    const confirmed = window.confirm(
      "Have you physically returned the item to the lender? Submit return request?",
    );

    if (!confirmed) return;

    try {
      const res = await API.patch(`/requests/${requestId}/returned`);

      alert(res.data.message || "Return request submitted successfully!");

      const updated = await API.get("/requests/my-borrowings");
      setRequests(updated.data.requests || updated.data.borrowings || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to submit return request.");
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
    borrowed: "bg-blue-50 text-blue-700 border-blue-200",
    completed: "bg-violet-50 text-violet-700 border-violet-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    cancelled: "bg-slate-100 text-slate-600 border-slate-200",
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    return_requested: "bg-amber-50 text-amber-700 border-amber-200",
    disputed: "bg-red-50 text-red-700 border-red-200",
  };

  const statusIcons = {
    pending: Clock,
    approved: CheckCircle2,
    borrowed: Package,
    completed: CheckCircle2,
    rejected: XCircle,
    cancelled: XCircle,
    paid: CheckCircle2,
    return_requested: Clock,
    disputed: ShieldCheck,
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12">
        {/* Heading */}
        <div className="mb-9">
          <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
            <Sparkles size={15} />
            YOUR BORROWING ACTIVITY
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
            My Borrowings
          </h1>

          <p className="text-slate-500 mt-2">
            Track the items you've requested from your community.
          </p>

          {!loading && !error && (
            <div className="inline-flex items-center gap-2 mt-4 bg-violet-50 border border-violet-100 text-violet-800 px-3 py-1.5 rounded-full text-sm font-semibold">
              <Package size={15} />
              {requests.length} {requests.length === 1 ? "request" : "requests"}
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
              <h2 className="font-bold text-lg">Your borrowing journey</h2>
              <p className="text-indigo-100 text-sm mt-1">
                Follow each request from approval to successful return.
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <Loader message="Loading your borrowing history..." />
        ) : error ? (
          <div className="bg-white border border-red-100 rounded-2xl p-8 text-center">
            <p className="text-red-600">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 bg-indigo-800 text-white px-5 py-2.5 rounded-xl font-semibold"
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
              No borrowings yet
            </h2>

            <p className="text-slate-500 mt-3 max-w-md mx-auto leading-6">
              Discover useful things shared by people nearby and send your first
              borrowing request.
            </p>

            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 mt-7 bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-violet-200 transition"
            >
              Explore Marketplace
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          /* Request cards */
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {requests.map((request) => {
              const item =
                request.item && typeof request.item === "object"
                  ? request.item
                  : null;

              const StatusIcon = statusIcons[request.status] || Clock;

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
                  <div className="h-52 bg-violet-50 relative overflow-hidden">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item?.title || "Borrowed item"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={48} className="text-violet-300" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 inline-flex items-center gap-1.5 border rounded-full px-3 py-1.5 text-xs font-bold capitalize shadow-sm ${
                        statusStyles[request.status] ||
                        "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      <StatusIcon size={13} />
                      {request.status}
                    </span>
                  </div>

                  <div className="p-5">
                    <h2 className="font-bold text-lg text-indigo-950">
                      {item?.title || "Item"}
                    </h2>

                    <p className="flex items-center gap-2 text-sm text-slate-500 mt-2">
                      <MapPin size={15} className="text-violet-600 shrink-0" />
                      {item?.locality || "Location unavailable"}
                      {item?.city ? `, ${item.city}` : ""}
                    </p>

                    {/* Dates */}
                    <div className="mt-5 bg-violet-50/70 border border-violet-100 rounded-xl p-4 space-y-3">
                      <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                        <CalendarDays size={17} className="text-violet-600" />
                        Borrowing Period
                      </h3>

                      <div className="flex justify-between text-sm gap-2">
                        <span className="text-slate-500">Start date</span>
                        <strong className="text-indigo-950">
                          {formatDate(request.startDate)}
                        </strong>
                      </div>

                      <div className="flex justify-between text-sm gap-2">
                        <span className="text-slate-500">End date</span>
                        <strong className="text-indigo-950">
                          {formatDate(request.endDate)}
                        </strong>
                      </div>
                    </div>

                    {/* Pricing */}
                    <div className="mt-4 space-y-3 text-sm">
                      <p className="flex justify-between gap-2">
                        <span className="text-slate-500">Daily price</span>
                        <strong className="text-indigo-950 flex items-center">
                          <IndianRupee size={14} />
                          {request.dailyPrice ?? 0}
                        </strong>
                      </p>

                      <p className="flex justify-between gap-2">
                        <span className="text-slate-500">Security deposit</span>
                        <strong className="text-indigo-950">
                          ₹{request.refundableDeposit ?? 0}
                        </strong>
                      </p>

                      <div className="border-t border-slate-100 pt-3 flex justify-between gap-2">
                        <span className="text-slate-500">Deposit status</span>

                        <strong className="text-violet-700 capitalize text-right">
                          {(request.depositStatus || "not_required").replaceAll(
                            "_",
                            " ",
                          )}
                        </strong>
                      </div>
                    </div>

                    {[
                      "approved",
                      "paid",
                      "borrowed",
                      "return_requested",
                      "disputed",
                      "completed",
                    ].includes(request.status) && (
                      <div className="mt-4 bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-3">
                        <h3 className="font-bold text-indigo-950">
                          Payment Breakdown
                        </h3>

                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Rental amount</span>
                          <strong>
                            ₹
                            {request.rentalAmount > 0
                              ? request.rentalAmount
                              : Math.max(
                                  0,
                                  Math.round(
                                    (Date.parse(request.endDate) -
                                      Date.parse(request.startDate)) /
                                      (1000 * 60 * 60 * 24),
                                  ),
                                ) * Number(request.dailyPrice || 0)}
                          </strong>
                        </div>

                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">
                            Refundable deposit
                          </span>
                          <strong>₹{request.refundableDeposit ?? 0}</strong>
                        </div>

                        <div className="border-t border-indigo-200 pt-3 flex justify-between">
                          <span className="font-bold text-indigo-950">
                            Total payment
                          </span>
                          <strong className="text-indigo-800">
                            ₹
                            {request.totalAmount > 0
                              ? request.totalAmount
                              : Math.max(
                                  0,
                                  Math.round(
                                    (Date.parse(request.endDate) -
                                      Date.parse(request.startDate)) /
                                      (1000 * 60 * 60 * 24),
                                  ),
                                ) *
                                  Number(request.dailyPrice || 0) +
                                Number(request.refundableDeposit || 0)}
                          </strong>
                        </div>

                        <p className="text-xs text-slate-500">
                          The refundable deposit is returned after the lender
                          confirms the item's return.
                        </p>
                      </div>
                    )}

                    {request.status === "approved" && (
                      <button
                        onClick={() => payForRequest(request._id)}
                        disabled={Boolean(payingId)}
                        className="w-full mt-5 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50"
                      >
                        <IndianRupee size={17} />
                        {payingId === request._id
                          ? "Processing Payment..."
                          : "Pay Now"}
                      </button>
                    )}

                    {/* Chat with lender */}
                    <button
                      onClick={() => startChat(request._id)}
                      className="w-full mt-5 flex items-center justify-center gap-2 bg-indigo-800 hover:bg-violet-700 text-white py-3 rounded-xl font-semibold text-sm transition"
                    >
                      <MessageCircle size={17} />
                      Chat with Lender
                    </button>

                    {/* Cancel action */}
                    {request.status === "pending" && (
                      <button
                        onClick={() => cancelRequest(request._id)}
                        disabled={Boolean(cancellingId)}
                        className="w-full mt-5 flex items-center justify-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50"
                      >
                        <XCircle size={16} />
                        {cancellingId === request._id
                          ? "Cancelling..."
                          : "Cancel Request"}
                      </button>
                    )}

                    {/* Request Return */}
                    {request.status === "borrowed" && (
                      <button
                        onClick={() => requestReturn(request._id)}
                        className="w-full mt-5 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-white py-3 rounded-xl font-semibold text-sm transition"
                      >
                        <RefreshCw size={17} />
                        Request Return
                      </button>
                    )}

                    {request.status === "return_requested" && (
                      <div className="mt-5 bg-amber-50 border border-amber-100 rounded-xl p-3 text-center text-sm text-amber-700 font-semibold">
                        Return requested — waiting for lender confirmation.
                      </div>
                    )}

                    {request.status === "disputed" && (
                      <div className="mt-5 bg-red-50 border border-red-100 rounded-xl p-3 text-center text-sm text-red-700 font-semibold">
                        Return under review — contact the lender.
                      </div>
                    )}

                    {request.status === "completed" && (
                      <div className="mt-5 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center text-sm text-emerald-700 font-semibold">
                        <CheckCircle2 size={16} className="inline mr-2" />
                        Borrowing completed
                      </div>
                    )}

                    {request.status === "completed" && (
                      <ReviewForm requestId={request._id} />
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

export default MyBorrowings;
