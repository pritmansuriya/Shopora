
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
    Bell,
    Package,
    Truck,
    CheckCircle,
    XCircle,
    ShoppingBag,
    CheckCheck,
    Trash2,
    RefreshCw,
    ExternalLink,
    Circle,
    LoaderCircle,
} from "lucide-react";

const API = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
    withCredentials: true,
});

const getNotificationIcon = (type) => {
    switch (type) {
        case "ORDER_PLACED":
            return ShoppingBag;
        case "ORDER_CONFIRMED":
            return CheckCircle;
        case "ORDER_SHIPPED":
            return Truck;
        case "ORDER_DELIVERED":
            return CheckCircle;
        case "ORDER_CANCELLED":
            return XCircle;
        default:
            return Package;
    }
};

const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const Notifications = () => {
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [filter, setFilter] = useState("all");

    const fetchNotifications = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) setLoading(true);
            setError("");

            const response = await API.get("/user/notifications", {
                params: { page: 1, limit: 50 },
            });

            const data = response.data?.data || response.data;

            setNotifications(data.notifications || []);
            setUnreadCount(
                data.unreadCount ??
                (data.notifications || []).filter((item) => !item.isRead).length
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load notifications. Please try again."
            );
        } finally {
            if (showLoading) setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();

        const interval = window.setInterval(
            () => fetchNotifications(false),
            30000
        );

        return () => window.clearInterval(interval);
    }, [fetchNotifications]);

    const markAsRead = async (id) => {
        try {
            await API.patch(`/user/notifications/${id}/read`);

            setNotifications((previous) =>
                previous.map((item) =>
                    item._id === id
                        ? { ...item, isRead: true, readAt: new Date() }
                        : item
                )
            );

            setUnreadCount((count) => Math.max(0, count - 1));
        } catch (err) {
            setError(err.response?.data?.message || "Could not mark notification as read.");
        }
    };

    const markAllAsRead = async () => {
        try {
            setActionLoading(true);
            await API.patch("/user/notifications/read-all");

            setNotifications((previous) =>
                previous.map((item) => ({ ...item, isRead: true }))
            );
            setUnreadCount(0);
        } catch (err) {
            setError(err.response?.data?.message || "Could not mark all as read.");
        } finally {
            setActionLoading(false);
        }
    };

    const deleteNotification = async (id) => {
        try {
            const item = notifications.find((notification) => notification._id === id);
            await API.delete(`/user/notifications/${id}`);

            setNotifications((previous) =>
                previous.filter((notification) => notification._id !== id)
            );

            if (item && !item.isRead) {
                setUnreadCount((count) => Math.max(0, count - 1));
            }
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete notification.");
        }
    };

    const deleteAllNotifications = async () => {
        if (!window.confirm("Are you sure you want to delete all notifications?")) {
            return;
        }

        try {
            setActionLoading(true);
            await API.delete("/user/notifications/all");
            setNotifications([]);
            setUnreadCount(0);
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete notifications.");
        } finally {
            setActionLoading(false);
        }
    };

    const openNotification = async (item) => {
        if (!item.isRead) {
            await markAsRead(item._id);
        }

        if (item.link) {
            navigate(item.link);
        }
    };

    const filteredNotifications = notifications.filter((item) => {
        if (filter === "unread") return !item.isRead;
        if (filter === "read") return item.isRead;
        return true;
    });

    return (
        <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl space-y-6">

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-600">
                            <Bell size={26} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                My Notifications
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                Updates about your Shopora orders.
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={fetchNotifications}
                        disabled={loading}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-100 disabled:opacity-50"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <p className="text-sm text-gray-500">Total notifications</p>
                        <p className="mt-2 text-3xl font-bold text-gray-900">
                            {notifications.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
                        <p className="text-sm text-indigo-700">Unread</p>
                        <p className="mt-2 text-3xl font-bold text-indigo-800">
                            {unreadCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
                        <p className="text-sm text-emerald-700">Read</p>
                        <p className="mt-2 text-3xl font-bold text-emerald-800">
                            {notifications.length - unreadCount}
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap gap-2">
                            {["all", "unread", "read"].map((value) => (
                                <button
                                    key={value}
                                    onClick={() => setFilter(value)}
                                    className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${filter === value
                                            ? "bg-gray-900 text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                        }`}
                                >
                                    {value}
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                onClick={markAllAsRead}
                                disabled={actionLoading || unreadCount === 0}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                            >
                                <CheckCheck size={16} />
                                Mark all read
                            </button>

                            <button
                                onClick={deleteAllNotifications}
                                disabled={actionLoading || notifications.length === 0}
                                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                            >
                                <Trash2 size={16} />
                                Clear all
                            </button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                            <LoaderCircle className="mb-3 animate-spin" size={30} />
                            <p className="text-sm">Loading notifications...</p>
                        </div>
                    ) : filteredNotifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
                            <div className="rounded-full bg-gray-100 p-5 text-gray-400">
                                <Bell size={32} />
                            </div>
                            <h3 className="mt-4 font-semibold text-gray-800">
                                You're all caught up!
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Your order updates will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filteredNotifications.map((item) => {
                                const Icon = getNotificationIcon(item.type);

                                return (
                                    <div
                                        key={item._id}
                                        className={`flex gap-3 p-4 transition hover:bg-gray-50 sm:gap-4 sm:p-5 ${!item.isRead ? "bg-indigo-50/40" : ""
                                            }`}
                                    >
                                        <div className="h-fit rounded-xl bg-indigo-100 p-3 text-indigo-700">
                                            <Icon size={21} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-gray-900">
                                                    {item.title}
                                                </h3>

                                                {!item.isRead && (
                                                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                                                        New
                                                    </span>
                                                )}
                                            </div>

                                            <p className="mt-1 text-sm leading-6 text-gray-600">
                                                {item.message}
                                            </p>

                                            <p className="mt-2 text-xs text-gray-400">
                                                {formatDate(item.createdAt)}
                                            </p>

                                            <div className="mt-3 flex flex-wrap items-center gap-3">
                                                {item.link && (
                                                    <button
                                                        onClick={() => openNotification(item)}
                                                        className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                                                    >
                                                        View order <ExternalLink size={14} />
                                                    </button>
                                                )}

                                                {!item.isRead && (
                                                    <button
                                                        onClick={() => markAsRead(item._id)}
                                                        className="text-sm font-medium text-gray-500 hover:text-indigo-600"
                                                    >
                                                        Mark as read
                                                    </button>
                                                )}

                                                <button
                                                    onClick={() => deleteNotification(item._id)}
                                                    className="inline-flex items-center gap-1 text-sm font-medium text-red-500 hover:text-red-700"
                                                >
                                                    <Trash2 size={14} /> Delete
                                                </button>
                                            </div>
                                        </div>

                                        {!item.isRead && (
                                            <Circle
                                                size={9}
                                                className="mt-2 shrink-0 fill-indigo-600 text-indigo-600"
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Notifications;
