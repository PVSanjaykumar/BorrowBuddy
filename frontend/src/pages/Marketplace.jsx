import { useEffect, useState } from "react";
import "leaflet/dist/leaflet.css";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  MapPin,
  Package,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  Sparkles,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  Star,
  Compass,
} from "lucide-react";

import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

const parseSmartSearch = (query) => {
  let text = query.trim().toLowerCase();

  let detectedCategory = "";
  let detectedLocality = "";
  let detectedCity = "";

  // Detect categories and common search intentions
  const categoryRules = [
    {
      category: "Electronics",
      keywords: [
        "camera",
        "laptop",
        "headphones",
        "mobile",
        "phone",
        "electronics",
        "online classes",
        "computer",
        "webcam",
        "tablet",
      ],
    },
    {
      category: "Books",
      keywords: [
        "books",
        "book",
        "competitive exams",
        "upsc",
        "study material",
        "novels",
      ],
    },
    {
      category: "Sports",
      keywords: ["cricket", "sports", "bat", "football", "badminton", "racket"],
    },
    {
      category: "Tools",
      keywords: ["tools", "drill", "hammer", "equipment"],
    },
    {
      category: "Furniture",
      keywords: ["furniture", "chair", "table", "sofa", "bed"],
    },
  ];

  for (const rule of categoryRules) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      detectedCategory = rule.category;
      break;
    }
  }

  // Detect locality after "near" or "in"
  const localityMatch = text.match(/\bnear\s+([a-z\s]+)$/i);

  if (localityMatch) {
    detectedLocality = localityMatch[1].trim();
    text = text.replace(localityMatch[0], "").trim();
  }

  // Detect city
  const cityMatch = text.match(/\bin\s+(hyderabad)\b/i);

  if (cityMatch) {
    detectedCity = cityMatch[1].trim();
    text = text.replace(cityMatch[0], "").trim();
  }

  // Remove common natural-language filler words
  text = text
    .replace(
      /\b(i need|i want|find|show me|something for|items for|looking for|please)\b/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();

  // Remove category-intent words from the remaining keyword
  const intentPhrases = [
    "online classes",
    "competitive exams",
    "study material",
    "cricket equipment",
  ];

  intentPhrases.forEach((phrase) => {
    text = text.replace(phrase, "").trim();
  });

  return {
    keyword: text,
    category: detectedCategory,
    locality: detectedLocality,
    city: detectedCity,
  };
};

