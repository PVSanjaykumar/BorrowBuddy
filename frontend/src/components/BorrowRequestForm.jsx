
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  IndianRupee,
  ShieldCheck,
  Send
} from "lucide-react";
import API from "../services/api";

function BorrowRequestForm({ item }) {
  const navigate = useNavigate();

  const today = new Date();
  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const [form, setForm] = useState({
    startDate: "",
    endDate: "",
    message: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const calculateDays = () => {
    if (!form.startDate || !form.endDate) return 0;

    const start = new Date(`${form.startDate}T00:00:00`);
    const end = new Date(`${form.endDate}T00:00:00`);

    return Math.max(
      0,
      Math.round((end - start) / (1000 * 60 * 60 * 24))
    );
  };

  const totalDays = calculateDays();
  const dailyPrice = item.dailyPrice || 0;
  const rentalTotal = totalDays * dailyPrice;
  const deposit = item.refundableDeposit || 0;
  const estimatedTotal = rentalTotal + deposit;

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!item.isAvailable) {
      setError("This item is currently unavailable.");
      return;
    }

    if (!form.startDate || !form.endDate) {
      setError("Please select both borrowing dates.");
      return;
    }

    if (form.startDate < minDate) {
      setError("Start date cannot be in the past.");
      return;
    }

    if (form.endDate <= form.startDate) {
      setError("End date must be after start date.");
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      await API.post("/requests", {
        itemId: item._id,
        startDate: form.startDate,
        endDate: form.endDate,
        message: form.message.trim()
      });

      alert("Borrow request submitted successfully!");
      navigate("/my-borrowings");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit request."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-400 transition bg-white";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-7 space-y-6 border-t border-slate-200 pt-7"
    >
      <div>
        <h2 className="text-xl font-bold text-indigo-950">
          Request to Borrow
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Choose your dates and send a request to the owner.
        </p>
      </div>

      {/* Price information */}
      <div className="bg-[#F8F7FF] border border-indigo-100 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-indigo-950">
          Item Pricing
        </h3>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Daily rental price</span>
          <strong className="text-indigo-950">
            {dailyPrice > 0 ? `₹${dailyPrice}` : "Free"}
          </strong>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Refundable security deposit</span>
          <strong className="text-indigo-950">
            {deposit > 0 ? `₹${deposit}` : "Not required"}
          </strong>
        </div>
      </div>

      {/* Cost breakdown */}
      <div className="bg-violet-50 border border-violet-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-indigo-950 flex items-center gap-2">
          <IndianRupee size={19} className="text-violet-700" />
          Estimated Cost Breakdown
        </h3>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Borrowing duration</span>
          <strong>{totalDays} days</strong>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Rental amount</span>
          <strong>₹{rentalTotal}</strong>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-slate-600">Refundable deposit</span>
          <strong>₹{deposit}</strong>
        </div>

        <div className="border-t border-violet-200 pt-4 flex justify-between items-center">
          <span className="font-bold text-indigo-950">
            Estimated Amount
          </span>
          <strong className="text-2xl text-violet-800">
            ₹{estimatedTotal}
          </strong>
        </div>

        <div className="flex gap-2 text-xs text-violet-800 leading-5">
          <ShieldCheck size={16} className="shrink-0 mt-0.5" />
          Deposit is refundable subject to agreed return conditions.
          No payment is collected through this form.
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl">
          {error}
        </div>
      )}

      {/* Dates */}
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            <CalendarDays size={16} className="inline mr-2 text-violet-600" />
            Start Date
          </label>

          <input
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
            min={minDate}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            <CalendarDays size={16} className="inline mr-2 text-violet-600" />
            End Date
          </label>

          <input
            type="date"
            name="endDate"
            value={form.endDate}
            onChange={handleChange}
            min={form.startDate || minDate}
            required
            className={inputClass}
          />
        </div>
      </div>

      {/* Message */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          Message to Owner
        </label>

        <textarea
          name="message"
          value={form.message}
          onChange={handleChange}
          maxLength={500}
          rows={4}
          placeholder="Tell the owner why you need this item..."
          className={`${inputClass} resize-none`}
        />

        <p className="text-xs text-slate-400 text-right mt-1">
          {form.message.length}/500
        </p>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={loading || !item.isAvailable}
        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white py-3.5 rounded-xl font-bold shadow-md hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Send size={18} />

        {loading
          ? "Submitting Request..."
          : !item.isAvailable
          ? "Item Unavailable"
          : "Send Borrow Request"}
      </button>
    </form>
  );
}

export default BorrowRequestForm;
