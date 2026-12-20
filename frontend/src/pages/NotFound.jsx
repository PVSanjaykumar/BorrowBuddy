
import { Link } from "react-router-dom";
import {
  Home,
  Search,
  Compass,
  Package,
  ArrowRight,
  Sparkles,
  MapPin
} from "lucide-react";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7FF] text-[#17153B]">
      <Navbar />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16 sm:py-20">

        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-violet-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />

        <div className="relative mx-auto w-full max-w-3xl text-center">

          {/* Illustration */}
          <div className="relative mx-auto mb-10 flex h-64 max-w-lg items-center justify-center sm:h-72">

            <div className="absolute h-56 w-56 rounded-full border border-violet-200 bg-violet-100/50 sm:h-64 sm:w-64" />

            <div className="absolute h-44 w-44 rounded-full border border-violet-200/70 bg-white/50 sm:h-52 sm:w-52" />

            <div className="relative flex h-32 w-32 items-center justify-center rounded-3xl bg-linear-to-br from-[#312E81] to-[#7C3AED] text-white shadow-2xl shadow-violet-300/60 sm:h-36 sm:w-36">
              <Package size={68} strokeWidth={1.3} />

              <div className="absolute -right-4 -top-4 flex h-12 w-12 items-center justify-center rounded-2xl border-4 border-[#F8F7FF] bg-[#FF6B61] text-white shadow-lg">
                <Search size={22} />
              </div>
            </div>

            <div className="absolute left-[8%] top-[18%] rounded-2xl border border-indigo-100 bg-white p-3 text-violet-700 shadow-lg">
              <Compass size={23} />
            </div>

            <div className="absolute bottom-[16%] right-[8%] rounded-2xl border border-indigo-100 bg-white p-3 text-indigo-700 shadow-lg">
              <MapPin size={23} />
            </div>

            <div className="absolute right-[17%] top-[8%] text-[#FF6B61]">
              <Sparkles size={23} />
            </div>

            <div className="absolute bottom-[8%] left-[20%] h-3 w-3 rounded-full bg-violet-400" />
          </div>

          {/* Error label */}
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white px-4 py-2 text-xs font-bold tracking-[0.16em] text-violet-700 shadow-sm">
            <Sparkles size={15} />
            LOST YOUR WAY?
          </div>

          {/* 404 heading */}
          <h1 className="mt-5 bg-linear-to-r from-[#312E81] via-indigo-700 to-[#7C3AED] bg-clip-text text-7xl font-black tracking-tight text-transparent sm:text-8xl">
            404
          </h1>

          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#17153B] sm:text-3xl">
            Oops! This page is missing.
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-500 sm:text-base">
            Looks like you've wandered somewhere unexpected.
            The page may have moved or doesn't exist anymore.
            Let's get you back to something useful.
          </p>

          {/* Action buttons */}
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#312E81] to-[#7C3AED] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-200 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              <Home size={18} />
              Back to Home
            </Link>

            <Link
              to="/marketplace"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-7 py-3.5 text-sm font-bold text-[#312E81] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:shadow-md"
            >
              Explore Marketplace
              <ArrowRight size={18} />
            </Link>
          </div>

          {/* Bottom tagline */}
          <div className="mx-auto mt-12 max-w-md border-t border-indigo-100 pt-6">
            <p className="text-xs font-semibold tracking-wide text-slate-400">
              BORROWBUDDY
            </p>

            <p className="mt-2 text-sm font-medium text-slate-500">
              Borrow more. Spend less. Share more.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default NotFound;
