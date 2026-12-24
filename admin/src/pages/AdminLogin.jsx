
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import { useAdminAuth } from "../context/AdminAuthContext";

const AdminLogin = () => {
    const navigate = useNavigate();

    const { login } = useAdminAuth();

    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.email || !formData.password) {
            toast.error("Please enter email and password");
            return;
        }

        try {
            setSubmitting(true);

            await login(formData);

            toast.success("Welcome to Shopora Admin!");

            navigate("/admin/dashboard", {
                replace: true,
            });

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Invalid admin credentials"
            );

        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="login-page">

            <div className="login-card">

                <div className="login-logo">
                    <img
                        className="login-brand-logo"
                        src="/Shopora%20Purple%20Gradient%20Logo%20Transparent.png"
                        alt="Shopora"
                    />

                    <span>ADMIN PANEL</span>
                </div>

                <div className="login-heading">
                    <h2>Welcome Back!</h2>

                    <p>
                        Sign in to manage your Shopora store.
                    </p>
                </div>

                <form onSubmit={handleSubmit}>

                    <label>Email Address</label>

                    <div className="input-group">
                        <Mail size={19} />

                        <input
                            type="email"
                            name="email"
                            placeholder="admin@shopora.com"
                            value={formData.email}
                            onChange={handleChange}
                            autoComplete="username"
                            required
                        />
                    </div>

                    <label>Password</label>

                    <div className="input-group">
                        <Lock size={19} />

                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            placeholder="Enter your password"
                            value={formData.password}
                            onChange={handleChange}
                            autoComplete="current-password"
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() =>
                                setShowPassword(!showPassword)
                            }
                            aria-label="Toggle password visibility"
                        >
                            {showPassword
                                ? <EyeOff size={19} />
                                : <Eye size={19} />
                            }
                        </button>
                    </div>

                    <button
                        type="submit"
                        className="login-button"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Signing in..."
                            : "Sign In to Dashboard"}
                    </button>

                </form>

                <div className="login-footer">
                    <ShieldCheck size={15} />
                    Secure Administrator Access
                </div>

            </div>

        </div>
    );
};

export default AdminLogin;
