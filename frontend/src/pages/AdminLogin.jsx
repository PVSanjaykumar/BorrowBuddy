import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

function AdminLogin() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await login(email.trim(), password);

      if (result.user?.role === "admin") {
        navigate("/admin");
      } else {
        logout();
        setError("Access denied. This account is not an administrator.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Admin login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F7FF] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-xl shadow-indigo-950/5">
        <div className="bg-linear-to-br from-[#17153B] via-indigo-900 to-violet-700 px-8 py-9 text-center text-white">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
            <ShieldCheck size={32} />
          </div>

          <p className="text-xs font-bold tracking-[0.2em] text-violet-200">
            BORROWBUDDY
          </p>

          <h1 className="mt-2 text-2xl font-extrabold">Administrator Portal</h1>

          <p className="mt-2 text-sm text-indigo-100">
            Secure access to platform management.
          </p>
        </div>

        <div className="p-8 sm:p-9">
          <h2 className="text-xl font-bold text-[#17153B]">Admin Sign In</h2>

          <p className="mt-2 text-sm text-slate-500">
            Sign in using your authorized administrator account.
          </p>

          {error && (
            <div className="mt-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#17153B]">
                Admin Email
              </label>

              <div className="flex items-center rounded-xl border border-indigo-100 px-4 transition focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
                <Mail size={19} className="text-violet-600" />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="username"
                  placeholder="Enter administrator email"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-[#17153B] outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#17153B]">
                Password
              </label>

              <div className="flex items-center rounded-xl border border-indigo-100 px-4 transition focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
                <LockKeyhole size={19} className="text-violet-600" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Enter administrator password"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-[#17153B] outline-none placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-slate-400 transition hover:text-violet-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-indigo-800 to-violet-600 py-3.5 font-bold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck size={18} />
              {loading ? "Verifying access..." : "Admin Sign In"}
            </button>
          </form>

          <div className="mt-7 border-t border-slate-100 pt-6 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-violet-700"
            >
              <ArrowLeft size={16} />
              Back to BorrowBuddy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
