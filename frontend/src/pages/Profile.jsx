import { useEffect, useState } from "react";
import {
  User,
  MapPin,
  Save,
  Mail,
  Phone,
  CheckCircle,
  Sparkles,
  ShieldCheck,
  MapPinned,
  RefreshCw,
  Star,
} from "lucide-react";
import Loader from "../components/Loader";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function Profile() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    city: "",
    locality: "",
    pinCode: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [ratingInfo, setRatingInfo] = useState({
    averageRating: 0,
    totalReviews: 0,
  });

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      try {
        const res = await API.get("/auth/me");

        if (!ignore) {
          const user = res.data.user;
          try {
            const reviewRes = await API.get(`/reviews/user/${user._id}`);

            if (!ignore) {
              setReviews(reviewRes.data.reviews || []);

              setRatingInfo({
                averageRating: Number(user.averageRating || 0),
                totalReviews: Number(user.totalReviews || 0),
              });

              setReviewsError("");
            }
          } catch {
            if (!ignore) {
              setReviewsError("Unable to load reviews.");
            }
          } finally {
            if (!ignore) {
              setReviewsLoading(false);
            }
          }

          setEmail(user.email || "");

          setForm({
            name: user.name || "",
            phone: user.phone || "",
            city: user.city || "",
            locality: user.locality || "",
            pinCode: user.pinCode || "",
          });
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load profile.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));

    setSuccess("");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.name.trim().length < 2) {
      setError("Please enter a valid name with at least 2 characters.");
      return;
    }

    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (form.pinCode && !/^\d{6}$/.test(form.pinCode)) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    try {
      setSaving(true);

      const res = await API.put("/auth/profile", {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        locality: form.locality.trim(),
        pinCode: form.pinCode.trim(),
      });

      if (res.data.user) {
        const user = res.data.user;

        setForm({
          name: user.name || "",
          phone: user.phone || "",
          city: user.city || "",
          locality: user.locality || "",
          pinCode: user.pinCode || "",
        });
      }

      setSuccess("Your profile has been updated successfully!");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 bg-white rounded-xl px-4 py-3.5 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition text-indigo-950 placeholder:text-slate-400";

  const labelClass = "block text-sm font-semibold text-indigo-950 mb-2";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />
        <Loader message="Loading your profile..." />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-9 sm:py-12">
        {/* Page heading */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
            <Sparkles size={15} />
            YOUR ACCOUNT
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
            My Profile
          </h1>

          <p className="text-slate-500 mt-2">
            Manage your personal information and sharing location.
          </p>
        </div>

        <div className="bg-white border border-indigo-100 rounded-3xl shadow-lg shadow-indigo-100/40 overflow-hidden">
          {/* Profile banner */}
          <div className="relative overflow-hidden bg-linear-to-br from-indigo-950 via-indigo-900 to-violet-800 px-6 py-8 sm:px-9 sm:py-10 text-white">
            <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full bg-violet-400/20 blur-3xl" />

            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shadow-lg">
                <User size={38} />
              </div>

              <div>
                <div className="flex items-center gap-2 text-violet-200 text-xs font-bold tracking-wider mb-2">
                  <ShieldCheck size={15} />
                  BORROWBUDDY MEMBER
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold">
                  {form.name || "Your Profile"}
                </h2>

                <p className="text-indigo-100 text-sm mt-2">
                  Keep your information updated for a better sharing experience.
                </p>
              </div>
            </div>
          </div>

          {/* User Reputation */}
          <section className="px-5 sm:px-7 md:px-9 py-6 border-b border-indigo-100 bg-violet-50/40">
            <div className="flex items-center gap-2 mb-5">
              <Star size={21} className="text-amber-500 fill-amber-400" />
              <h2 className="text-xl font-bold text-indigo-950">
                My Reputation
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-4xl font-extrabold text-indigo-950">
                  {ratingInfo.averageRating.toFixed(1)}
                  <span className="text-base text-slate-400"> / 5</span>
                </p>

                <div className="flex gap-1 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={19}
                      className={
                        star <= Math.round(ratingInfo.averageRating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }
                    />
                  ))}
                </div>

                <p className="text-sm text-slate-500 mt-2">
                  {ratingInfo.totalReviews} reviews received
                </p>
              </div>

              <div className="border-l border-violet-200 pl-6">
                <p className="text-sm font-semibold text-indigo-950">
                  Community Trust
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Your ratings help others borrow and lend confidently.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-bold text-indigo-950 mb-4">Recent Reviews</h3>

              {reviewsLoading ? (
                <p className="text-sm text-slate-500">Loading reviews...</p>
              ) : reviewsError ? (
                <p className="text-sm text-red-600">{reviewsError}</p>
              ) : reviews.length === 0 ? (
                <p className="text-sm text-slate-500">
                  You haven't received any reviews yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <div
                      key={review._id}
                      className="bg-white border border-indigo-100 rounded-xl p-4"
                    >
                      <div className="flex justify-between gap-3">
                        <p className="font-semibold text-indigo-950">
                          {review.reviewer?.name || "BorrowBuddy User"}
                        </p>

                        <span className="text-xs text-slate-400">
                          {new Date(review.createdAt).toLocaleDateString(
                            "en-IN",
                          )}
                        </span>
                      </div>

                      <div className="flex gap-1 mt-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={15}
                            className={
                              star <= review.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }
                          />
                        ))}
                      </div>

                      {review.comment && (
                        <p className="text-sm text-slate-600 mt-3 leading-6">
                          {review.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <form onSubmit={handleSubmit} className="p-5 sm:p-7 md:p-9 space-y-8">
            {/* Alerts */}
            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl flex items-center gap-2 text-sm"
              >
                <CheckCircle size={19} />
                {success}
              </div>
            )}

            {/* Personal information */}
            <section>
              <div className="mb-6">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  SECTION 01
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1">
                  Personal Information
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Your basic account details.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>Email Address</label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-4 text-violet-500"
                    />

                    <input
                      type="email"
                      value={email}
                      readOnly
                      className={`${inputClass} pl-11 bg-slate-50 text-slate-500 cursor-not-allowed`}
                    />
                  </div>

                  <p className="text-xs text-slate-400 mt-2">
                    Your registered email cannot be changed here.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Full Name *</label>

                  <div className="relative">
                    <User
                      size={18}
                      className="absolute left-4 top-4 text-violet-500"
                    />

                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      minLength={2}
                      className={`${inputClass} pl-11`}
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Phone Number</label>

                  <div className="relative">
                    <Phone
                      size={18}
                      className="absolute left-4 top-4 text-violet-500"
                    />

                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      type="tel"
                      maxLength={10}
                      inputMode="numeric"
                      placeholder="Enter 10-digit phone number"
                      className={`${inputClass} pl-11`}
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* Location */}
            <section>
              <div className="mb-6">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  SECTION 02
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1 flex items-center gap-2">
                  <MapPinned size={21} className="text-violet-600" />
                  Location Details
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Help nearby community members discover your listings.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>City</label>

                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Hyderabad"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Locality</label>

                  <input
                    name="locality"
                    value={form.locality}
                    onChange={handleChange}
                    placeholder="Madhapur"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>PIN Code</label>

                  <div className="relative">
                    <MapPin
                      size={18}
                      className="absolute left-4 top-4 text-violet-500"
                    />

                    <input
                      name="pinCode"
                      value={form.pinCode}
                      onChange={handleChange}
                      maxLength={6}
                      inputMode="numeric"
                      placeholder="500081"
                      className={`${inputClass} pl-11`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Save */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-violet-200 hover:-translate-y-0.5 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {saving ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Saving Profile...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Save Changes
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-400 mt-4">
                Your account information is handled securely.
              </p>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Profile;
