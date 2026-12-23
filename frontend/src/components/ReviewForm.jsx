import { useEffect, useState } from "react";
import { Star, Send, CheckCircle2 } from "lucide-react";
import API from "../services/api";

function ReviewForm({ requestId }) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const checkReview = async () => {
      try {
        const res = await API.get(`/reviews/request/${requestId}/mine`);

        if (!ignore) {
          setReviewed(res.data.reviewed);

          if (res.data.review) {
            setRating(res.data.review.rating);
            setComment(res.data.review.comment || "");
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to check review status.",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    checkReview();

    return () => {
      ignore = true;
    };
  }, [requestId]);

  const submitReview = async (e) => {
    e.preventDefault();
    setError("");

    if (rating < 1 || rating > 5) {
      setError("Please select a star rating.");
      return;
    }

    setSubmitting(true);

    try {
      await API.post("/reviews", {
        borrowRequestId: requestId,
        rating,
        comment: comment.trim(),
      });

      setReviewed(true);
    } catch (err) {
      if (err.response?.status === 409) {
        setReviewed(true);
      } else {
        setError(err.response?.data?.message || "Unable to submit review.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mt-5 p-4 rounded-xl bg-slate-50 text-sm text-slate-500">
        Checking review status...
      </div>
    );
  }

  if (reviewed) {
    return (
      <div className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-4 text-sm font-semibold text-emerald-700">
        <CheckCircle2 size={19} />
        Review submitted successfully
      </div>
    );
  }

  return (
    <form
      onSubmit={submitReview}
      className="mt-5 rounded-xl border border-violet-100 bg-violet-50/60 p-4 space-y-4"
    >
      <div>
        <h3 className="font-bold text-indigo-950">Rate your experience</h3>
        <p className="text-xs text-slate-500 mt-1">
          Share your experience with the other participant.
        </p>
      </div>

      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            aria-label={`Rate ${star} out of 5 stars`}
            aria-pressed={rating === star}
          >
            <Star
              size={29}
              className={`transition ${
                star <= (hoverRating || rating)
                  ? "fill-amber-400 text-amber-400"
                  : "text-slate-300"
              }`}
            />
          </button>
        ))}
      </div>

      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Write about your experience..."
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-violet-200 resize-none"
      />

      <p className="text-xs text-slate-400 text-right">{comment.length}/500</p>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || rating === 0}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-800 to-violet-700 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        <Send size={16} />
        {submitting ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  );
}

export default ReviewForm;
