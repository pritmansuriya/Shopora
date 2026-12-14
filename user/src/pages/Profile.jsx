
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";

import {
    UserRound,
    Mail,
    Phone,
    CalendarDays,
    ShieldCheck,
    ShoppingBag,
    Heart,
    LogOut,
    ArrowLeft,
    Pencil,
    Save,
    X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const Profile = () => {
    const { user, logout } = useAuth();
    const { cartCount } = useCart();
    const { wishlistCount } = useWishlist();

    const navigate = useNavigate();

    const [profile, setProfile] = useState(user);
    const [editMode, setEditMode] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [formData, setFormData] = useState({
        name: user?.name || "",
        phone: user?.phone || "",
    });

    // Keep local profile synchronized with AuthContext
    useEffect(() => {
        if (user) {
            setProfile(user);
            setFormData({
                name: user.name || "",
                phone: user.phone || "",
            });
        }
    }, [user]);

    const initials = profile?.name
        ?.split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "U";

    const joinedDate = profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        })
        : "Recently joined";

    const handleLogout = async () => {
        try {
            setLoggingOut(true);
            await logout();
            navigate("/", { replace: true });
        } catch (error) {
            toast.error("Unable to logout. Please try again.");
        } finally {
            setLoggingOut(false);
        }
    };

    const handleEdit = () => {
        setFormData({
            name: profile?.name || "",
            phone: profile?.phone || "",
        });
        setEditMode(true);
    };

    const handleCancel = () => {
        setFormData({
            name: profile?.name || "",
            phone: profile?.phone || "",
        });
        setEditMode(false);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSave = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            toast.error("Please enter your name");
            return;
        }

        if (formData.name.trim().length < 2) {
            toast.error("Name must contain at least 2 characters");
            return;
        }

        if (formData.name.trim().length > 60) {
            toast.error("Name cannot exceed 60 characters");
            return;
        }

        try {
            setSaving(true);

            const response = await axios.put(
                `${API_URL}/users/profile`,
                {
                    name: formData.name.trim(),
                    phone: formData.phone.trim(),
                },
                {
                    withCredentials: true,
                }
            );

            if (response.data.success) {
                setProfile(response.data.user);
                setFormData({
                    name: response.data.user.name || "",
                    phone: response.data.user.phone || "",
                });

                setEditMode(false);
                toast.success(
                    response.data.message || "Profile updated successfully"
                );
            }
        } catch (error) {
            console.error(
                "Profile update error:",
                error.response?.data || error
            );

            toast.error(
                error.response?.data?.message ||
                "Unable to update profile. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const infoItems = [
        {
            icon: Mail,
            label: "Email Address",
            value: profile?.email || "Not provided",
        },
        {
            icon: Phone,
            label: "Phone Number",
            value: profile?.phone || "Not added",
        },
        {
            icon: CalendarDays,
            label: "Member Since",
            value: joinedDate,
        },
        {
            icon: ShieldCheck,
            label: "Account Status",
            value: profile?.status || "Active",
        },
    ];

    return (
        <div className="min-h-screen bg-[#F8F6F2] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">

                <Link
                    to="/"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-[#BD9567]"
                >
                    <ArrowLeft size={16} />
                    Back to shopping
                </Link>

                <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD9567]">
                        My Account
                    </p>

                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
                        Profile Overview
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Manage your account and view your Shopora activity.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[300px_1fr]">

                    {/* Sidebar */}
                    <aside className="h-fit rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                        <div className="flex flex-col items-center text-center">
                            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#171717] text-3xl font-semibold text-[#BD9567] ring-4 ring-[#F3E8DA]">
                                {initials}
                            </div>

                            <h2 className="mt-4 text-xl font-bold text-[#171717]">
                                {profile?.name || "Shopora User"}
                            </h2>

                            <p className="mt-1 break-all text-sm text-gray-500">
                                {profile?.email}
                            </p>

                            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                {profile?.status || "Active"}
                            </span>
                        </div>

                        <div className="my-6 border-t border-gray-100" />

                        <div className="space-y-2">
                            <Link
                                to="/my-orders"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-[#FAF7F2] hover:text-[#9A7048]"
                            >
                                <ShoppingBag size={18} />
                                My Orders
                            </Link>

                            <Link
                                to="/wishlist"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-[#FAF7F2] hover:text-[#9A7048]"
                            >
                                <Heart size={18} />
                                My Wishlist
                            </Link>

                            <Link
                                to="/cart"
                                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-[#FAF7F2] hover:text-[#9A7048]"
                            >
                                <ShoppingBag size={18} />
                                My Cart
                            </Link>
                        </div>

                        <button
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                        >
                            <LogOut size={17} />
                            {loggingOut ? "Logging out..." : "Logout"}
                        </button>
                    </aside>

                    {/* Main content */}
                    <div className="space-y-6">

                        {/* Welcome banner */}
                        <div className="relative overflow-hidden rounded-3xl bg-[#171717] p-6 text-white sm:p-8">
                            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#BD9567]/20 blur-3xl" />

                            <div className="relative">
                                <p className="text-sm text-[#BD9567]">
                                    YOUR SHOPORA ACCOUNT
                                </p>

                                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                                    Hello, {profile?.name?.split(" ")[0] || "there"}!
                                </h2>

                                <p className="mt-2 max-w-lg text-sm leading-6 text-gray-400">
                                    Welcome to your account. Keep track of your
                                    shopping activity and manage your personal details.
                                </p>
                            </div>
                        </div>

                        {/* Summary cards */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E8DA] text-[#9A7048]">
                                    <ShoppingBag size={19} />
                                </div>

                                <p className="mt-4 text-2xl font-bold text-[#171717]">
                                    {cartCount}
                                </p>

                                <p className="mt-1 text-sm text-gray-500">
                                    Cart Items
                                </p>
                            </div>

                            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-50 text-pink-500">
                                    <Heart size={19} />
                                </div>

                                <p className="mt-4 text-2xl font-bold text-[#171717]">
                                    {wishlistCount}
                                </p>

                                <p className="mt-1 text-sm text-gray-500">
                                    Wishlist Items
                                </p>
                            </div>

                            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
                                    <ShieldCheck size={19} />
                                </div>

                                <p className="mt-4 text-2xl font-bold text-[#171717]">
                                    {profile?.status === "active" ? "Active" : "Inactive"}
                                </p>

                                <p className="mt-1 text-sm text-gray-500">
                                    Account Status
                                </p>
                            </div>
                        </div>

                        {/* Personal Information */}
                        <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-bold text-[#171717]">
                                        Personal Information
                                    </h3>

                                    <p className="mt-1 text-sm text-gray-500">
                                        Manage your personal account details.
                                    </p>
                                </div>

                                <div className="rounded-xl bg-[#F8F6F2] p-3 text-[#9A7048]">
                                    <UserRound size={20} />
                                </div>
                            </div>

                            {editMode ? (
                                <form onSubmit={handleSave} className="mt-6 space-y-5">

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Full Name
                                        </label>

                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            minLength={2}
                                            maxLength={60}
                                            required
                                            placeholder="Enter your full name"
                                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Phone Number
                                        </label>

                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            maxLength={15}
                                            placeholder="Enter your phone number"
                                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/20"
                                        />
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                                            Email Address
                                        </label>

                                        <input
                                            type="email"
                                            value={profile?.email || ""}
                                            disabled
                                            className="w-full cursor-not-allowed rounded-xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm text-gray-500"
                                        />

                                        <p className="mt-1 text-xs text-gray-400">
                                            Email address cannot be changed here.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-3 pt-2">
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9A7048] disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            <Save size={17} />
                                            {saving ? "Saving..." : "Save Changes"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleCancel}
                                            disabled={saving}
                                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-60"
                                        >
                                            <X size={17} />
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                                        {infoItems.map((item) => {
                                            const Icon = item.icon;

                                            return (
                                                <div
                                                    key={item.label}
                                                    className="rounded-2xl bg-[#FAF9F6] p-4"
                                                >
                                                    <div className="flex items-center gap-2 text-gray-400">
                                                        <Icon size={16} />

                                                        <span className="text-xs font-medium">
                                                            {item.label}
                                                        </span>
                                                    </div>

                                                    <p className="mt-2 break-words text-sm font-semibold text-[#171717]">
                                                        {item.value}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleEdit}
                                        className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9A7048]"
                                    >
                                        <Pencil size={17} />
                                        Edit Profile
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
