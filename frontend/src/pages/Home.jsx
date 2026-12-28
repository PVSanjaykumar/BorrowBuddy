import { useEffect, useState } from "react";
import {
  Search,
  MapPin,
  ArrowRight,
  Package,
  Sparkles,
  ShieldCheck,
  Users,
  HeartHandshake,
  Laptop,
  Wrench,
  BookOpen,
  Dumbbell,
  Armchair,
  Grid2X2,
  SlidersHorizontal,
  X,
  ChevronRight,
  CircleDollarSign,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";

const categories = [
  { name: "All Items", icon: Grid2X2 },
  { name: "Electronics", icon: Laptop },
  { name: "Tools", icon: Wrench },
  { name: "Books", icon: BookOpen },
  { name: "Sports", icon: Dumbbell },
  { name: "Furniture", icon: Armchair },
  { name: "Others", icon: Package },
];

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function Home() {
  const [items, setItems] = useState([]);
  const [recommendedItems, setRecommendedItems] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [category, setCategory] = useState("All Items");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [condition, setCondition] = useState("");
  const [sort, setSort] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let ignore = false;

    const fetchItems = async () => {
      try {
        const res = await API.get("/items");

        if (!ignore) {
          setItems(res.data.items || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load marketplace items.",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchItems();

    return () => {
      ignore = true;
    };
  }, []);

  // Fetch personalized AI recommendations
  useEffect(() => {
    let ignore = false;

    const fetchRecommendations = async () => {
      if (!sessionStorage.getItem("token")) {
        return;
      }

      try {
        const res = await API.get("/items/recommended");

        if (!ignore) {
          setRecommendedItems(res.data.items || []);
        }
      } catch {
        if (!ignore) {
          setRecommendedItems([]);
        }
      } finally {
        if (!ignore) {
          setRecommendationsLoading(false);
        }
      }
    };

    fetchRecommendations();

    return () => {
      ignore = true;
    };
  }, []);

  const filteredItems = items
    .filter((item) => {
      const matchesCategory =
        category === "All Items" || item.category === category;

      const matchesSearch = item.title
        ?.toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesCity = item.city
        ?.toLowerCase()
        .includes(city.trim().toLowerCase());

      const matchesLocality = item.locality
        ?.toLowerCase()
        .includes(locality.trim().toLowerCase());

      const matchesPinCode = item.pinCode?.toString().includes(pinCode.trim());

      const matchesCondition = !condition || item.condition === condition;

      return (
        matchesCategory &&
        matchesSearch &&
        matchesCity &&
        matchesLocality &&
        matchesPinCode &&
        matchesCondition
      );
    })
    .sort((a, b) => {
      if (sort === "low-high") {
        return Number(a.dailyPrice) - Number(b.dailyPrice);
      }

      if (sort === "high-low") {
        return Number(b.dailyPrice) - Number(a.dailyPrice);
      }

      return 0;
    });

  const clearFilters = () => {
    setCity("");
    setLocality("");
    setPinCode("");
    setCondition("");
    setSort("");
    setSearch("");
    setCategory("All Items");
  };

  const hasActiveFilters =
    city ||
    locality ||
    pinCode ||
    condition ||
    sort ||
    search ||
    category !== "All Items";

  const displayedItems = filteredItems.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-7 sm:px-6">
          <div className="relative isolate overflow-hidden rounded-[30px] bg-[#312E81] shadow-xl shadow-indigo-200/40">
            <div className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-violet-500/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-40 left-1/3 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />

            <div className="relative grid items-center gap-10 px-6 py-12 sm:px-10 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-14">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-indigo-100">
                  <Sparkles size={15} className="text-orange-300" />A BETTER WAY
                  TO SHARE
                </div>

                <h1 className="mt-7 text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Good things
                  <br />
                  are meant to
                  <br />
                  <span className="text-violet-300">be shared.</span>
                </h1>

                <p className="mt-6 max-w-md text-base leading-8 text-indigo-100 sm:text-lg">
                  Discover useful things around you. Borrow what you need, lend
                  what you don't, and make more out of what we already have.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#312E81] shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-violet-50"
                  >
                    Explore Marketplace
                    <ArrowRight size={18} />
                  </Link>

                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
                  >
                    Join the community
                  </Link>
                </div>

                <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-indigo-100 sm:text-sm">
                  <span className="flex items-center gap-2">
                    <ShieldCheck size={17} className="text-violet-300" />
                    Community sharing
                  </span>

                  <span className="flex items-center gap-2">
                    <HeartHandshake size={17} className="text-violet-300" />
                    Borrow and lend
                  </span>
                </div>
              </div>

              {/* Hero visual */}
              <div className="relative mx-auto hidden h-[390px] w-full max-w-md lg:block">
                <div className="absolute left-10 top-8 h-72 w-72 rounded-full border border-white/10 bg-violet-400/10" />

                <div className="absolute left-3 top-16 w-64 rotate-[-5deg] rounded-3xl border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-100">
                      SHARE SOMETHING GOOD
                    </span>
                    <Sparkles size={18} className="text-orange-300" />
                  </div>

                  <div className="my-5 flex h-40 items-center justify-center rounded-2xl bg-linear-to-br from-white/20 to-violet-300/10">
                    <Package
                      size={105}
                      strokeWidth={1}
                      className="text-white"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-white">
                        Your next discovery
                      </p>
                      <p className="mt-1 text-xs text-indigo-200">
                        Just around the corner
                      </p>
                    </div>
                    <ArrowRight className="text-violet-200" />
                  </div>
                </div>

                <div className="absolute bottom-8 right-0 w-52 rounded-2xl border border-indigo-100 bg-white p-4 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-violet-100 p-3 text-violet-700">
                      <Users size={23} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#17153B]">
                        Community first
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Better together
                      </p>
                    </div>
                  </div>
                </div>

                <div className="absolute right-4 top-6 rounded-2xl bg-[#FF6B61] p-3 text-white shadow-xl">
                  <HeartHandshake size={26} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* AI RECOMMENDATIONS */}
        {!recommendationsLoading && recommendedItems.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-violet-700">
                  <Sparkles size={16} />
                  SMART RECOMMENDATIONS
                </div>

                <h2 className="mt-2 text-2xl font-extrabold text-[#17153B] sm:text-3xl">
                  Recommended for You
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Discover items selected based on your location and interests.
                </p>
              </div>

              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 text-sm font-semibold text-violet-700 hover:text-[#FF6B61]"
              >
                Explore all <ArrowRight size={17} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recommendedItems.slice(0, 4).map((item) => {
                const image = item.images?.[0]
                  ? item.images[0].startsWith("http")
                    ? item.images[0]
                    : `${SERVER_URL}${item.images[0]}`
                  : null;

                return (
                  <Link
                    to={`/items/${item._id}`}
                    key={item._id}
                    className="group overflow-hidden rounded-2xl border border-indigo-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-indigo-100/60"
                  >
                    <div className="relative h-48 overflow-hidden bg-linear-to-br from-indigo-50 to-violet-100">
                      {image ? (
                        <img
                          src={image}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-violet-300">
                          <Package size={48} />
                        </div>
                      )}

                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#312E81] shadow-sm">
                        {item.category}
                      </span>

                      <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                        <Sparkles size={12} />
                        Recommended
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="truncate text-base font-bold text-[#17153B] group-hover:text-violet-700">
                        {item.title}
                      </h3>

                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin size={14} className="text-violet-600" />
                        {[item.locality, item.city]
                          .filter(Boolean)
                          .join(", ") || "Location not specified"}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.recommendationReasons
                          ?.slice(0, 2)
                          .map((reason) => (
                            <span
                              key={reason}
                              className="rounded-full bg-violet-50 px-2 py-1 text-[10px] font-semibold text-violet-700"
                            >
                              {reason}
                            </span>
                          ))}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <p className="text-base font-extrabold text-[#312E81]">
                          {item.dailyPrice > 0
                            ? `₹${item.dailyPrice}/day`
                            : "Free"}
                        </p>

                        <ArrowRight
                          size={17}
                          className="text-violet-400 transition group-hover:translate-x-1"
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* SEARCH SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-violet-700">
              FIND SOMETHING USEFUL
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17153B] sm:text-4xl">
              What are you looking for?
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
              Find things you need, shared by people in your community.
            </p>
          </div>

          <div className="mx-auto mt-8 flex max-w-3xl items-center gap-3 rounded-2xl border border-indigo-100 bg-white p-2 shadow-lg shadow-indigo-100/50 transition focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-100">
            <div className="ml-2 rounded-xl bg-violet-50 p-3 text-violet-700">
              <Search size={21} />
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  window.location.href = `/marketplace?search=${encodeURIComponent(search.trim())}`;
                }
              }}
              placeholder="Try camera, laptop, books, tools..."
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 sm:text-base"
            />

            <Link
              to={`/marketplace${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ""}`}
              className="hidden items-center gap-2 rounded-xl bg-[#312E81] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-violet-700 sm:inline-flex"
            >
              Search
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>

        {/* CATEGORY SECTION */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-violet-700">
                EXPLORE WHAT'S AVAILABLE
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-[#17153B] sm:text-3xl">
                Browse by category
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Find the right thing for the right moment.
              </p>
            </div>

            <Link
              to="/marketplace"
              className="hidden items-center gap-1 text-sm font-semibold text-violet-700 transition hover:text-[#FF6B61] sm:inline-flex"
            >
              View all <ChevronRight size={17} />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {categories.map(({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                onClick={() => setCategory(name)}
                className={`group flex flex-col items-center gap-3 rounded-2xl border p-4 text-center transition duration-300 hover:-translate-y-1 hover:shadow-md ${
                  category === name
                    ? "border-[#312E81] bg-[#312E81] text-white shadow-md shadow-indigo-200"
                    : "border-indigo-100 bg-white text-[#312E81] hover:border-violet-300"
                }`}
              >
                <div
                  className={`rounded-xl p-3 transition ${
                    category === name
                      ? "bg-white/15 text-white"
                      : "bg-violet-50 text-violet-700 group-hover:bg-violet-100"
                  }`}
                >
                  <Icon size={23} strokeWidth={1.8} />
                </div>

                <span className="text-xs font-bold sm:text-sm">{name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* DISCOVER ITEMS */}
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-violet-700">
                COMMUNITY FAVOURITES
              </p>

              <h2 className="mt-2 text-2xl font-extrabold text-[#17153B] sm:text-3xl">
                Discover useful items
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Great finds, shared by people around you.
              </p>
            </div>

            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-[#312E81] transition hover:border-violet-300 hover:bg-violet-50"
            >
              Explore all items
              <ArrowRight size={17} />
            </Link>
          </div>

          {/* Filter toolbar */}
          <div className="mt-7 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                  showFilters
                    ? "border-violet-300 bg-violet-50 text-violet-800"
                    : "border-slate-200 text-slate-600 hover:border-violet-300"
                }`}
              >
                <SlidersHorizontal size={17} />
                Location & Filters
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CircleDollarSign size={16} className="text-violet-600" />
                Find free and affordable items
              </div>
            </div>

            {showFilters && (
              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />

                <input
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="Locality (e.g. Madhapur)"
                  className="rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />

                <input
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="PIN Code"
                  maxLength={6}
                  inputMode="numeric"
                  className="rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />

                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                >
                  <option value="">All Conditions</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>

                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                >
                  <option value="">Sort by Price</option>
                  <option value="low-high">Price: Low to High</option>
                  <option value="high-low">Price: High to Low</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-50 px-4 py-3 text-sm font-semibold text-[#E65C52] transition hover:bg-orange-100 lg:col-span-5 lg:justify-self-end"
                  >
                    <X size={16} />
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Item results */}
          {loading ? (
            <div className="py-12">
              <Loader message="Discovering items for you..." />
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-red-100 bg-white p-10 text-center">
              <Package size={42} className="mx-auto text-red-400" />
              <h3 className="mt-4 font-bold text-[#17153B]">
                Couldn't load items
              </h3>
              <p className="mt-2 text-sm text-slate-500">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-5 rounded-xl bg-[#312E81] px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
              >
                Try Again
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-indigo-100 bg-white px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Package size={32} />
              </div>

              <h3 className="mt-5 text-xl font-bold text-[#17153B]">
                Nothing found just yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Try changing your search or filters to discover more items.
              </p>

              <button
                onClick={clearFilters}
                className="mt-6 rounded-xl bg-[#312E81] px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="mb-5 mt-7 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-500">
                  Showing {displayedItems.length} of {filteredItems.length}{" "}
                  items
                </span>

                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 size={15} />
                  Community listings
                </span>
              </div>

              <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedItems.map((item) => {
                  const image = item.images?.[0]
                    ? item.images[0].startsWith("http")
                      ? item.images[0]
                      : `${SERVER_URL}${item.images[0]}`
                    : null;

                  return (
                    <Link
                      to={`/items/${item._id}`}
                      key={item._id}
                      className="group overflow-hidden rounded-2xl border border-indigo-100 bg-white transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-indigo-100/60"
                    >
                      <div className="relative h-56 overflow-hidden bg-linear-to-br from-indigo-50 to-violet-100">
                        {image ? (
                          <img
                            src={image}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-violet-300">
                            <Package size={52} strokeWidth={1.3} />
                          </div>
                        )}

                        <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-bold text-[#312E81] shadow-sm backdrop-blur">
                          {item.category}
                        </span>

                        <span
                          className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${
                            item.isAvailable
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {item.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>

                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-1 text-base font-bold text-[#17153B] transition group-hover:text-violet-700">
                            {item.title}
                          </h3>
                          <ArrowRight
                            size={17}
                            className="shrink-0 text-violet-400 transition group-hover:translate-x-1 group-hover:text-violet-700"
                          />
                        </div>

                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                          <MapPin
                            size={14}
                            className="shrink-0 text-violet-600"
                          />
                          <span className="truncate">
                            {[item.locality, item.city]
                              .filter(Boolean)
                              .join(", ") || "Location not specified"}
                          </span>
                        </p>

                        <div className="mt-5 flex items-end justify-between gap-2 border-t border-slate-100 pt-4">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                              Borrowing price
                            </p>

                            <p className="mt-1 text-base font-extrabold text-[#312E81]">
                              {item.dailyPrice > 0
                                ? `₹${item.dailyPrice}`
                                : "Free"}
                              {item.dailyPrice > 0 && (
                                <span className="ml-1 text-xs font-medium text-slate-400">
                                  / day
                                </span>
                              )}
                            </p>
                          </div>

                          <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-violet-700">
                            {item.condition || "Good"}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {filteredItems.length > 8 && (
                <div className="mt-10 text-center">
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-7 py-3.5 text-sm font-bold text-[#312E81] shadow-sm transition hover:border-violet-300 hover:bg-violet-50"
                  >
                    Discover all {filteredItems.length} items
                    <ArrowRight size={18} />
                  </Link>
                </div>
              )}
            </>
          )}
        </section>

        {/* HOW IT WORKS */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white p-7 shadow-sm sm:p-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold tracking-[0.2em] text-violet-700">
                SIMPLE. SMART. COMMUNITY-DRIVEN.
              </p>

              <h2 className="mt-3 text-2xl font-extrabold text-[#17153B] sm:text-3xl">
                Sharing made simple
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                A simple way to get what you need and share what you own.
              </p>
            </div>

            <div className="mt-10 grid gap-8 sm:grid-cols-3">
              {[
                {
                  number: "01",
                  icon: Search,
                  title: "Discover",
                  description:
                    "Explore useful items shared by people in your neighbourhood.",
                },
                {
                  number: "02",
                  icon: HeartHandshake,
                  title: "Connect",
                  description:
                    "Send a borrowing request and coordinate with the lender.",
                },
                {
                  number: "03",
                  icon: Package,
                  title: "Share",
                  description:
                    "Borrow what you need or list something you can lend.",
                },
              ].map(({ number, icon: Icon, title, description }) => (
                <div key={number} className="relative text-center">
                  <span className="absolute right-3 top-0 text-4xl font-extrabold text-violet-50">
                    {number}
                  </span>

                  <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                    <Icon size={25} />
                  </div>

                  <h3 className="mt-5 font-bold text-[#17153B]">{title}</h3>

                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#312E81] to-[#7C3AED] px-7 py-12 text-center text-white sm:px-12">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-24 -left-12 h-64 w-64 rounded-full bg-indigo-300/20 blur-3xl" />

            <div className="relative">
              <HeartHandshake size={36} className="mx-auto text-violet-200" />

              <h2 className="mt-5 text-2xl font-extrabold sm:text-3xl">
                Have something worth sharing?
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-indigo-100">
                Give your unused items a new purpose. Become part of a community
                that believes in sharing more and wasting less.
              </p>

              <Link
                to="/add-item"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#17153B] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-indigo-950"
              >
                List Your Item
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;
