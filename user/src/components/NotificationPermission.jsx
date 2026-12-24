
import { useEffect, useState } from "react";

import {
    Bell,
    BellOff,
    Loader2,
    CheckCircle,
    AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
    enablePushNotifications,
    disablePushNotifications,
    getPushNotificationStatus,
    listenForegroundNotifications,
} from "../services/pushNotification.js";

const NotificationPermission = () => {
    const [loading, setLoading] = useState(false);

    const [statusLoading, setStatusLoading] = useState(true);

    const [enabled, setEnabled] = useState(false);

    const [permission, setPermission] = useState(
        typeof Notification !== "undefined"
            ? Notification.permission
            : "unsupported"
    );

    // ==========================================
    // FOREGROUND NOTIFICATION LISTENER
    // ==========================================

    useEffect(() => {
        let unsubscribe;

        const setupListener = async () => {
            try {
                unsubscribe = await listenForegroundNotifications(
                    (payload) => {
                        const title =
                            payload.notification?.title || "Shopora";

                        const body =
                            payload.notification?.body ||
                            "You have a new notification.";

                        toast.success(`${title}: ${body}`, {
                            duration: 5000,
                        });
                    }
                );
            } catch (error) {
                console.error(
                    "Foreground notification listener error:",
                    error
                );
            }
        };

        setupListener();

        return () => {
            unsubscribe?.();
        };
    }, []);

    // ==========================================
    // RESTORE NOTIFICATION STATUS AFTER PAGE LOAD
    // ==========================================

    useEffect(() => {
        let isMounted = true;

        const checkStatus = async () => {
            setStatusLoading(true);

            if (typeof Notification === "undefined") {
                if (isMounted) {
                    setPermission("unsupported");
                    setEnabled(false);
                    setStatusLoading(false);
                }
                return;
            }

            const currentPermission = Notification.permission;

            if (isMounted) {
                setPermission(currentPermission);
            }

            if (currentPermission !== "granted") {
                if (isMounted) {
                    setEnabled(false);
                    setStatusLoading(false);
                }
                return;
            }

            try {
                const isEnabled = await getPushNotificationStatus();

                if (isMounted) {
                    setEnabled(isEnabled);
                }
            } catch (error) {
                console.error(
                    "Push notification status check error:",
                    error
                );

                if (isMounted) {
                    setEnabled(false);
                    toast.error("Unable to check notification status.");
                }
            } finally {
                if (isMounted) {
                    setStatusLoading(false);
                }
            }
        };

        checkStatus();

        window.addEventListener("focus", checkStatus);

        return () => {
            isMounted = false;
            window.removeEventListener("focus", checkStatus);
        };
    }, []);

    // ==========================================
    // ENABLE NOTIFICATIONS
    // ==========================================

    const handleEnable = async () => {
        try {
            setLoading(true);

            const result = await enablePushNotifications();

            if (!result.success) {
                toast.error(
                    result.message || "Unable to enable notifications."
                );

                return;
            }

            setEnabled(true);
            setPermission("granted");

            toast.success(
                result.message || "Notifications enabled successfully!"
            );
        } catch (error) {
            console.error("Enable notification error:", error);

            toast.error("Unable to enable notifications.");
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // DISABLE NOTIFICATIONS
    // ==========================================

    const handleDisable = async () => {
        try {
            setLoading(true);

            const result = await disablePushNotifications();

            if (!result.success) {
                toast.error(
                    result.message || "Unable to disable notifications."
                );

                return;
            }

            setEnabled(false);

            toast.success(
                result.message || "Notifications disabled successfully."
            );
        } catch (error) {
            console.error("Disable notification error:", error);

            toast.error("Unable to disable notifications.");
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // NOTIFICATION PERMISSION STATUS
    // ==========================================

    const isUnsupported = permission === "unsupported";

    const isBlocked = permission === "denied";

    return (
        <div className="w-full rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

            {/* HEADER */}

            <div className="flex items-center gap-3">

                <div className="rounded-full bg-orange-100 p-3">

                    {enabled ? (
                        <Bell className="h-6 w-6 text-orange-600" />
                    ) : (
                        <BellOff className="h-6 w-6 text-gray-600" />
                    )}

                </div>

                <div className="flex-1">

                    <h3 className="font-semibold text-gray-900">
                        Push Notifications
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                        Receive Shopora order updates, wallet credits,
                        reward points and exclusive offers.
                    </p>

                </div>

            </div>

            {/* NOTIFICATION STATUS */}

            <div className="mt-5 rounded-xl bg-gray-50 p-4">

                <div className="flex items-center justify-between gap-3">

                    <span className="text-sm font-medium text-gray-700">
                        Notification Status
                    </span>

                    {enabled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                            <CheckCircle size={14} />
                            Enabled
                        </span>
                    ) : statusLoading ? (
                        <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-600">
                            Checking...
                        </span>
                    ) : isBlocked ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-600">
                            <AlertCircle size={14} />
                            Blocked
                        </span>
                    ) : isUnsupported ? (
                        <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-semibold text-gray-600">
                            Unsupported
                        </span>
                    ) : (
                        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
                            Not Enabled
                        </span>
                    )}

                </div>

            </div>

            {/* ENABLE / DISABLE BUTTON */}

            <div className="mt-5">

                {enabled ? (

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                        <div className="flex items-center gap-2 text-sm text-green-600">

                            <CheckCircle size={18} />

                            Notifications are enabled.

                        </div>

                        <button
                            type="button"
                            onClick={handleDisable}
                            disabled={loading || statusLoading}
                            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            {loading ? (
                                <Loader2
                                    className="animate-spin"
                                    size={18}
                                />
                            ) : (
                                <BellOff size={18} />
                            )}

                            Disable Notifications

                        </button>

                    </div>

                ) : (

                    <button
                        type="button"
                        onClick={handleEnable}
                        disabled={loading || statusLoading || isBlocked || isUnsupported}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#171717] px-5 py-3 font-semibold text-white transition hover:bg-[#9A7048] disabled:cursor-not-allowed disabled:opacity-50"
                    >

                        {loading ? (
                            <Loader2
                                className="animate-spin"
                                size={19}
                            />
                        ) : (
                            <Bell size={19} />
                        )}

                        {loading
                            ? "Please wait..."
                            : statusLoading
                                ? "Checking status..."
                                : "Enable Notifications"}

                    </button>

                )}

            </div>

            {/* BLOCKED MESSAGE */}

            {isBlocked && (
                <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">

                    <p className="text-sm font-semibold text-red-700">
                        Notifications are blocked.
                    </p>

                    <p className="mt-1 text-xs leading-5 text-red-600">
                        Open your browser site settings, allow notifications
                        for Shopora, and refresh this page.
                    </p>

                </div>
            )}

            {/* UNSUPPORTED MESSAGE */}

            {isUnsupported && (
                <p className="mt-4 text-xs text-gray-500">
                    Your browser does not support push notifications.
                </p>
            )}

            {/* FOOTER */}

            <p className="mt-5 border-t border-gray-100 pt-4 text-xs leading-5 text-gray-400">
                You can change your notification preferences anytime.
                Shopora will use notifications to keep you informed
                about important shopping updates.
            </p>

        </div>
    );
};

export default NotificationPermission;
