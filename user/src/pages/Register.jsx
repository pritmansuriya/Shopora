import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Register = () => {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (form.password.length < 8) {
            return alert("Password must be at least 8 characters.");
        }

        if (form.password !== form.confirmPassword) {
            return alert("Passwords do not match.");
        }

        try {
            setSubmitting(true);

            await register(form);

            navigate("/login", {
                replace: true,
                state: { registered: true },
            });
        } catch {
            // Error toast is handled inside AuthContext
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3.5 text-sm outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15";

    return (
        <div className="min-h-[85vh] bg-[#F8F6F2] px-4 py-10 sm:py-16">
            <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-black/5 lg:grid-cols-2">

                {/* Left panel */}
                <div className="relative hidden flex-col justify-between overflow-hidden bg-[#171717] p-10 text-white lg:flex">
                    <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#BD9567]/20 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-[#BD9567]/15 blur-3xl" />

                    <Link to="/" className="relative text-2xl font-bold tracking-wide">
                        shopora<span className="text-[#BD9567]">.</span>
                    </Link>

                    <div className="relative my-12">
                        <span className="mb-4 inline-block rounded-full border border-[#BD9567]/40 px-3 py-1 text-xs text-[#BD9567]">
                            YOUR STYLE, YOUR STORY
                        </span>

                        <h2 className="text-4xl font-semibold leading-tight">
                            Discover a world
                            <br />
                            of <span className="text-[#BD9567]">style.</span>
                        </h2>

                        <p className="mt-5 max-w-sm text-sm leading-7 text-gray-400">
                            Create your Shopora account and explore carefully
                            selected products made for your everyday life.
                        </p>
                    </div>

                    <p className="relative text-xs text-gray-500">
                        © 2026 Shopora. Made for your lifestyle.
                    </p>
                </div>

                {/* Form */}
                <div className="p-6 sm:p-10 lg:p-12">
                    <div className="mb-8">
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3E8DA] text-[#8C633A]">
                            <UserPlus size={22} />
                        </div>

                        <h1 className="text-2xl font-bold text-[#171717]">
                            Create your account
                        </h1>

                        <p className="mt-2 text-sm text-gray-500">
                            Join Shopora and start shopping today.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">

                        {/* Name */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Full name
                            </label>
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                placeholder="Enter your full name"
                                className={inputClass}
                                required
                                minLength={2}
                                maxLength={60}
                                autoComplete="name"
                            />
                        </div>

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

                        {/* Phone */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Phone number <span className="text-gray-400">(optional)</span>
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                placeholder="Enter phone number"
                                className={inputClass}
                                autoComplete="tel"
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
                                    placeholder="Create a password"
                                    className={`${inputClass} pr-12`}
                                    required
                                    minLength={8}
                                    autoComplete="new-password"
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

                        {/* Confirm password */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                Confirm password
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirm ? "text" : "password"}
                                    name="confirmPassword"
                                    value={form.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Confirm your password"
                                    className={`${inputClass} pr-12`}
                                    required
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                                    aria-label="Toggle confirm password visibility"
                                >
                                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] py-3.5 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? "Creating account..." : "Create account"}
                            {!submitting && <ArrowRight size={17} />}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-gray-500">
                        Already have an account?{" "}
                        <Link to="/login" className="font-semibold text-[#9A7048] hover:underline">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;