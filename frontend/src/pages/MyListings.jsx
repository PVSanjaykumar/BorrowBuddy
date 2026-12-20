
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  MapPin,
  IndianRupee,
  Pencil,
  Sparkles,
  ArrowRight,
  RefreshCw,
  ShieldCheck
} from "lucide-react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function MyListings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const fetchItems = async () => {
    try {
      setError("");
      const res = await API.get("/items/my-listings");
      setItems(res.data.items || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your listings."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    const loadItems = async () => {
      try {
        const res = await API.get("/items/my-listings");

        if (!ignore) {
          setItems(res.data.items || []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load your listings."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadItems();

    return () => {
      ignore = true;
    };
  }, []);

  const toggleAvailability = async (id) => {
    try {
      setActionLoading(`${id}-availability`);
      await API.patch(`/items/${id}/availability`);
      await fetchItems();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update availability."
      );
    } finally {
      setActionLoading("");
    }
  };

  const deleteItem = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this listing?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(`${id}-delete`);
      await API.delete(`/items/${id}`);
      await fetchItems();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete listing."
      );
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7FF]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12">

        {/* Page heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-9">

          <div>
            <div className="flex items-center gap-2 text-violet-700 text-xs font-bold tracking-widest mb-2">
              <Sparkles size={15} />
              YOUR SHARING SPACE
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-950">
              My Listings
            </h1>

            <p className="text-slate-500 mt-2">
              Manage the items you're sharing with your community.
            </p>

            {!loading && !error && (
              <div className="inline-flex items-center gap-2 mt-4 bg-violet-50 border border-violet-100 text-violet-800 px-3 py-1.5 rounded-full text-sm font-semibold">
                <Package size={15} />
                {items.length} {items.length === 1 ? "item" : "items"} listed
              </div>
            )}
          </div>

          <Link
            to="/add-item"
            className="inline-flex items-center justify-center gap-2 bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white px-6 py-3.5 rounded-xl font-semibold shadow-lg shadow-violet-200 hover:-translate-y-0.5 transition"
          >
            <Plus size={19} />
            List New Item
          </Link>
        </div>

        {/* Small information banner */}
        <div className="bg-linear-to-r from-indigo-950 via-indigo-900 to-violet-800 rounded-2xl p-5 sm:p-6 mb-8 text-white relative overflow-hidden">
          <div className="absolute -right-10 -top-16 w-48 h-48 rounded-full bg-violet-400/20 blur-2xl" />

          <div className="relative flex items-center gap-4">
            <div className="bg-white/15 border border-white/20 p-3 rounded-xl">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h2 className="font-bold text-lg">
                Sharing makes a difference.
              </h2>

              <p className="text-indigo-100 text-sm mt-1">
                Keep your listings updated so your community knows what's available.
              </p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <Loader message="Loading your listings..." />

        ) : error ? (
          <div className="bg-white border border-red-100 rounded-2xl p-8 text-center shadow-sm">
            <p className="text-red-600">{error}</p>

            <button
              onClick={fetchItems}
              className="mt-5 inline-flex items-center gap-2 bg-indigo-800 hover:bg-indigo-900 text-white px-5 py-2.5 rounded-xl font-semibold"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>

        ) : items.length === 0 ? (
          /* Empty state */
          <div className="bg-white border border-indigo-100 rounded-3xl p-8 sm:p-14 text-center shadow-sm">

            <div className="mx-auto w-20 h-20 rounded-3xl bg-violet-50 border border-violet-100 flex items-center justify-center">
              <Package size={38} className="text-violet-700" />
            </div>

            <h2 className="text-2xl font-bold text-indigo-950 mt-6">
              No listings yet
            </h2>

            <p className="text-slate-500 mt-3 max-w-md mx-auto leading-6">
              Your sharing journey starts here. List an item you no longer use
              and let someone in your community borrow it.
            </p>

            <Link
              to="/add-item"
              className="inline-flex items-center gap-2 mt-7 bg-linear-to-r from-indigo-800 to-violet-700 hover:from-indigo-900 hover:to-violet-800 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-violet-200 transition"
            >
              <Plus size={18} />
              Create Your First Listing
              <ArrowRight size={17} />
            </Link>
          </div>

        ) : (
          /* Listing cards */
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">

            {items.map((item) => {
              const changingAvailability =
                actionLoading === `${item._id}-availability`;

              const deleting =
                actionLoading === `${item._id}-delete`;

              const imageUrl = item.images?.[0]
                ? item.images[0].startsWith("http")
                  ? item.images[0]
                  : `${SERVER_URL}${item.images[0]}`
                : null;

              return (
                <article
                  key={item._id}
                  className="group bg-white border border-indigo-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-violet-100/70 hover:-translate-y-1 transition duration-300"
                >
                  {/* Image */}
                  <div className="relative h-52 bg-violet-50 overflow-hidden">

                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={48} className="text-violet-300" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 right-3 text-xs font-bold rounded-full px-3 py-1.5 shadow-sm ${
                        item.isAvailable
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.isAvailable ? "● Available" : "● Unavailable"}
                    </span>

                    <span className="absolute top-3 left-3 bg-white/95 text-indigo-800 text-xs font-bold rounded-full px-3 py-1.5 shadow-sm">
                      {item.category}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="p-5">

                    <h2 className="font-bold text-lg text-indigo-950 line-clamp-1">
                      {item.title}
                    </h2>

                    <p className="text-sm text-slate-500 mt-2 flex items-center gap-1.5">
                      <MapPin size={15} className="text-violet-600 shrink-0" />
                      <span className="truncate">
                        {item.locality}, {item.city}
                      </span>
                    </p>

                    <div className="mt-4 bg-violet-50/70 border border-violet-100 rounded-xl p-3">
                      <p className="text-xs text-slate-500 mb-1">
                        Borrowing price
                      </p>

                      <p className="font-bold text-indigo-950 flex items-center gap-1">
                        {item.dailyPrice > 0 ? (
                          <>
                            <IndianRupee size={16} />
                            {item.dailyPrice}
                            <span className="text-xs font-medium text-slate-500">
                              / day
                            </span>
                          </>
                        ) : (
                          "Free to borrow"
                        )}
                      </p>

                      <p className="text-xs text-slate-500 mt-2">
                        Refundable deposit: ₹{item.refundableDeposit ?? 0}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-2 mt-4">

                      <Link
                        to={`/items/${item._id}`}
                        className="flex items-center justify-center gap-1.5 border border-indigo-100 text-indigo-800 hover:bg-indigo-50 rounded-lg py-2.5 text-sm font-semibold transition"
                      >
                        <Eye size={15} />
                        View
                      </Link>

                      <Link
                        to={`/items/${item._id}/edit`}
                        className="flex items-center justify-center gap-1.5 border border-violet-200 text-violet-700 hover:bg-violet-50 rounded-lg py-2.5 text-sm font-semibold transition"
                      >
                        <Pencil size={15} />
                        Edit
                      </Link>

                      <button
                        onClick={() => toggleAvailability(item._id)}
                        disabled={Boolean(actionLoading)}
                        className="flex items-center justify-center gap-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 rounded-lg py-2.5 text-sm font-semibold transition"
                      >
                        {changingAvailability ? (
                          "Updating..."
                        ) : item.isAvailable ? (
                          <>
                            <EyeOff size={15} />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye size={15} />
                            Show
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => deleteItem(item._id)}
                        disabled={Boolean(actionLoading)}
                        className="flex items-center justify-center gap-1.5 border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50 rounded-lg py-2.5 text-sm font-semibold transition"
                      >
                        {deleting ? (
                          "Deleting..."
                        ) : (
                          <>
                            <Trash2 size={15} />
                            Delete
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default MyListings;
