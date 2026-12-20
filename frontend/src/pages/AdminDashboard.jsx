
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw
} from "lucide-react";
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
  const [error, setError] = useState("");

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
          setError(
            err.response?.data?.message || "Unable to load reports."
          );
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

  if (!user) return <Navigate to="/login" replace />;

  if (user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#F8F7FF] flex items-center justify-center px-4">
        <div className="bg-white border rounded-2xl p-10 text-center max-w-md shadow-sm">
          <ShieldCheck size={48} className="mx-auto mb-4 text-red-500" />
          <h2 className="text-2xl font-bold text-indigo-950">
            Access Denied
          </h2>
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
            : report
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update report."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = reports.filter(
    (report) => report.status === "pending"
  ).length;

  const resolvedCount = reports.filter(
    (report) => report.status === "resolved"
  ).length;

  const reviewCount = reports.filter(
    (report) => report.status === "under_review"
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

              <h1 className="text-3xl font-bold mt-1">
                Admin Dashboard
              </h1>

              <p className="text-indigo-100 mt-2">
                Review community reports and maintain a trusted marketplace.
              </p>
            </div>
          </div>
        </section>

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
              border: "border-indigo-200"
            },
            {
              title: "Pending Reports",
              value: pendingCount,
              icon: Clock,
              color: "bg-orange-100 text-orange-600",
              border: "border-orange-200"
            },
            {
              title: "Under Review",
              value: reviewCount,
              icon: AlertCircle,
              color: "bg-violet-100 text-violet-700",
              border: "border-violet-200"
            },
            {
              title: "Resolved Reports",
              value: resolvedCount,
              icon: CheckCircle,
              color: "bg-emerald-100 text-emerald-700",
              border: "border-emerald-200"
            }
          ].map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className={`bg-white border ${card.border} rounded-2xl p-5 hover:shadow-lg transition`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color}`}>
                  <Icon size={23} />
                </div>

                <p className="text-sm text-gray-500 mt-4">
                  {card.title}
                </p>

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
              <h3 className="text-xl font-semibold mt-4">
                No reports found
              </h3>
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

                        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${getStatusStyle(report.status)}`}>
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
