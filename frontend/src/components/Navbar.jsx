import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
const CountBadge = ({ count }) => {
  if (!count) return null;

  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-extrabold text-white shadow-sm">
      {count > 99 ? "99+" : count}
    </span>
  );
};
import API from "../services/api";
import {
  Search,
  Bell,
  MessageCircle,
  PlusCircle,
  LogOut,
  ClipboardList,
  HandCoins,
  Package,
  Wallet,
  User,
  LayoutDashboard,
  ShieldCheck,
  Menu,
  X,
  Sparkles,
  ChevronRight,
} from "lucide-react";

import { useAuth } from "../hooks/useAuth";

import { getSocket } from "../services/socket";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [counts, setCounts] = useState({
    borrowings: 0,
    lending: 0,
    notifications: 0,
  });

  const [unreadChats, setUnreadChats] = useState(0);

  // Listen for instant unread-message updates
  useEffect(() => {
    const socket = getSocket();

    if (!socket) return;

    const handleChatUnreadUpdate = () => {
      API.get("/chats/unread-count")
        .then((res) => {
          setUnreadChats(res.data.unreadCount || 0);
        })
        .catch((error) => {
          console.error("Unable to update unread chat count:", error);
        });
    };

    socket.on("chatUnreadUpdate", handleChatUnreadUpdate);

    return () => {
      socket.off("chatUnreadUpdate", handleChatUnreadUpdate);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const fetchCounts = async () => {
      if (!sessionStorage.getItem("token")) return;

      try {
        const res = await API.get("/notifications/counts");

        const chatRes = await API.get("/chats/unread-count");

        if (active) {
          setCounts(res.data.counts);
          setUnreadChats(chatRes.data.unreadCount || 0);
        }
      } catch (error) {
        console.error("Unable to fetch navbar counts:", error);
      }
    };

    fetchCounts();

    // Refresh periodically
    const interval = setInterval(fetchCounts, 15000);

    // Refresh when returning to the browser tab
    window.addEventListener("focus", fetchCounts);

    // Refresh when another component changes notification status
    window.addEventListener("borrowbuddy:counts-refresh", fetchCounts);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", fetchCounts);
      window.removeEventListener("borrowbuddy:counts-refresh", fetchCounts);
    };
  }, [user?._id]);
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate("/");
  };

  const handleSearch = (e) => {
    e.preventDefault();

    const value = search.trim();

    if (value) {
      navigate(`/marketplace?search=${encodeURIComponent(value)}`);
      setSearch("");
      closeMenu();
    }
  };

  const isActive = (path) =>
    location.pathname === path ||
    (path !== "/" && location.pathname.startsWith(`${path}/`));

  const navLinkClass = (path) =>
    `relative flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
      isActive(path)
        ? "bg-violet-100 text-violet-800 shadow-sm ring-1 ring-violet-200"
        : "text-slate-600 hover:-translate-y-0.5 hover:bg-violet-50 hover:text-violet-700 hover:shadow-sm"
    }`;

  const mobileLinkClass = (path) =>
    `flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition ${
      isActive(path)
        ? "bg-violet-50 text-violet-800"
        : "text-slate-600 hover:bg-slate-50 hover:text-violet-700"
    }`;

  return (
    <nav className="sticky top-0 z-50 border-b border-indigo-100/80 bg-white/95 shadow-sm shadow-indigo-100/30 backdrop-blur-xl">
      {/* Desktop and main header */}
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          onClick={closeMenu}
          className="group flex shrink-0 items-center gap-2.5"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-[#312E81] to-[#7C3AED] text-white shadow-md shadow-violet-200 transition duration-300 group-hover:rotate-[-5deg] group-hover:scale-105">
            <Package size={23} strokeWidth={2} />
          </div>

          <span className="text-xl font-extrabold tracking-tight text-[#17153B] sm:text-2xl">
            BorrowBuddy<span className="text-[#FF6B61]">.</span>
          </span>
        </Link>

        {/* Desktop search */}
        <form
          onSubmit={handleSearch}
          className="hidden h-12 w-full max-w-[330px] items-center gap-3 rounded-full border border-indigo-100 bg-[#F8F7FF] px-4 transition duration-200 focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100 lg:flex"
        >
          <Search size={19} className="shrink-0 text-violet-600" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Try camera near Madhapur..."
            className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            aria-label="Search marketplace items"
          />

          <button
            type="submit"
            disabled={!search.trim()}
            className="rounded-full p-1.5 text-violet-700 transition hover:bg-violet-100 disabled:opacity-40"
            aria-label="Submit search"
          >
            <ChevronRight size={18} />
          </button>
        </form>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-1 md:flex xl:gap-2">
          {user ? (
            <>
              <Link to="/marketplace" className={navLinkClass("/marketplace")}>
                Explore
              </Link>

              <Link
                to="/add-item"
                className="ml-1 inline-flex items-center gap-2 rounded-full bg-linear-to-r from-[#312E81] to-[#7C3AED] px-4 py-2.5 text-sm font-bold !text-white shadow-md shadow-violet-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg"
              >
                <PlusCircle size={17} />
                <span className="!text-white">List Item</span>
              </Link>

              <div className="mx-1 h-7 w-px bg-slate-200" />

              <Link
                to="/my-listings"
                className={navLinkClass("/my-listings")}
                title="My Listings"
                aria-label="My Listings"
              >
                <Package size={19} />
                <span className="hidden xl:inline">Listings</span>
              </Link>

              <Link
                to="/my-borrowings"
                className={navLinkClass("/my-borrowings")}
                title="My Borrowings"
                aria-label={`My Borrowings, ${counts.borrowings} updates`}
              >
                <ClipboardList size={19} />
                <CountBadge count={counts.borrowings} />
              </Link>

              <Link
                to="/my-lending"
                className={navLinkClass("/my-lending")}
                title="My Lending"
                aria-label={`My Lending, ${counts.lending} updates`}
              >
                <HandCoins size={19} />
                <CountBadge count={counts.lending} />
              </Link>

              <Link
                to="/wallet"
                className={navLinkClass("/wallet")}
                title="My Wallet"
                aria-label="My Wallet"
              >
                <Wallet size={19} />
                <span className="hidden xl:inline">Wallet</span>
              </Link>

              <Link
                to="/chat"
                className={navLinkClass("/chat")}
                title="Messages"
                aria-label={`Messages, ${unreadChats} unread`}
              >
                <MessageCircle size={19} />
                <CountBadge count={unreadChats} />
              </Link>

              <Link
                to="/dashboard"
                className={navLinkClass("/dashboard")}
                title="Dashboard"
                aria-label="Dashboard"
              >
                <LayoutDashboard size={19} />
              </Link>

              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className={navLinkClass("/admin")}
                  title="Admin Dashboard"
                  aria-label="Admin Dashboard"
                >
                  <ShieldCheck size={19} />
                </Link>
              )}

              <Link
                to="/notifications"
                className={`relative rounded-xl p-2.5 transition-all duration-200 ${
                  isActive("/notifications")
                    ? "bg-violet-100 text-violet-800 shadow-sm ring-1 ring-violet-200"
                    : "text-slate-600 hover:-translate-y-0.5 hover:bg-violet-50 hover:text-violet-700 hover:shadow-sm"
                }`}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell size={20} />
                <CountBadge count={counts.notifications} />
              </Link>

              <Link
                to="/profile"
                className={`ml-1 flex h-10 w-10 items-center justify-center rounded-full border transition ${
                  isActive("/profile")
                    ? "border-violet-300 bg-violet-100 text-violet-800"
                    : "border-violet-100 bg-violet-50 text-violet-800 hover:border-violet-300 hover:bg-violet-100"
                }`}
                title="My Profile"
                aria-label="My Profile"
              >
                <User size={19} />
              </Link>

              <button
                onClick={handleLogout}
                className="ml-1 rounded-xl p-2.5 text-slate-500 transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-50 hover:text-red-600 hover:shadow-sm"
                aria-label="Logout"
                title="Logout"
              >
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <>
              <Link to="/marketplace" className={navLinkClass("/marketplace")}>
                <Sparkles size={17} />
                Explore
              </Link>

              <Link
                to="/login"
                className="ml-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-violet-50 hover:text-violet-700"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="rounded-full bg-linear-to-r from-[#312E81] to-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-lg"
              >
                Join Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="rounded-xl border border-indigo-100 bg-violet-50 p-2.5 text-[#312E81] transition hover:bg-violet-100 md:hidden"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="border-t border-indigo-100 bg-white px-4 pb-6 pt-4 shadow-xl shadow-indigo-100/30 md:hidden">
          {/* Mobile search */}
          <form
            onSubmit={handleSearch}
            className="mb-5 flex items-center gap-3 rounded-xl border border-indigo-100 bg-[#F8F7FF] px-4 py-3 focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-100"
          >
            <Search size={19} className="shrink-0 text-violet-600" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items to borrow..."
              className="w-full bg-transparent text-sm outline-none"
              aria-label="Search marketplace items"
            />

            <button
              type="submit"
              disabled={!search.trim()}
              className="text-violet-700 disabled:opacity-40"
              aria-label="Submit search"
            >
              <ChevronRight size={19} />
            </button>
          </form>

          <div className="space-y-1">
            <Link
              to="/marketplace"
              onClick={closeMenu}
              className={mobileLinkClass("/marketplace")}
            >
              <span className="flex items-center gap-3">
                <Sparkles size={19} />
                Explore Marketplace
              </span>
              <ChevronRight size={17} />
            </Link>

            {user ? (
              <>
                <Link
                  to="/add-item"
                  onClick={closeMenu}
                  className={mobileLinkClass("/add-item")}
                >
                  <span className="flex items-center gap-3">
                    <PlusCircle size={19} />
                    List an Item
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/my-listings"
                  onClick={closeMenu}
                  className={mobileLinkClass("/my-listings")}
                >
                  <span className="flex items-center gap-3">
                    <Package size={19} />
                    My Listings
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/my-borrowings"
                  onClick={closeMenu}
                  className={mobileLinkClass("/my-borrowings")}
                >
                  <span className="flex items-center gap-3">
                    <ClipboardList size={19} />
                    My Borrowings
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/my-lending"
                  onClick={closeMenu}
                  className={mobileLinkClass("/my-lending")}
                >
                  <span className="flex items-center gap-3">
                    <HandCoins size={19} />
                    My Lending
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/wallet"
                  onClick={closeMenu}
                  className={mobileLinkClass("/wallet")}
                >
                  <span className="flex items-center gap-3">
                    <Wallet size={19} />
                    My Wallet
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/chat"
                  onClick={closeMenu}
                  className={mobileLinkClass("/chat")}
                >
                  <span className="flex items-center gap-3">
                    <MessageCircle size={19} />
                    Messages
                    {unreadChats > 0 && <CountBadge count={unreadChats} />}
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/dashboard"
                  onClick={closeMenu}
                  className={mobileLinkClass("/dashboard")}
                >
                  <span className="flex items-center gap-3">
                    <LayoutDashboard size={19} />
                    Dashboard
                  </span>
                  <ChevronRight size={17} />
                </Link>

                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={closeMenu}
                    className={mobileLinkClass("/admin")}
                  >
                    <span className="flex items-center gap-3">
                      <ShieldCheck size={19} />
                      Admin Dashboard
                    </span>
                    <ChevronRight size={17} />
                  </Link>
                )}

                <Link
                  to="/notifications"
                  onClick={closeMenu}
                  className={mobileLinkClass("/notifications")}
                >
                  <span className="flex items-center gap-3">
                    <Bell size={19} />
                    Notifications
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <Link
                  to="/profile"
                  onClick={closeMenu}
                  className={mobileLinkClass("/profile")}
                >
                  <span className="flex items-center gap-3">
                    <User size={19} />
                    My Profile
                  </span>
                  <ChevronRight size={17} />
                </Link>

                <div className="my-3 border-t border-slate-100" />

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={19} />
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="rounded-xl border border-indigo-100 py-3 text-center text-sm font-semibold text-[#312E81] transition hover:bg-violet-50"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="rounded-xl bg-linear-to-r from-[#312E81] to-[#7C3AED] py-3 text-center text-sm font-bold text-white shadow-md shadow-violet-200"
                >
                  Join Now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
