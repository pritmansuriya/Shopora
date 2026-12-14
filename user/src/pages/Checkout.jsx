
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    MapPin,
    PackageCheck,
    ShoppingBag,
    Truck,
    ShieldCheck,
    Tag,
    X,
    CheckCircle,
    Loader2,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import api, { getImageUrl } from "../services/api";

const Checkout = () => {
    const { user } = useAuth();
    const { cart, subtotal, clearCart } = useCart();
    const navigate = useNavigate();

    const [submitting, setSubmitting] = useState(false);
    const [applyingCoupon, setApplyingCoupon] = useState(false);

    const [couponInput, setCouponInput] = useState("");
    const [appliedCoupon, setAppliedCoupon] = useState(null);
    const [couponDiscount, setCouponDiscount] = useState(0);

    const [form, setForm] = useState({
        fullName: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || "",
        address: "",
        city: "",
        state: "",
        postalCode: "",
    });

    // Keep shipping calculation aligned with backend.
    const shipping = subtotal >= 999 ? 0 : 50;

    // Calculate the displayed total.
    const total = Math.max(
        0,
        subtotal + shipping - couponDiscount
    );

    const formatPrice = (amount) =>
        Number(amount || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2,
        });

    const handleChange = (e) => {
        setForm((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));
    };

    // Apply coupon
    const handleApplyCoupon = async () => {
        const code = couponInput.trim().toUpperCase();

        if (!code) {
            toast.error("Please enter a coupon code.");
            return;
        }

        if (appliedCoupon) {
            toast.error("Remove the current coupon before applying another.");
            return;
        }

        if (subtotal <= 0) {
            toast.error("Your order amount is invalid.");
            return;
        }

        setApplyingCoupon(true);

        try {
            const response = await api.post("/coupons/validate", {
                code,
                orderAmount: subtotal,
            });

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Invalid coupon code."
                );
            }

            const discount = Number(response.data.discountAmount);

            if (!Number.isFinite(discount) || discount <= 0) {
                throw new Error("This coupon does not provide a valid discount.");
            }

            setCouponDiscount(discount);
            setAppliedCoupon({
                code,
                discount,
            });

            toast.success(`Coupon ${code} applied successfully!`);
        } catch (error) {
            console.error(
                "Coupon validation error:",
                error.response?.data || error
            );

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to apply coupon."
            );

            setCouponDiscount(0);
            setAppliedCoupon(null);
        } finally {
            setApplyingCoupon(false);
        }
    };

    // Remove applied coupon
    const handleRemoveCoupon = () => {
        setAppliedCoupon(null);
        setCouponDiscount(0);
        setCouponInput("");

        toast.success("Coupon removed.");
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();

        if (!cart?.length) {
            toast.error("Your cart is empty.");
            navigate("/shop");
            return;
        }

        if (!user) {
            toast.error("Please login before placing an order.");
            navigate("/login");
            return;
        }

        const orderItems = cart.map((item) => ({
            product: item._id || item.id || item.product?._id,
            quantity: Number(item.quantity),
        }));

        if (
            orderItems.some(
                (item) =>
                    !item.product ||
                    !Number.isSafeInteger(item.quantity) ||
                    item.quantity < 1
            )
        ) {
            toast.error(
                "Some cart products are invalid. Please update your cart."
            );
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                customer: {
                    name: form.fullName.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim(),
                },

                items: orderItems,

                shippingAddress: {
                    fullName: form.fullName.trim(),
                    phone: form.phone.trim(),
                    email: form.email.trim(),
                    addressLine1: form.address.trim(),
                    addressLine2: "",
                    city: form.city.trim(),
                    state: form.state.trim(),
                    postalCode: form.postalCode.trim(),
                    country: "India",
                },

                paymentMethod: "COD",
                customerNote: "",

                // Backend revalidates this coupon during order creation.
                couponCode: appliedCoupon?.code || "",
            };

            const response = await api.post("/orders", payload);

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Unable to place your order."
                );
            }

            clearCart();

            toast.success("Order placed successfully!");

            navigate("/my-orders", {
                replace: true,
                state: {
                    newOrder: true,
                    order: response.data.order,
                },
            });
        } catch (error) {
            console.error(
                "Place order error:",
                error.response?.data || error
            );

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Unable to place your order."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass =
        "w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3 text-sm outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15";

    if (!cart?.length) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#F3E8DA] text-[#9A7048]">
                    <ShoppingBag size={30} />
                </div>

                <h1 className="mt-5 text-2xl font-bold text-[#171717]">
                    Your cart is empty
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Add some products before proceeding to checkout.
                </p>

                <Link
                    to="/shop"
                    className="mt-6 rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white hover:bg-[#BD9567]"
                >
                    Explore Products
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8F6F2] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">

                <Link
                    to="/cart"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-[#BD9567]"
                >
                    <ArrowLeft size={16} />
                    Back to cart
                </Link>

                <div className="mb-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD9567]">
                        Secure Checkout
                    </p>

                    <h1 className="mt-2 text-3xl font-bold text-[#171717] sm:text-4xl">
                        Complete your order
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Add delivery details and review your items.
                    </p>
                </div>

                <form
                    onSubmit={handlePlaceOrder}
                    className="grid gap-8 lg:grid-cols-[1fr_380px]"
                >

                    {/* Delivery Information */}
                    <div className="space-y-6">

                        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                            <div className="mb-6 flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3E8DA] text-[#9A7048]">
                                    <MapPin size={20} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-[#171717]">
                                        Delivery Information
                                    </h2>

                                    <p className="text-sm text-gray-500">
                                        Where should we deliver your order?
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">

                                <div className="sm:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Full Name
                                    </label>

                                    <input
                                        name="fullName"
                                        value={form.fullName}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        name="email"
                                        value={form.email}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Phone Number
                                    </label>

                                    <input
                                        type="tel"
                                        name="phone"
                                        value={form.phone}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                        minLength={10}
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        Street Address
                                    </label>

                                    <textarea
                                        name="address"
                                        value={form.address}
                                        onChange={handleChange}
                                        rows={3}
                                        placeholder="House number, street, area..."
                                        className={`${inputClass} resize-none`}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        City
                                    </label>

                                    <input
                                        name="city"
                                        value={form.city}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        State
                                    </label>

                                    <input
                                        name="state"
                                        value={form.state}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                    />
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                        PIN / Postal Code
                                    </label>

                                    <input
                                        name="postalCode"
                                        value={form.postalCode}
                                        onChange={handleChange}
                                        className={inputClass}
                                        required
                                        minLength={6}
                                        maxLength={10}
                                    />
                                </div>

                            </div>
                        </section>

                        {/* Payment Method */}
                        <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">

                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
                                    <ShieldCheck size={20} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-[#171717]">
                                        Payment Method
                                    </h2>

                                    <p className="text-sm text-gray-500">
                                        Choose how you want to pay.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 rounded-2xl border-2 border-[#BD9567] bg-[#FAF7F2] p-4">
                                <div className="flex items-center gap-3">

                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#9A7048]">
                                        <Truck size={20} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-semibold text-[#171717]">
                                            Cash on Delivery (COD)
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            Pay when your order arrives.
                                        </p>
                                    </div>

                                    <div className="ml-auto h-4 w-4 rounded-full border-[5px] border-[#BD9567]" />
                                </div>
                            </div>

                            <p className="mt-4 text-xs leading-5 text-gray-400">
                                Payment is collected when your order is delivered.
                            </p>
                        </section>

                    </div>

                    {/* Order Summary */}
                    <aside className="h-fit rounded-3xl border border-gray-100 bg-white p-6 shadow-sm lg:sticky lg:top-6">

                        <h2 className="text-lg font-bold text-[#171717]">
                            Order Summary
                        </h2>

                        <div className="mt-5 space-y-4">

                            {cart.map((item) => (
                                <div
                                    key={item._id || item.id}
                                    className="flex gap-3"
                                >
                                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F8F6F2]">
                                        <img
                                            src={getImageUrl(
                                                item.images?.[0]?.url || item.image
                                            )}
                                            alt={item.name}
                                            className="h-full w-full object-cover"
                                        />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-2 text-sm font-semibold text-[#171717]">
                                            {item.name}
                                        </p>

                                        <p className="mt-1 text-xs text-gray-500">
                                            Qty: {item.quantity}
                                        </p>

                                        <p className="mt-2 text-sm font-semibold text-[#171717]">
                                            ₹{formatPrice(item.price * item.quantity)}
                                        </p>
                                    </div>
                                </div>
                            ))}

                        </div>

                        {/* Coupon Section */}
                        <div className="my-5 border-t border-dashed border-gray-200" />

                        <div>
                            <div className="mb-3 flex items-center gap-2">
                                <Tag size={17} className="text-[#9A7048]" />

                                <h3 className="text-sm font-semibold text-[#171717]">
                                    Apply Coupon
                                </h3>
                            </div>

                            {appliedCoupon ? (
                                <div className="rounded-xl border border-green-200 bg-green-50 p-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <CheckCircle
                                                size={18}
                                                className="shrink-0 text-green-600"
                                            />

                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-green-700">
                                                    {appliedCoupon.code}
                                                </p>

                                                <p className="text-xs text-green-600">
                                                    Coupon applied successfully
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                                        >
                                            <X size={14} />
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={couponInput}
                                        onChange={(e) =>
                                            setCouponInput(e.target.value.toUpperCase())
                                        }
                                        placeholder="Enter coupon code"
                                        className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-[#FAF9F6] px-3 py-3 text-sm uppercase outline-none transition focus:border-[#BD9567] focus:ring-2 focus:ring-[#BD9567]/15"
                                        disabled={applyingCoupon}
                                    />

                                    <button
                                        type="button"
                                        onClick={handleApplyCoupon}
                                        disabled={applyingCoupon || !couponInput.trim()}
                                        className="flex min-w-[85px] items-center justify-center gap-1 rounded-xl bg-[#171717] px-3 py-3 text-xs font-semibold text-white transition hover:bg-[#BD9567] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {applyingCoupon ? (
                                            <Loader2 size={15} className="animate-spin" />
                                        ) : (
                                            "Apply"
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="my-5 border-t border-dashed border-gray-200" />

                        {/* Price Details */}
                        <div className="space-y-3 text-sm">

                            <div className="flex justify-between text-gray-500">
                                <span>Subtotal</span>

                                <span className="font-medium text-[#171717]">
                                    ₹{formatPrice(subtotal)}
                                </span>
                            </div>

                            <div className="flex justify-between text-gray-500">
                                <span>Shipping</span>

                                <span
                                    className={
                                        shipping === 0
                                            ? "font-medium text-green-600"
                                            : "font-medium text-[#171717]"
                                    }
                                >
                                    {shipping === 0 ? "FREE" : `₹${formatPrice(shipping)}`}
                                </span>
                            </div>

                            {shipping > 0 && (
                                <p className="rounded-lg bg-[#FAF7F2] p-3 text-xs text-[#9A7048]">
                                    Add ₹{formatPrice(999 - subtotal)} more for free shipping.
                                </p>
                            )}

                            {couponDiscount > 0 && (
                                <div className="flex justify-between text-green-600">
                                    <span>
                                        Coupon Discount
                                        {appliedCoupon && ` (${appliedCoupon.code})`}
                                    </span>

                                    <span className="font-semibold">
                                        -₹{formatPrice(couponDiscount)}
                                    </span>
                                </div>
                            )}

                            <div className="my-3 border-t border-gray-100" />

                            <div className="flex justify-between text-base font-bold text-[#171717]">
                                <span>Total</span>

                                <span>
                                    ₹{formatPrice(total)}
                                </span>
                            </div>

                            <p className="text-xs text-gray-400">
                                Final amount is verified by the server when your order is placed.
                            </p>

                        </div>

                        <button
                            type="submit"
                            disabled={submitting || applyingCoupon}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] py-4 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <PackageCheck size={18} />

                            {submitting
                                ? "Placing order..."
                                : "Place Order"}
                        </button>

                        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
                            <ShieldCheck size={14} />
                            Secure checkout experience
                        </div>

                    </aside>

                </form>
            </div>
        </div>
    );
};

export default Checkout;
