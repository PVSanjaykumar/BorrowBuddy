
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Package,
  ArrowLeft,
  Sparkles
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      await login(form.email.trim(), form.password);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7FF] px-4 py-10">

      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-indigo-100 bg-white p-8 shadow-xl shadow-indigo-100/50 sm:p-10">

        {/* Branding */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-[#312E81] to-[#7C3AED] text-white shadow-md">
              <Package size={23} />
            </div>

            <span className="text-2xl font-extrabold tracking-tight text-[#17153B]">
              BorrowBuddy<span className="text-[#FF6B61]">.</span>
            </span>
          </Link>

          <p className="mt-3 text-sm text-slate-500">
            Borrow more. Spend less. Share more.
          </p>
        </div>

        {/* Heading */}
        <div className="mb-7 mt-9">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
            <Sparkles size={14} />
            WELCOME BACK
          </div>

          <h2 className="text-2xl font-extrabold text-[#17153B]">
            Sign in to your account
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Continue your community sharing journey.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        {/* Login form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#17153B]">
              Email Address
            </label>

            <div className="flex items-center rounded-xl border border-indigo-100 bg-white px-4 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
              <Mail size={19} className="shrink-0 text-violet-600" />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
                className="w-full bg-transparent px-3 py-3.5 text-sm text-[#17153B] outline-none focus-visible:outline-none placeholder:text-slate-400"
                placeholder="Enter your email"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#17153B]">
              Password
            </label>

            <div className="flex items-center rounded-xl border border-indigo-100 bg-white px-4 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
              <LockKeyhole size={19} className="shrink-0 text-violet-600" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
                className="w-full bg-transparent px-3 py-3.5 text-sm text-[#17153B] outline-none focus-visible:outline-none placeholder:text-slate-400"
                placeholder="Enter your password"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-linear-to-r from-[#312E81] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </form>

        {/* Register link */}
        <div className="mt-7 text-center text-sm text-slate-500">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="font-bold text-violet-700 hover:text-[#FF6B61]"
          >
            Create Account
          </Link>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-violet-700"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>

      </div>
    </div>
  );
}

export default Login;
