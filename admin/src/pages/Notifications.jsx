
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
    Bell,
    ShoppingBag,
    Package,
    AlertTriangle,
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
    if (type === "NEW_ORDER") return ShoppingBag;
    if (type === "LOW_STOCK" || type === "OUT_OF_STOCK") return AlertTriangle;
    return Package;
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

            const response = await API.get("/admin/notifications", {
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
            await API.patch(`/admin/notifications/${id}/read`);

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
            await API.patch("/admin/notifications/read-all");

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
            await API.delete(`/admin/notifications/${id}`);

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
            await API.delete("/admin/notifications/all");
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
        <div className="notifications-page">
            <style>{`
                .notifications-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    font-family: Inter, system-ui, sans-serif;
                }
                .notifications-page *, .notifications-page *::before, .notifications-page *::after { box-sizing: border-box; }
                .notifications-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 26px; }
                .notifications-breadcrumb { margin-bottom: 10px; color: #94a3b8; font-size: 13px; }
                .notifications-breadcrumb span { margin: 0 8px; color: #c4b5fd; }
                .notifications-header h1 { margin: 0; color: #172033; font-size: 28px; font-weight: 800; }
                .notifications-header p { margin: 8px 0 0; color: #8993a7; font-size: 14px; }
                .notifications-refresh { display: inline-flex; min-height: 43px; align-items: center; justify-content: center; gap: 9px; padding: 0 17px; border: 1px solid #edf0f6; border-radius: 10px; background: white; color: #7139d6; font-size: 13px; font-weight: 700; cursor: pointer; }
                .notifications-refresh:hover { border-color: #c4b5fd; background: #f5f0ff; }
                .notifications-refresh:disabled { cursor: not-allowed; opacity: .6; }
                .notifications-stats { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 17px; margin-bottom: 25px; }
                .notifications-stat { display: flex; min-width: 0; align-items: flex-start; gap: 13px; padding: 19px 16px; border: 1px solid #edf0f6; border-radius: 15px; background: white; box-shadow: 0 4px 15px rgba(35,27,70,.035); }
                .notifications-stat-icon { display: grid; width: 43px; height: 43px; flex: 0 0 43px; place-items: center; border-radius: 12px; }
                .notifications-stat-icon.purple { background: #f0eaff; color: #7139d6; }
                .notifications-stat-icon.amber { background: #fff5d9; color: #c77608; }
                .notifications-stat-icon.green { background: #e6f9ef; color: #15945c; }
                .notifications-stat-copy p { margin: 1px 0 7px; color: #8490a5; font-size: 12px; font-weight: 600; }
                .notifications-stat-copy h2 { margin: 0 0 6px; color: #202a40; font-size: 20px; font-weight: 800; }
                .notifications-stat-copy span { color: #a0a9b8; font-size: 10px; }
                .notifications-error { margin-bottom: 18px; padding: 13px 15px; border: 1px solid #fecaca; border-radius: 10px; background: #fff7f7; color: #b42318; font-size: 12px; }
                .notifications-container { overflow: hidden; border: 1px solid #edf0f6; border-radius: 16px; background: white; box-shadow: 0 5px 20px rgba(35,27,70,.035); }
                .notifications-container-header { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 23px 24px; border-bottom: 1px solid #f0f1f6; }
                .notifications-container-header h2 { margin: 0; color: #202a40; font-size: 18px; font-weight: 800; }
                .notifications-container-header p { margin: 6px 0 0; color: #9aa3b3; font-size: 12px; }
                .notifications-count { padding: 8px 13px; border-radius: 8px; background: #f1ecff; color: #6d35c9; font-size: 12px; font-weight: 800; white-space: nowrap; }
                .notifications-layout { display: grid; grid-template-columns: minmax(0,1fr) 270px; }
                .notifications-main { min-width: 0; padding: 0 24px 24px; }
                .notifications-nav { display: flex; flex-wrap: wrap; gap: 7px; padding: 16px 0; border-bottom: 1px solid #f0f1f6; }
                .notifications-tab { display: inline-flex; min-height: 36px; align-items: center; gap: 7px; padding: 0 12px; border: 1px solid #e8eaf1; border-radius: 8px; background: white; color: #64748b; font-size: 12px; font-weight: 700; cursor: pointer; text-transform: capitalize; }
                .notifications-tab:hover { border-color: #d7c8fa; background: #f7f3ff; color: #6d35c9; }
                .notifications-tab[aria-pressed="true"] { border-color: #d7c8fa; background: #f7f3ff; color: #6d35c9; }
                .notifications-section { padding-top: 23px; }
                .notifications-section-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
                .notifications-section-icon { display: grid; width: 38px; height: 38px; flex: 0 0 38px; place-items: center; border-radius: 10px; background: #f0eaff; color: #7139d6; }
                .notifications-section-heading h3 { margin: 0; color: #202a40; font-size: 16px; font-weight: 800; }
                .notifications-section-heading p { margin: 5px 0 0; color: #8993a7; font-size: 12px; }
                .notifications-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
                .notifications-action { display: inline-flex; min-height: 36px; align-items: center; gap: 7px; padding: 0 11px; border: 1px solid #e2e6ef; border-radius: 8px; background: white; color: #64748b; font-size: 11px; font-weight: 700; cursor: pointer; }
                .notifications-action:hover { background: #f8fafc; }
                .notifications-action.clear { border-color: #f4c7ce; color: #c24152; }
                .notifications-action.clear:hover { background: #fff5f6; }
                .notifications-action:disabled { cursor: not-allowed; opacity: .45; }
                .notifications-list { overflow: hidden; border: 1px solid #edf0f6; border-radius: 12px; }
                .notification-item { display: flex; align-items: flex-start; gap: 13px; padding: 16px; border-bottom: 1px solid #f0f1f6; background: white; transition: background .15s; }
                .notification-item:last-child { border-bottom: 0; }
                .notification-item:hover { background: #fcfbff; }
                .notification-item.unread { background: #faf8ff; }
                .notification-item-icon { display: grid; width: 40px; height: 40px; flex: 0 0 40px; place-items: center; border-radius: 11px; background: #f0eaff; color: #7139d6; }
                .notification-item-icon.warning { background: #fff5d9; color: #c77608; }
                .notification-item-body { min-width: 0; flex: 1; }
                .notification-item-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: #263248; font-size: 13px; font-weight: 750; }
                .notification-new { padding: 3px 8px; border-radius: 999px; background: #f1ecff; color: #6d35c9; font-size: 10px; font-weight: 700; }
                .notification-message { margin: 5px 0 0; color: #64748b; font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
                .notification-date { margin: 6px 0 0; color: #9aa3b3; font-size: 10px; }
                .notification-item-actions { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; }
                .notification-item-actions button { display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; background: none; color: #64748b; font-size: 11px; font-weight: 650; cursor: pointer; }
                .notification-item-actions button:hover { color: #7139d6; }
                .notification-item-actions button.details { color: #7139d6; }
                .notification-item-actions button.delete { color: #c24152; }
                .notification-unread-dot { flex: 0 0 9px; margin-top: 7px; fill: #7139d6; color: #7139d6; }
                .notifications-empty { display: flex; min-height: 230px; flex-direction: column; align-items: center; justify-content: center; padding: 28px; color: #8993a7; text-align: center; }
                .notifications-empty-icon { display: grid; width: 58px; height: 58px; place-items: center; border-radius: 16px; background: #f0eaff; color: #7139d6; }
                .notifications-empty h4 { margin: 14px 0 0; color: #202a40; font-size: 14px; font-weight: 750; }
                .notifications-empty p { margin: 6px 0 0; font-size: 11px; }
                .notifications-aside { padding: 24px 20px; border-left: 1px solid #f0f1f6; background: #fcfcfe; }
                .notifications-aside-section { padding: 0 0 20px; margin-bottom: 20px; border-bottom: 1px solid #eceef4; }
                .notifications-aside-section:last-child { padding-bottom: 0; margin-bottom: 0; border-bottom: 0; }
                .notifications-aside-section h3 { margin: 0 0 14px; color: #202a40; font-size: 14px; font-weight: 800; }
                .notifications-summary-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f0f1f6; font-size: 12px; }
                .notifications-summary-row:last-child { border-bottom: 0; }
                .notifications-summary-row span { color: #8993a7; }
                .notifications-summary-row strong { color: #334155; text-align: right; }
                .notifications-aside-copy { margin: 10px 0 0; color: #8993a7; font-size: 11px; line-height: 1.6; }
                @media (max-width: 900px) {
                    .notifications-layout { grid-template-columns: 1fr; }
                    .notifications-aside { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 20px; border-top: 1px solid #f0f1f6; border-left: 0; }
                    .notifications-aside-section { margin: 0; }
                }
                @media (max-width: 800px) {
                    .notifications-page { padding: 18px 13px; }
                    .notifications-header h1 { font-size: 22px; }
                    .notifications-stat { gap: 9px; padding: 13px 10px; }
                    .notifications-stat-icon { width: 35px; height: 35px; flex-basis: 35px; }
                    .notifications-stat-copy h2 { font-size: 17px; }
                    .notifications-container-header { padding: 17px; }
                    .notifications-main { padding: 0 17px 18px; }
                    .notifications-aside { padding: 18px 17px; }
                }
                @media (max-width: 560px) {
                    .notifications-page { padding: 18px 13px; }
                    .notifications-header { align-items: flex-start; flex-direction: column; }
                    .notifications-header h1 { font-size: 20px; }
                    .notifications-refresh { width: 100%; }
                    .notifications-stats { grid-template-columns: 1fr; }
                    .notifications-container-header { align-items: flex-start; }
                    .notifications-count { font-size: 11px; }
                    .notifications-aside { grid-template-columns: 1fr; }
                    .notification-item { padding: 13px; }
                }
            `}</style>

            <header className="notifications-header">
                <div>
                    <div className="notifications-breadcrumb">Dashboard <span>/</span> Notifications</div>
                    <h1>Notifications</h1>
                    <p>Stay updated with your Shopora store activity.</p>
                </div>
                <button
                    onClick={fetchNotifications}
                    disabled={loading}
                    className="notifications-refresh"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </header>

            <section className="notifications-stats">
                <div className="notifications-stat">
                    <div className="notifications-stat-icon purple"><Bell size={20} /></div>
                    <div className="notifications-stat-copy"><p>Total notifications</p><h2>{notifications.length}</h2><span>Recent store updates</span></div>
                </div>
                <div className="notifications-stat">
                    <div className="notifications-stat-icon amber"><Bell size={20} /></div>
                    <div className="notifications-stat-copy"><p>Unread notifications</p><h2>{unreadCount}</h2><span>Awaiting your attention</span></div>
                </div>
                <div className="notifications-stat">
                    <div className="notifications-stat-icon green"><CheckCheck size={20} /></div>
                    <div className="notifications-stat-copy"><p>Read notifications</p><h2>{notifications.length - unreadCount}</h2><span>Already reviewed</span></div>
                </div>
            </section>

            {error && <div className="notifications-error" role="alert">{error}</div>}

            <section className="notifications-container">
                <div className="notifications-container-header">
                    <div>
                        <h2>Notification Center</h2>
                        <p>Review and manage recent activity from your store.</p>
                    </div>
                    <span className="notifications-count">{filteredNotifications.length} shown</span>
                </div>

                <div className="notifications-layout">
                    <main className="notifications-main">
                        <nav className="notifications-nav" aria-label="Notification filters">
                            {["all", "unread", "read"].map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={filter === value}
                                    onClick={() => setFilter(value)}
                                    className="notifications-tab"
                                >
                                    {value}
                                </button>
                            ))}
                        </nav>

                        <section className="notifications-section">
                            <div className="notifications-section-heading">
                                <span className="notifications-section-icon"><Bell size={18} /></span>
                                <div>
                                    <h3>Store Activity</h3>
                                    <p>{filteredNotifications.length} notification{filteredNotifications.length === 1 ? "" : "s"} in this view</p>
                                </div>
                            </div>

                            <div className="notifications-actions">
                                <button
                                    onClick={markAllAsRead}
                                    disabled={actionLoading || unreadCount === 0}
                                    className="notifications-action"
                                >
                                    <CheckCheck size={15} /> Mark all read
                                </button>
                                <button
                                    onClick={deleteAllNotifications}
                                    disabled={actionLoading || notifications.length === 0}
                                    className="notifications-action clear"
                                >
                                    <Trash2 size={15} /> Clear all
                                </button>
                            </div>

                            {loading ? (
                                <div className="notifications-empty">
                                    <LoaderCircle className="animate-spin" size={30} />
                                    <h4>Loading notifications...</h4>
                                </div>
                            ) : filteredNotifications.length === 0 ? (
                                <div className="notifications-empty">
                                    <div className="notifications-empty-icon"><Bell size={27} /></div>
                                    <h4>No notifications found</h4>
                                    <p>New store updates will appear here.</p>
                                </div>
                            ) : (
                                <div className="notifications-list">
                                    {filteredNotifications.map((item) => {
                                        const Icon = getNotificationIcon(item.type);
                                        const isStockAlert = item.type === "LOW_STOCK" || item.type === "OUT_OF_STOCK";

                                        return (
                                            <article
                                                key={item._id}
                                                className={`notification-item ${!item.isRead ? "unread" : ""}`}
                                            >
                                                <div className={`notification-item-icon ${isStockAlert ? "warning" : ""}`}>
                                                    <Icon size={20} />
                                                </div>
                                                <div className="notification-item-body">
                                                    <div className="notification-item-title">
                                                        {item.title}
                                                        {!item.isRead && <span className="notification-new">New</span>}
                                                    </div>
                                                    <p className="notification-message">{item.message}</p>
                                                    <p className="notification-date">{formatDate(item.createdAt)}</p>
                                                    <div className="notification-item-actions">
                                                        {item.link && (
                                                            <button
                                                                className="details"
                                                                onClick={() => openNotification(item)}
                                                            >
                                                                View details <ExternalLink size={13} />
                                                            </button>
                                                        )}
                                                        {!item.isRead && (
                                                            <button onClick={() => markAsRead(item._id)}>
                                                                Mark as read
                                                            </button>
                                                        )}
                                                        <button
                                                            className="delete"
                                                            onClick={() => deleteNotification(item._id)}
                                                        >
                                                            <Trash2 size={13} /> Delete
                                                        </button>
                                                    </div>
                                                </div>
                                                {!item.isRead && <Circle size={9} className="notification-unread-dot" />}
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </main>

                    <aside className="notifications-aside">
                        <section className="notifications-aside-section">
                            <h3>Notification Summary</h3>
                            <div className="notifications-summary-row"><span>Total notifications</span><strong>{notifications.length}</strong></div>
                            <div className="notifications-summary-row"><span>Unread</span><strong>{unreadCount}</strong></div>
                            <div className="notifications-summary-row"><span>Read</span><strong>{notifications.length - unreadCount}</strong></div>
                        </section>
                        <section className="notifications-aside-section">
                            <h3>Stay Updated</h3>
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                                <CheckCheck size={15} /> Automatic updates enabled
                            </div>
                            <p className="notifications-aside-copy">
                                Notifications refresh automatically every 30 seconds. Mark items as read to keep track of updates you have reviewed.
                            </p>
                        </section>
                    </aside>
                </div>
            </section>
        </div>
    );
};

export default Notifications;
