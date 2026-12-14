
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowRight, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import API from "../services/api";

const VerifyOTP = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const email = location.state?.email || "";

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!email) {
            toast.error("Please start the password reset process again.");
            navigate("/forgot-password", { replace: true });
            return;
        }

        if (!/^\d{6}$/.test(otp)) {
            toast.error("Please enter a valid 6-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/auth/verify-reset-otp", {
                email,
                otp,
            });

            const resetToken = response.data.resetToken;

            if (!resetToken) {
                throw new Error("Reset token was not received.");
            }

            toast.success("OTP verified successfully!");

            navigate("/reset-password", {
                state: { email, resetToken },
                replace: true,
            });
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "OTP verification failed."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!email) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center bg-[#F8F6F2] px-4">
                <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
                    <h2 className="text-xl font-bold">Session not found</h2>
                    <p className="mt-2 text-sm text-gray-500">
                        Please request a new OTP.
                    </p>
                    <Link
                        to="/forgot-password"
                        className="mt-5 inline-block font-semibold text-[#9A7048]"
                    >
                        Request OTP
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-[80vh] items-center justify-center bg-[#F8F6F2] px-4 py-12">
            <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl sm:p-10">
                <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3E8DA] text-[#8C633A]">
                    <ShieldCheck size={26} />
                </div>

                <h1 className="text-2xl font-bold text-[#171717]">
                    Verify OTP
                </h1>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                    Enter the 6-digit OTP sent to{" "}
                    <span className="font-semibold text-gray-800">
                        {email}
                    </span>
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            6-digit OTP
                        </label>

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otp}
                            onChange={(e) =>
                                setOtp(e.target.value.replace(/\D/g, ""))
                            }
                            placeholder="Enter OTP"
                            className="w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-4 text-center text-xl font-bold tracking-[0.5em] outline-none focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading || otp.length !== 6}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] py-3.5 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:opacity-50"
                    >
                        {loading ? "Verifying..." : "Verify OTP"}
                        {!loading && <ArrowRight size={17} />}
                    </button>
                </form>

                <Link
                    to="/forgot-password"
                    className="mt-7 flex items-center justify-center gap-2 text-sm font-semibold text-[#9A7048] hover:underline"
                >
                    <ArrowLeft size={16} />
                    Back
                </Link>
            </div>
        </div>
    );
};

export default VerifyOTP;
