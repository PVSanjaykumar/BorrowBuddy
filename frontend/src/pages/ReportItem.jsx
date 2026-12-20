
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Flag,
  AlertTriangle,
  Send,
  ShieldCheck
} from "lucide-react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function ReportItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [category, setCategory] = useState("inappropriate_listing");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (description.trim().length < 10) {
      setError("Please provide at least 10 characters describing the issue.");
      return;
    }

    try {
      setLoading(true);

      await API.post("/reports", {
        itemId: id,
        category,
        description: description.trim()
      });

      alert("Your report has been submitted successfully.");
      navigate(`/items/${id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit report."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 rounded-xl p-3 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 transition";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-10">

        <button
          type="button"
          onClick={() => navigate(`/items/${id}`)}
          className="flex items-center gap-2 text-indigo-700 font-medium mb-6 hover:gap-3 transition-all"
        >
          <ArrowLeft size={18} />
          Back to Item
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">

          <div className="bg-gradient-to-r from-indigo-950 to-violet-700 p-7 text-white">
            <div className="flex items-center gap-3">
              <div className="bg-white/15 p-3 rounded-xl">
                <Flag size={26} />
              </div>

              <div>
                <h1 className="text-2xl font-bold">
                  Report an Item
                </h1>
                <p className="text-indigo-100 text-sm mt-1">
                  Help us maintain a safe community.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">

            <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 flex gap-3">
              <AlertTriangle
                size={22}
                className="text-orange-600 shrink-0"
              />

              <p className="text-sm text-orange-800">
                Please submit genuine reports. Our admin team will review
                the information and take appropriate action.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-800 mb-2">
                Reason for reporting *
              </label>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                <option value="inappropriate_listing">
                  Inappropriate Listing
                </option>
                <option value="fraud">
                  Fraud or Scam
                </option>
                <option value="misleading_information">
                  Misleading Information
                </option>
                <option value="other">
                  Other
                </option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-2">
                Describe the issue *
              </label>

              <textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setError("");
                }}
                rows={6}
                minLength={10}
                maxLength={1000}
                required
                placeholder="Explain clearly why you are reporting this item..."
                className={`${inputClass} resize-none`}
              />

              <div className="flex justify-between mt-2">
                <p className="text-xs text-gray-400">
                  Minimum 10 characters
                </p>

                <p className="text-xs text-gray-400">
                  {description.length}/1000
                </p>
              </div>
            </div>

            <div className="border-t pt-5">
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-5">
                <ShieldCheck size={18} className="text-emerald-600" />
                Your report will be sent to the BorrowBuddy admin team.
              </div>

              <button
                type="submit"
                disabled={loading || description.trim().length < 10}
                className="w-full bg-gradient-to-r from-indigo-700 to-violet-700 hover:from-indigo-800 hover:to-violet-800 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <Send size={18} />
                {loading ? "Submitting Report..." : "Submit Report"}
              </button>
            </div>

          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default ReportItem;
