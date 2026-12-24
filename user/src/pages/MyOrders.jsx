
import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    ArrowLeft,
    Package,
    ChevronDown,
    ChevronUp,
    ShoppingBag,
    MapPin,
    CalendarDays,
    Receipt,
    RotateCcw,
    X,
    Loader2,
    RefreshCw,
    CheckCircle,
    Clock,
} from "lucide-react";

import api, { getImageUrl } from "../services/api";
import toast from "react-hot-toast";

const RETURN_REASONS = [
    "Damaged Product",
    "Wrong Product",
    "Product Not as Described",
    "Quality Issue",
    "Size or Fit Issue",
    "Other",
];

const MyOrders = () => {
    const location = useLocation();

    const [expandedOrder, setExpandedOrder] = useState(null);
    const [myOrders, setMyOrders] = useState([]);
    const [myReturns, setMyReturns] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [showReturnModal, setShowReturnModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);

    const [returnForm, setReturnForm] = useState({
        quantity: 1,
        reason: "Damaged Product",
        description: "",
    });

    const [submittingReturn, setSubmittingReturn] = useState(false);

    // Load customer orders
    const loadOrders = useCallback(async () => {
        try {
            const response = await api.get("/orders/my-orders");
            setMyOrders(response.data?.orders || []);
            setLoadError("");
        } catch (error) {
            setLoadError(
                error.response?.data?.message ||
                "Unable to load your orders. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Load customer return requests
    const loadReturns = useCallback(async () => {
        try {
            const response = await api.get("/returns/my-returns");

            setMyReturns(
                response.data?.returns ||
                response.data?.data?.returns ||
                []
            );
        } catch (error) {
            console.error(
                "Unable to load return requests:",
                error.response?.data?.message || error.message
            );
        }
    }, []);

    useEffect(() => {
        loadOrders();
        loadReturns();

        window.addEventListener("focus", loadOrders);
        window.addEventListener("focus", loadReturns);

        return () => {
            window.removeEventListener("focus", loadOrders);
            window.removeEventListener("focus", loadReturns);
        };
    }, [loadOrders, loadReturns]);

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const formatPrice = (price) =>
        `₹${Number(price || 0).toLocaleString("en-IN")}`;

    const statusStyle = (status) => {
        switch (status?.toLowerCase()) {
            case "pending":
            case "requested":
                return "bg-blue-50 text-blue-700";

            case "confirmed":
            case "processing":
            case "approved":
            case "pickup scheduled":
                return "bg-amber-50 text-amber-700";

            case "shipped":
            case "received":
            case "inspected":
                return "bg-purple-50 text-purple-700";

            case "delivered":
            case "completed":
            case "refunded":
                return "bg-green-50 text-green-700";

            case "cancelled":
            case "rejected":
            case "failed":
                return "bg-red-50 text-red-700";

            default:
                return "bg-gray-100 text-gray-600";
        }
    };

    // A delivered order can be returned within 7 days of delivery.
    const canRequestReturn = (order) => {
        if (order.orderStatus?.toLowerCase() !== "delivered") {
            return false;
        }

        if (!order.deliveredAt) return false;

        const deliveredDate = new Date(order.deliveredAt);
        const currentDate = new Date();

        const difference =
            (currentDate.getTime() - deliveredDate.getTime()) /
            (1000 * 60 * 60 * 24);

        return difference >= 0 && difference <= 7;
    };

    // Open return request form
    const openReturnForm = (order, item) => {
        if (!canRequestReturn(order)) {
            toast.error(
                "Returns are available only within 7 days of delivery."
            );
            return;
        }

        setSelectedOrder(order);
        setSelectedItem(item);

        setReturnForm({
            quantity: 1,
            reason: "Damaged Product",
            description: "",
        });

        setShowReturnModal(true);
    };

    // Submit return request
    const handleReturnSubmit = async (e) => {
        e.preventDefault();

        if (!selectedOrder || !selectedItem) {
            toast.error("Please select a product.");
            return;
        }

        if (!returnForm.reason) {
            toast.error("Please select a return reason.");
            return;
        }

        if (!returnForm.description.trim()) {
            toast.error("Please enter a return description.");
            return;
        }

        const productId =
            selectedItem.product?._id || selectedItem.product;

        if (!productId) {
            toast.error("Product information is missing.");
            return;
        }

        try {
            setSubmittingReturn(true);

            await api.post(`/returns/${selectedOrder._id}`, {
                productId,
                quantity: Number(returnForm.quantity),
                reason: returnForm.reason,
                description: returnForm.description.trim(),
            });

            toast.success("Return request submitted successfully!");

            setShowReturnModal(false);
            setSelectedOrder(null);
            setSelectedItem(null);

            await Promise.all([loadOrders(), loadReturns()]);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to submit return request. Please try again."
            );
        } finally {
            setSubmittingReturn(false);
        }
    };

    const getReturnOrderNumber = (returnItem) => {
        return (
            returnItem.orderNumber ||
            returnItem.order?.orderNumber ||
            returnItem.orderId?.orderNumber ||
            "Order"
        );
    };

    const getReturnProductName = (returnItem) => {
        return (
            returnItem.productName ||
            returnItem.product?.name ||
            returnItem.name ||
            "Returned Product"
        );
    };

    return (
        <div className="min-h-screen bg-[#F8F6F2] px-4 py-8 sm:px-6 lg:px-8 dark:bg-gray-950">
            <div className="mx-auto w-full">

                {/* Breadcrumb */}
                <Link
                    to="/profile"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-500 transition hover:text-[#BD9567]"
                >
                    <ArrowLeft size={16} />
                    Back to profile
                </Link>

                {/* Heading */}
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD9567]">
                            Purchase History
                        </p>

                        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
                            My Orders
                        </h1>

                        <p className="mt-2 text-sm text-gray-500">
                            View and track your Shopora purchases.
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white px-4 py-3 text-sm text-gray-600 shadow-sm">
                        <Package size={17} className="text-[#BD9567]" />
                        {myOrders.length}{" "}
                        {myOrders.length === 1 ? "Order" : "Orders"}
                    </div>
                </div>

                {/* New order message */}
                {location.state?.newOrder && (
                    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100">
                            <ShoppingBag size={18} />
                        </div>

                        <div>
                            <p className="font-semibold">
                                Your order has been placed!
                            </p>

                            <p className="mt-1 text-sm text-green-700">
                                Your order is saved to your account.
                            </p>
                        </div>
                    </div>
                )}

                {/* Orders */}
                {loading ? (
                    <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center text-sm text-gray-500 shadow-sm">
                        <Loader2 className="mx-auto mb-3 animate-spin" />
                        Loading your orders...
                    </div>
                ) : loadError ? (
                    <div className="rounded-3xl border border-red-100 bg-white px-6 py-16 text-center text-sm text-red-700 shadow-sm">
                        {loadError}

                        <button
                            onClick={loadOrders}
                            className="mx-auto mt-4 flex items-center gap-2 rounded-lg bg-[#171717] px-4 py-2 text-white"
                        >
                            <RefreshCw size={15} />
                            Try Again
                        </button>
                    </div>
                ) : myOrders.length === 0 ? (
                    <div className="rounded-3xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#F3E8DA] text-[#9A7048]">
                            <Package size={32} />
                        </div>

                        <h2 className="mt-5 text-xl font-bold text-[#171717]">
                            No orders yet
                        </h2>

                        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
                            Your order history will appear here after you
                            place your first order.
                        </p>

                        <Link
                            to="/shop"
                            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#BD9567]"
                        >
                            Start Shopping
                            <ShoppingBag size={17} />
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {myOrders.map((order) => {
                            const orderKey = order._id || order.id;

                            const orderStatus =
                                order.orderStatus || order.status || "Pending";

                            const shippingAmount =
                                order.shippingCost ?? order.shipping ?? 0;

                            const shippingAddress =
                                order.shippingAddress || {};

                            const customer = order.customer || {};

                            const expanded = expandedOrder === orderKey;

                            return (
                                <article
                                    key={orderKey}
                                    className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm"
                                >
                                    {/* Order header */}
                                    <div className="flex flex-col gap-4 p-5 sm:p-6">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    ORDER ID
                                                </p>

                                                <h3 className="mt-1 font-bold text-[#171717]">
                                                    {order.orderNumber || orderKey}
                                                </h3>
                                            </div>

                                            <span
                                                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(orderStatus)}`}
                                            >
                                                {orderStatus}
                                            </span>
                                        </div>

                                        <div className="grid gap-4 border-y border-gray-100 py-4 sm:grid-cols-3">
                                            <div className="flex items-center gap-3">
                                                <CalendarDays
                                                    size={18}
                                                    className="text-[#BD9567]"
                                                />

                                                <div>
                                                    <p className="text-xs text-gray-400">
                                                        Order Date
                                                    </p>

                                                    <p className="mt-1 text-sm font-medium text-gray-700">
                                                        {formatDate(order.createdAt)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <ShoppingBag
                                                    size={18}
                                                    className="text-[#BD9567]"
                                                />

                                                <div>
                                                    <p className="text-xs text-gray-400">
                                                        Items
                                                    </p>

                                                    <p className="mt-1 text-sm font-medium text-gray-700">
                                                        {(order.items || []).reduce(
                                                            (sum, item) =>
                                                                sum + Number(item.quantity || 0),
                                                            0
                                                        )}{" "}
                                                        products
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <Receipt
                                                    size={18}
                                                    className="text-[#BD9567]"
                                                />

                                                <div>
                                                    <p className="text-xs text-gray-400">
                                                        Total Amount
                                                    </p>

                                                    <p className="mt-1 text-sm font-bold text-[#171717]">
                                                        {formatPrice(
                                                            order.totalAmount ?? order.total
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Product preview */}
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center">
                                                {(order.items || [])
                                                    .slice(0, 3)
                                                    .map((item, index) => (
                                                        <div
                                                            key={`${orderKey}-${index}`}
                                                            className="-ml-2 first:ml-0 h-12 w-12 overflow-hidden rounded-xl border-2 border-white bg-[#F8F6F2] dark:bg-gray-800"
                                                        >
                                                            <img
                                                                src={getImageUrl(item.image)}
                                                                alt={item.name}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </div>
                                                    ))}

                                                {order.items?.length > 3 && (
                                                    <div className="-ml-2 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-white bg-[#F3E8DA] text-xs font-semibold text-[#9A7048]">
                                                        +{order.items.length - 3}
                                                    </div>
                                                )}
                                            </div>

                                            <button
                                                onClick={() =>
                                                    setExpandedOrder(
                                                        expanded ? null : orderKey
                                                    )
                                                }
                                                className="flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-[#BD9567] hover:text-[#9A7048]"
                                            >
                                                {expanded ? "Hide Details" : "View Details"}

                                                {expanded ? (
                                                    <ChevronUp size={16} />
                                                ) : (
                                                    <ChevronDown size={16} />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Expanded details */}
                                    {expanded && (
                                        <div className="border-t border-gray-100 bg-[#FAF9F6] p-5 sm:p-6 dark:bg-gray-800">
                                            <h4 className="mb-4 font-bold text-[#171717]">
                                                Order Items
                                            </h4>

                                            <div className="space-y-4">
                                                {(order.items || []).map((item, index) => (
                                                    <div
                                                        key={`${orderKey}-item-${index}`}
                                                        className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-3 sm:flex-row sm:items-center"
                                                    >
                                                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F8F6F2] dark:bg-gray-800">
                                                            <img
                                                                src={getImageUrl(item.image)}
                                                                alt={item.name}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="line-clamp-2 text-sm font-semibold text-[#171717]">
                                                                {item.name}
                                                            </p>

                                                            <p className="mt-1 text-xs text-gray-500">
                                                                Quantity: {item.quantity}
                                                            </p>

                                                            <p className="mt-1 text-sm font-semibold text-[#171717]">
                                                                {formatPrice(
                                                                    item.price * item.quantity
                                                                )}
                                                            </p>
                                                        </div>

                                                        {canRequestReturn(order) && (
                                                            <button
                                                                onClick={() =>
                                                                    openReturnForm(order, item)
                                                                }
                                                                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#BD9567] px-4 py-2.5 text-xs font-semibold text-[#9A7048] transition hover:bg-[#F3E8DA]"
                                                            >
                                                                <RotateCcw size={15} />
                                                                Request Return
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>

                                            {order.orderStatus?.toLowerCase() === "delivered" && (
                                                <p className="mt-3 text-xs text-gray-500">
                                                    {canRequestReturn(order)
                                                        ? `Return requests are available until ${formatDate(
                                                            new Date(
                                                                new Date(order.deliveredAt).getTime() +
                                                                7 * 24 * 60 * 60 * 1000
                                                            )
                                                        )}.`
                                                        : "The 7-day return period has ended or delivery date is unavailable."}
                                                </p>
                                            )}

                                            <div className="my-5 border-t border-gray-200" />

                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between text-gray-500">
                                                    <span>Subtotal</span>
                                                    <span>{formatPrice(order.subtotal)}</span>
                                                </div>

                                                <div className="flex justify-between text-gray-500">
                                                    <span>Shipping</span>
                                                    <span>
                                                        {shippingAmount === 0
                                                            ? "Free"
                                                            : formatPrice(shippingAmount)}
                                                    </span>
                                                </div>

                                                <div className="flex justify-between border-t border-gray-200 pt-3 font-bold text-[#171717]">
                                                    <span>Total</span>
                                                    <span>
                                                        {formatPrice(
                                                            order.totalAmount ?? order.total
                                                        )}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Delivery address */}
                                            <div className="mt-5 rounded-2xl border border-gray-100 bg-white p-4">
                                                <div className="flex items-center gap-2 text-[#9A7048]">
                                                    <MapPin size={17} />

                                                    <h4 className="text-sm font-semibold text-[#171717]">
                                                        Delivery Address
                                                    </h4>
                                                </div>

                                                <p className="mt-3 text-sm font-medium text-gray-700">
                                                    {shippingAddress.fullName || customer.name || ""}
                                                </p>

                                                <p className="mt-1 text-sm leading-6 text-gray-500">
                                                    {shippingAddress.addressLine1 || customer.address || ""},
                                                    {" "}{shippingAddress.city || customer.city || ""},
                                                    {" "}{shippingAddress.state || customer.state || ""}
                                                    {" "} - {shippingAddress.postalCode || customer.postalCode || ""}
                                                </p>

                                                <p className="mt-1 text-sm text-gray-500">
                                                    {shippingAddress.phone || customer.phone || ""}
                                                </p>
                                            </div>

                                            <div className="mt-4 rounded-xl bg-[#F3E8DA]/60 p-3 text-xs text-[#8C633A]">
                                                Payment: {order.paymentMethod}
                                            </div>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                {/* My Returns */}
                <section className="mt-12">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD9567]">
                                Return History
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-[#171717]">
                                My Returns
                            </h2>
                        </div>

                        <button
                            onClick={loadReturns}
                            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 transition hover:border-[#BD9567]"
                        >
                            <RefreshCw size={15} />
                            Refresh
                        </button>
                    </div>

                    {myReturns.length === 0 ? (
                        <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
                            <RotateCcw
                                size={30}
                                className="mx-auto text-[#BD9567]"
                            />

                            <p className="mt-3 font-semibold text-[#171717]">
                                No return requests yet
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                                Your submitted return requests will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {myReturns.map((returnItem, index) => {
                                const returnStatus =
                                    returnItem.returnStatus || "Requested";

                                const refundStatus =
                                    returnItem.refundStatus || "Not Applicable";

                                return (
                                    <div
                                        key={returnItem._id || index}
                                        className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                                    >
                                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    {getReturnOrderNumber(returnItem)}
                                                </p>

                                                <h3 className="mt-1 font-semibold text-[#171717]">
                                                    {getReturnProductName(returnItem)}
                                                </h3>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Requested:{" "}
                                                    {formatDate(
                                                        returnItem.requestedAt ||
                                                        returnItem.createdAt
                                                    )}
                                                </p>
                                            </div>

                                            <span
                                                className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(returnStatus)}`}
                                            >
                                                {returnStatus}
                                            </span>
                                        </div>

                                        <div className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-3">
                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    Quantity
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-gray-700">
                                                    {returnItem.quantity || 1}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    Return Reason
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-gray-700">
                                                    {returnItem.reason || "Not specified"}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs text-gray-400">
                                                    Refund Amount
                                                </p>

                                                <p className="mt-1 text-sm font-semibold text-[#171717]">
                                                    {formatPrice(returnItem.refundAmount)}
                                                </p>
                                            </div>
                                        </div>

                                        {returnItem.description && (
                                            <p className="mt-3 rounded-xl bg-[#FAF9F6] p-3 text-sm text-gray-600 dark:bg-gray-800">
                                                {returnItem.description}
                                            </p>
                                        )}

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                                <Clock
                                                    size={16}
                                                    className="text-[#BD9567]"
                                                />

                                                Refund Status
                                            </div>

                                            <span
                                                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(refundStatus)}`}
                                            >
                                                {refundStatus}
                                            </span>
                                        </div>

                                        {returnItem.adminNote && (
                                            <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                                                <p className="text-xs font-semibold text-blue-800">
                                                    Admin Note
                                                </p>

                                                <p className="mt-1 text-sm text-blue-700">
                                                    {returnItem.adminNote}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Footer link */}
                <div className="mt-8 text-center">
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-[#9A7048] transition hover:text-[#171717]"
                    >
                        <ShoppingBag size={17} />
                        Continue Shopping
                    </Link>
                </div>
            </div>

            {/* Return Request Modal */}
            {showReturnModal && selectedOrder && selectedItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-6 w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#BD9567]">
                                    Shopora Returns
                                </p>

                                <h2 className="mt-2 text-2xl font-bold text-[#171717]">
                                    Request a Return
                                </h2>

                                <p className="mt-1 text-sm text-gray-500">
                                    Submit your reason for returning this product.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowReturnModal(false)}
                                className="rounded-full bg-gray-100 p-2 text-gray-600 hover:bg-gray-200"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#FAF9F6] p-3 dark:bg-gray-800">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                                <img
                                    src={getImageUrl(selectedItem.image)}
                                    alt={selectedItem.name}
                                    className="h-full w-full object-cover"
                                />
                            </div>

                            <div className="min-w-0">
                                <p className="font-semibold text-[#171717]">
                                    {selectedItem.name}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                    Ordered quantity: {selectedItem.quantity}
                                </p>

                                <p className="mt-1 text-sm font-semibold text-[#9A7048]">
                                    {formatPrice(selectedItem.price)}
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleReturnSubmit} className="mt-5 space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Return Quantity
                                </label>

                                <input
                                    type="number"
                                    min="1"
                                    max={selectedItem.quantity}
                                    value={returnForm.quantity}
                                    onChange={(e) =>
                                        setReturnForm((prev) => ({
                                            ...prev,
                                            quantity: Math.min(
                                                Number(e.target.value),
                                                Number(selectedItem.quantity)
                                            ),
                                        }))
                                    }
                                    required
                                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#BD9567]"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Reason for Return
                                </label>

                                <select
                                    value={returnForm.reason}
                                    onChange={(e) =>
                                        setReturnForm((prev) => ({
                                            ...prev,
                                            reason: e.target.value,
                                        }))
                                    }
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#BD9567]"
                                >
                                    {RETURN_REASONS.map((reason) => (
                                        <option key={reason} value={reason}>
                                            {reason}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold text-gray-700">
                                    Description
                                </label>

                                <textarea
                                    rows="4"
                                    value={returnForm.description}
                                    onChange={(e) =>
                                        setReturnForm((prev) => ({
                                            ...prev,
                                            description: e.target.value,
                                        }))
                                    }
                                    placeholder="Please explain why you want to return this product..."
                                    required
                                    maxLength={500}
                                    className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#BD9567]"
                                />

                                <p className="mt-1 text-right text-xs text-gray-400">
                                    {returnForm.description.length}/500
                                </p>
                            </div>

                            <div className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                                Your request will be reviewed by the Shopora
                                team. Refund processing starts according to the
                                return approval process.
                            </div>

                            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={() => setShowReturnModal(false)}
                                    disabled={submittingReturn}
                                    className="flex-1 rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={submittingReturn}
                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#BD9567] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {submittingReturn ? (
                                        <>
                                            <Loader2
                                                size={17}
                                                className="animate-spin"
                                            />
                                            Submitting...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle size={17} />
                                            Submit Return
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyOrders;
