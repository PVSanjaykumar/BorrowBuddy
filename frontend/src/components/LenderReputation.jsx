import { useEffect, useState } from "react";
import { Star, UserRound } from "lucide-react";
import API from "../services/api";

function LenderReputation({ owner }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!owner?._id) {
      return;
    }

    const fetchReviews = async () => {
      try {
        const res = await API.get(`/reviews/user/${owner._id}`);
        setReviews(res.data.reviews || []);
      } catch (error) {
        console.error("Unable to load lender reviews:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [owner?._id]);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

  if (!owner) return null;

  return (
    <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-100 text-violet-700">
          <UserRound size={22} />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">Listed by</p>
          <h3 className="font-bold text-[#17153B]">
            {owner.name || "BorrowBuddy member"}
          </h3>

          {loading ? (
            <p className="mt-1 text-xs text-slate-500">Loading reputation...</p>
          ) : reviews.length > 0 ? (
            <div className="mt-1 flex items-center gap-1.5">
              <Star size={15} className="fill-amber-400 text-amber-400" />
              <span className="text-sm font-bold text-slate-700">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500">
                ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
              </span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500">No reviews yet</p>
          )}
        </div>
      </div>

      {!loading && reviews.length > 0 && (
        <div className="mt-4 border-t border-indigo-100 pt-3">
          <p className="mb-2 text-xs font-bold text-slate-600">
            Recent feedback
          </p>

          {reviews.slice(0, 2).map((review) => (
            <div key={review._id} className="mb-2 last:mb-0">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={12}
                    className={
                      star <= review.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    }
                  />
                ))}
              </div>

              {review.comment && (
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  {review.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default LenderReputation;
