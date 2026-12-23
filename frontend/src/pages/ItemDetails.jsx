import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  MapPin,
  ArrowLeft,
  Package,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Tag,
  AlertTriangle,
  Info,
  

  IndianRupee,
  HeartHandshake,
  ChevronRight,
} from "lucide-react";

import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import BorrowRequestForm from "../components/BorrowRequestForm";
import Loader from "../components/Loader";
import LenderReputation from "../components/LenderReputation";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function ItemDetails() {
  const { id } = useParams();

  const [item, setItem] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const fetchItem = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await API.get(`/items/${id}`);

        if (!ignore) {
          setItem(res.data.item);
          setSelectedImage(0);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load item.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchItem();

    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />
        <Loader message="Preparing item details..." />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-[#F8F7FF]">
        <Navbar />

        <main className="mx-auto flex max-w-xl flex-col items-center px-5 py-24 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-red-50 text-red-500">
            <Package size={38} />
          </div>

          <h2 className="mt-6 text-2xl font-extrabold text-[#17153B]">
            Item not found
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            {error ||
              "This listing may have been removed or is no longer available."}
          </p>

          <Link
            to="/marketplace"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-violet-700"
          >
            <ArrowLeft size={17} />
            Back to Marketplace
          </Link>
        </main>

        <Footer />
      </div>
    );
  }

  const images = (item.images || []).map((img) =>
    img.startsWith("http") ? img : `${SERVER_URL}${img}`,
  );

  const image = images[selectedImage] || null;
  const isAvailable = item.isAvailable;

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-11">
        {/* Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center gap-2 text-sm">
          <Link
            to="/"
            className="text-slate-400 transition hover:text-violet-700"
          >
            Home
          </Link>

          <ChevronRight size={15} className="text-slate-300" />

          <Link
            to="/marketplace"
            className="text-slate-400 transition hover:text-violet-700"
          >
            Marketplace
          </Link>

          <ChevronRight size={15} className="text-slate-300" />

          <span className="max-w-[180px] truncate font-semibold text-[#312E81]">
            {item.title}
          </span>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          {/* LEFT: Product gallery */}
          <section className="min-w-0">
            <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white p-3 shadow-sm">
              <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden rounded-2xl bg-linear-to-br from-indigo-50 via-violet-50 to-purple-100">
                {image ? (
                  <img
                    src={image}
                    alt={item.title}
                    className="h-full w-full object-contain transition duration-500"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-4 text-violet-400">
                    <Package size={85} strokeWidth={1.1} />
                    <span className="text-sm font-semibold">
                      No image available
                    </span>
                  </div>
                )}

                <div
                  className={`absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/95 px-4 py-2 text-xs font-bold shadow-sm ${
                    isAvailable ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {isAvailable ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <XCircle size={15} />
                  )}
                  {isAvailable ? "Available" : "Unavailable"}
                </div>

                <div className="absolute bottom-4 right-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
                  {images.length > 0
                    ? `${selectedImage + 1} / ${images.length}`
                    : "Product image"}
                </div>
              </div>

              {/* Image thumbnails */}
              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {images.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={selectedImage === index}
                      className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        selectedImage === index
                          ? "border-violet-600 ring-2 ring-violet-100"
                          : "border-transparent opacity-70 hover:border-violet-300 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={src}
                        alt={`${item.title} ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sharing note */}
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-white p-5">
              <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                <HeartHandshake size={21} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#17153B]">
                  Shared by your community
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Borrow useful things from people nearby instead of purchasing
                  everything yourself.
                </p>
              </div>
            </div>
          </section>

          {/* RIGHT: Item details */}
          <section className="min-w-0 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-8">
            {/* Category and condition */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-4 py-2 text-xs font-bold text-violet-700">
                <Tag size={14} />
                {item.category}
              </span>

              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                {item.condition || "Condition not specified"}
              </span>
            </div>

            {/* Title */}
            <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight text-[#17153B] sm:text-4xl">
              {item.title}
            </h1>

            {/* Location */}
            <div className="mt-5 flex items-start gap-2.5 text-sm text-slate-500">
              <MapPin size={19} className="mt-0.5 shrink-0 text-violet-600" />

              <div>
                <p className="font-semibold text-slate-700">
                  {[item.locality, item.city].filter(Boolean).join(", ") ||
                    "Location not specified"}
                </p>

                {item.pinCode && (
                  <p className="mt-1 text-xs text-slate-400">
                    PIN Code: {item.pinCode}
                  </p>
                )}
              </div>
            </div>
            
            <LenderReputation owner={item.owner} />

            <div className="my-7 border-t border-slate-100" />

            {/* Pricing */}
            <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50 to-violet-50 p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-700">
                <IndianRupee size={16} />
                Borrowing price
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-2">
                <h2 className="text-4xl font-extrabold tracking-tight text-[#312E81]">
                  {item.dailyPrice > 0 ? `₹${item.dailyPrice}` : "Free"}
                </h2>

                {item.dailyPrice > 0 && (
                  <span className="text-sm font-medium text-slate-500">
                    / day
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                {item.dailyPrice > 0
                  ? "Daily borrowing price set by the lender."
                  : "This item is available for free borrowing."}
              </p>
            </div>

            {/* Security deposit */}
            <div className="mt-4 rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="text-[#FF6B61]" />

                <p className="text-sm font-bold text-slate-800">
                  Refundable security deposit
                </p>
              </div>

              <p className="mt-3 text-2xl font-extrabold text-[#17153B]">
                ₹{item.refundableDeposit || 0}
              </p>

              <p className="mt-2 text-xs leading-5 text-slate-600">
                {item.refundableDeposit > 0
                  ? "The deposit is intended to be returned after the item is returned, subject to the conditions agreed between the borrower and lender."
                  : "No security deposit is required for this item."}
              </p>
            </div>

            {/* Description */}
            <div className="mt-8">
              <div className="mb-3 flex items-center gap-2">
                <Info size={19} className="text-violet-600" />
                <h3 className="text-lg font-bold text-[#17153B]">
                  About this item
                </h3>
              </div>

              <p className="whitespace-pre-line text-sm leading-7 text-slate-600">
                {item.description || "No description provided."}
              </p>
            </div>

            <div className="my-7 border-t border-slate-100" />

            {/* Availability */}
            <div
              className={`flex items-center gap-3 rounded-2xl p-4 ${
                isAvailable
                  ? "border border-emerald-100 bg-emerald-50/80 text-emerald-700"
                  : "border border-red-100 bg-red-50 text-red-600"
              }`}
            >
              {isAvailable ? (
                <CheckCircle2 size={22} className="shrink-0" />
              ) : (
                <XCircle size={22} className="shrink-0" />
              )}

              <div>
                <p className="text-sm font-bold">
                  {isAvailable
                    ? "Currently available"
                    : "Currently unavailable"}
                </p>

                <p className="mt-1 text-xs opacity-80">
                  {isAvailable
                    ? "You can submit a borrowing request."
                    : "Borrowing requests are currently disabled."}
                </p>
              </div>
            </div>

            {/* Borrow request */}
            {isAvailable ? (
              <div className="mt-7">
                <BorrowRequestForm item={item} />
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
                <Package size={25} className="mx-auto text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-600">
                  This item cannot currently be requested.
                </p>
              </div>
            )}

            {/* Report item */}
            <div className="mt-7 border-t border-slate-100 pt-5">
              <Link
                to={`/items/${item._id}/report`}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#FF6B61]"
              >
                <AlertTriangle size={16} />
                Report this item
              </Link>
            </div>
          </section>
        </div>

        {/* Bottom information */}
        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-white p-5">
          <ShieldCheck size={21} className="mt-0.5 shrink-0 text-violet-600" />

          <div>
            <p className="text-sm font-bold text-[#17153B]">
              A transparent borrowing experience
            </p>

            <p className="mt-1 text-xs leading-6 text-slate-500">
              BorrowBuddy connects borrowers and lenders. Both parties are
              responsible for agreeing on handover, return, payment and deposit
              arrangements.
            </p>
          </div>
        </div>

        <div className="mt-7">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#312E81] transition hover:gap-3 hover:text-violet-700"
          >
            <ArrowLeft size={17} />
            Continue exploring items
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default ItemDetails;
