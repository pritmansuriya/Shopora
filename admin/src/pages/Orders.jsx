
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
    Search,
    ShoppingBag,
    Clock,
    Truck,
    CheckCircle,
    IndianRupee,
    Eye,
    X,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Package,
    MapPin,
    Phone,
    Mail,
    CalendarDays,
    CreditCard,
    Ban,
    Filter,
    AlertCircle,
    LoaderCircle,
    RotateCcw,
    Link2,
    Save,
} from "lucide-react";

// ==========================================
// API CONFIGURATION
// ==========================================

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    withCredentials: true,
});

// ==========================================
// CONSTANTS
// ==========================================

const ORDER_STATUSES = [
    "Pending",
    "Confirmed",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const NEXT_ORDER_STATUSES = {
    Pending: ["Pending", "Confirmed", "Shipped", "Delivered"],
    Confirmed: ["Pending", "Confirmed", "Shipped", "Delivered"],
    Processing: ["Pending", "Confirmed", "Shipped", "Delivered"],
    Shipped: ["Pending", "Confirmed", "Shipped", "Delivered"],
    Delivered: ["Pending", "Confirmed", "Shipped", "Delivered"],
    Cancelled: ["Pending", "Confirmed", "Shipped", "Delivered"],
};

const STATUS_COLORS = {
    Pending: "pending",
    Confirmed: "confirmed",
    Shipped: "shipped",
    Delivered: "delivered",
    Cancelled: "cancelled",
};

const PAYMENT_COLORS = {
    Pending: "pending",
    Paid: "paid",
    Failed: "failed",
    Refunded: "refunded",
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const getResponseData = (response) => {
    const result = response?.data;

    if (Array.isArray(result)) return result;
    if (Array.isArray(result?.orders)) return result.orders;
    if (Array.isArray(result?.data)) return result.data;
    if (Array.isArray(result?.data?.orders)) return result.data.orders;

    return [];
};

const getStatsData = (response) => {
    const result = response?.data;

    return (
        result?.stats ||
        result?.data?.stats ||
        result?.data ||
        result ||
        {}
    );
};

const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));
};

const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const formatDateTime = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getErrorMessage = (error) => {
    return (
        error?.response?.data?.message ||
        error?.message ||
        "Something went wrong. Please try again."
    );
};

const getProductImageUrl = (image) => {
    if (!image) return "";

    if (image.startsWith("http")) return image;

    return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
};

// ==========================================
// ORDERS COMPONENT
// ==========================================

