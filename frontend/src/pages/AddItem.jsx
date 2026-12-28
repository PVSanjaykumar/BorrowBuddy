import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  ArrowLeft,
  X,
  Package,
  MapPin,
  IndianRupee,
  ImagePlus,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function AddItem() {
  const navigate = useNavigate();
  const previewsRef = useRef([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Electronics",
    condition: "Good",
    city: "",
    locality: "",
    pinCode: "",
    dailyPrice: 0,
    refundableDeposit: 0,
  });

  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gpsLocation, setGpsLocation] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState("");

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, []);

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

          setGpsError("");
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
    setError("");
  };

  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    e.target.value = "";

    if (images.length + selectedFiles.length > 5) {
      setError("You can upload a maximum of 5 photos.");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];

    for (const file of selectedFiles) {
      if (!validTypes.includes(file.type)) {
        setError("Only JPG, PNG and WEBP images are allowed.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name} exceeds the 5 MB size limit.`);
        return;
      }
    }

    const newPreviews = selectedFiles.map((file) => URL.createObjectURL(file));

    previewsRef.current = [...previewsRef.current, ...newPreviews];

    setError("");
    setImages((prev) => [...prev, ...selectedFiles]);
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeImage = (index) => {
    const previewToRemove = previews[index];

    URL.revokeObjectURL(previewToRemove);

    previewsRef.current = previewsRef.current.filter(
      (url) => url !== previewToRemove,
    );

    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      setError("Item name must contain at least 3 characters.");
      return;
    }

    if (form.description.trim().length < 10) {
      setError("Please provide a description of at least 10 characters.");
      return;
    }

    if (!/^\d{6}$/.test(form.pinCode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (Number(form.dailyPrice) < 0 || Number(form.refundableDeposit) < 0) {
      setError("Price and deposit cannot be negative.");
      return;
    }

    const data = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      data.append(key, typeof value === "string" ? value.trim() : value);
    });

    if (gpsLocation) {
      data.append("latitude", gpsLocation.latitude);
      data.append("longitude", gpsLocation.longitude);
    }

    images.forEach((image) => {
      data.append("images", image);
    });

    try {
      setLoading(true);

      await API.post("/items", data);

      alert("Your item has been listed successfully!");
      navigate("/my-listings");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create listing.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-slate-200 bg-white rounded-xl px-4 py-3.5 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition text-slate-800 placeholder:text-slate-400";

  const labelClass = "block text-sm font-semibold text-indigo-950 mb-2";

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-indigo-800 font-semibold mb-6 hover:text-violet-700 hover:-translate-x-1 transition"
        >
          <ArrowLeft size={19} />
          Back
        </button>

        <div className="bg-white border border-indigo-100 rounded-3xl shadow-lg shadow-indigo-100/40 overflow-hidden">
          {/* Premium header */}
          <div className="relative overflow-hidden bg-linear-to-br from-indigo-950 via-indigo-900 to-violet-800 px-6 py-8 md:px-9 md:py-10 text-white">
            <div className="absolute -right-16 -top-20 w-64 h-64 rounded-full bg-violet-400/20 blur-3xl" />

            <div className="relative flex items-center gap-4">
              <div className="bg-white/15 border border-white/20 p-4 rounded-2xl">
                <Package size={30} />
              </div>

              <div>
                <div className="flex items-center gap-2 text-violet-200 text-xs font-bold tracking-wider mb-2">
                  <Sparkles size={15} className="text-orange-300" />
                  COMMUNITY MARKETPLACE
                </div>

                <h1 className="text-2xl md:text-3xl font-extrabold">
                  List an Item
                </h1>

                <p className="text-indigo-100 mt-2 text-sm sm:text-base">
                  Give your unused items a chance to help someone.
                </p>
              </div>
            </div>

            <div className="relative mt-7 flex flex-wrap gap-4 text-xs sm:text-sm text-indigo-100">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-orange-300" />
                Simple listing
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-orange-300" />
                Free or paid borrowing
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-7 md:p-9 space-y-9">
            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm"
              >
                {error}
              </div>
            )}

            {/* Item information */}
            <section>
              <div className="mb-6">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  STEP 01
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1">
                  Item Information
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Tell the community what you're sharing.
                </p>
              </div>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>Item Name *</label>

                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    required
                    minLength={3}
                    maxLength={100}
                    placeholder="Example: Canon DSLR Camera"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Description *</label>

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    required
                    minLength={10}
                    rows={4}
                    maxLength={2000}
                    placeholder="Describe your item, its features and how it can be used..."
                    className={`${inputClass} resize-y`}
                  />

                  <p className="text-xs text-slate-400 mt-2 text-right">
                    {form.description.length}/2000
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>Category *</label>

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
                      ].map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>Condition *</label>

                    <select
                      name="condition"
                      value={form.condition}
                      onChange={handleChange}
                      className={inputClass}
                    >
                      {["New", "Like New", "Good", "Fair"].map((condition) => (
                        <option key={condition} value={condition}>
                          {condition}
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
              <div className="mb-6">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  STEP 02
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1 flex items-center gap-2">
                  <MapPin size={21} className="text-violet-600" />
                  Item Location
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Help borrowers find your item nearby.
                </p>

                <div className="mt-5 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-indigo-950">GPS Location</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Detect your location to make this item discoverable
                        nearby.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={gpsLoading}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-4 py-3 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
                    >
                      <MapPin size={16} />
                      {gpsLoading ? "Detecting..." : "Detect My Location"}
                    </button>
                  </div>

                  {gpsLocation && (
                    <p className="mt-3 text-sm font-medium text-emerald-700">
                      <CheckCircle2 size={15} className="mr-1 inline" />
                      GPS location captured successfully.
                    </p>
                  )}

                  {gpsError && (
                    <p className="mt-3 text-sm text-red-600">{gpsError}</p>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-5">
                <div>
                  <label className={labelClass}>City *</label>

                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    required
                    placeholder="Hyderabad"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Locality *</label>

                  <input
                    name="locality"
                    value={form.locality}
                    onChange={handleChange}
                    required
                    placeholder="Madhapur"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>PIN Code *</label>

                  <input
                    name="pinCode"
                    value={form.pinCode}
                    onChange={handleChange}
                    required
                    maxLength={6}
                    inputMode="numeric"
                    placeholder="500081"
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* Pricing */}
            <section>
              <div className="mb-6">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  STEP 03
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1 flex items-center gap-2">
                  <IndianRupee size={21} className="text-violet-600" />
                  Pricing Details
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Choose your rental price and refundable deposit.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Daily Rental Price (₹) *</label>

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

                  <p className="text-xs text-slate-500 mt-2">
                    Enter 0 for free borrowing.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>
                    Refundable Security Deposit (₹) *
                  </label>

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

                  <p className="text-xs text-slate-500 mt-2">
                    Enter 0 if no deposit is required.
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-violet-50 border border-violet-100 p-4 text-sm text-indigo-900">
                <p className="font-semibold">A sharing-friendly tip</p>
                <p className="text-slate-600 mt-1">
                  You can list an item for free. A refundable deposit is
                  optional too.
                </p>
              </div>
            </section>

            <div className="border-t border-slate-100" />

            {/* Image upload */}
            <section>
              <div className="mb-5">
                <p className="text-violet-700 text-xs font-bold tracking-wider">
                  STEP 04
                </p>

                <h2 className="font-bold text-xl text-indigo-950 mt-1">
                  Item Photos
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Add up to 5 clear photos to help borrowers understand your
                  item.
                </p>
              </div>

              <label
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 sm:p-10 cursor-pointer transition ${
                  images.length >= 5
                    ? "border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed"
                    : "border-violet-300 bg-violet-50/50 hover:border-violet-500 hover:bg-violet-50"
                }`}
              >
                <div className="bg-white shadow-sm p-4 rounded-2xl text-violet-700">
                  <ImagePlus size={32} />
                </div>

                <span className="mt-4 font-bold text-indigo-950">
                  {images.length >= 5
                    ? "Maximum photos selected"
                    : "Click to upload photos"}
                </span>

                <span className="text-xs text-slate-500 mt-2 text-center">
                  JPG, PNG or WEBP · Maximum 5 MB each
                </span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={images.length >= 5}
                  className="hidden"
                  onChange={handleImageChange}
                />
              </label>

              {previews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mt-5">
                  {previews.map((preview, index) => (
                    <div key={preview} className="relative group">
                      <img
                        src={preview}
                        alt={`Item preview ${index + 1}`}
                        className="w-full h-28 object-cover rounded-xl border border-slate-200"
                      />

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-white text-red-600 rounded-full p-2 shadow hover:bg-red-50 transition"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-slate-500 mt-3 text-right">
                {images.length}/5 photos selected
              </p>
            </section>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white py-4 rounded-xl font-bold shadow-lg shadow-violet-200 hover:shadow-xl hover:-translate-y-0.5 transition disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  "Publishing your listing..."
                ) : (
                  <>
                    <Upload size={19} />
                    Publish Listing
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-400 mt-4">
                By publishing, you confirm that the item details are accurate.
              </p>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default AddItem;
