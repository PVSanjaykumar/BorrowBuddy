import { useEffect, useState } from "react";
import {
  ShieldCheck,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Navigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../hooks/useAuth";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

function AdminDashboard() {
  const { user } = useAuth();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  const [users, setUsers] = useState([]);
  const [showUsers, setShowUsers] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");

  const [listings, setListings] = useState([]);
  const [showListings, setShowListings] = useState(false);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState("");

  const [requests, setRequests] = useState([]);
  const [showRequests, setShowRequests] = useState(false);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [requestsError, setRequestsError] = useState("");

  const [requestFilter, setRequestFilter] = useState("all");

  // Dispute management
  const [disputes, setDisputes] = useState([]);
  const [disputesLoading, setDisputesLoading] = useState(false);
  const [disputesError, setDisputesError] = useState("");
  const [showDisputes, setShowDisputes] = useState(false);

  // Selected dispute details
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  // Admin dispute resolution
  const [decisionNotes, setDecisionNotes] = useState("");
  const [resolvingDispute, setResolvingDispute] = useState(false);
  const [resolutionError, setResolutionError] = useState("");
  const [resolutionMessage, setResolutionMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadReports = async () => {
      try {
        const res = await API.get("/reports/admin");

        if (!ignore) {
          setReports(res.data.reports || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load reports.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadReports();

    return () => {
      ignore = true;
    };
  }, []);

  // Load Admin Analytics
  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await API.get("/admin/dashboard");
        setDashboard(res.data.dashboard);
      } catch (error) {
        console.error(
          "Unable to load analytics:",
          error.response?.data?.message || error.message,
        );
      }
    };

    loadDashboard();
  }, []);

  const loadUsers = async () => {
    setUsersLoading(true);
    setUsersError("");

    try {
      const res = await API.get("/admin/users");
      setUsers(res.data.users || []);
      setShowUsers(true);
    } catch (error) {
      setUsersError(error.response?.data?.message || "Unable to load users.");
    } finally {
      setUsersLoading(false);
    }
  };

  // Load all listings
  const loadListings = async () => {
    setListingsLoading(true);
    setListingsError("");

    try {
      const res = await API.get("/admin/listings");
      setListings(res.data.listings || []);
      setShowListings(true);
    } catch (error) {
      setListingsError(
        error.response?.data?.message || "Unable to load listings.",
      );
    } finally {
      setListingsLoading(false);
    }
  };

  const loadRequests = async (status = "all") => {
    setRequestsLoading(true);
    setRequestsError("");
    setRequestFilter(status);

    try {
      const res = await API.get("/admin/requests");
      setRequests(res.data.requests || []);
      setShowRequests(true);
    } catch (error) {
      setRequestsError(
        error.response?.data?.message || "Unable to load requests.",
      );
    } finally {
      setRequestsLoading(false);
    }
  };

  // Load open disputes
  const loadDisputes = async () => {
    setDisputesLoading(true);
    setDisputesError("");

    try {
      const res = await API.get("/disputes/admin/open");

      setDisputes(res.data.disputes || []);
      setShowDisputes(true);
    } catch (error) {
      setDisputesError(
        error.response?.data?.message || "Unable to load disputes.",
      );
    } finally {
      setDisputesLoading(false);
    }
  };

  // Load details of a selected dispute
  const loadDisputeDetails = async (id) => {
    setDetailsLoading(true);
    setDetailsError("");
    setSelectedDispute(null);

    try {
      const res = await API.get(`/disputes/${id}`);
      setSelectedDispute(res.data.dispute);
    } catch (error) {
      setDetailsError(
        error.response?.data?.message || "Unable to load dispute details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Admin makes the final dispute decision
  const resolveDispute = async (decision) => {
    if (!selectedDispute) return;

    const action =
      decision === "refund"
        ? "refund the deposit to the borrower"
        : "forfeit the deposit to the lender";

    const confirmed = window.confirm(
      `Are you sure you want to ${action}? This action cannot be reversed.`,
    );

    if (!confirmed) return;

    setResolvingDispute(true);
    setResolutionError("");
    setResolutionMessage("");

    try {
      const res = await API.post(
        `/disputes/admin/${selectedDispute.requestId}/resolve`,
        {
          decision,
          notes: decisionNotes,
        },
      );

      setResolutionMessage(res.data.message);
      setSelectedDispute(null);
      setDecisionNotes("");

      await loadDisputes();
    } catch (error) {
      setResolutionError(
        error.response?.data?.message || "Unable to resolve dispute.",
      );
    } finally {
      setResolvingDispute(false);
    }
  };

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F8F7FF] flex items-center justify-center px-4">
        <div className="bg-white border rounded-2xl p-10 text-center max-w-md shadow-sm">
          <ShieldCheck size={48} className="mx-auto mb-4 text-red-500" />
          <h2 className="text-2xl font-bold text-indigo-950">Access Denied</h2>
          <p className="text-gray-500 mt-2">
            Only administrators can access this page.
          </p>
        </div>
      </div>
    );
  }

  const updateReport = async (id, status) => {
    setUpdatingId(id);
    setError("");

    try {
      const res = await API.patch(`/reports/admin/${id}`, { status });

      setReports((previous) =>
        previous.map((report) =>
          report._id === id
            ? { ...report, ...res.data.report, status }
            : report,
        ),
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not update report.");
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = reports.filter(
    (report) => report.status === "pending",
  ).length;

  const resolvedCount = reports.filter(
    (report) => report.status === "resolved",
  ).length;

  const reviewCount = reports.filter(
    (report) => report.status === "under_review",
  ).length;

  const getStatusStyle = (status) => {
    switch (status) {
      case "pending":
        return "bg-orange-100 text-orange-700";

      case "under_review":
        return "bg-indigo-100 text-indigo-700";

      case "resolved":
        return "bg-emerald-100 text-emerald-700";

      case "dismissed":
        return "bg-gray-100 text-gray-600";

      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />
        <Loader message="Loading admin dashboard..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Header */}
        <section className="bg-gradient-to-r from-indigo-950 via-indigo-800 to-violet-700 rounded-3xl p-7 md:p-9 text-white shadow-lg">
          <div className="flex items-center gap-4">
            <div className="bg-white/15 p-4 rounded-2xl">
              <ShieldCheck size={30} />
            </div>

            <div>
              <p className="text-violet-200 text-sm font-semibold">
                BORROWBUDDY MANAGEMENT
              </p>

              <h1 className="text-3xl font-bold mt-1">Admin Dashboard</h1>

              <p className="text-indigo-100 mt-2">
                Review community reports and maintain a trusted marketplace.
              </p>
            </div>
          </div>
        </section>

        {/* Advanced Analytics */}
        {dashboard && (
          <section className="mt-8 space-y-6">
            <h2 className="text-2xl font-bold text-indigo-950">
              Platform Analytics
            </h2>

            {/* KPI Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  title: "Total Users",
                  value: dashboard.users.total,
                  color: "bg-blue-50 border-blue-200",
                  text: "text-blue-700",
                },
                {
                  title: "Total Listings",
                  value: dashboard.listings.total,
                  color: "bg-purple-50 border-purple-200",
                  text: "text-purple-700",
                },
                {
                  title: "Total Requests",
                  value: dashboard.borrowingActivity.totalRequests,
                  color: "bg-indigo-50 border-indigo-200",
                  text: "text-indigo-700",
                },
                {
                  title: "Completed Transactions",
                  value: dashboard.borrowingActivity.completedTransactions,
                  color: "bg-emerald-50 border-emerald-200",
                  text: "text-emerald-700",
                },
                {
                  title: "Active Users",
                  value: dashboard.users.active,
                  color: "bg-cyan-50 border-cyan-200",
                  text: "text-cyan-700",
                },
                {
                  title: "Available Listings",
                  value: dashboard.listings.available,
                  color: "bg-teal-50 border-teal-200",
                  text: "text-teal-700",
                },
                {
                  title: "Pending Requests",
                  value: dashboard.borrowingActivity.pendingRequests,
                  color: "bg-orange-50 border-orange-200",
                  text: "text-orange-700",
                },
                {
                  title: "Active Borrowings",
                  value: dashboard.borrowingActivity.activeBorrowings,
                  color: "bg-pink-50 border-pink-200",
                  text: "text-pink-700",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  onClick={
                    item.title === "Total Users"
                      ? loadUsers
                      : item.title === "Total Listings"
                        ? loadListings
                        : item.title === "Total Requests"
                          ? () => loadRequests("all")
                          : item.title === "Pending Requests"
                            ? () => loadRequests("pending")
                            : item.title === "Active Borrowings"
                              ? () => loadRequests("borrowed")
                              : item.title === "Completed Transactions"
                                ? () => loadRequests("completed")
                                : item.title === "Rejected Requests"
                                  ? () => loadRequests("rejected")
                                  : item.title === "Cancelled Requests"
                                    ? () => loadRequests("cancelled")
                                    : undefined
                  }
                  className={`${item.color} border rounded-2xl p-5 shadow-sm hover:shadow-md transition ${
                    [
                      "Total Users",
                      "Total Listings",
                      "Total Requests",
                      "Pending Requests",
                      "Active Borrowings",
                      "Completed Transactions",
                      "Rejected Requests",
                      "Cancelled Requests",
                    ].includes(item.title)
                      ? "cursor-pointer hover:scale-[1.02]"
                      : ""
                  }`}
                >
                  <p className={`text-sm font-medium ${item.text}`}>
                    {item.title}
                  </p>

                  <h3 className={`text-3xl font-bold mt-2 ${item.text}`}>
                    {item.value}
                  </h3>
                </div>
              ))}
            </div>

            {showUsers && (
              <section className="bg-white border border-indigo-100 rounded-2xl p-6 mt-6">
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h2 className="text-xl font-bold text-indigo-950">
                      Registered Users
                    </h2>
                    <p className="text-sm text-gray-500">
                      All users registered on BorrowBuddy
                    </p>
                  </div>

                  <button
                    onClick={() => setShowUsers(false)}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
                  >
                    Close
                  </button>
                </div>

                {usersLoading ? (
                  <p className="text-gray-500">Loading users...</p>
                ) : usersError ? (
                  <p className="text-red-500">{usersError}</p>
                ) : users.length === 0 ? (
                  <p className="text-gray-500">No users found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b text-gray-500 text-sm">
                          <th className="p-3">Name</th>
                          <th className="p-3">Email</th>
                          <th className="p-3">Role</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Joined</th>
                        </tr>
                      </thead>

                      <tbody>
                        {users.map((user) => (
                          <tr
                            key={user._id}
                            className="border-b hover:bg-gray-50"
                          >
                            <td className="p-3 font-medium text-indigo-950">
                              {user.name}
                            </td>

                            <td className="p-3 text-gray-600">{user.email}</td>

                            <td className="p-3 capitalize">{user.role}</td>

                            <td className="p-3">
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                  user.isActive
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {user.isActive ? "Active" : "Inactive"}
                              </span>
                            </td>

                            <td className="p-3 text-gray-500 text-sm">
                              {user.createdAt
                                ? new Date(user.createdAt).toLocaleDateString()
                                : "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {showListings && (
              <section className="bg-white border border-indigo-100 rounded-2xl p-6 mt-6">
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h2 className="text-xl font-bold text-indigo-950">
                      All Listed Items
                    </h2>
                    <p className="text-sm text-gray-500">
                      Items available on BorrowBuddy
                    </p>
                  </div>

                  <button
                    onClick={() => setShowListings(false)}
                    className="px-4 py-2 bg-gray-100 rounded-lg"
                  >
                    Close
                  </button>
                </div>

                {listingsLoading ? (
                  <p>Loading listings...</p>
                ) : listingsError ? (
                  <p className="text-red-500">{listingsError}</p>
                ) : listings.length === 0 ? (
                  <p>No listings found.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b text-gray-500 text-sm">
                          <th className="p-3">Item</th>
                          <th className="p-3">Owner</th>
                          <th className="p-3">Category</th>
                          <th className="p-3">Daily Price</th>
                          <th className="p-3">Availability</th>
                          <th className="p-3">Listed On</th>
                        </tr>
                      </thead>

                      <tbody>
                        {listings.map((item) => (
                          <tr
                            key={item._id}
                            className="border-b hover:bg-gray-50"
                          >
                            <td className="p-3 font-medium">{item.title}</td>

                            <td className="p-3">
                              {item.owner?.name || "Unknown"}
                            </td>

                            <td className="p-3">{item.category || "N/A"}</td>

                            <td className="p-3">₹{item.dailyPrice ?? "N/A"}</td>

                            <td className="p-3">
                              <span
                                className={`px-3 py-1 rounded-full text-xs ${
                                  item.isAvailable
                                    ? "bg-green-100 text-green-700"
                                    : "bg-orange-100 text-orange-700"
                                }`}
                              >
                                {item.isAvailable ? "Available" : "Unavailable"}
                              </span>
                            </td>

                            <td className="p-3 text-sm text-gray-500">
                              {item.createdAt
                                ? new Date(item.createdAt).toLocaleDateString()
                                : "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {showRequests && (
              <section className="bg-white border border-indigo-100 rounded-2xl p-6 mt-6">
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <h2 className="text-xl font-bold text-indigo-950">
                      {requestFilter === "all"
                        ? "All Borrowing Requests"
                        : `${requestFilter.charAt(0).toUpperCase() + requestFilter.slice(1)} Requests`}
                    </h2>
                    <p className="text-sm text-gray-500">
                      Complete borrowing transaction history
                    </p>
                  </div>

                  <button
                    onClick={() => setShowRequests(false)}
                    className="px-4 py-2 bg-gray-100 rounded-lg"
                  >
                    Close
                  </button>
                </div>

                {requestsLoading ? (
                  <p>Loading requests...</p>
                ) : requestsError ? (
                  <p className="text-red-500">{requestsError}</p>
                ) : requests.filter((request) =>
                    requestFilter === "all"
                      ? true
                      : request.status === requestFilter,
                  ).length === 0 ? (
                  <p className="text-gray-500">
                    No {requestFilter === "all" ? "" : requestFilter + " "}
                    requests found.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b text-gray-500 text-sm">
                          <th className="p-3">Item</th>
                          <th className="p-3">Borrower</th>
                          <th className="p-3">Lender</th>
                          <th className="p-3">Daily Price</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Requested On</th>
                        </tr>
                      </thead>

                      <tbody>
                        {requests
                          .filter((request) =>
                            requestFilter === "all"
                              ? true
                              : request.status === requestFilter,
                          )
                          .map((request) => (
                            <tr
                              key={request._id}
                              className="border-b hover:bg-gray-50"
                            >
                              <td className="p-3 font-medium">
                                {request.item?.title || "Deleted item"}
                              </td>

                              <td className="p-3">
                                {request.borrower?.name || "Unknown"}
                              </td>

                              <td className="p-3">
                                {request.owner?.name || "Unknown"}
                              </td>

                              <td className="p-3">
                                ₹{request.dailyPrice ?? "N/A"}
                              </td>

                              <td className="p-3">
                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                    request.status === "completed"
                                      ? "bg-green-100 text-green-700"
                                      : request.status === "pending"
                                        ? "bg-orange-100 text-orange-700"
                                        : request.status === "rejected" ||
                                            request.status === "cancelled"
                                          ? "bg-red-100 text-red-700"
                                          : "bg-indigo-100 text-indigo-700"
                                  }`}
                                >
                                  {request.status}
                                </span>
                              </td>

                              <td className="p-3 text-sm text-gray-500">
                                {request.createdAt
                                  ? new Date(
                                      request.createdAt,
                                    ).toLocaleDateString()
                                  : "N/A"}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Monthly Activity Chart */}
            <div className="bg-white border border-indigo-100 rounded-2xl p-6 shadow-sm">
              <h3 className="text-xl font-bold text-indigo-950 mb-6">
                Monthly Borrowing Activity
              </h3>

              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dashboard.monthlyActivity}
                    barCategoryGap="35%"
                  >
                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      dataKey="_id"
                      tickFormatter={(value) => {
                        const [year, month] = value.split("-");
                        return new Date(
                          Number(year),
                          Number(month) - 1,
                        ).toLocaleString("en", { month: "short" });
                      }}
                    />

                    <YAxis allowDecimals={false} />

                    <Tooltip />

                    <Bar
                      dataKey="total"
                      name="Total Requests"
                      fill="#7C3AED"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={40}
                    />

                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="#10B981"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={40}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        )}

        {/* Dispute Management Button */}
        <div className="mt-8">
          <button
            onClick={loadDisputes}
            disabled={disputesLoading}
            className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-50"
          >
            {disputesLoading ? "Loading Disputes..." : "Manage Disputes"}
          </button>

          {disputesError && (
            <p className="text-red-600 mt-2">{disputesError}</p>
          )}
        </div>

        {/* Open Disputes List */}
        {showDisputes && (
          <section className="mt-6 bg-white border border-red-100 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-xl font-bold text-indigo-950">
                  Open Disputes
                </h2>
                <p className="text-sm text-gray-500">
                  Review borrowing disputes reported by lenders.
                </p>
              </div>

              <button
                onClick={() => setShowDisputes(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
              >
                Close
              </button>
            </div>

            {disputesLoading ? (
              <p className="text-gray-500">Loading disputes...</p>
            ) : disputesError ? (
              <p className="text-red-600">{disputesError}</p>
            ) : disputes.length === 0 ? (
              <p className="text-gray-500">No open disputes found.</p>
            ) : (
              <div className="space-y-4">
                {disputes.map((dispute) => (
                  <div
                    key={dispute._id}
                    className="border border-red-100 rounded-xl p-5"
                  >
                    <h3 className="font-bold text-indigo-950">
                      {dispute.item?.title || "Deleted item"}
                    </h3>

                    <p className="text-sm text-gray-600 mt-2">
                      <strong>Borrower:</strong>{" "}
                      {dispute.borrower?.name || "Unknown"}
                    </p>

                    <p className="text-sm text-gray-600 mt-1">
                      <strong>Lender:</strong>{" "}
                      {dispute.owner?.name || "Unknown"}
                    </p>

                    <p className="text-sm text-gray-700 mt-3">
                      <strong>Dispute reason:</strong>{" "}
                      {dispute.disputeReason || "No reason provided"}
                    </p>

                    <p className="text-xs text-gray-400 mt-3 break-all">
                      Request ID: {dispute._id}
                    </p>

                    <button
                      onClick={() => loadDisputeDetails(dispute._id)}
                      className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Selected Dispute Details */}
        {detailsLoading && (
          <div className="mt-6 bg-white rounded-xl p-5">
            Loading dispute details...
          </div>
        )}

        {detailsError && (
          <div className="mt-6 bg-red-50 text-red-600 rounded-xl p-4">
            {detailsError}
          </div>
        )}

        {selectedDispute && (
          <section className="mt-6 bg-white border border-indigo-100 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold text-indigo-950">
                Dispute Details
              </h2>

              <button
                onClick={() => setSelectedDispute(null)}
                className="px-4 py-2 bg-gray-100 rounded-lg"
              >
                Close
              </button>
            </div>

            <p>
              <strong>Dispute reason:</strong>{" "}
              {selectedDispute.reason || "Not provided"}
            </p>

            <p className="mt-2">
              <strong>Dispute status:</strong> {selectedDispute.status}
            </p>

            <h3 className="font-bold mt-6 mb-3">Evidence and Responses</h3>

            {selectedDispute.evidence?.length > 0 ? (
              <div className="space-y-4">
                {selectedDispute.evidence.map((evidence, index) => (
                  <div key={index} className="border rounded-xl p-4">
                    <p className="font-semibold">
                      Submitted by: {evidence.submittedBy?.name || "Unknown"}
                    </p>

                    <p className="text-gray-700 mt-2">{evidence.message}</p>

                    {evidence.attachments?.map((url, attachmentIndex) => (
                      <p key={attachmentIndex} className="mt-2">
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 underline break-all"
                        >
                          View attachment {attachmentIndex + 1}
                        </a>
                      </p>
                    ))}

                    <p className="text-xs text-gray-400 mt-3">
                      {evidence.submittedAt
                        ? new Date(evidence.submittedAt).toLocaleString()
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No evidence submitted.</p>
            )}

            {/* Admin Final Decision */}
            <div className="mt-8 border-t pt-6">
              <h3 className="text-lg font-bold text-indigo-950 mb-3">
                Admin Final Decision
              </h3>

              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Decision Notes
              </label>

              <textarea
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                placeholder="Explain the reason for your final decision..."
                maxLength={1000}
                rows={4}
                className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-300"
              />

              <p className="text-xs text-gray-400 mt-1">
                Maximum 1000 characters.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                onClick={() => resolveDispute("refund")}
                disabled={resolvingDispute}
                className="px-5 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50"
              >
                Refund Deposit to Borrower
              </button>

              <button
                onClick={() => resolveDispute("forfeit")}
                disabled={resolvingDispute}
                className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-50"
              >
                Forfeit Deposit to Lender
              </button>
            </div>

            {resolvingDispute && (
              <p className="text-indigo-600 mt-3">
                Processing admin decision...
              </p>
            )}

            {resolutionError && (
              <p className="text-red-600 mt-3">{resolutionError}</p>
            )}

            {resolutionMessage && (
              <p className="text-green-600 mt-3">{resolutionMessage}</p>
            )}
          </section>
        )}

        {error && (
          <div className="mt-6 bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl">
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {[
            {
              title: "Total Reports",
              value: reports.length,
              icon: FileText,
              color: "bg-indigo-100 text-indigo-700",
              border: "border-indigo-200",
            },
            {
              title: "Pending Reports",
              value: pendingCount,
              icon: Clock,
              color: "bg-orange-100 text-orange-600",
              border: "border-orange-200",
            },
            {
              title: "Under Review",
              value: reviewCount,
              icon: AlertCircle,
              color: "bg-violet-100 text-violet-700",
              border: "border-violet-200",
            },
            {
              title: "Resolved Reports",
              value: resolvedCount,
              icon: CheckCircle,
              color: "bg-emerald-100 text-emerald-700",
              border: "border-emerald-200",
            },
            {
              title: "Rejected Requests",
              value: dashboard?.borrowingActivity?.rejectedRequests ?? 0,
              icon: AlertCircle,
              color: "bg-red-50 text-red-700",
              border: "border-red-200",
              text: "text-red-700",
            },
            {
              title: "Cancelled Requests",
              value: dashboard?.borrowingActivity?.cancelledRequests ?? 0,
              icon: Clock,
              color: "bg-gray-100 text-gray-700",
              border: "border-gray-300",
              text: "text-gray-700",
            },
          ].map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className={`bg-white border ${card.border} rounded-2xl p-5 hover:shadow-lg transition`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color}`}
                >
                  <Icon size={23} />
                </div>

                <p className="text-sm text-gray-500 mt-4">{card.title}</p>

                <h2 className="text-3xl font-bold text-indigo-950 mt-1">
                  {card.value}
                </h2>
              </div>
            );
          })}
        </section>

        {/* Reports */}
        <section className="mt-12">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-indigo-950">
                Community Reports
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Review and update reported issues.
              </p>
            </div>

            <span className="bg-violet-100 text-violet-700 px-4 py-2 rounded-full text-sm font-semibold">
              {reports.length} reports
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="bg-white border rounded-2xl p-12 text-center">
              <ShieldCheck size={45} className="mx-auto text-emerald-500" />
              <h3 className="text-xl font-semibold mt-4">No reports found</h3>
              <p className="text-gray-500 mt-2">
                Your community has no reported issues at the moment.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {reports.map((report) => (
                <div
                  key={report._id}
                  className="bg-white rounded-2xl p-5 md:p-6 border border-slate-200 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex flex-col lg:flex-row lg:justify-between gap-5">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <h3 className="font-bold text-lg text-indigo-950">
                          {report.category || "General report"}
                        </h3>

                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${getStatusStyle(report.status)}`}
                        >
                          {report.status.replace("_", " ")}
                        </span>
                      </div>

                      <p className="text-gray-700 leading-relaxed">
                        {report.description}
                      </p>

                      <div className="mt-5 grid sm:grid-cols-2 gap-3 text-sm text-gray-500">
                        <p>
                          <strong>Reporter:</strong>{" "}
                          {report.reporter?.name || "Unknown"}
                        </p>

                        <p>
                          <strong>Item:</strong>{" "}
                          {report.item?.title || "Not specified"}
                        </p>

                        <p className="sm:col-span-2 break-all">
                          <strong>Report ID:</strong> {report._id}
                        </p>
                      </div>
                    </div>

                    <div className="lg:w-52 shrink-0">
                      <label className="block text-sm font-semibold text-indigo-950 mb-2">
                        Update report status
                      </label>

                      <select
                        value={report.status}
                        disabled={updatingId === report._id}
                        onChange={(e) =>
                          updateReport(report._id, e.target.value)
                        }
                        className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-500 disabled:opacity-50"
                      >
                        <option value="pending">Pending</option>
                        <option value="under_review">Under Review</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>

                      {updatingId === report._id && (
                        <p className="text-xs text-violet-600 mt-2 flex items-center gap-2">
                          <RefreshCw size={13} className="animate-spin" />
                          Updating report...
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default AdminDashboard;
