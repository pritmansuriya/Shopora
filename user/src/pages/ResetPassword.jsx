
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import API from "../services/api";

const ResetPassword = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const email = location.state?.email || "";
    const resetToken = location.state?.resetToken || "";

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        newPassword: "",
        confirmPassword: "",
    });

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!email || !resetToken) {
            toast.error("Please verify your OTP again.");
            navigate("/forgot-password", { replace: true });
            return;
        }

        if (form.newPassword.length < 8) {
            toast.error("Password must contain at least 8 characters.");
            return;
        }

        if (form.newPassword !== form.confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await API.post("/auth/reset-password", {
                email,
                resetToken,
                newPassword: form.newPassword,
            });

            toast.success(response.data.message);

            navigate("/login", { replace: true });
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to reset password."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!email || !resetToken) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center bg-[#F8F6F2] px-4">
                <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
                    <h2 className="text-xl font-bold">Reset session expired</h2>
                    <p className="mt-2 text-sm text-gray-500">
                        Please verify your OTP again.
                    </p>
                    <Link
                        to="/forgot-password"
                        className="mt-5 inline-block font-semibold text-[#9A7048]"
                    >
                        Start again
                    </Link>
                </div>
            </div>
        );
    }

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3.5 pr-12 text-sm outline-none focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15";

    return (
        <div className="flex min-h-[80vh] items-center justify-center bg-[#F8F6F2] px-4 py-12">
            <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl sm:p-10">
                <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F3E8DA] text-[#8C633A]">
                    <LockKeyhole size={25} />
                </div>

                <h1 className="text-2xl font-bold text-[#171717]">
                    Create New Password
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Choose a strong password for your Shopora account.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            New Password
                        </label>

                        <div className="relative">
                            <input
                                type={showPassword ? "text" : "password"}
                                value={form.newPassword}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        newPassword: e.target.value,
                                    })
                                }
                                placeholder="Enter new password"
                                className={inputClass}
                                minLength={8}
                                required
                                autoComplete="new-password"
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                                aria-label="Toggle new password visibility"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Confirm New Password
                        </label>

                        <div className="relative">
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={form.confirmPassword}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        confirmPassword: e.target.value,
                                    })
                                }
                                placeholder="Confirm new password"
                                className={inputClass}
                                required
                                autoComplete="new-password"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                                aria-label="Toggle confirm password visibility"
                            >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] py-3.5 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:opacity-60"
                    >
                        {loading ? "Updating Password..." : "Reset Password"}
                        {!loading && <ArrowRight size={17} />}
                    </button>
                </form>

                <p className="mt-5 text-center text-xs text-gray-400">
                    Your new password must contain at least 8 characters.
                </p>
            </div>
        </div>
    );
};

export default ResetPassword;
