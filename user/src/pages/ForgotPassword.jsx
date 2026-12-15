import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, ArrowRight, ArrowLeft, ShoppingBag } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api";

const ForgotPassword = () => {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);

            const response = await api.post("/auth/forgot-password", {
                email: email.trim().toLowerCase(),
            }, {
                timeout: 30_000,
            });

            toast.success(response.data.message);

            navigate("/verify-otp", {
                state: { email: email.trim().toLowerCase() },
            });
        }
        catch (error) {
            toast.error(
                error.code === "ECONNABORTED"
                    ? "The email service is taking too long. Please try again later."
                    :
                error.response?.data?.message ||
                "Unable to send OTP. Please try again."
            );
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-[80vh] items-center justify-center bg-[#F8F6F2] px-4 py-12">
            <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl sm:p-10">
                <Link to="/" className="text-[#171717] font-bold text-2xl">
                    Shopora<span className="text-[#BD9567]">.</span>
                </Link>

                <div className="mb-7 mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3E8DA] text-[#8C633A]"
                >
                    <Mail size={25} />
                </div>

                <h1 className="text-2xl font-bold text-[#171717]">
                    Forgot Password?
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                    Enter your registered email address. we will send you a
                    6-digit OTP to reset your password.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Email address
                        </label>

                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3.5
                                    text-sm outline-none focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15"
                            required
                            autoComplete="email"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717]
                            py-3.5 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:opacity-60"
                    >
                        {loading ? "Sending OTP..." : "Send OTP"}
                        {loading && <ArrowRight size={17} />}
                    </button>
                </form>

                <Link
                    to="/login"
                    className="mt-7 flex item-center justify-center gap-2 text-sm font-semibold text-[#9A7048] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back to Login
                </Link>
            </div>
        </div>
    );
};

export default ForgotPassword;