const Orders = () => {

    // Orders data
    const [orders, setOrders] = useState([]);
    const [stats, setStats] = useState({});

    // Loading
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [updating, setUpdating] = useState(false);

    // Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [paymentFilter, setPaymentFilter] = useState("All");

    // Pagination
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalOrders, setTotalOrders] = useState(0);

    const limit = 10;

    // Modal
    const [selectedOrder, setSelectedOrder] = useState(null);

    // Tracking Form
    const [trackingForm, setTrackingForm] = useState({
        trackingNumber: "",
        courieName: "",
        trackingUrl: "",
    });
    const [trackingSaving, setTrackingSaving] = useState(false);

    // Notifications
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");

    // ==========================================
    // NOTIFICATION
    // ==========================================

    const showMessage = (text, type = "success") => {
        setMessage(text);
        setMessageType(type);
    };

    useEffect(() => {
        if (!message) return;

        const timer = window.setTimeout(() => {
            setMessage("");
        }, 3500);

        return () => window.clearTimeout(timer);
    }, [message]);

    // ==========================================
    // FETCH ORDERS
    // ==========================================

    const fetchOrders = useCallback(async (showRefresh = false) => {
        try {
            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const params = {
                page,
                limit,
                search: search.trim(),
            };

            if (statusFilter !== "All") {
                params.status = statusFilter;
            }

            if (paymentFilter !== "All") {
                params.paymentStatus = paymentFilter;
            }

            const [ordersResponse, statsResponse] = await Promise.all([
                API.get("/orders", { params }),
                API.get("/orders/stats"),
            ]);

            const orderList = getResponseData(ordersResponse);
            const statsData = getStatsData(statsResponse);

            setOrders(orderList);
            setStats(statsData);

            const pagination =
                ordersResponse?.data?.pagination ||
                ordersResponse?.data?.data?.pagination ||
                {};

            setTotalPages(
                Number(pagination.totalPages) ||
                Number(pagination.pages) ||
                1
            );

            setTotalOrders(
                Number(pagination.total) ||
                Number(pagination.totalOrders) ||
                orderList.length
            );

        } catch (error) {
            console.error("Fetch orders error:", error);
            showMessage(getErrorMessage(error), "error");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [page, search, statusFilter, paymentFilter]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    // ==========================================
    // OPEN ORDER DETAILS
    // ==========================================

    const openOrderDetails = async (order) => {
        setSelectedOrder(order);

        setTrackingForm({
            trackingNumber: order.trackingNumber || "",
            courieName: order.courieName || "",
            trackingUrl: order.trackingUrl || "",
        });

        try {
            setDetailsLoading(true);

            const response = await API.get(`/orders/${order._id}`);

            const result = response?.data;

            const detailedOrder =
                result?.order ||
                result?.data?.order ||
                result?.data ||
                result;

            if (detailedOrder && typeof detailedOrder === "object") {
                setSelectedOrder(detailedOrder);

                setTrackingForm({
                    trackingNumber: detailedOrder.trackingNumber || "",
                    courieName: detailedOrder.courieName || "",
                    trackingUrl: detailedOrder.trackingUrl || "",
                });
            }
        }
        catch (error) {
            console.error("Order details error:", error);
            showMessage(getErrorMessage(error), "error");
        }
        finally {
            setDetailsLoading(false);
        }
    };

    // ==========================================
    // UPDATE ORDER STATUS
    // ==========================================

    const handleStatusUpdate = async (orderId, newStatus) => {
        try {
            setUpdating(true);

            await API.patch(`/orders/${orderId}/status`, {
                orderStatus: newStatus,
            });

            showMessage(`Order status updated to ${newStatus}`);

            setSelectedOrder((previous) =>
                previous
                    ? { ...previous, orderStatus: newStatus }
                    : previous
            );

            await fetchOrders(true);

        } catch (error) {
            console.error("Update status error:", error);
            showMessage(getErrorMessage(error), "error");
        } finally {
            setUpdating(false);
        }
    };

    // UPDATE TRACKING DETAILS

    const handleTrackingUpdate = async () => {
        if (!selectedOrder?._id) return;

        const trackingNumber = trackingForm.trackingNumber.trim();
        const courieName = trackingForm.courieName.trim();
        const trackingUrl = trackingForm.trackingUrl.trim();

        if (!trackingNumber || !courieName || !trackingUrl) {
            showMessage(
                "Please enter tracking number, courier name and tracking URL.",
                "error",
            );
            return;
        }

        try {
            setTrackingSaving(true);

            const response = await API.patch(
                `/orders/${selectedOrder._id}/tracking`,
                {
                    trackingNumber,
                    courieName,
                    trackingUrl,
                }
            );

            const updateOrder =
                response?.data?.order ||
                response?.data?.order;

            setSelectedOrder((previous) => ({
                ...previous,
                ...(updateOrder || {}),
                trackingNumber,
                courieName,
                trackingUrl,
            }));

            showMessage("Tracking details saved successfully.");

            await fetchOrders(true);
        }

        catch (erro) {
            console.error("Tracking update error:", error);
            showMessage(getErrorMessage(error), "error");
        }

        finally {
            setTrackingSaving(false);
        }
    };

    // ==========================================
    // CANCEL ORDER
    // ==========================================

    const handleCancelOrder = async (order) => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel order ${order.orderNumber || ""}?`
        );

        if (!confirmed) return;

        try {
            setUpdating(true);

            await API.patch(`/orders/${order._id}/cancel`, {
                note: "Cancelled by admin",
            });

            showMessage("Order cancelled successfully.");

            setSelectedOrder((previous) =>
                previous
                    ? { ...previous, orderStatus: "Cancelled" }
                    : previous
            );

            await fetchOrders(true);

        } catch (error) {
            console.error("Cancel order error:", error);
            showMessage(getErrorMessage(error), "error");
        } finally {
            setUpdating(false);
        }
    };

    // ==========================================
    // CAN CANCEL ORDER?
    // ==========================================

    const canCancel = (status) => {
        return ["Pending", "Confirmed", "Processing"].includes(status);
    };

    // ==========================================
    // RESET FILTERS
    // ==========================================

    const resetFilters = () => {
        setSearch("");
        setStatusFilter("All");
        setPaymentFilter("All");
        setPage(1);
    };

    // ==========================================
    // STATISTICS
    // ==========================================

    const statCards = useMemo(() => [
        {
            title: "Total Orders",
            value: stats.totalOrders ?? stats.total ?? totalOrders,
            icon: ShoppingBag,
            color: "purple",
            subtitle: "All customer orders",
        },
        {
            title: "Pending Orders",
            value: stats.pendingOrders ?? stats.pending ?? 0,
            icon: Clock,
            color: "orange",
            subtitle: "Awaiting confirmation",
        },
        {
            title: "Processing",
            value: stats.processingOrders ?? stats.processing ?? 0,
            icon: Truck,
            color: "blue",
            subtitle: "Orders in progress",
        },
        {
            title: "Delivered",
            value: stats.deliveredOrders ?? stats.delivered ?? 0,
            icon: CheckCircle,
            color: "green",
            subtitle: "Successfully delivered",
        },
        {
            title: "Total Revenue",
            value: formatCurrency(
                stats.totalRevenue ?? stats.revenue ?? 0
            ),
            icon: IndianRupee,
            color: "pink",
            subtitle: "Delivered and paid orders",
            isCurrency: true,
        },
    ], [stats, totalOrders]);

    // ==========================================
    // UI
    // ==========================================

    return (
        <div className="orders-page">

            {/* PAGE HEADER */}

            <div className="orders-header">
                <div>
                    <div className="orders-breadcrumb">
                        Dashboard <span>/</span> Orders
                    </div>

                    <h1>Orders Management</h1>

                    <p>
                        Manage customer orders, track deliveries and update
                        order statuses.
                    </p>
                </div>

                <button
                    className="refresh-btn"
                    onClick={() => fetchOrders(true)}
                    disabled={refreshing}
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? "spin-icon" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* NOTIFICATION */}

            {message && (
                <div className={`orders-alert ${messageType}`}>
                    {messageType === "success" ? (
                        <CheckCircle size={18} />
                    ) : (
                        <AlertCircle size={18} />
                    )}

                    <span>{message}</span>

                    <button onClick={() => setMessage("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* STATISTICS */}

            <div className="orders-stats">
                {statCards.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div className="order-stat-card" key={item.title}>
                            <div className={`stat-icon ${item.color}`}>
                                <Icon size={22} />
                            </div>

                            <div className="stat-content">
                                <p>{item.title}</p>

                                <h2>
                                    {item.isCurrency
                                        ? item.value
                                        : Number(item.value || 0).toLocaleString("en-IN")}
                                </h2>

                                <span>{item.subtitle}</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ORDERS CONTAINER */}

            <div className="orders-container">

                <div className="orders-section-header">
                    <div>
                        <h2>All Orders</h2>
                        <p>View and manage all customer orders.</p>
                    </div>

                    <div className="orders-count">
                        {totalOrders} Orders
                    </div>
                </div>

                {/* SEARCH AND FILTERS */}

                <div className="orders-toolbar">

                    <div className="orders-search">
                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search order number or customer..."
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                        />

                        {search && (
                            <button onClick={() => setSearch("")}>
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    <div className="orders-filter">
                        <Filter size={17} />

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="All">All Statuses</option>

                            {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="orders-filter">
                        <CreditCard size={17} />

                        <select
                            value={paymentFilter}
                            onChange={(e) => {
                                setPaymentFilter(e.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="All">All Payments</option>
                            <option value="Pending">Pending</option>
                            <option value="Paid">Paid</option>
                            <option value="Failed">Failed</option>
                            <option value="Refunded">Refunded</option>
                        </select>
                    </div>

                    <button className="reset-btn" onClick={resetFilters}>
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>

                {/* ORDERS TABLE */}

                <div className="orders-table-wrapper">

                    {loading ? (
                        <div className="orders-loading">
                            <LoaderCircle className="spin-icon" size={32} />
                            <p>Loading orders...</p>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="orders-empty">
                            <div className="empty-icon">
                                <Package size={34} />
                            </div>

                            <h3>No Orders Found</h3>

                            <p>
                                No orders match your search or filters.
                                Orders will appear here once they are created.
                            </p>

                            <button onClick={resetFilters}>
                                Clear Filters
                            </button>
                        </div>
                    ) : (
                        <table className="orders-table">
                            <thead>
                                <tr>
                                    <th>ORDER DETAILS</th>
                                    <th>CUSTOMER</th>
                                    <th>DATE</th>
                                    <th>AMOUNT</th>
                                    <th>PAYMENT</th>
                                    <th>STATUS</th>
                                    <th>ACTION</th>
                                </tr>
                            </thead>

                            <tbody>
                                {orders.map((order) => (
                                    <tr key={order._id}>
                                        <td>
                                            <div className="order-id">
                                                <div className="order-icon">
                                                    <ShoppingBag size={18} />
                                                </div>

                                                <div>
                                                    <strong>
                                                        {order.orderNumber || "Order"}
                                                    </strong>

                                                    <span>
                                                        {order.items?.length || 0} item(s)
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="customer-info">
                                                <strong>
                                                    {order.customer?.name ||
                                                        order.shippingAddress?.fullName ||
                                                        "Customer"}
                                                </strong>

                                                <span>
                                                    {order.customer?.email ||
                                                        order.shippingAddress?.email ||
                                                        "No email"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="date-info">
                                                <CalendarDays size={15} />
                                                {formatDate(order.createdAt)}
                                            </div>
                                        </td>

                                        <td>
                                            <strong className="amount">
                                                {formatCurrency(order.totalAmount)}
                                            </strong>
                                        </td>

                                        <td>
                                            <div className="payment-info">
                                                <span>
                                                    {order.paymentMethod || "N/A"}
                                                </span>

                                                <span
                                                    className={`status-badge ${PAYMENT_COLORS[order.paymentStatus] || "pending"
                                                        }`}
                                                >
                                                    {order.paymentStatus || "Pending"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={`status-badge ${STATUS_COLORS[order.orderStatus] || "pending"
                                                    }`}
                                            >
                                                <span className="status-dot"></span>
                                                {order.orderStatus || "Pending"}
                                            </span>
                                        </td>

                                        <td>
                                            <button
                                                className="view-order-btn"
                                                onClick={() => openOrderDetails(order)}
                                            >
                                                <Eye size={17} />
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                {/* PAGINATION */}

                {!loading && orders.length > 0 && (
                    <div className="orders-pagination">
                        <p>
                            Showing <strong>{orders.length}</strong> of{" "}
                            <strong>{totalOrders}</strong> orders
                        </p>

                        <div className="pagination-controls">
                            <button
                                disabled={page <= 1}
                                onClick={() => setPage((previous) => previous - 1)}
                            >
                                <ChevronLeft size={17} />
                            </button>

                            <span>
                                Page <strong>{page}</strong> of{" "}
                                <strong>{totalPages}</strong>
                            </span>

                            <button
                                disabled={page >= totalPages}
                                onClick={() => setPage((previous) => previous + 1)}
                            >
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ======================================
                PROFESSIONAL ORDER DETAILS MODAL
            ====================================== */}

            {selectedOrder && (
                <div
                    className="order-details-overlay"
                    onClick={(e) => {
                        if (
                            e.target === e.currentTarget &&
                            !updating &&
                            !detailsLoading
                        ) {
                            setSelectedOrder(null);
                        }
                    }}
                >
                    <div className="order-details-modal">

                        {/* MODAL HEADER */}

                        <div className="order-details-header">
                            <div>
                                <span className="modal-eyebrow">
                                    ORDER MANAGEMENT
                                </span>

                                <h2>
                                    {selectedOrder.orderNumber || "Order Details"}
                                </h2>

                                <p>
                                    Placed on {formatDateTime(selectedOrder.createdAt)}
                                </p>
                            </div>

                            <button
                                className="order-modal-close"
                                onClick={() => setSelectedOrder(null)}
                                disabled={updating || detailsLoading}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {detailsLoading ? (
                            <div className="order-modal-loading">
                                <LoaderCircle size={35} className="spin-icon" />
                                <p>Loading order information...</p>
                            </div>
                        ) : (
                            <div className="order-details-content">

                                {/* STATUS OVERVIEW */}

                                <div className="order-overview-card">
                                    <div>
                                        <span>Current Order Status</span>

                                        <span
                                            className={`status-badge ${STATUS_COLORS[selectedOrder.orderStatus] || "pending"
                                                }`}
                                        >
                                            <span className="status-dot"></span>
                                            {selectedOrder.orderStatus || "Pending"}
                                        </span>
                                    </div>

                                    <div>
                                        <span>Payment Status</span>

                                        <span
                                            className={`status-badge ${PAYMENT_COLORS[selectedOrder.paymentStatus] || "pending"
                                                }`}
                                        >
                                            {selectedOrder.paymentStatus || "Pending"}
                                        </span>
                                    </div>

                                    <div>
                                        <span>Payment Method</span>
                                        <strong>
                                            {selectedOrder.paymentMethod || "N/A"}
                                        </strong>
                                    </div>
                                </div>

                                {/* MAIN GRID */}

                                <div className="order-details-grid">

                                    {/* LEFT SIDE */}

                                    <div className="order-details-main">

                                        {/* PRODUCTS */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon">
                                                    <ShoppingBag size={18} />
                                                </div>

                                                <div>
                                                    <h3>Ordered Items</h3>
                                                    <p>
                                                        {selectedOrder.items?.length || 0} products
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="order-detail-products">
                                                {(selectedOrder.items || []).map((item, index) => {
                                                    const imageUrl = getProductImageUrl(item.image);
                                                    const productId =
                                                        typeof item.product === "object" && item.product !== null
                                                            ? item.product._id || item.product.id
                                                            : item.product;
                                                    const itemKey =
                                                        typeof productId === "string" ||
                                                            typeof productId === "number"
                                                            ? `${productId}-${index}`
                                                            : `order-item-${index}`;

                                                    return (
                                                        <div
                                                            className="order-detail-product"
                                                            key={itemKey}
                                                        >
                                                            <div className="detail-product-image">
                                                                {imageUrl ? (
                                                                    <img
                                                                        src={imageUrl}
                                                                        alt={item.name}
                                                                    />
                                                                ) : (
                                                                    <Package size={26} />
                                                                )}
                                                            </div>

                                                            <div className="detail-product-info">
                                                                <h4>
                                                                    {item.name || "Product"}
                                                                </h4>

                                                                <p>
                                                                    SKU: {item.sku || "N/A"}
                                                                </p>

                                                                <span>
                                                                    Quantity: {item.quantity || 0}
                                                                </span>
                                                            </div>

                                                            <div className="detail-product-price">
                                                                <strong>
                                                                    {formatCurrency(
                                                                        Number(item.price || 0) *
                                                                        Number(item.quantity || 0)
                                                                    )}
                                                                </strong>

                                                                <span>
                                                                    {formatCurrency(item.price)} each
                                                                </span>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </section>

                                        {/* SHIPPING INFORMATION */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon address-icon">
                                                    <MapPin size={18} />
                                                </div>

                                                <div>
                                                    <h3>Shipping Information</h3>
                                                    <p>Customer delivery address</p>
                                                </div>
                                            </div>

                                            <div className="shipping-detail-box">
                                                <strong>
                                                    {selectedOrder.shippingAddress?.fullName ||
                                                        selectedOrder.customer?.name ||
                                                        "Customer"}
                                                </strong>

                                                <p>
                                                    {[
                                                        selectedOrder.shippingAddress?.addressLine1,
                                                        selectedOrder.shippingAddress?.addressLine2,
                                                        selectedOrder.shippingAddress?.city,
                                                        selectedOrder.shippingAddress?.state,
                                                        selectedOrder.shippingAddress?.postalCode,
                                                        selectedOrder.shippingAddress?.country,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(", ") || "Address not available"}
                                                </p>

                                                <div className="shipping-contact">
                                                    <span>
                                                        <Phone size={14} />
                                                        {selectedOrder.shippingAddress?.phone ||
                                                            selectedOrder.customer?.phone ||
                                                            "N/A"}
                                                    </span>

                                                    <span>
                                                        <Mail size={14} />
                                                        {selectedOrder.shippingAddress?.email ||
                                                            selectedOrder.customer?.email ||
                                                            "N/A"}
                                                    </span>
                                                </div>
                                            </div>
                                        </section>

                                        {/* ORDER TIMELINE */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon timeline-icon">
                                                    <Clock size={18} />
                                                </div>

                                                <div>
                                                    <h3>Order Timeline</h3>
                                                    <p>Order activity and status history</p>
                                                </div>
                                            </div>

                                            <div className="professional-timeline">
                                                {(selectedOrder.statusHistory || []).length > 0 ? (
                                                    [...selectedOrder.statusHistory]
                                                        .sort(
                                                            (a, b) =>
                                                                new Date(b.changedAt) -
                                                                new Date(a.changedAt)
                                                        )
                                                        .map((history, index) => (
                                                            <div
                                                                className="timeline-entry"
                                                                key={index}
                                                            >
                                                                <div className="timeline-marker">
                                                                    <span></span>
                                                                </div>

                                                                <div className="timeline-entry-content">
                                                                    <strong>
                                                                        {history.status}
                                                                    </strong>

                                                                    <p>
                                                                        {history.note ||
                                                                            "Order status updated"}
                                                                    </p>

                                                                    <span>
                                                                        {formatDateTime(history.changedAt)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        ))
                                                ) : (
                                                    <p className="no-history">
                                                        No order history available.
                                                    </p>
                                                )}
                                            </div>
                                        </section>
                                    </div>

                                    {/* RIGHT SIDE */}

                                    <div className="order-details-sidebar">

                                        {/* CUSTOMER DETAILS */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon customer-icon">
                                                    <ShoppingBag size={18} />
                                                </div>

                                                <div>
                                                    <h3>Customer Details</h3>
                                                    <p>Customer information</p>
                                                </div>
                                            </div>

                                            <div className="customer-profile">
                                                <div className="customer-avatar">
                                                    {(
                                                        selectedOrder.customer?.name ||
                                                        selectedOrder.shippingAddress?.fullName ||
                                                        "C"
                                                    ).charAt(0).toUpperCase()}
                                                </div>

                                                <strong>
                                                    {selectedOrder.customer?.name ||
                                                        selectedOrder.shippingAddress?.fullName ||
                                                        "Customer"}
                                                </strong>
                                            </div>

                                            <div className="customer-contact-row">
                                                <Mail size={15} />
                                                <span>
                                                    {selectedOrder.customer?.email ||
                                                        selectedOrder.shippingAddress?.email ||
                                                        "N/A"}
                                                </span>
                                            </div>

                                            <div className="customer-contact-row">
                                                <Phone size={15} />
                                                <span>
                                                    {selectedOrder.customer?.phone ||
                                                        selectedOrder.shippingAddress?.phone ||
                                                        "N/A"}
                                                </span>
                                            </div>
                                        </section>

                                        {/* PAYMENT SUMMARY */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon payment-icon">
                                                    <CreditCard size={18} />
                                                </div>

                                                <div>
                                                    <h3>Payment Summary</h3>
                                                    <p>Order amount breakdown</p>
                                                </div>
                                            </div>

                                            <div className="payment-breakdown">
                                                <div>
                                                    <span>Subtotal</span>
                                                    <strong>
                                                        {formatCurrency(selectedOrder.subtotal)}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Shipping Fee</span>
                                                    <strong>
                                                        {formatCurrency(selectedOrder.shippingCost)}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>Discount</span>
                                                    <strong className="discount-value">
                                                        -{formatCurrency(selectedOrder.discount)}
                                                    </strong>
                                                </div>

                                                <div className="payment-total">
                                                    <span>Total Amount</span>
                                                    <strong>
                                                        {formatCurrency(selectedOrder.totalAmount)}
                                                    </strong>
                                                </div>
                                            </div>
                                        </section>

                                        {/* UPDATE STATUS */}

                                        <section className="order-detail-panel">
                                            <div className="order-panel-heading">
                                                <div className="panel-heading-icon status-icon">
                                                    <Truck size={18} />
                                                </div>

                                                <div>
                                                    <h3>Update Status</h3>
                                                    <p>Manage order progress</p>
                                                </div>
                                            </div>

                                            <label className="order-status-label">
                                                Order Status
                                            </label>

                                            <select
                                                className="professional-status-select"
                                                value={selectedOrder.orderStatus || "Pending"}
                                                disabled={
                                                    updating ||
                                                    ["Delivered", "Cancelled"].includes(
                                                        selectedOrder.orderStatus
                                                    )
                                                }
                                                onChange={(e) =>
                                                    handleStatusUpdate(
                                                        selectedOrder._id,
                                                        e.target.value
                                                    )
                                                }
                                            >
                                                {[
                                                    selectedOrder.orderStatus || "Pending",
                                                    ...(NEXT_ORDER_STATUSES[
                                                        selectedOrder.orderStatus || "Pending"
                                                    ] || []),
                                                ]
                                                    .filter((status, index, statuses) =>
                                                        status !== "Cancelled" &&
                                                        statuses.indexOf(status) === index
                                                    )
                                                    .map((status) => (
                                                        <option
                                                            key={status}
                                                            value={status}
                                                        >
                                                            {status}
                                                        </option>
                                                    ))}
                                            </select>

                                            <p className="status-description">
                                                Select any order status directly. Use the cancel action to cancel an order.
                                            </p>

                                            {updating && (
                                                <p className="updating-message">
                                                    <LoaderCircle
                                                        size={14}
                                                        className="spin-icon"
                                                    />
                                                    Updating order...
                                                </p>
                                            )}

                                            {canCancel(selectedOrder.orderStatus) && (
                                                <button
                                                    className="professional-cancel-btn"
                                                    disabled={updating}
                                                    onClick={() =>
                                                        handleCancelOrder(selectedOrder)
                                                    }
                                                >
                                                    <Ban size={16} />
                                                    Cancel Order
                                                </button>
                                            )}

                                            {selectedOrder.orderStatus === "Cancelled" && (
                                                <div className="order-cancelled-message">
                                                    <Ban size={17} />
                                                    This order has been cancelled.
                                                </div>
                                            )}

                                            {selectedOrder.orderStatus === "Delivered" && (
                                                <div className="order-delivered-message">
                                                    <CheckCircle size={17} />
                                                    This order has been delivered.
                                                </div>
                                            )}
                                        </section>

                                        {/* TRACKING MANAGMENT */}
                                        <section className="order-detail-panel">

                                            <div className="order-panel-heading">
                                                <div className="panel-heding-icon tracjing-icon">
                                                    <Truck size={18} />
                                                </div>

                                                <div>
                                                    <h3>Tracking Managment</h3>
                                                    <p>Manage courier and shipment detsils</p>
                                                </div>
                                            </div>

                                            {["Delivered", "Cancelled"].includes(selectedOrder.orderStatus) ? (
                                                <div className="tracking-disabled-message">
                                                    Tracking details cannot be changed for this order.
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="tracking-form">

                                                        <div className="tracking-field">
                                                            <label>Courier Name</label>

                                                            <input
                                                                type="text"
                                                                placeholder="e.g. Blue Dart"
                                                                value={trackingForm.courieName}
                                                                onChange={(e) =>
                                                                    setTrackingForm((previous) => ({
                                                                        ...previous,
                                                                        courieName: e.target.value,
                                                                    }))
                                                                }
                                                                disabled={trackingSaving}
                                                            />
                                                        </div>

                                                        <div className="tracking-field">
                                                            <label>Tracking Number</label>

                                                            <input
                                                                type="text"
                                                                placeholder="Enter tracking number"
                                                                value={trackingForm.trackingNumber}
                                                                onChange={(e) =>
                                                                    setTrackingForm((previous) => ({
                                                                        ...previous,
                                                                        trackingNumber: e.target.value,
                                                                    }))
                                                                }
                                                                disabled={trackingSaving}
                                                            />
                                                        </div>

                                                        <div className="tracking-field">
                                                            <label>Tracking URL</label>

                                                            <input
                                                                type="url"
                                                                placeholder="https://courier-website.com/track"
                                                                value={trackingForm.trackingUrl}
                                                                onChange={(e) =>
                                                                    setTrackingForm((previous) => ({
                                                                        ...previous,
                                                                        trackingUrl: e.target.value,
                                                                    }))
                                                                }
                                                                disabled={trackingSaving}
                                                            />
                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="save-tracking-btn"
                                                            onClick={handleTrackingUpdate}
                                                            disabled={trackingSaving}
                                                        >
                                                            {trackingSaving ? (
                                                                <LoaderCircle size={16} className="spin-icon" />
                                                            ) : (
                                                                <Save size={16} />
                                                            )}

                                                            {trackingSaving ? "Saving..." : "Save Tracking Details"}
                                                        </button>
                                                    </div>
                                                </>
                                            )}

                                            {/* SAVED TRACKING INFORMATION */}

                                            {selectedOrder.trackingNumber && (
                                                <div className="saved-tracking-details">

                                                    <div className="saved-tracking-heading">
                                                        <CheckCircle size={17} />
                                                        <strong>Saved Tracking Information</strong>
                                                    </div>

                                                    <div>
                                                        <span>Courier</span>
                                                        <strong>{selectedOrder.courieName || "N/A"}</strong>
                                                    </div>

                                                    <div>
                                                        <span>Tracking Number</span>
                                                        <strong>{selectedOrder.trackingNumber}</strong>
                                                    </div>

                                                    {selectedOrder.trackingUrl && (
                                                        <a
                                                            href={selectedOrder.trackingUrl}
                                                            target="_blank"
                                                            rel="noopener noreffer"
                                                        >
                                                            <Link2 size={15} />
                                                            Open Tracking Website
                                                        </a>
                                                    )}
                                                </div>
                                            )}
                                        </section>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ======================================
                ALL CSS INSIDE THIS FILE
            ====================================== */}

            <style>{`

                .orders-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    box-sizing: border-box;
                    font-family: Inter, system-ui, sans-serif;
                }

                .orders-page * {
                    box-sizing: border-box;
                }

                /* HEADER */

                .orders-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    margin-bottom: 26px;
                }

                .orders-breadcrumb {
                    color: #94a3b8;
                    font-size: 13px;
                    margin-bottom: 10px;
                }

                .orders-breadcrumb span {
                    margin: 0 8px;
                    color: #c4b5fd;
                }

                .orders-header h1 {
                    margin: 0;
                    font-size: 28px;
                    font-weight: 800;
                    color: #172033;
                }

                .orders-header p {
                    margin: 8px 0 0;
                    font-size: 14px;
                    color: #8993a7;
                }

                .refresh-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 9px;
                    padding: 11px 17px;
                    border: 1px solid #e5e7eb;
                    border-radius: 10px;
                    background: white;
                    color: #5b35bd;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .refresh-btn:hover {
                    background: #f5f0ff;
                    border-color: #c4b5fd;
                }

                .refresh-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* ALERT */

                .orders-alert {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 13px 16px;
                    margin-bottom: 20px;
                    border-radius: 11px;
                    font-size: 13px;
                    font-weight: 600;
                }

                .orders-alert.success {
                    background: #ecfdf5;
                    color: #047857;
                    border: 1px solid #a7f3d0;
                }

                .orders-alert.error {
                    background: #fef2f2;
                    color: #b91c1c;
                    border: 1px solid #fecaca;
                }

                .orders-alert button {
                    display: flex;
                    margin-left: auto;
                    border: 0;
                    background: transparent;
                    color: inherit;
                    cursor: pointer;
                }

                /* STATISTICS */

                .orders-stats {
                    display: grid;
                    grid-template-columns: repeat(5, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }

                .order-stat-card {
                    display: flex;
                    align-items: flex-start;
                    gap: 13px;
                    min-width: 0;
                    padding: 19px 16px;
                    background: white;
                    border: 1px solid #edf0f6;
                    border-radius: 15px;
                    box-shadow: 0 4px 15px rgba(35, 27, 70, 0.035);
                    transition: 0.2s;
                }

                .order-stat-card:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 9px 22px rgba(35, 27, 70, 0.07);
                }

                .stat-icon {
                    width: 43px;
                    height: 43px;
                    flex-shrink: 0;
                    display: grid;
                    place-items: center;
                    border-radius: 12px;
                }

                .stat-icon.purple {
                    background: #f0eaff;
                    color: #7139d6;
                }

                .stat-icon.orange {
                    background: #fff3e5;
                    color: #ea8a22;
                }

                .stat-icon.blue {
                    background: #e9f3ff;
                    color: #3182ce;
                }

                .stat-icon.green {
                    background: #e6f9ef;
                    color: #15945c;
                }

                .stat-icon.pink {
                    background: #fceafa;
                    color: #c03b9c;
                }

                .stat-content {
                    min-width: 0;
                }

                .stat-content p {
                    margin: 1px 0 7px;
                    color: #8490a5;
                    font-size: 12px;
                    font-weight: 600;
                }

                .stat-content h2 {
                    margin: 0 0 6px;
                    color: #202a40;
                    font-size: 22px;
                    font-weight: 800;
                    overflow-wrap: anywhere;
                }

                .stat-content span {
                    color: #a0a9b8;
                    font-size: 10px;
                }

                /* ORDERS CONTAINER */

                .orders-container {
                    overflow: hidden;
                    background: white;
                    border: 1px solid #edf0f6;
                    border-radius: 16px;
                    box-shadow: 0 5px 20px rgba(35, 27, 70, 0.035);
                }

                .orders-section-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 23px 24px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .orders-section-header h2 {
                    margin: 0;
                    font-size: 18px;
                    font-weight: 800;
                    color: #202a40;
                }

                .orders-section-header p {
                    margin: 6px 0 0;
                    color: #9aa3b3;
                    font-size: 12px;
                }

                .orders-count {
                    padding: 8px 13px;
                    border-radius: 8px;
                    background: #f1ecff;
                    color: #6d35c9;
                    font-size: 12px;
                    font-weight: 800;
                }

                /* TOOLBAR */

                .orders-toolbar {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 11px;
                    padding: 17px 23px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .orders-search {
                    display: flex;
                    align-items: center;
                    flex: 1;
                    min-width: 220px;
                    gap: 9px;
                    padding: 0 12px;
                    height: 42px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    color: #9ba4b5;
                }

                .orders-search:focus-within {
                    border-color: #9872eb;
                    box-shadow: 0 0 0 3px rgba(124, 80, 220, 0.09);
                }

                .orders-search input {
                    width: 100%;
                    min-width: 0;
                    border: 0;
                    outline: 0;
                    background: transparent;
                    color: #263247;
                    font-size: 12px;
                }

                .orders-search input::placeholder {
                    color: #aab1bf;
                }

                .orders-search button {
                    display: flex;
                    border: 0;
                    background: transparent;
                    color: #8b95a6;
                    cursor: pointer;
                }

                .orders-filter {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    height: 42px;
                    padding: 0 10px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    color: #8c72c8;
                }

                .orders-filter select {
                    max-width: 145px;
                    border: 0;
                    outline: 0;
                    background: transparent;
                    color: #566176;
                    font-size: 12px;
                    cursor: pointer;
                }

                .reset-btn {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    height: 42px;
                    padding: 0 12px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    background: white;
                    color: #747e91;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .reset-btn:hover {
                    background: #f7f4ff;
                    color: #6939c2;
                }

                /* TABLE */

                .orders-table-wrapper {
                    width: 100%;
                    overflow-x: auto;
                }

                .orders-table {
                    width: 100%;
                    min-width: 950px;
                    border-collapse: collapse;
                    text-align: left;
                }

                .orders-table thead {
                    background: #fafaff;
                }

                .orders-table th {
                    padding: 15px 17px;
                    color: #8f99ac;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 0.7px;
                    white-space: nowrap;
                }

                .orders-table td {
                    padding: 16px 17px;
                    border-top: 1px solid #f1f2f7;
                    color: #4b566a;
                    font-size: 12px;
                    vertical-align: middle;
                }

                .orders-table tbody tr:hover {
                    background: #fcfbff;
                }

                .order-id {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .order-icon {
                    width: 37px;
                    height: 37px;
                    display: grid;
                    place-items: center;
                    flex-shrink: 0;
                    border-radius: 10px;
                    background: #f0eaff;
                    color: #7442d2;
                }

                .order-id strong,
                .customer-info strong {
                    display: block;
                    color: #273148;
                    font-size: 12px;
                    font-weight: 750;
                }

                .order-id span,
                .customer-info span {
                    display: block;
                    margin-top: 5px;
                    color: #9ba4b3;
                    font-size: 11px;
                }

                .date-info {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    color: #758096;
                    white-space: nowrap;
                }

                .amount {
                    color: #263148;
                    font-size: 13px;
                    white-space: nowrap;
                }

                .payment-info {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 6px;
                    font-size: 11px;
                }

                /* STATUS BADGES */

                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    width: fit-content;
                    padding: 6px 9px;
                    border-radius: 20px;
                    font-size: 10px;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .status-dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                    background: currentColor;
                }

                .status-badge.pending {
                    background: #fff6e8;
                    color: #d68b20;
                }

                .status-badge.confirmed {
                    background: #eff0ff;
                    color: #5556c8;
                }

                .status-badge.processing {
                    background: #eaf3ff;
                    color: #3479c7;
                }

                .status-badge.shipped {
                    background: #f1eaff;
                    color: #7c45c7;
                }

                .status-badge.delivered,
                .status-badge.paid {
                    background: #e8f8ef;
                    color: #168957;
                }

                .status-badge.cancelled,
                .status-badge.failed {
                    background: #fff0f0;
                    color: #d34c4c;
                }

                .status-badge.refunded {
                    background: #f1f2f5;
                    color: #667085;
                }

                .view-order-btn {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 11px;
                    border: 1px solid #e7defb;
                    border-radius: 8px;
                    background: #f8f5ff;
                    color: #6f3cc5;
                    font-size: 11px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .view-order-btn:hover {
                    background: #6e3bc7;
                    color: white;
                    border-color: #6e3bc7;
                }

                /* EMPTY AND LOADING */

                .orders-loading,
                .orders-empty {
                    min-height: 280px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 35px 20px;
                    text-align: center;
                    color: #8d98aa;
                }

                .orders-loading p {
                    margin-top: 12px;
                    font-size: 13px;
                }

                .empty-icon {
                    width: 65px;
                    height: 65px;
                    display: grid;
                    place-items: center;
                    margin-bottom: 15px;
                    border-radius: 18px;
                    background: #f2edff;
                    color: #7847cf;
                }

                .orders-empty h3 {
                    margin: 0;
                    color: #273148;
                    font-size: 17px;
                }

                .orders-empty p {
                    max-width: 350px;
                    margin: 8px 0 17px;
                    color: #929caf;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .orders-empty button {
                    padding: 9px 16px;
                    border: 0;
                    border-radius: 8px;
                    background: #7040c9;
                    color: white;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                }

                /* PAGINATION */

                .orders-pagination {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 17px 23px;
                    border-top: 1px solid #f0f1f6;
                }

                .orders-pagination p {
                    margin: 0;
                    color: #929caf;
                    font-size: 11px;
                }

                .orders-pagination strong {
                    color: #4a5368;
                }

                .pagination-controls {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    color: #7e899d;
                    font-size: 11px;
                }

                .pagination-controls button {
                    width: 31px;
                    height: 31px;
                    display: grid;
                    place-items: center;
                    border: 1px solid #e8eaf1;
                    border-radius: 8px;
                    background: white;
                    color: #6941bb;
                    cursor: pointer;
                }

                .pagination-controls button:disabled {
                    opacity: 0.35;
                    cursor: not-allowed;
                }

                /* ==================================
                   ORDER DETAILS MODAL
                ================================== */

                .order-details-overlay {
                    position: fixed;
                    inset: 0;
                    z-index: 1100;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 20px;
                    background: rgba(20, 16, 42, 0.62);
                    backdrop-filter: blur(7px);
                }

                .order-details-modal {
                    width: 100%;
                    max-width: 1050px;
                    max-height: 94vh;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                    border-radius: 20px;
                    background: #f6f7fc;
                    box-shadow: 0 30px 100px rgba(17, 12, 40, 0.3);
                    animation: orderModalOpen 0.25s ease;
                }

                @keyframes orderModalOpen {
                    from {
                        opacity: 0;
                        transform: translateY(15px) scale(0.99);
                    }

                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                /* MODAL HEADER */

                .order-details-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 25px 30px;
                    color: white;
                    background: linear-gradient(120deg, #6d35c5, #39328e);
                }

                .modal-eyebrow {
                    display: block;
                    margin-bottom: 7px;
                    color: #d9caff;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.4px;
                }

                .order-details-header h2 {
                    margin: 0;
                    font-size: 23px;
                    font-weight: 800;
                }

                .order-details-header p {
                    margin: 7px 0 0;
                    color: #ddd3ff;
                    font-size: 12px;
                }

                .order-modal-close {
                    width: 40px;
                    height: 40px;
                    display: grid;
                    place-items: center;
                    border: 1px solid rgba(255,255,255,0.25);
                    border-radius: 11px;
                    background: rgba(255,255,255,0.12);
                    color: white;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .order-modal-close:hover {
                    background: rgba(255,255,255,0.25);
                }

                .order-modal-close:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                /* MODAL BODY */

                .order-details-content {
                    padding: 22px;
                    overflow-y: auto;
                }

                .order-modal-loading {
                    min-height: 350px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    color: #7548c8;
                }

                .order-modal-loading p {
                    margin-top: 12px;
                    font-size: 13px;
                }

                /* OVERVIEW */

                .order-overview-card {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 18px;
                    margin-bottom: 20px;
                    padding: 19px 22px;
                    border: 1px solid #e9e8f4;
                    border-radius: 13px;
                    background: white;
                }

                .order-overview-card > div {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 9px;
                }

                .order-overview-card > div:not(:last-child) {
                    border-right: 1px solid #ececf3;
                }

                .order-overview-card > div > span:first-child {
                    color: #929bae;
                    font-size: 11px;
                    font-weight: 600;
                }

                .order-overview-card > div > strong {
                    color: #344057;
                    font-size: 13px;
                }

                /* MAIN GRID */

                .order-details-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 1.65fr) minmax(260px, 0.85fr);
                    align-items: start;
                    gap: 18px;
                }

                .order-details-main,
                .order-details-sidebar {
                    display: flex;
                    flex-direction: column;
                    gap: 17px;
                    min-width: 0;
                }

                .order-detail-panel {
                    padding: 19px;
                    border: 1px solid #e9ecf3;
                    border-radius: 14px;
                    background: white;
                    box-shadow: 0 3px 12px rgba(35, 27, 70, 0.025);
                }

                .order-panel-heading {
                    display: flex;
                    align-items: center;
                    gap: 11px;
                    margin-bottom: 18px;
                }

                .panel-heading-icon {
                    width: 39px;
                    height: 39px;
                    display: grid;
                    flex-shrink: 0;
                    place-items: center;
                    border-radius: 11px;
                    background: #f0eaff;
                    color: #7545ce;
                }

                .panel-heading-icon.address-icon {
                    background: #eaf4ff;
                    color: #347ec8;
                }

                .panel-heading-icon.timeline-icon {
                    background: #fff3e5;
                    color: #db8b2d;
                }

                .panel-heading-icon.customer-icon {
                    background: #fceafa;
                    color: #bc459e;
                }

                .panel-heading-icon.payment-icon {
                    background: #e7f8ef;
                    color: #178b59;
                }

                .panel-heading-icon.status-icon {
                    background: #eaf0ff;
                    color: #536bc2;
                }

                .order-panel-heading h3 {
                    margin: 0;
                    color: #273148;
                    font-size: 13px;
                    font-weight: 800;
                }

                .order-panel-heading p {
                    margin: 4px 0 0;
                    color: #9aa3b3;
                    font-size: 10px;
                }

                /* PRODUCTS */

                .order-detail-products {
                    display: flex;
                    flex-direction: column;
                }

                .order-detail-product {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                    padding: 13px 0;
                    border-bottom: 1px solid #f0f1f6;
                }

                .order-detail-product:first-child {
                    padding-top: 0;
                }

                .order-detail-product:last-child {
                    padding-bottom: 0;
                    border-bottom: 0;
                }

                .detail-product-image {
                    width: 61px;
                    height: 61px;
                    display: grid;
                    flex-shrink: 0;
                    place-items: center;
                    overflow: hidden;
                    border-radius: 11px;
                    background: #f1edfa;
                    color: #8052ca;
                }

                .detail-product-image img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .detail-product-info {
                    flex: 1;
                    min-width: 0;
                }

                .detail-product-info h4 {
                    margin: 0;
                    color: #303b52;
                    font-size: 12px;
                    font-weight: 750;
                }

                .detail-product-info p {
                    margin: 5px 0;
                    color: #a1a9b8;
                    font-size: 10px;
                }

                .detail-product-info span {
                    color: #68758b;
                    font-size: 10px;
                }

                .detail-product-price {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-end;
                    gap: 5px;
                }

                .detail-product-price strong {
                    color: #29354b;
                    font-size: 12px;
                    white-space: nowrap;
                }

                .detail-product-price span {
                    color: #a0a8b7;
                    font-size: 10px;
                    white-space: nowrap;
                }

                /* SHIPPING */

                .shipping-detail-box {
                    padding: 15px;
                    border: 1px solid #edf0f7;
                    border-radius: 11px;
                    background: #fafaff;
                }

                .shipping-detail-box > strong {
                    color: #303b52;
                    font-size: 13px;
                }

                .shipping-detail-box > p {
                    margin: 9px 0;
                    color: #758096;
                    font-size: 11px;
                    line-height: 1.8;
                }

                .shipping-contact {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 14px;
                    padding-top: 11px;
                    border-top: 1px solid #ececf3;
                }

                .shipping-contact span {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #6c7890;
                    font-size: 10px;
                    overflow-wrap: anywhere;
                }

                /* CUSTOMER */

                .customer-profile {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 9px;
                    padding-bottom: 17px;
                    border-bottom: 1px solid #f0f1f5;
                }

                .customer-avatar {
                    width: 55px;
                    height: 55px;
                    display: grid;
                    place-items: center;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #7140ca, #41389e);
                    color: white;
                    font-size: 21px;
                    font-weight: 800;
                }

                .customer-profile > strong {
                    color: #303b52;
                    font-size: 13px;
                }

                .customer-contact-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 9px;
                    margin-top: 13px;
                    color: #8159ca;
                }

                .customer-contact-row span {
                    color: #738096;
                    font-size: 10px;
                    overflow-wrap: anywhere;
                }

                /* PAYMENT */

                .payment-breakdown {
                    display: flex;
                    flex-direction: column;
                    gap: 13px;
                }

                .payment-breakdown > div {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    font-size: 11px;
                }

                .payment-breakdown > div > span {
                    color: #8993a5;
                }

                .payment-breakdown > div > strong {
                    color: #3c465d;
                }

                .payment-breakdown .discount-value {
                    color: #15945c;
                }

                .payment-breakdown .payment-total {
                    margin-top: 5px;
                    padding-top: 14px;
                    border-top: 1px dashed #dedfea;
                }

                .payment-breakdown .payment-total span {
                    color: #303b52;
                    font-weight: 800;
                }

                .payment-breakdown .payment-total strong {
                    color: #6d3ac5;
                    font-size: 17px;
                    font-weight: 850;
                }

                /* TIMELINE */

                .professional-timeline {
                    display: flex;
                    flex-direction: column;
                    gap: 0;
                }

                .timeline-entry {
                    position: relative;
                    display: flex;
                    gap: 12px;
                    min-height: 65px;
                }

                .timeline-entry:not(:last-child)::before {
                    position: absolute;
                    content: "";
                    top: 12px;
                    bottom: -2px;
                    left: 4px;
                    width: 2px;
                    background: #e9e1fa;
                }

                .timeline-marker {
                    position: relative;
                    z-index: 1;
                    width: 10px;
                    height: 10px;
                    flex-shrink: 0;
                    margin-top: 3px;
                    border: 2px solid #7749ca;
                    border-radius: 50%;
                    background: white;
                }

                .timeline-entry-content {
                    padding-bottom: 17px;
                }

                .timeline-entry-content strong {
                    color: #303b52;
                    font-size: 12px;
                }

                .timeline-entry-content p {
                    margin: 5px 0;
                    color: #8691a4;
                    font-size: 10px;
                }

                .timeline-entry-content span {
                    color: #aab1bf;
                    font-size: 10px;
                }

                .no-history {
                    color: #9aa3b3;
                    font-size: 11px;
                }

                /* UPDATE STATUS */

                .order-status-label {
                    display: block;
                    margin-bottom: 8px;
                    color: #818ba0;
                    font-size: 11px;
                    font-weight: 700;
                }

                .professional-status-select {
                    width: 100%;
                    height: 43px;
                    padding: 0 12px;
                    border: 1px solid #e2e4ef;
                    border-radius: 9px;
                    outline: none;
                    background: #fbfbff;
                    color: #354158;
                    font-size: 12px;
                }
                
                .tracking-icon {
    background: #e8f3ff;
    color: #2876c7;
}

.tracking-form {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.tracking-field {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.tracking-field label {
    color: #818ba0;
    font-size: 11px;
    font-weight: 700;
}

.tracking-field input {
    width: 100%;
    height: 42px;
    padding: 0 12px;
    border: 1px solid #e2e4ef;
    border-radius: 9px;
    outline: none;
    background: #fbfbff;
    color: #354158;
    font-size: 12px;
}

.tracking-field input:focus {
    border-color: #8c66dd;
    box-shadow: 0 0 0 3px rgba(124, 80, 220, 0.09);
}

.tracking-field input:disabled {
    opacity: 0.6;
}

.save-tracking-btn {
    width: 100%;
    min-height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 10px;
    border: none;
    border-radius: 9px;
    background: #7040c9;
    color: white;
    font-size: 12px;
    font-weight: 750;
    cursor: pointer;
    transition: 0.2s;
}

.save-tracking-btn:hover {
    background: #5930a9;
}

.save-tracking-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.saved-tracking-details {
    display: flex;
    flex-direction: column;
    gap: 11px;
    margin-top: 18px;
    padding: 14px;
    border: 1px solid #d9eee2;
    border-radius: 10px;
    background: #f4fbf6;
}

.saved-tracking-heading {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #168957;
    font-size: 12px;
}

.saved-tracking-details > div:not(.saved-tracking-heading) {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 11px;
}

.saved-tracking-details > div span {
    color: #8993a5;
}

.saved-tracking-details > div strong {
    color: #344057;
    text-align: right;
    overflow-wrap: anywhere;
}

.saved-tracking-details a {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #7040c9;
    font-size: 11px;
    font-weight: 750;
    text-decoration: none;
}

.saved-tracking-details a:hover {
    text-decoration: underline;
}

.tracking-disabled-message {
    padding: 12px;
    border-radius: 9px;
    background: #f3f4f6;
    color: #667085;
    font-size: 11px;
    line-height: 1.6;
}

                .professional-status-select:focus {
                    border-color: #8c66dd;
                    box-shadow: 0 0 0 3px rgba(124, 80, 220, 0.09);
                }

                .professional-status-select:disabled {
                    opacity: 0.65;
                    cursor: not-allowed;
                }

                .status-description {
                    margin: 8px 0 0;
                    color: #a1a9b8;
                    font-size: 10px;
                    line-height: 1.6;
                }

                .updating-message {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    margin: 12px 0 0;
                    color: #7040c9;
                    font-size: 11px;
                }

                .professional-cancel-btn {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    margin-top: 16px;
                    padding: 11px;
                    border: 1px solid #fecaca;
                    border-radius: 9px;
                    background: #fff4f4;
                    color: #c43f3f;
                    font-size: 11px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .professional-cancel-btn:hover {
                    background: #fee2e2;
                }

                .professional-cancel-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .order-cancelled-message,
                .order-delivered-message {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 13px;
                    padding: 11px;
                    border-radius: 9px;
                    font-size: 11px;
                    font-weight: 700;
                }

                .order-cancelled-message {
                    background: #fff1f1;
                    color: #c24141;
                }

                .order-delivered-message {
                    background: #eaf9f0;
                    color: #168957;
                }

                /* ANIMATION */

                .spin-icon {
                    animation: orders-spin 1s linear infinite;
                }

                @keyframes orders-spin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                /* RESPONSIVE */

                @media (max-width: 1200px) {
                    .orders-stats {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                }

                @media (max-width: 800px) {
                    .orders-page {
                        padding: 18px 13px;
                    }

                    .orders-header h1 {
                        font-size: 22px;
                    }

                    .orders-stats {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 10px;
                    }

                    .order-stat-card {
                        padding: 13px 10px;
                        gap: 9px;
                    }

                    .stat-icon {
                        width: 35px;
                        height: 35px;
                    }

                    .stat-content h2 {
                        font-size: 18px;
                    }

                    .orders-toolbar {
                        padding: 14px;
                    }

                    .orders-search {
                        flex-basis: 100%;
                    }

                    .orders-filter {
                        flex: 1;
                        min-width: 0;
                    }

                    .orders-filter select {
                        width: 100%;
                        min-width: 0;
                    }

                    .orders-pagination {
                        align-items: flex-start;
                        flex-direction: column;
                        padding: 15px;
                    }

                    .pagination-controls {
                        width: 100%;
                        justify-content: space-between;
                    }

                    .order-details-overlay {
                        padding: 10px;
                    }

                    .order-details-modal {
                        max-height: 96vh;
                    }

                    .order-details-grid {
                        grid-template-columns: 1fr;
                    }

                    .order-details-sidebar {
                        display: grid;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .order-details-sidebar .order-detail-panel:last-child {
                        grid-column: 1 / -1;
                    }
                }

                @media (max-width: 520px) {
                    .orders-header h1 {
                        font-size: 20px;
                    }

                    .refresh-btn {
                        padding: 10px;
                        font-size: 0;
                    }

                    .orders-stats {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .stat-content h2 {
                        font-size: 16px;
                    }

                    .orders-section-header {
                        padding: 17px;
                    }

                    .orders-filter {
                        padding: 0 7px;
                        gap: 4px;
                    }

                    .orders-filter select {
                        font-size: 10px;
                    }

                    .order-details-header {
                        padding: 18px;
                    }

                    .order-details-header h2 {
                        font-size: 18px;
                    }

                    .order-details-content {
                        padding: 12px;
                    }

                    .order-overview-card {
                        grid-template-columns: 1fr;
                        gap: 14px;
                        padding: 15px;
                    }

                    .order-overview-card > div:not(:last-child) {
                        padding-bottom: 12px;
                        border-right: 0;
                        border-bottom: 1px solid #ececf3;
                    }

                    .order-details-sidebar {
                        display: flex;
                    }

                    .order-detail-panel {
                        padding: 14px;
                    }

                    .detail-product-image {
                        width: 48px;
                        height: 48px;
                    }

                    .detail-product-info h4 {
                        font-size: 11px;
                    }

                    .detail-product-price strong {
                        font-size: 11px;
                    }
                }

            `}</style>
        </div>
    );
};

export default Orders;
