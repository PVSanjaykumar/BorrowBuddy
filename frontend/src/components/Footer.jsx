
import { Link } from "react-router-dom";
import {
  Package,
  Mail,
  ArrowUpRight,
  Heart,
  Sparkles,
  MapPin,
  ShieldCheck,
} from "lucide-react";

function Footer() {
  return (
    <footer className="relative mt-16 overflow-hidden bg-[#17153B] text-white">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-32 -top-40 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:py-16">
        {/* Brand section */}
        <div className="mb-12 flex flex-wrap items-center justify-between gap-5 border-b border-white/10 pb-10">
          <div>
            <Link to="/" className="group inline-flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 shadow-lg shadow-violet-900/40 transition group-hover:rotate-[-5deg] group-hover:scale-105">
                <Package size={25} />
              </div>

              <span className="text-2xl font-extrabold tracking-tight">
                BorrowBuddy<span className="text-[#FF6B61]">.</span>
              </span>
            </Link>

            <p className="mt-3 text-xs font-medium tracking-[0.16em] text-violet-300">
              BORROW · LEND · SHARE
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3">
            <div className="rounded-xl bg-violet-500/20 p-2 text-violet-300">
              <Heart size={19} />
            </div>

            <div>
              <p className="text-sm font-bold text-white">
                Built for community
              </p>
              <p className="mt-0.5 text-xs text-indigo-200">
                Sharing makes life better.
              </p>
            </div>
          </div>
        </div>

        {/* Footer columns */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {/* About */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              About BorrowBuddy
            </h3>

            <p className="mt-5 max-w-xs text-sm leading-7 text-indigo-200">
              Borrow what you need. Lend what you don't.
              Building stronger communities through sharing
              and smarter use of everyday resources.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-violet-200">
              <Sparkles size={15} className="text-[#FF6B61]" />
              Share more. Waste less.
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Explore
            </h3>

            <div className="mt-5 flex flex-col gap-4 text-sm text-indigo-200">
              {[
                ["Home", "/"],
                ["Marketplace", "/marketplace"],
                ["List an Item", "/add-item"],
              ].map(([label, path]) => (
                <Link
                  key={path}
                  to={path}
                  className="group flex w-fit items-center gap-2 transition duration-200 hover:translate-x-1 hover:text-white"
                >
                  {label}
                  <ArrowUpRight
                    size={14}
                    className="text-violet-400 opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Your Account
            </h3>

            <div className="mt-5 flex flex-col gap-4 text-sm text-indigo-200">
              {[
                ["My Profile", "/profile"],
                ["My Borrowings", "/my-borrowings"],
                ["My Lending", "/my-lending"],
                ["My Listings", "/my-listings"],
                ["Dashboard", "/dashboard"],
              ].map(([label, path]) => (
                <Link
                  key={path}
                  to={path}
                  className="group flex w-fit items-center gap-2 transition duration-200 hover:translate-x-1 hover:text-white"
                >
                  {label}
                  <ArrowUpRight
                    size={14}
                    className="text-violet-400 opacity-0 transition group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Get in Touch
            </h3>

            <p className="mt-5 text-sm leading-7 text-indigo-200">
              Have questions or feedback?
              We'd love to hear from you.
            </p>

            <a
              href="mailto:support@borrowbuddy.com"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-950/30 transition duration-200 hover:-translate-y-0.5 hover:from-indigo-500 hover:to-violet-500"
            >
              <Mail size={17} />
              Contact Support
              <ArrowUpRight size={15} />
            </a>

            <div className="mt-5 flex items-center gap-2 text-xs text-indigo-300">
              <MapPin size={14} />
              Built for local communities
            </div>

            {/* Admin access */}
            <Link
              to="/admin/login"
              className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-indigo-300 transition hover:text-white"
            >
              <ShieldCheck size={15} />
              Admin Access
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {/* Bottom section */}
        <div className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-7 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-indigo-300 sm:text-sm">
            © {new Date().getFullYear()} BorrowBuddy. All rights reserved.
          </p>

          <p className="text-xs font-medium text-indigo-300 sm:text-sm">
            Borrow more.
            <span className="text-[#FF6B61]"> Spend less.</span>
            {" "}Share more.
          </p>

          <Link
            to="/"
            className="text-xs font-semibold text-violet-300 transition hover:text-white"
          >
            Back to top ↑
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
