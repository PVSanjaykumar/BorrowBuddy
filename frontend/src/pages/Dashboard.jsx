import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  HandCoins,
  Clock,
  CheckCircle2,
  ArrowRight,
  PlusCircle,
  TrendingUp,
  ShoppingBag,
  Send,
  Sparkles,
  LayoutDashboard,
  Compass,
  HeartHandshake,
  ChevronRight,
} from "lucide-react";

import Loader from "../components/Loader";
import Footer from "../components/Footer";
import API from "../services/api";
import Navbar from "../components/Navbar";

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadDashboard = async () => {
      try {
        const res = await API.get("/requests/dashboard/stats");

        if (!ignore) {
          setStats(res.data.stats || res.data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load dashboard.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, []);

  const cards = [
    {
      title: "My Borrowings",
      subtitle: "All your borrowing requests",
      value: stats?.totalBorrowings ?? 0,
      icon: Package,
      link: "/my-borrowings",
      iconStyle: "bg-indigo-50 text-indigo-700",
      border: "border-indigo-100",
      accent: "from-indigo-500 to-indigo-700",
    },
    {
      title: "Pending Requests",
      subtitle: "Waiting for your response",
      value: stats?.pendingRequests ?? 0,
      icon: Clock,
      link: "/my-lending",
      iconStyle: "bg-orange-50 text-orange-600",
      border: "border-orange-100",
      accent: "from-orange-400 to-orange-600",
    },
    {
      title: "Active Borrowings",
      subtitle: "Currently in progress",
      value: stats?.activeBorrowings ?? 0,
      icon: HandCoins,
      link: "/my-borrowings",
      iconStyle: "bg-violet-50 text-violet-700",
      border: "border-violet-100",
      accent: "from-violet-500 to-purple-700",
    },
    {
      title: "Completed Borrowings",
      subtitle: "Successfully completed",
      value: stats?.completedBorrowings ?? 0,
      icon: CheckCircle2,
      link: "/my-borrowings",
      iconStyle: "bg-emerald-50 text-emerald-700",
      border: "border-emerald-100",
      accent: "from-emerald-400 to-emerald-600",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:py-12">
        {/* Page heading */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-violet-700">
              <LayoutDashboard size={16} />
              YOUR PERSONAL SPACE
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#17153B] sm:text-4xl">
              Dashboard
            </h1>

            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Everything happening in your BorrowBuddy journey.
            </p>
          </div>

          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-[#312E81] shadow-sm transition hover:border-violet-300 hover:bg-violet-50"
          >
            <Compass size={17} />
            Explore Marketplace
          </Link>
        </div>

        {/* Welcome banner */}
        <section className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#211D5E] via-[#312E81] to-[#6D28D9] p-7 text-white shadow-xl shadow-indigo-200/40 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-36 left-1/3 h-80 w-80 rounded-full bg-orange-300/10 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-violet-100">
                <Sparkles size={15} className="text-orange-300" />
                YOUR COMMUNITY ACTIVITY
              </div>

              <h2 className="mt-6 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                Good to have you here.
                <br />
                <span className="text-violet-300">Let's share more.</span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
                Manage your borrowings, lending requests and item listings from
                one convenient place.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/add-item"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold !text-[#312E81] shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                >
                  <PlusCircle size={18} className="!text-[#312E81]" />
                  <span className="!text-[#312E81]">List an Item</span>
                </Link>

                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  Explore Items
                  <ArrowRight size={17} />
                </Link>
              </div>
            </div>

            <div className="hidden items-center justify-center lg:flex">
              <div className="relative flex h-48 w-48 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm">
                <div className="absolute inset-4 rounded-full border border-white/10" />
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white/15 text-white shadow-xl">
                  <HeartHandshake size={65} strokeWidth={1.2} />
                </div>
                <div className="absolute -right-2 top-6 rounded-xl bg-[#FF6B61] p-3 shadow-lg">
                  <Sparkles size={20} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="py-12">
            <Loader message="Loading your dashboard..." />
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-red-100 bg-white p-6">
            <p className="font-medium text-red-600">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <section className="mt-12">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] text-violet-700">
                    YOUR ACTIVITY
                  </p>

                  <h2 className="mt-2 text-2xl font-extrabold text-[#17153B]">
                    Activity overview
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    A quick look at your BorrowBuddy progress.
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2 text-xs font-semibold text-violet-700">
                  <TrendingUp size={16} />
                  Activity summary
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <Link
                      key={card.title}
                      to={card.link}
                      className={`group relative overflow-hidden rounded-2xl border ${card.border} bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-100/50`}
                    >
                      <div
                        className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${card.accent}`}
                      />

                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.iconStyle}`}
                        >
                          <Icon size={23} strokeWidth={1.9} />
                        </div>

                        <div className="rounded-full bg-slate-50 p-2 text-slate-400 transition group-hover:bg-violet-50 group-hover:text-violet-700">
                          <ArrowRight
                            size={17}
                            className="transition group-hover:translate-x-0.5"
                          />
                        </div>
                      </div>

                      <p className="mt-6 text-sm font-semibold text-slate-600">
                        {card.title}
                      </p>

                      <h3 className="mt-2 text-4xl font-extrabold tracking-tight text-[#17153B]">
                        {card.value}
                      </h3>

                      <p className="mt-3 text-xs text-slate-400">
                        {card.subtitle}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Quick actions */}
            <section className="mt-14">
              <div className="mb-6">
                <p className="text-xs font-bold tracking-[0.18em] text-violet-700">
                  SHORTCUTS
                </p>

                <h2 className="mt-2 text-2xl font-extrabold text-[#17153B]">
                  Manage your activity
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Jump directly to the things you do most.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <Link
                  to="/my-listings"
                  className="group rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-indigo-100/50 sm:p-7"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-100">
                      <ShoppingBag size={26} />
                    </div>

                    <div className="rounded-full bg-slate-50 p-2 text-slate-400 transition group-hover:bg-violet-50 group-hover:text-violet-700">
                      <ArrowRight
                        size={18}
                        className="transition group-hover:translate-x-1"
                      />
                    </div>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#17153B]">
                    My Listings
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Manage the items you have shared with the community.
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm font-semibold text-indigo-700">
                      {stats?.myListings ?? 0} items listed
                    </span>

                    <span className="inline-flex items-center gap-1 text-sm font-bold text-violet-700">
                      Manage listings <ChevronRight size={17} />
                    </span>
                  </div>
                </Link>

                <Link
                  to="/my-lending"
                  className="group rounded-2xl border border-orange-100 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-xl hover:shadow-orange-100/50 sm:p-7"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 transition group-hover:bg-orange-100">
                      <Send size={25} />
                    </div>

                    <div className="rounded-full bg-slate-50 p-2 text-slate-400 transition group-hover:bg-orange-50 group-hover:text-orange-600">
                      <ArrowRight
                        size={18}
                        className="transition group-hover:translate-x-1"
                      />
                    </div>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#17153B]">
                    My Lending
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Review incoming requests from people who want to borrow.
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm font-semibold text-orange-600">
                      {stats?.totalLendingRequests ?? 0} incoming requests
                    </span>

                    <span className="inline-flex items-center gap-1 text-sm font-bold text-orange-600">
                      Review requests <ChevronRight size={17} />
                    </span>
                  </div>
                </Link>
              </div>
            </section>

            {/* Bottom CTA */}
            <section className="mt-12 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                    <HeartHandshake size={25} />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#17153B]">
                      Make sharing a habit.
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Have something useful? Give it another purpose.
                    </p>
                  </div>
                </div>

                <Link
                  to="/add-item"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#312E81] px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-violet-700"
                >
                  <PlusCircle size={17} />
                  Share an Item
                </Link>
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default Dashboard;
