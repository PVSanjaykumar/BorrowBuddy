
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Phone,
  LockKeyhole,
  Package,
  Sparkles
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (form.name.trim().length < 2) {
      setError("Please enter a valid full name.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (form.phone && !/^\d{10}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    setLoading(true);

    try {
      const registrationData = { ...form };
      delete registrationData.confirmPassword;

      await register({
        ...registrationData,
        name: registrationData.name.trim(),
        email: registrationData.email.trim()
      });

      navigate("/login");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
  "w-full bg-transparent px-3 py-3 text-sm text-[#17153B] outline-none focus-visible:outline-none placeholder:text-slate-400";

  const wrapperClass =
    "flex items-center rounded-xl border border-indigo-100 bg-white px-4 transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100";

  const labelClass =
    "mb-2 block text-sm font-semibold text-[#17153B]";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7FF] px-4 py-10">

      <div className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-8 shadow-xl shadow-indigo-100/50 sm:p-10">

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
            Join your local sharing community.
          </p>
        </div>

        {/* Heading */}
        <div className="mb-6 mt-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
            <Sparkles size={14} />
            GET STARTED
          </div>

          <h2 className="text-2xl font-extrabold text-[#17153B]">
            Create your account
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Start borrowing and lending with your community.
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

        {/* Registration form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className={labelClass}>Full Name</label>

            <div className={wrapperClass}>
              <User size={19} className="shrink-0 text-violet-600" />

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                placeholder="Enter your full name"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Email Address</label>

            <div className={wrapperClass}>
              <Mail size={19} className="shrink-0 text-violet-600" />

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                autoComplete="email"
                placeholder="Enter your email"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Phone Number (Optional)
            </label>

            <div className={wrapperClass}>
              <Phone size={19} className="shrink-0 text-violet-600" />

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                maxLength={10}
                inputMode="numeric"
                autoComplete="tel"
                placeholder="10-digit phone number"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Password</label>

            <div className={wrapperClass}>
              <LockKeyhole size={19} className="shrink-0 text-violet-600" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Toggle password visibility"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          <div>
            <label className={labelClass}>Confirm Password</label>

            <div className={wrapperClass}>
              <LockKeyhole size={19} className="shrink-0 text-violet-600" />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                placeholder="Re-enter your password"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(!showConfirmPassword)
                }
                aria-label="Toggle confirm password visibility"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-violet-50 hover:text-violet-700"
              >
                {showConfirmPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-linear-to-r from-[#312E81] to-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-md shadow-violet-200 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

        </form>

        {/* Login link */}
        <p className="mt-7 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-bold text-violet-700 transition hover:text-[#FF6B61]"
          >
            Sign In
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Register;