const categories = [
  "All Items",
  "Electronics",
  "Tools",
  "Books",
  "Sports",
  "Furniture",
  "Others",
];

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const defaultIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const userLocationIcon = L.divIcon({
  className: "user-location-div-icon",
  html: '<div class="user-location-dot"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function FitMapToMarkers({ items, userLocation }) {
  const map = useMap();

  useEffect(() => {
    const positions = [];

    // Add borrower's current location
    if (userLocation) {
      positions.push([userLocation.latitude, userLocation.longitude]);
    }

    // Add nearby item locations
    items.forEach((item) => {
      const coordinates = item.location?.coordinates;

      if (coordinates?.length === 2) {
        const [longitude, latitude] = coordinates;

        positions.push([latitude, longitude]);
      }
    });

    if (positions.length > 0) {
      map.fitBounds(positions, {
        padding: [50, 50],
        maxZoom: 17,
      });
    }
  }, [items, userLocation, map]);

  return null;
}

function Marketplace() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const search = searchParams.get("search") || "";

  const handleMarketplaceSearch = (value) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        if (value.trim()) {
          next.set("search", value);
        } else {
          next.delete("search");
        }

        return next;
      },
      { replace: true },
    );
  };

  const [category, setCategory] = useState("All Items");
  const [city, setCity] = useState("");
  const [locality, setLocality] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [sort, setSort] = useState("");
  const [condition, setCondition] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userLocation, setUserLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [nearbyRadius, setNearbyRadius] = useState(10);
  const [nearbyMode, setNearbyMode] = useState(false);
  const [viewMode, setViewMode] = useState("list");

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLocationLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setNearbyMode(true);
        setLocationLoading(false);
      },
      (err) => {
        setLocationLoading(false);

        if (err.code === 1) {
          setError("Location permission denied. Please allow location access.");
        } else if (err.code === 2) {
          setError("Your current location is unavailable.");
        } else {
          setError("Location request timed out. Please try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      },
    );
  };

  useEffect(() => {
    let ignore = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        if (nearbyMode && userLocation) {
          const res = await API.get("/items/nearby", {
            params: {
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
              radius: nearbyRadius,
            },
          });

          if (!ignore) {
            setItems(res.data.items || []);
          }

          return;
        }
        const smartQuery = parseSmartSearch(search);

        const params = {
          search: smartQuery.keyword,

          category: category !== "All Items" ? category : smartQuery.category,

          city: city.trim() || smartQuery.city,

          locality: locality.trim() || smartQuery.locality,

          pinCode: pinCode.trim(),
          sort,
          condition,
          available: availableOnly ? "true" : "",
          page: 1,
          limit: 50,
        };

        const res = await API.get("/items", { params });

        if (!ignore) {
          setItems(res.data.items || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message || "Unable to load marketplace.",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }, 350);

    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [
    search,
    category,
    city,
    locality,
    pinCode,
    sort,
    condition,
    availableOnly,
    nearbyMode,
    userLocation,
    nearbyRadius,
  ]);

  const clearFilters = () => {
    handleMarketplaceSearch("");
    setCategory("All Items");
    setCity("");
    setLocality("");
    setPinCode("");
    setSort("");
    setCondition("");
    setAvailableOnly(false);
  };

  const activeFilters = [
    city,
    locality,
    pinCode,
    condition,
    sort,
    availableOnly,
    category !== "All Items",
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-11">
        {/* Premium marketplace hero */}
        <section className="relative isolate mb-9 overflow-hidden rounded-3xl bg-linear-to-br from-[#211D5E] via-[#312E81] to-[#7C3AED] p-7 text-white shadow-xl shadow-indigo-200/40 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-violet-300/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-[#FF6B61]/15 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold tracking-[0.15em] text-violet-100">
                <Sparkles size={15} className="text-orange-300" />
                BORROW · LEND · SHARE
              </div>

              <h1 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Discover something
                <br />
                <span className="text-violet-300">useful today.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
                Find useful items shared by people around your community. Borrow
                what you need, save money and share more.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#marketplace-items"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold !text-[#312E81] shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  Explore Items
                  <ArrowRight size={17} />
                </a>

                <Link
                  to="/add-item"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <Package size={17} />
                  Share an Item
                </Link>
              </div>
            </div>

            <div className="hidden lg:flex lg:items-center lg:justify-center">
              <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-sm">
                <div className="absolute inset-4 rounded-full border border-white/15" />
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white/15 shadow-xl">
                  <Compass size={65} strokeWidth={1.2} />
                </div>
                <div className="absolute -right-2 top-7 rounded-xl bg-[#FF6B61] p-3 shadow-lg">
                  <Sparkles size={20} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GPS Nearby Discovery */}
        <section className="mb-5 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <MapPin size={22} />
              </div>

              <div>
                <h2 className="font-bold text-[#17153B]">
                  Discover items near you
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Find available items using your current location.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={nearbyRadius}
                onChange={(e) => setNearbyRadius(Number(e.target.value))}
                className="rounded-xl border border-indigo-100 bg-white px-3 py-3 text-sm font-medium outline-none focus:border-violet-500"
              >
                <option value={1}>Within 1 km</option>
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
                <option value={20}>Within 20 km</option>
                <option value={50}>Within 50 km</option>
              </select>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locationLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <MapPin size={17} />
                {locationLoading ? "Detecting..." : "Use My Location"}
              </button>

              {nearbyMode && (
                <button
                  type="button"
                  onClick={() => {
                    setNearbyMode(false);
                    setUserLocation(null);
                    setError("");
                  }}
                  className="rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-200"
                >
                  Clear GPS
                </button>
              )}
            </div>
          </div>

          {nearbyMode && (
            <p className="mt-3 text-sm font-medium text-emerald-700">
              <CheckCircle2 size={15} className="mr-1 inline" />
              Showing items within {nearbyRadius} km of your location.
            </p>
          )}
        </section>

        {/* Search and filter bar */}
        <section className="mb-7 rounded-2xl border border-indigo-100 bg-white p-3 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl bg-[#F8F7FF] px-4 transition focus-within:ring-2 focus-within:ring-violet-200">
              <Search size={21} className="shrink-0 text-violet-600" />

              <input
                type="text"
                value={search}
                onChange={(e) => handleMarketplaceSearch(e.target.value)}
                placeholder="Try 'camera near Madhapur' or 'books for UPSC'..."
                className="w-full bg-transparent py-3.5 text-sm text-[#17153B] outline-none placeholder:text-slate-400"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => handleMarketplaceSearch("")}
                  aria-label="Clear search"
                  className="rounded-lg p-1 text-slate-400 hover:bg-violet-100 hover:text-violet-700"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition ${
                showFilters
                  ? "bg-violet-100 text-violet-800 ring-1 ring-violet-200"
                  : "bg-[#312E81] text-white shadow-sm hover:bg-violet-700"
              }`}
            >
              <SlidersHorizontal size={18} />
              Filters
              {activeFilters > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF6B61] px-1.5 text-[11px] text-white">
                  {activeFilters}
                </span>
              )}
            </button>
          </div>
        </section>

        {/* Category selector */}
        <section className="mb-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-violet-700">
                BROWSE COLLECTIONS
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#17153B]">
                Explore by category
              </h2>
            </div>

            <span className="hidden text-xs font-medium text-slate-400 sm:block">
              Choose what you need
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-3">
            {categories.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`shrink-0 rounded-xl border px-5 py-3 text-sm font-semibold transition duration-200 ${
                  category === value
                    ? "border-[#312E81] bg-[#312E81] text-white shadow-md shadow-indigo-200"
                    : "border-indigo-100 bg-white text-slate-600 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </section>

        {/* Filters panel */}
        {showFilters && (
          <section className="mb-8 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-[0.15em] text-violet-700">
                  PERSONALISE RESULTS
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-[#17153B]">
                  Refine your search
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="rounded-xl bg-slate-50 p-2 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  CITY
                </label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Hyderabad"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-indigo-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  LOCALITY
                </label>
                <input
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Madhapur"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-indigo-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  PIN CODE
                </label>
                <input
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="6-digit PIN code"
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 hover:border-indigo-200 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  ITEM CONDITION
                </label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                >
                  <option value="">All Conditions</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-600">
                  SORT BY PRICE
                </label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                >
                  <option value="">Default Sorting</option>
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-indigo-100 bg-[#F8F7FF] px-4 py-3 transition hover:border-violet-300">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="h-4 w-4 accent-violet-700"
                />
                <span className="text-sm font-semibold text-slate-700">
                  Available items only
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-400">
                {activeFilters} active filter{activeFilters !== 1 ? "s" : ""}
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-[#FF6B61] transition hover:bg-orange-50"
              >
                <RotateCcw size={16} />
                Clear all filters
              </button>
            </div>
          </section>
        )}

        {/* Results heading */}
        <section id="marketplace-items" className="scroll-mt-24">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-violet-700">
                COMMUNITY FINDS
              </p>

              <h2 className="mt-2 text-2xl font-extrabold text-[#17153B]">
                Discover useful items
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Great finds, shared by people around you.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
                <ArrowUpDown size={17} className="text-violet-600" />
                {loading ? "Searching..." : `${items.length} items found`}
              </div>

              <div className="flex rounded-xl border border-indigo-100 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    viewMode === "list"
                      ? "bg-[#312E81] text-white"
                      : "text-slate-600 hover:bg-violet-50"
                  }`}
                >
                  <Package size={15} className="mr-1 inline" />
                  List
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("map")}
                  disabled={!nearbyMode}
                  title={!nearbyMode ? "Use My Location first" : "Show map"}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                    viewMode === "map"
                      ? "bg-[#312E81] text-white"
                      : "text-slate-600 hover:bg-violet-50"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <MapPin size={15} className="mr-1 inline" />
                  Map
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-indigo-100 bg-white py-12">
              <Loader message="Discovering items..." />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                <X size={27} />
              </div>

              <h3 className="mt-4 text-lg font-bold text-[#17153B]">
                Unable to load items
              </h3>

              <p className="mt-2 text-sm text-red-600">{error}</p>

              <button
                type="button"
                onClick={() => handleMarketplaceSearch(search)}
                className="mt-5 rounded-xl bg-[#312E81] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-violet-700"
              >
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-indigo-100 bg-white px-6 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50 text-violet-600">
                <Package size={40} strokeWidth={1.4} />
              </div>

              <h3 className="mt-6 text-xl font-extrabold text-[#17153B]">
                No items found
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                We couldn't find anything matching your search. Try another
                keyword or adjust your filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-violet-700"
              >
                <RotateCcw size={16} />
                Clear Filters
              </button>
            </div>
          ) : viewMode === "map" && nearbyMode && userLocation ? (
            <div className="relative h-[550px] overflow-hidden rounded-2xl border border-indigo-100 shadow-sm">
              <MapContainer
                center={[userLocation.latitude, userLocation.longitude]}
                zoom={13}
                scrollWheelZoom={true}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <FitMapToMarkers items={items} userLocation={userLocation} />

                <Marker
                  position={[userLocation.latitude, userLocation.longitude]}
                  icon={userLocationIcon}
                >
                  <Popup>
                    <div className="font-semibold text-indigo-700">
                      Your Current Location
                    </div>
                  </Popup>
                </Marker>

                {items.map((item) => {
                  const coordinates = item.location?.coordinates;

                  if (!coordinates || coordinates.length !== 2) {
                    return null;
                  }

                  const [longitude, latitude] = coordinates;

                  return (
                    <Marker
                      key={item._id}
                      position={[latitude, longitude]}
                      icon={defaultIcon}
                    >
                      <Popup>
                        <div className="w-52">
                          {item.images?.[0] && (
                            <img
                              src={
                                item.images[0].startsWith("http")
                                  ? item.images[0]
                                  : `${SERVER_URL}${item.images[0]}`
                              }
                              alt={item.title}
                              className="mb-2 h-24 w-full rounded-lg object-cover"
                            />
                          )}

                          <h3 className="font-bold text-slate-900">
                            {item.title}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            {item.locality}, {item.city}
                          </p>

                          <p className="mt-2 font-bold text-indigo-800">
                            ₹{item.dailyPrice}/day
                          </p>

                          <p className="text-xs text-emerald-700">
                            {item.distanceKm} km away
                          </p>

                          <a
                            href={`/items/${item._id}`}
                            className="mt-3 inline-block font-semibold text-violet-700"
                          >
                            View Details →
                          </a>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
              <div className="absolute bottom-5 right-5 z-[1000] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                <p className="mb-2 text-xs font-bold text-slate-700">
                  MAP LEGEND
                </p>

                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="h-3 w-3 rounded-full border-2 border-white bg-green-600 shadow" />
                  Your Location
                </div>

                <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                  <span className="h-3 w-3 rounded-full bg-blue-600" />
                  Available Items
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => {
                const image = item.images?.[0]
                  ? item.images[0].startsWith("http")
                    ? item.images[0]
                    : `${SERVER_URL}${item.images[0]}`
                  : null;

                return (
                  <Link
                    key={item._id}
                    to={`/items/${item._id}`}
                    className="group overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-indigo-100/50"
                  >
                    {/* Product image */}
                    <div className="relative h-56 overflow-hidden bg-linear-to-br from-indigo-50 to-violet-100">
                      {image ? (
                        <img
                          src={image}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-violet-400">
                          <Package size={52} strokeWidth={1.2} />
                          <span className="text-xs font-semibold">
                            Image unavailable
                          </span>
                        </div>
                      )}

                      <div className="absolute left-3 top-3 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-xs font-bold text-[#312E81] shadow-sm">
                        {item.category}
                      </div>

                      <div
                        className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${
                          item.isAvailable
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.isAvailable && <CheckCircle2 size={13} />}
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </div>

                      {item.dailyPrice === 0 && (
                        <div className="absolute bottom-3 left-3 rounded-full bg-[#FF6B61] px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                          Free to borrow
                        </div>
                      )}
                    </div>

                    {/* Product information */}
                    <div className="p-5">
                      <h3 className="line-clamp-1 text-lg font-extrabold text-[#17153B] transition group-hover:text-violet-700">
                        {item.title}
                      </h3>

                      {/* Lender reputation */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-500">
                          By {item.owner?.name || "BorrowBuddy member"}
                        </span>

                        {Number(item.owner?.totalReviews || 0) > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                            <Star
                              size={13}
                              className="fill-amber-400 text-amber-400"
                            />
                            {Number(item.owner.averageRating).toFixed(1)}
                            <span className="font-normal text-slate-400">
                              ({item.owner.totalReviews} reviews)
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">No reviews yet</span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                        <MapPin
                          size={16}
                          className="shrink-0 text-violet-600"
                        />
                        <span className="truncate">
                          {[item.locality, item.city]
                            .filter(Boolean)
                            .join(", ") || "Location not specified"}
                        </span>
                      </div>

                      {nearbyMode && item.distanceKm !== undefined && (
                        <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Compass size={14} />
                          {item.distanceKm} km away
                        </div>
                      )}

                      <div className="mt-5 flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Borrowing price
                          </p>

                          <p className="mt-1 text-lg font-extrabold text-[#312E81]">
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

                        <span className="rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                          {item.condition || "Not specified"}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <ShieldCheck size={15} className="text-violet-600" />
                          Deposit: ₹{item.refundableDeposit ?? 0}
                        </div>

                        <span className="inline-flex items-center gap-1 text-sm font-bold text-violet-700 transition group-hover:gap-2">
                          View Details
                          <ChevronRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Marketplace;
