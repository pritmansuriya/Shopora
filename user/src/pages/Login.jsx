import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, LogIn, ShoppingBag } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState({
        email: "",
        password: "",
    });

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);

            await login(form);

            const destination = location.state?.from?.pathname || "/";
            navigate(destination, { replace: true });
        } catch {
            // Error toast is handled by AuthContext
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3.5 text-sm outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15";

    return (
        <div className="flex min-h-[85vh] items-center justify-center bg-[#F8F6F2] px-4 py-10 sm:py-16">
            <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-black/5 lg:grid-cols-2">

                {/* Left panel */}
                <div className="relative hidden flex-col justify-between overflow-hidden bg-[#171717] p-10 text-white lg:flex">
                    <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#BD9567]/20 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-[#BD9567]/15 blur-3xl" />

                    <Link to="/" className="relative text-2xl font-bold tracking-wide">
                        shopora<span className="text-[#BD9567]">.</span>
                    </Link>

                    <div className="relative my-12">
                        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#BD9567]/15 text-[#BD9567]">
                            <ShoppingBag size={26} />
                        </div>

                        <h2 className="text-4xl font-semibold leading-tight">
                            Good to see
                            <br />
                            you <span className="text-[#BD9567]">again.</span>
                        </h2>

                        <p className="mt-5 max-w-sm text-sm leading-7 text-gray-400">
                            Sign in to explore your favorites, track orders,
                            and enjoy a seamless shopping experience.
                        </p>
                    </div>

                    <p className="relative text-xs text-gray-500">
                        © 2026 Shopora. Made for your lifestyle.
                    </p>
                </div>

                {/* Login form */}
                <div className="p-6 sm:p-10 lg:p-12">
                    <div className="mb-8">
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3E8DA] text-[#8C633A]">
                            <LogIn size={22} />
                        </div>

                        <h1 className="text-2xl font-bold text-[#171717]">
                            Welcome back
                        </h1>

                        <p className="mt-2 text-sm text-gray-500">
                            Enter your details to access your account.
                        </p>
                    </div>

                    {location.state?.registered && (
                        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                            Account created successfully! Please sign in.
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Email */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Email address
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                className={inputClass}
                                required
                                autoComplete="email"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    placeholder="Enter your password"
                                    className={`${inputClass} pr-12`}
                                    required
                                    autoComplete="current-password"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* Forgot Password */}
                        <div className="flex justify-end -mt-2">
                            <Link
                                to="/forgot-password"
                                className="text-sm font-semibold text-[#9A7048] hover:underline"
                            >
                                Forgot Password
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] py-3.5 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? "Signing in..." : "Sign in"}
                            {!submitting && <ArrowRight size={17} />}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-gray-500">
                        Don't have an account?{" "}
                        <Link to="/register" className="font-semibold text-[#9A7048] hover:underline">
                            Create account
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;