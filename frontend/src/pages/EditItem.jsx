import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  MapPin,
  IndianRupee,
  Save,
  Pencil,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

const initialForm = {
  title: "",
  description: "",
  category: "Electronics",
  condition: "Good",
  city: "",
  locality: "",
  pinCode: "",
  dailyPrice: 0,
  refundableDeposit: 0,
};

function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [gpsLocation, setGpsLocation] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadItem = async () => {
      try {
        const res = await API.get(`/items/${id}`);

        if (!ignore) {
          const item = res.data.item;

          setForm({
            title: item.title || "",
            description: item.description || "",
            category: item.category || "Electronics",
            condition: item.condition || "Good",
            city: item.city || "",
            locality: item.locality || "",
            pinCode: item.pinCode || "",
            dailyPrice: item.dailyPrice ?? 0,
            refundableDeposit: item.refundableDeposit ?? 0,
          });
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load listing.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadItem();

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser.");
      return;
    }

    setGpsLoading(true);
    setGpsError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setGpsLocation({ latitude, longitude });

        try {
          const response = await API.get("/items/reverse-geocode", {
            params: { latitude, longitude },
          });

          const address = response.data.address;

          setForm((prev) => ({
            ...prev,
            city: address.city || prev.city,
            locality: address.locality || prev.locality,
            pinCode: address.pinCode || prev.pinCode,
          }));
        } catch {
          setGpsError(
            "GPS detected, but address lookup failed. Please enter your address manually.",
          );
        } finally {
          setGpsLoading(false);
        }
      },
      (error) => {
        setGpsLoading(false);

        if (error.code === 1) {
          setGpsError("Location permission denied.");
        } else if (error.code === 2) {
          setGpsError("Unable to determine your location.");
        } else {
          setGpsError("Location request timed out. Try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      setError("Item title must contain at least 3 characters.");
      return;
    }

    if (form.description.trim().length < 10) {
      setError("Description must contain at least 10 characters.");
      return;
    }

    if (!form.city.trim() || !form.locality.trim()) {
      setError("Please enter your city and locality.");
      return;
    }

    if (!/^\d{6}$/.test(String(form.pinCode).trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    const dailyPrice = Number(form.dailyPrice);
    const refundableDeposit = Number(form.refundableDeposit);

    if (
      !Number.isFinite(dailyPrice) ||
      !Number.isFinite(refundableDeposit) ||
      dailyPrice < 0 ||
      refundableDeposit < 0
    ) {
      setError("Price and deposit must be valid non-negative amounts.");
      return;
    }

    try {
      setSaving(true);

      await API.put(`/items/${id}`, {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        city: form.city.trim(),
        locality: form.locality.trim(),
        pinCode: String(form.pinCode).trim(),
        dailyPrice,
        refundableDeposit,
        ...(gpsLocation && {
          latitude: gpsLocation.latitude,
          longitude: gpsLocation.longitude,
        }),
      });

      alert("Listing updated successfully!");
      navigate("/my-listings");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update listing.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-[#17153B] outline-none transition duration-200 placeholder:text-slate-400 hover:border-indigo-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100";

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />
        <Loader message="Loading listing details..." />
      </div>
    );
  }

  if (error && !form.title && !form.description) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />

        <main className="mx-auto max-w-xl px-4 py-24 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={32} />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#17153B]">
            Unable to open listing
          </h1>

          <p className="mt-2 text-sm text-slate-500">{error}</p>

          <button
            onClick={() => navigate("/my-listings")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <ArrowLeft size={17} />
            Back to My Listings
          </button>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        {/* Back navigation */}
        <button
          type="button"
          onClick={() => navigate("/my-listings")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-[#312E81] transition hover:gap-3 hover:text-violet-600"
        >
          <ArrowLeft size={18} />
          Back to My Listings
        </button>

        {/* Page header */}
        <section className="relative isolate mb-8 overflow-hidden rounded-3xl bg-linear-to-br from-[#211D5E] via-[#312E81] to-[#7C3AED] p-7 text-white shadow-xl shadow-indigo-200/40 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <Pencil size={27} />
              </div>

              <div>
                <p className="mb-1 text-xs font-bold tracking-[0.16em] text-violet-200">
                  MANAGE YOUR LISTING
                </p>

                <h1 className="text-3xl font-extrabold sm:text-4xl">
                  Edit Item
                </h1>

                <p className="mt-2 text-sm text-indigo-100">
                  Update your listing details and keep them accurate.
                </p>
              </div>
            </div>

            <div className="hidden rounded-2xl border border-white/15 bg-white/10 p-4 sm:block">
              <Package size={36} strokeWidth={1.4} />
            </div>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm"
        >
          <div className="space-y-9 p-5 sm:p-9">
            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <p className="flex-1">{error}</p>

                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {/* Item information */}
            <section>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-indigo-50 p-3.5 text-[#312E81]">
                  <Package size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">Item Information</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Describe the item you are sharing.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>Item Title *</label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    minLength={3}
                    maxLength={100}
                    placeholder="e.g. Canon DSLR Camera"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Description *</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={5}
                    minLength={10}
                    maxLength={2000}
                    placeholder="Describe the item, its features and usage..."
                    required
                    className={`${inputClass} resize-y`}
                  />

                  <p className="mt-2 text-right text-xs text-slate-400">
                    {form.description.length}/2000 characters
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Category</label>
                    <select
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      {[
                        "Electronics",
                        "Tools",
                        "Books",
                        "Sports",
                        "Furniture",
                        "Others",
                      ].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Condition</label>
                    <select
                      name="condition"
                      value={form.condition}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      {["New", "Like New", "Good", "Fair"].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* Location */}
            <section>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-violet-50 p-3.5 text-violet-700">
                  <MapPin size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">Item Location</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Help nearby people discover your item.
                  </p>
                </div>
              </div>

              <div className="mb-5 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-indigo-950">GPS Location</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Detect your current location to update this listing's GPS
                      coordinates.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleDetectLocation}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
                  >
                    <MapPin size={16} />
                    {gpsLoading ? "Detecting..." : "Detect My Location"}
                  </button>
                </div>

                {gpsLocation && (
                  <p className="mt-3 text-xs font-medium text-green-700">
                    GPS coordinates captured successfully.
                  </p>
                )}

                {gpsError && (
                  <p className="mt-3 text-xs font-medium text-red-600">
                    {gpsError}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                {[
                  ["city", "City", "Hyderabad"],
                  ["locality", "Locality", "Madhapur"],
                  ["pinCode", "PIN Code", "500081"],
                ].map(([name, label, placeholder]) => (
                  <div key={name}>
                    <label className={labelClass}>{label} *</label>

                    <input
                      name={name}
                      value={form[name]}
                      onChange={handleChange}
                      placeholder={placeholder}
                      required
                      maxLength={name === "pinCode" ? 6 : undefined}
                      inputMode={name === "pinCode" ? "numeric" : undefined}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* Pricing */}
            <section>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-2xl bg-orange-50 p-3.5 text-[#FF6B61]">
                  <IndianRupee size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">Pricing Details</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Set your borrowing price and refundable deposit.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Daily Price (₹)</label>
                  <input
                    type="number"
                    name="dailyPrice"
                    value={form.dailyPrice}
                    onChange={handleChange}
                    min="0"
                    step="1"
                    required
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Enter 0 to offer your item for free.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Refundable Deposit (₹)</label>
                  <input
                    type="number"
                    name="refundableDeposit"
                    value={form.refundableDeposit}
                    onChange={handleChange}
                    min="0"
                    step="1"
                    required
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Enter 0 if no deposit is required.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    size={21}
                    className="mt-0.5 shrink-0 text-violet-700"
                  />

                  <div>
                    <p className="text-sm font-bold text-[#312E81]">
                      Deposit transparency
                    </p>

                    <p className="mt-1 text-xs leading-6 text-slate-600">
                      BorrowBuddy does not automatically collect or refund
                      deposits. Borrowers and lenders should agree on payment
                      and return arrangements themselves.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Final reminder */}
            <div className="flex items-center gap-3 rounded-xl bg-[#F8F7FF] p-4">
              <CheckCircle2 size={19} className="shrink-0 text-violet-700" />
              <p className="text-xs leading-5 text-slate-600">
                Review your details before saving so borrowers can find accurate
                information about your item.
              </p>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:justify-end sm:px-9">
            <button
              type="button"
              onClick={() => navigate("/my-listings")}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              <X size={17} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#312E81] to-[#7C3AED] px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={18} />
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </main>

      <Footer />
    </div>
  );
}

export default EditItem;
