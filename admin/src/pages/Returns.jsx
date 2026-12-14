
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Search,
    RefreshCw,
    RotateCcw,
    Clock,
    CheckCircle,
    XCircle,
    Package,
    Truck,
    IndianRupee,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    UserRound,
    Mail,
    Hash,
    Filter,
    Loader2,
    AlertCircle,
    ClipboardCheck,
    Wallet,
} from "lucide-react";

import toast from "react-hot-toast";
import API from "../services/api";

const PAGE_SIZE = 10;

const RETURN_STATUSES = [
    "Requested",
    "Approved",
    "Rejected",
    "Pickup Scheduled",
    "Received",
    "Inspected",
    "Completed",
];

const REFUND_STATUSES = [
    "Not Applicable",
    "Pending",
    "Processing",
    "Refunded",
    "Failed",
];

const formatCurrency = (amount = 0) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const getReturnColor = (status) => {
    const colors = {
        Requested: "requested",
        Approved: "approved",
        Rejected: "rejected",
        "Pickup Scheduled": "pickup-scheduled",
        Received: "received",
        Inspected: "inspected",
        Completed: "completed",
    };

    return colors[status] || "unknown";
};

const getRefundColor = (status) => {
    const colors = {
        "Not Applicable": "not-applicable",
        Pending: "pending",
        Processing: "processing",
        Refunded: "refunded",
        Failed: "failed",
    };

    return colors[status] || "unknown";
};

const StatusBadge = ({ status, refund = false }) => (
    <span className={`returns-status-badge ${refund ? "refund" : "return"} ${refund ? getRefundColor(status) : getReturnColor(status)}`}>
        {status || "Unknown"}
    </span>
);

const StatCard = ({ title, value, icon: Icon, color, description }) => (
    <div className="returns-stat-card">
        <div className="returns-stat-icon" data-color={color}>
            <Icon size={22} />
        </div>
        <div className="returns-stat-content">
            <p>{title}</p>
            <h2>
                {value}
            </h2>
            {description && <span>{description}</span>}
        </div>
    </div>
);

const EmptyState = () => (
    <div className="returns-empty">
        <div className="returns-empty-icon">
            <RotateCcw size={30} />
        </div>
        <h3>No return requests found</h3>
        <p>Return requests from your customers will appear here.</p>
    </div>
);

const Returns = () => {
    const [returns, setReturns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [search, setSearch] = useState("");
    const [returnFilter, setReturnFilter] = useState("All");
    const [refundFilter, setRefundFilter] = useState("All");

    const [currentPage, setCurrentPage] = useState(1);
    const [selectedReturn, setSelectedReturn] = useState(null);

    const [actionLoading, setActionLoading] = useState(false);
    const [adminNote, setAdminNote] = useState("");

    // ==========================================
    // FETCH ALL RETURN REQUESTS
    // ==========================================

    const fetchReturns = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }

            // Backend limits each page to 100 orders.
            // Fetch every page so dashboard statistics are
            // calculated from all returned records.
            const firstResponse = await API.get("/returns/admin/all", {
                params: {
                    page: 1,
                    limit: 100,
                },
            });

            const firstData = firstResponse.data;

            if (!firstData?.success) {
                throw new Error(
                    firstData?.message || "Unable to load return requests."
                );
            }

            const allReturns = [...(firstData.returns || [])];
            const totalPages = firstData.pagination?.totalPages || 1;

            if (totalPages > 1) {
                const remainingPages = Array.from(
                    { length: totalPages - 1 },
                    (_, index) => index + 2
                );

                const pageResponses = await Promise.all(
                    remainingPages.map((page) =>
                        API.get("/returns/admin/all", {
                            params: {
                                page,
                                limit: 100,
                            },
                        })
                    )
                );

                pageResponses.forEach((response) => {
                    if (response.data?.success) {
                        allReturns.push(...(response.data.returns || []));
                    }
                });
            }

            setReturns(allReturns);
        } catch (error) {
            console.error("Fetch Returns Error:", error);

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Failed to load return requests."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchReturns();
    }, [fetchReturns]);

    // ==========================================
    // FILTER RETURNS
    // ==========================================

    const filteredReturns = useMemo(() => {
        const searchText = search.trim().toLowerCase();

        return returns.filter((item) => {
            const matchesSearch =
                !searchText ||
                [
                    item.returnNumber,
                    item.orderNumber,
                    item.productName,
                    item.customer?.name,
                    item.customer?.email,
                ].some((value) =>
                    String(value || "").toLowerCase().includes(searchText)
                );

            const matchesReturnStatus =
                returnFilter === "All" ||
                item.returnStatus === returnFilter;

            const matchesRefundStatus =
                refundFilter === "All" ||
                item.refundStatus === refundFilter;

            return (
                matchesSearch &&
                matchesReturnStatus &&
                matchesRefundStatus
            );
        });
    }, [returns, search, returnFilter, refundFilter]);

    // ==========================================
    // DASHBOARD STATISTICS
    // ==========================================

    const stats = useMemo(() => {
        return {
            total: returns.length,

            pending: returns.filter(
                (item) => item.returnStatus === "Requested"
            ).length,

            approved: returns.filter(
                (item) => item.returnStatus === "Approved"
            ).length,

            rejected: returns.filter(
                (item) => item.returnStatus === "Rejected"
            ).length,

            refunded: returns.filter(
                (item) => item.refundStatus === "Refunded"
            ).length,

            refundAmount: returns
                .filter((item) => item.refundStatus === "Refunded")
                .reduce(
                    (total, item) => total + Number(item.refundAmount || 0),
                    0
                ),

            processingRefunds: returns.filter(
                (item) => item.refundStatus === "Processing"
            ).length,
        };
    }, [returns]);

    // ==========================================
    // PAGINATION
    // ==========================================

    const totalPages = Math.max(
        1,
        Math.ceil(filteredReturns.length / PAGE_SIZE)
    );

    const safePage = Math.min(currentPage, totalPages);

    const paginatedReturns = useMemo(() => {
        const startIndex = (safePage - 1) * PAGE_SIZE;

        return filteredReturns.slice(
            startIndex,
            startIndex + PAGE_SIZE
        );
    }, [filteredReturns, safePage]);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, returnFilter, refundFilter]);

    // ==========================================
    // COMMON API ACTION
    // ==========================================

    const performAction = async (url, body, successMessage) => {
        try {
            setActionLoading(true);

            const response = await API.patch(url, body);

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Action could not be completed."
                );
            }

            toast.success(response.data.message || successMessage);

            setSelectedReturn(null);
            setAdminNote("");

            await fetchReturns(false);
        } catch (error) {
            console.error("Return Action Error:", error);

            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Something went wrong."
            );
        } finally {
            setActionLoading(false);
        }
    };

    // ==========================================
    // APPROVE / REJECT
    // ==========================================

    const handleReview = async (action) => {
        if (!selectedReturn) return;

        if (
            action === "reject" &&
            !window.confirm("Are you sure you want to reject this return?")
        ) {
            return;
        }

        const { orderId, _id: returnId } = selectedReturn;

        await performAction(
            `/returns/admin/${orderId}/${returnId}`,
            {
                action,
                adminNote,
            },
            `Return ${action}d successfully.`
        );
    };

    // ==========================================
    // UPDATE RETURN STATUS
    // ==========================================

    const handleReturnStatus = async (returnStatus) => {
        if (!selectedReturn) return;

        const { orderId, _id: returnId } = selectedReturn;

        await performAction(
            `/returns/admin/${orderId}/${returnId}/status`,
            {
                returnStatus,
                adminNote,
            },
            "Return status updated successfully."
        );
    };

    // ==========================================
    // UPDATE REFUND STATUS
    // ==========================================

    const handleRefundStatus = async (refundStatus) => {
        if (!selectedReturn) return;

        if (
            refundStatus === "Refunded" &&
            !window.confirm(
                "Have you actually transferred the refund to the customer?"
            )
        ) {
            return;
        }

        const { orderId, _id: returnId } = selectedReturn;

        await performAction(
            `/returns/admin/${orderId}/${returnId}/refund`,
            {
                refundStatus,
                adminNote,
            },
            "Refund status updated successfully."
        );
    };

    // ==========================================
    // NEXT RETURN STATUS
    // ==========================================

    const getNextReturnStatus = (status) => {
        const nextStatuses = {
            Approved: "Pickup Scheduled",
            "Pickup Scheduled": "Received",
            Received: "Inspected",
            Inspected: "Completed",
        };

        return nextStatuses[status] || null;
    };

    // ==========================================
    // OPEN DETAILS
    // ==========================================

    const openDetails = (item) => {
        setSelectedReturn(item);
        setAdminNote(item.adminNote || "");
    };

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <div className="returns-page">
            <style>{`
                .returns-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    font-family: Inter, system-ui, sans-serif;
                }

                .returns-page *,
                .returns-page *::before,
                .returns-page *::after {
                    box-sizing: border-box;
                }

                .returns-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    margin-bottom: 26px;
                }

                .returns-breadcrumb {
                    margin-bottom: 10px;
                    color: #94a3b8;
                    font-size: 13px;
                }

                .returns-breadcrumb span {
                    margin: 0 8px;
                    color: #c4b5fd;
                }

                .returns-header h1 {
                    margin: 0;
                    color: #172033;
                    font-size: 28px;
                    font-weight: 800;
                }

                .returns-header p {
                    margin: 8px 0 0;
                    color: #8993a7;
                    font-size: 14px;
                }

                .returns-refresh {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 9px;
                    padding: 11px 17px;
                    border: 1px solid #e5e7eb;
                    border-radius: 10px;
                    background: #fff;
                    color: #5b35bd;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .returns-refresh:hover {
                    border-color: #c4b5fd;
                    background: #f5f0ff;
                }

                .returns-refresh:disabled {
                    cursor: not-allowed;
                    opacity: 0.6;
                }

                .returns-stats {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }

                .returns-stat-card {
                    display: flex;
                    align-items: flex-start;
                    gap: 13px;
                    min-width: 0;
                    min-height: 105px;
                    padding: 19px 16px;
                    border: 1px solid #edf0f6;
                    border-radius: 15px;
                    background: #fff;
                    box-shadow: 0 4px 15px rgba(35, 27, 70, 0.035);
                    transition: transform 0.2s, box-shadow 0.2s;
                }

                .returns-stat-card:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 9px 22px rgba(35, 27, 70, 0.07);
                }

                .returns-stat-icon {
                    display: grid;
                    width: 43px;
                    height: 43px;
                    flex-shrink: 0;
                    place-items: center;
                    border-radius: 12px;
                }

                .returns-stat-icon[data-color*="violet"] {
                    background: #f0eaff;
                    color: #7139d6;
                }

                .returns-stat-icon[data-color*="amber"] {
                    background: #fff3e5;
                    color: #ea8a22;
                }

                .returns-stat-icon[data-color*="blue"] {
                    background: #e9f3ff;
                    color: #3182ce;
                }

                .returns-stat-icon[data-color*="red"] {
                    background: #fff0f0;
                    color: #d34c4c;
                }

                .returns-stat-icon[data-color*="green"],
                .returns-stat-icon[data-color*="emerald"] {
                    background: #e6f9ef;
                    color: #15945c;
                }

                .returns-stat-icon[data-color*="indigo"] {
                    background: #eff0ff;
                    color: #5556c8;
                }

                .returns-stat-icon[data-color*="orange"] {
                    background: #fff3e5;
                    color: #ea8a22;
                }

                .returns-stat-content {
                    min-width: 0;
                }

                .returns-stat-content p {
                    margin: 1px 0 7px;
                    color: #8490a5;
                    font-size: 12px;
                    font-weight: 600;
                }

                .returns-stat-content h2 {
                    margin: 0 0 6px;
                    color: #202a40;
                    font-size: 22px;
                    font-weight: 800;
                    overflow-wrap: anywhere;
                }

                .returns-stat-content span {
                    color: #a0a9b8;
                    font-size: 10px;
                }

                .returns-container {
                    overflow: hidden;
                    border: 1px solid #edf0f6;
                    border-radius: 16px;
                    background: #fff;
                    box-shadow: 0 5px 20px rgba(35, 27, 70, 0.035);
                }

                .returns-section-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 23px 24px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .returns-section-header h2 {
                    margin: 0;
                    color: #202a40;
                    font-size: 18px;
                    font-weight: 800;
                }

                .returns-section-header p {
                    margin: 6px 0 0;
                    color: #9aa3b3;
                    font-size: 12px;
                }

                .returns-count {
                    padding: 8px 13px;
                    border-radius: 8px;
                    background: #f1ecff;
                    color: #6d35c9;
                    font-size: 12px;
                    font-weight: 800;
                    white-space: nowrap;
                }

                .returns-toolbar {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 11px;
                    padding: 17px 23px;
                    border-bottom: 1px solid #f0f1f6;
                }

                .returns-search {
                    display: flex;
                    align-items: center;
                    flex: 1;
                    min-width: 220px;
                    height: 42px;
                    gap: 9px;
                    padding: 0 12px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    color: #9ba4b5;
                }

                .returns-search:focus-within {
                    border-color: #9872eb;
                    box-shadow: 0 0 0 3px rgba(124, 80, 220, 0.09);
                }

                .returns-search input {
                    width: 100%;
                    min-width: 0;
                    border: 0;
                    outline: 0;
                    background: transparent;
                    color: #263247;
                    font-size: 12px;
                }

                .returns-search input::placeholder {
                    color: #aab1bf;
                }

                .returns-filter {
                    display: flex;
                    align-items: center;
                    height: 42px;
                    gap: 7px;
                    padding: 0 10px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    color: #8c72c8;
                }

                .returns-filter select {
                    max-width: 160px;
                    border: 0;
                    outline: 0;
                    background: transparent;
                    color: #566176;
                    font-size: 12px;
                    cursor: pointer;
                }

                .returns-reset {
                    display: inline-flex;
                    align-items: center;
                    height: 42px;
                    gap: 7px;
                    padding: 0 12px;
                    border: 1px solid #e8eaf1;
                    border-radius: 9px;
                    background: #fff;
                    color: #747e91;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .returns-reset:hover {
                    background: #f7f4ff;
                    color: #6939c2;
                }

                .returns-result-count {
                    padding: 10px 23px;
                    color: #8d98aa;
                    font-size: 11px;
                }

                .returns-table-wrapper {
                    width: 100%;
                    overflow-x: auto;
                }

                .returns-table {
                    width: 100%;
                    min-width: 1050px;
                    border-collapse: collapse;
                    text-align: left;
                }

                .returns-table thead {
                    background: #fafaff;
                }

                .returns-table th {
                    padding: 15px 17px;
                    color: #8f99ac;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 0.7px;
                    white-space: nowrap;
                }

                .returns-table td {
                    padding: 16px 17px;
                    border-top: 1px solid #f1f2f7;
                    color: #4b566a;
                    font-size: 12px;
                    vertical-align: middle;
                }

                .returns-table tbody tr:hover {
                    background: #fcfbff;
                }

                .returns-primary-text {
                    color: #273148;
                    font-size: 12px;
                    font-weight: 750;
                }

                .returns-secondary-text {
                    display: block;
                    margin-top: 5px;
                    color: #9ba4b3;
                    font-size: 11px;
                }

                .returns-product-name {
                    max-width: 190px;
                    overflow: hidden;
                    color: #273148;
                    font-size: 12px;
                    font-weight: 650;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .returns-reason {
                    display: block;
                    max-width: 190px;
                    margin-top: 5px;
                    overflow: hidden;
                    color: #9ba4b3;
                    font-size: 11px;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }

                .returns-status-badge {
                    display: inline-flex;
                    align-items: center;
                    width: fit-content;
                    padding: 6px 9px;
                    border-radius: 20px;
                    font-size: 10px;
                    font-weight: 750;
                    white-space: nowrap;
                }

                .returns-status-badge.requested,
                .returns-status-badge.pending {
                    background: #fff6e8;
                    color: #d68b20;
                }

                .returns-status-badge.approved,
                .returns-status-badge.processing {
                    background: #eaf3ff;
                    color: #3479c7;
                }

                .returns-status-badge.rejected,
                .returns-status-badge.failed {
                    background: #fff0f0;
                    color: #d34c4c;
                }

                .returns-status-badge.pickup-scheduled,
                .returns-status-badge.inspected {
                    background: #f1eaff;
                    color: #7c45c7;
                }

                .returns-status-badge.received {
                    background: #e9f3ff;
                    color: #3182ce;
                }

                .returns-status-badge.completed,
                .returns-status-badge.refunded {
                    background: #e8f8ef;
                    color: #168957;
                }

                .returns-status-badge.not-applicable,
                .returns-status-badge.unknown {
                    background: #f1f2f5;
                    color: #667085;
                }

                .returns-details-btn {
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

                .returns-details-btn:hover {
                    border-color: #6e3bc7;
                    background: #6e3bc7;
                    color: #fff;
                }

                .returns-loading,
                .returns-empty {
                    display: flex;
                    min-height: 280px;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 35px 20px;
                    color: #8d98aa;
                    text-align: center;
                }

                .returns-loading {
                    gap: 12px;
                    font-size: 13px;
                }

                .returns-empty-icon {
                    display: grid;
                    width: 65px;
                    height: 65px;
                    margin-bottom: 16px;
                    place-items: center;
                    border-radius: 50%;
                    background: #f1ecff;
                    color: #8155d5;
                }

                .returns-empty h3 {
                    margin: 0;
                    color: #273148;
                    font-size: 16px;
                    font-weight: 750;
                }

                .returns-empty p {
                    margin: 7px 0 0;
                    color: #8d98aa;
                    font-size: 12px;
                }

                .returns-pagination {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 12px;
                    padding: 15px 23px;
                    border-top: 1px solid #f0f1f6;
                    color: #8d98aa;
                    font-size: 12px;
                }

                .returns-pagination-controls {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .returns-pagination button,
                .returns-page-number {
                    display: inline-grid;
                    min-width: 34px;
                    height: 34px;
                    place-items: center;
                    border: 1px solid #e8eaf1;
                    border-radius: 8px;
                    background: #fff;
                    color: #667085;
                }

                .returns-pagination button {
                    cursor: pointer;
                }

                .returns-pagination button:hover:not(:disabled) {
                    background: #f7f4ff;
                    color: #6939c2;
                }

                .returns-pagination button:disabled {
                    cursor: not-allowed;
                    opacity: 0.4;
                }

                .returns-page-number {
                    border-color: #f1ecff;
                    background: #f1ecff;
                    color: #6d35c9;
                    font-weight: 750;
                }

                .returns-modal-overlay {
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

                .returns-modal {
                    display: flex;
                    width: 100%;
                    max-width: 920px;
                    max-height: 94vh;
                    flex-direction: column;
                    overflow: hidden;
                    border-radius: 20px;
                    background: #f6f7fc;
                    box-shadow: 0 30px 100px rgba(17, 12, 40, 0.3);
                    animation: returns-modal-open 0.25s ease;
                }

                @keyframes returns-modal-open {
                    from {
                        opacity: 0;
                        transform: translateY(15px) scale(0.99);
                    }

                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }

                .returns-modal-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 23px 28px;
                    background: linear-gradient(120deg, #6d35c5, #39328e);
                    color: #fff;
                }

                .returns-modal-eyebrow {
                    display: block;
                    margin-bottom: 6px;
                    color: #d9caff;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 1.4px;
                }

                .returns-modal-header h2 {
                    margin: 0;
                    font-size: 22px;
                    font-weight: 800;
                }

                .returns-modal-header p {
                    margin: 6px 0 0;
                    color: #ddd3ff;
                    font-size: 12px;
                }

                .returns-modal-close {
                    display: grid;
                    width: 40px;
                    height: 40px;
                    flex-shrink: 0;
                    place-items: center;
                    border: 1px solid rgba(255, 255, 255, 0.25);
                    border-radius: 11px;
                    background: rgba(255, 255, 255, 0.12);
                    color: #fff;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .returns-modal-close:hover {
                    background: rgba(255, 255, 255, 0.25);
                }

                .returns-modal-close:disabled {
                    cursor: not-allowed;
                    opacity: 0.5;
                }

                .returns-modal-content {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                    overflow-y: auto;
                    padding: 21px;
                }

                .returns-modal-info-grid {
                    display: grid;
                    grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
                    align-items: stretch;
                    gap: 16px;
                }

                .returns-modal-panel {
                    min-width: 0;
                    padding: 17px;
                    border: 1px solid #e9ecf3;
                    border-radius: 14px;
                    background: #fff;
                    box-shadow: 0 3px 12px rgba(35, 27, 70, 0.025);
                }

                .returns-modal-panel-heading {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 15px;
                }

                .returns-modal-panel-icon {
                    display: grid;
                    width: 36px;
                    height: 36px;
                    flex-shrink: 0;
                    place-items: center;
                    border-radius: 10px;
                    background: #f0eaff;
                    color: #7545ce;
                }

                .returns-modal-panel-icon.customer {
                    background: #fceafa;
                    color: #bc459e;
                }

                .returns-modal-panel-heading h3 {
                    margin: 0;
                    color: #273148;
                    font-size: 13px;
                    font-weight: 800;
                }

                .returns-modal-product {
                    display: flex;
                    align-items: center;
                    gap: 13px;
                }

                .returns-modal-product-image {
                    display: grid;
                    width: 64px;
                    height: 64px;
                    flex-shrink: 0;
                    place-items: center;
                    overflow: hidden;
                    border-radius: 11px;
                    background: #f1edfa;
                    color: #8052ca;
                }

                .returns-modal-product-image img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .returns-modal-product-info {
                    min-width: 0;
                }

                .returns-modal-product-info h4 {
                    margin: 0;
                    color: #303b52;
                    font-size: 13px;
                    font-weight: 750;
                }

                .returns-modal-product-info p {
                    margin: 5px 0 0;
                    color: #778297;
                    font-size: 11px;
                }

                .returns-modal-description {
                    margin-top: 15px;
                    padding-top: 13px;
                    border-top: 1px solid #f0f1f6;
                }

                .returns-modal-description p {
                    margin: 0;
                    color: #68758b;
                    font-size: 11px;
                    line-height: 1.55;
                    overflow-wrap: anywhere;
                }

                .returns-modal-description p + p {
                    margin-top: 5px;
                    color: #303b52;
                    font-size: 12px;
                }

                .returns-modal-description p:nth-of-type(3) {
                    margin-top: 12px;
                    color: #68758b;
                    font-size: 11px;
                }

                .returns-modal-description p:nth-of-type(4) {
                    color: #596579;
                    font-size: 12px;
                    white-space: pre-wrap;
                }

                .returns-modal-customer-list {
                    display: flex;
                    flex-direction: column;
                    gap: 11px;
                }

                .returns-modal-customer-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 9px;
                    color: #475268;
                    font-size: 11px;
                    line-height: 1.45;
                    overflow-wrap: anywhere;
                }

                .returns-modal-customer-row svg {
                    flex-shrink: 0;
                    color: #98a2b3;
                }

                .returns-modal-refund {
                    margin-top: 16px;
                    padding: 13px 15px;
                    border: 1px solid #eee8ff;
                    border-radius: 11px;
                    background: #f5f1ff;
                }

                .returns-modal-refund span {
                    color: #7545ce;
                    font-size: 10px;
                    font-weight: 700;
                }

                .returns-modal-refund strong {
                    display: block;
                    margin-top: 4px;
                    color: #5129a6;
                    font-size: 21px;
                    font-weight: 800;
                }

                .returns-modal-status {
                    padding: 17px;
                    border: 1px solid #e9ecf3;
                    border-radius: 14px;
                    background: #fff;
                }

                .returns-modal-status h3 {
                    margin: 0 0 13px;
                    color: #273148;
                    font-size: 13px;
                    font-weight: 800;
                }

                .returns-modal-status-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 24px;
                }

                .returns-modal-status-item {
                    display: flex;
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 6px;
                }

                .returns-modal-status-item > span:first-child {
                    color: #929bae;
                    font-size: 10px;
                    font-weight: 600;
                }

                .returns-modal-admin-note label {
                    display: block;
                    margin-bottom: 8px;
                    color: #344057;
                    font-size: 12px;
                    font-weight: 750;
                }

                .returns-modal-admin-note textarea {
                    display: block;
                    width: 100%;
                    min-height: 90px;
                    resize: vertical;
                    padding: 12px 14px;
                    border: 1px solid #e4e7ef;
                    border-radius: 11px;
                    outline: 0;
                    background: #fff;
                    color: #263247;
                    font: inherit;
                    font-size: 12px;
                }

                .returns-modal-admin-note textarea:focus {
                    border-color: #9872eb;
                    box-shadow: 0 0 0 3px rgba(124, 80, 220, 0.09);
                }

                .returns-modal-note-count {
                    margin-top: 5px;
                    color: #9ba4b5;
                    font-size: 10px;
                    text-align: right;
                }

                .returns-action-panel {
                    padding: 16px;
                    border: 1px solid;
                    border-radius: 13px;
                }

                .returns-action-panel.review {
                    border-color: #f3d9a6;
                    background: #fff9eb;
                }

                .returns-action-panel.progress {
                    border-color: #c9def8;
                    background: #f0f6ff;
                }

                .returns-action-panel.refund {
                    border-color: #c6ead5;
                    background: #effaf3;
                }

                .returns-action-panel.success {
                    border-color: #c6ead5;
                    background: #effaf3;
                    color: #168957;
                }

                .returns-action-panel.rejected {
                    border-color: #f4cccc;
                    background: #fff2f2;
                    color: #c23e3e;
                }

                .returns-action-heading {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    margin-bottom: 12px;
                }

                .returns-action-heading > svg {
                    flex-shrink: 0;
                    margin-top: 1px;
                }

                .returns-action-heading h3 {
                    margin: 0;
                    color: #273148;
                    font-size: 13px;
                    font-weight: 800;
                }

                .returns-action-heading p,
                .returns-action-description {
                    margin: 5px 0 0;
                    color: #778297;
                    font-size: 11px;
                    line-height: 1.5;
                }

                .returns-action-buttons {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }

                .returns-action-btn {
                    display: inline-flex;
                    min-height: 40px;
                    flex: 1 1 190px;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 10px 15px;
                    border: 0;
                    border-radius: 9px;
                    color: #fff;
                    font-size: 12px;
                    font-weight: 750;
                    cursor: pointer;
                    transition: filter 0.2s, opacity 0.2s;
                }

                .returns-action-btn:hover:not(:disabled) {
                    filter: brightness(0.94);
                }

                .returns-action-btn:disabled {
                    cursor: not-allowed;
                    opacity: 0.55;
                }

                .returns-action-btn.approve {
                    background: #168957;
                }

                .returns-action-btn.reject {
                    background: #d34c4c;
                }

                .returns-action-btn.primary {
                    flex: 0 1 auto;
                    background: #4b6fc5;
                }

                .returns-action-message {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    font-weight: 700;
                    line-height: 1.5;
                }

                .returns-action-message svg {
                    flex-shrink: 0;
                }

                .returns-modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    padding-top: 13px;
                    border-top: 1px solid #e8eaf1;
                }

                .returns-modal-footer button {
                    min-width: 90px;
                    padding: 9px 16px;
                    border: 1px solid #e0e3eb;
                    border-radius: 9px;
                    background: #fff;
                    color: #556176;
                    font-size: 12px;
                    font-weight: 700;
                    cursor: pointer;
                }

                .returns-modal-footer button:hover:not(:disabled) {
                    background: #f7f4ff;
                    color: #6939c2;
                }

                .returns-modal-footer button:disabled {
                    cursor: not-allowed;
                    opacity: 0.5;
                }

                @media (max-width: 1200px) {
                    .returns-stats {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                }

                @media (max-width: 800px) {
                    .returns-page {
                        padding: 18px 13px;
                    }

                    .returns-header h1 {
                        font-size: 22px;
                    }

                    .returns-stats {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        gap: 10px;
                    }

                    .returns-stat-card {
                        min-height: 95px;
                        gap: 9px;
                        padding: 13px 10px;
                    }

                    .returns-stat-icon {
                        width: 35px;
                        height: 35px;
                    }

                    .returns-stat-content h2 {
                        font-size: 18px;
                    }

                    .returns-toolbar {
                        padding: 14px;
                    }

                    .returns-search {
                        flex-basis: 100%;
                    }

                    .returns-filter {
                        flex: 1;
                        min-width: 0;
                    }

                    .returns-filter select {
                        width: 100%;
                        min-width: 0;
                    }
                }

                @media (max-width: 520px) {
                    .returns-header {
                        align-items: flex-start;
                    }

                    .returns-header h1 {
                        font-size: 20px;
                    }

                    .returns-refresh {
                        padding: 10px;
                        font-size: 0;
                    }

                    .returns-stat-content h2 {
                        font-size: 16px;
                    }

                    .returns-section-header {
                        padding: 17px;
                    }

                    .returns-toolbar {
                        gap: 8px;
                    }

                    .returns-filter {
                        padding: 0 7px;
                    }

                    .returns-filter select {
                        font-size: 10px;
                    }

                    .returns-pagination {
                        align-items: flex-start;
                        flex-direction: column;
                        padding: 15px;
                    }

                    .returns-modal-overlay {
                        padding: 10px;
                    }

                    .returns-modal {
                        max-height: 96vh;
                    }

                    .returns-modal-header {
                        padding: 18px;
                    }

                    .returns-modal-content {
                        gap: 12px;
                        padding: 13px;
                    }

                    .returns-modal-info-grid {
                        grid-template-columns: 1fr;
                    }

                    .returns-modal-panel,
                    .returns-modal-status {
                        padding: 14px;
                    }

                    .returns-action-buttons {
                        flex-direction: column;
                    }

                    .returns-action-btn,
                    .returns-action-btn.primary {
                        width: 100%;
                        flex-basis: auto;
                    }
                }
            `}</style>
            {/* PAGE HEADER */}
            <div className="returns-header">
                <div>
                    <div className="returns-breadcrumb">
                        Dashboard <span>/</span> Returns
                    </div>
                    <h1>Return Management</h1>
                    <p>
                        Manage customer returns, inspections, and refunds.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchReturns(false)}
                    disabled={refreshing}
                    className="returns-refresh"
                >
                    <RefreshCw
                        size={17}
                        className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            {/* STATISTICS */}
            <div className="returns-stats">
                <StatCard
                    title="Total Return Requests"
                    value={stats.total}
                    icon={RotateCcw}
                    color="violet"
                    description="All loaded return requests"
                />

                <StatCard
                    title="Pending Approvals"
                    value={stats.pending}
                    icon={Clock}
                    color="amber"
                    description="Waiting for admin review"
                />

                <StatCard
                    title="Approved Returns"
                    value={stats.approved}
                    icon={CheckCircle}
                    color="blue"
                    description="Approved and awaiting next steps"
                />

                <StatCard
                    title="Rejected Returns"
                    value={stats.rejected}
                    icon={XCircle}
                    color="red"
                    description="Requests rejected by admin"
                />

                <StatCard
                    title="Successful Refunds"
                    value={stats.refunded}
                    icon={Wallet}
                    color="green"
                    description="Refunds marked as completed"
                />

                <StatCard
                    title="Refunded Amount"
                    value={formatCurrency(stats.refundAmount)}
                    icon={IndianRupee}
                    color="emerald"
                    description="Total successfully refunded"
                />

                <StatCard
                    title="Processing Refunds"
                    value={stats.processingRefunds}
                    icon={Loader2}
                    color="indigo"
                    description="Refunds currently processing"
                />

                <StatCard
                    title="Requests Needing Review"
                    value={stats.pending}
                    icon={ClipboardCheck}
                    color="orange"
                    description="Action required"
                />
            </div>

            {/* SEARCH AND FILTERS */}
            <div className="returns-container">
                <div className="returns-section-header">
                    <div>
                        <h2>Return Requests</h2>
                        <p>Review customer return requests and manage their progress.</p>
                    </div>
                    <div className="returns-count">{filteredReturns.length} Requests</div>
                </div>

                <div className="returns-toolbar">
                    <div className="returns-search">
                        <Search size={19} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search order, customer, product..."
                        />
                    </div>

                    <div className="returns-filter">
                        <Filter size={17} />
                        <select
                            value={returnFilter}
                            onChange={(e) => setReturnFilter(e.target.value)}
                        >
                            <option value="All">All Return Statuses</option>
                            {RETURN_STATUSES.map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>

                    <div className="returns-filter">
                        <Filter size={17} />
                        <select
                            value={refundFilter}
                            onChange={(e) => setRefundFilter(e.target.value)}
                        >
                            <option value="All">All Refund Statuses</option>
                            {REFUND_STATUSES.map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setSearch("");
                            setReturnFilter("All");
                            setRefundFilter("All");
                        }}
                        className="returns-reset"
                    >
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>

                <div className="returns-result-count">
                    Showing {filteredReturns.length} matching return request(s)
                </div>

                {loading ? (
                    <div className="returns-loading">
                        <Loader2 size={28} className="animate-spin" />
                        Loading return requests...
                    </div>
                ) : filteredReturns.length === 0 ? (
                    <EmptyState />
                ) : (
                    <>
                        <div className="returns-table-wrapper">
                            <table className="returns-table">
                                <thead>
                                    <tr>
                                        <th>RETURN</th>
                                        <th>CUSTOMER</th>
                                        <th>PRODUCT</th>
                                        <th>QUANTITY</th>
                                        <th>REFUND</th>
                                        <th>RETURN STATUS</th>
                                        <th>REFUND STATUS</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {paginatedReturns.map((item) => (
                                        <tr key={`${item.orderId}-${item._id}`}>
                                            <td>
                                                <p className="returns-primary-text">
                                                    {item.returnNumber || "—"}
                                                </p>
                                                <span className="returns-secondary-text">
                                                    Order: {item.orderNumber || "—"}
                                                </span>
                                                <span className="returns-secondary-text">
                                                    {formatDate(item.requestedAt)}
                                                </span>
                                            </td>

                                            <td>
                                                <p className="returns-primary-text">
                                                    {item.customer?.name || "Customer"}
                                                </p>
                                                <span className="returns-secondary-text">
                                                    {item.customer?.email || "—"}
                                                </span>
                                            </td>

                                            <td>
                                                <p className="returns-product-name">
                                                    {item.productName || "Product"}
                                                </p>
                                                <span className="returns-reason">
                                                    {item.reason || "—"}
                                                </span>
                                            </td>

                                            <td>
                                                {item.quantity || 0}
                                            </td>

                                            <td className="returns-primary-text">
                                                {formatCurrency(item.refundAmount)}
                                            </td>

                                            <td>
                                                <StatusBadge status={item.returnStatus} />
                                            </td>

                                            <td>
                                                <StatusBadge
                                                    status={item.refundStatus}
                                                    refund
                                                />
                                            </td>

                                            <td className="returns-action-cell">
                                                <button
                                                    type="button"
                                                    onClick={() => openDetails(item)}
                                                    className="returns-details-btn"
                                                >
                                                    <Eye size={15} />
                                                    Details
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* PAGINATION */}
                        <div className="returns-pagination">
                            <p>
                                Page {safePage} of {totalPages}
                            </p>

                            <div className="returns-pagination-controls">
                                <button
                                    type="button"
                                    disabled={safePage <= 1}
                                    onClick={() =>
                                        setCurrentPage((page) => Math.max(1, page - 1))
                                    }
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <span className="returns-page-number">
                                    {safePage}
                                </span>

                                <button
                                    type="button"
                                    disabled={safePage >= totalPages}
                                    onClick={() =>
                                        setCurrentPage((page) =>
                                            Math.min(totalPages, page + 1)
                                        )
                                    }
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* ====================================== */}
            {/* RETURN DETAILS MODAL */}
            {/* ====================================== */}

            {selectedReturn && (
                <div
                    className="returns-modal-overlay"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !actionLoading) {
                            setSelectedReturn(null);
                            setAdminNote("");
                        }
                    }}
                >
                    <div
                        className="returns-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="return-details-title"
                    >
                        {/* MODAL HEADER */}
                        <div className="returns-modal-header">
                            <div>
                                <span className="returns-modal-eyebrow">RETURN MANAGEMENT</span>
                                <h2 id="return-details-title">
                                    Return Details
                                </h2>
                                <p>
                                    {selectedReturn.returnNumber}
                                </p>
                            </div>

                            <button
                                type="button"
                                aria-label="Close return details"
                                disabled={actionLoading}
                                onClick={() => {
                                    setSelectedReturn(null);
                                    setAdminNote("");
                                }}
                                className="returns-modal-close"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="returns-modal-content">
                            {/* PRODUCT AND RETURN INFORMATION */}
                            <div className="returns-modal-info-grid">
                                <section className="returns-modal-panel">
                                    <div className="returns-modal-panel-heading">
                                        <span className="returns-modal-panel-icon">
                                            <Package size={17} />
                                        </span>
                                        <h3>Product Information</h3>
                                    </div>

                                    <div className="returns-modal-product">
                                        <div className="returns-modal-product-image">
                                            {selectedReturn.productImage ? (
                                                <img
                                                    src={selectedReturn.productImage}
                                                    alt={selectedReturn.productName || "Product"}
                                                />
                                            ) : (
                                                <Package size={28} />
                                            )}
                                        </div>

                                        <div className="returns-modal-product-info">
                                            <h4>
                                                {selectedReturn.productName || "Product"}
                                            </h4>
                                            <p>
                                                Quantity: {selectedReturn.quantity || 0}
                                            </p>
                                            <p>
                                                Unit price: {formatCurrency(selectedReturn.price)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="returns-modal-description">
                                        <p>Return reason</p>
                                        <p>
                                            {selectedReturn.reason || "—"}
                                        </p>

                                        <p>Customer description</p>
                                        <p>
                                            {selectedReturn.description || "No description provided."}
                                        </p>
                                    </div>
                                </section>

                                {/* CUSTOMER INFORMATION */}
                                <section className="returns-modal-panel">
                                    <div className="returns-modal-panel-heading">
                                        <span className="returns-modal-panel-icon customer">
                                            <UserRound size={17} />
                                        </span>
                                        <h3>Customer Information</h3>
                                    </div>

                                    <div className="returns-modal-customer-list">
                                        <div className="returns-modal-customer-row">
                                            <UserRound size={16} />
                                            {selectedReturn.customer?.name || "Customer"}
                                        </div>

                                        <div className="returns-modal-customer-row">
                                            <Mail size={16} />
                                            {selectedReturn.customer?.email || "—"}
                                        </div>

                                        <div className="returns-modal-customer-row">
                                            <Hash size={16} />
                                            Order: {selectedReturn.orderNumber || "—"}
                                        </div>

                                        <div className="returns-modal-customer-row">
                                            <CalendarDays size={16} />
                                            Requested: {formatDate(selectedReturn.requestedAt)}
                                        </div>
                                    </div>

                                    <div className="returns-modal-refund">
                                        <span>Refund Amount</span>
                                        <strong>
                                            {formatCurrency(selectedReturn.refundAmount)}
                                        </strong>
                                    </div>
                                </section>
                            </div>

                            {/* CURRENT STATUS */}
                            <section className="returns-modal-status">
                                <h3>Current Status</h3>

                                <div className="returns-modal-status-grid">
                                    <div className="returns-modal-status-item">
                                        <span>Return</span>
                                        <StatusBadge status={selectedReturn.returnStatus} />
                                    </div>

                                    <div className="returns-modal-status-item">
                                        <span>Refund</span>
                                        <StatusBadge
                                            status={selectedReturn.refundStatus}
                                            refund
                                        />
                                    </div>
                                </div>

                                {selectedReturn.adminNote && (
                                    <div className="returns-modal-description">
                                        <p>
                                            Previous admin note
                                        </p>
                                        <p>
                                            {selectedReturn.adminNote}
                                        </p>
                                    </div>
                                )}
                            </section>

                            {/* ADMIN NOTE */}
                            <div className="returns-modal-admin-note">
                                <label htmlFor="return-admin-note">
                                    Admin Note
                                </label>

                                <textarea
                                    id="return-admin-note"
                                    value={adminNote}
                                    onChange={(e) => setAdminNote(e.target.value)}
                                    rows={3}
                                    maxLength={1000}
                                    placeholder="Write a note about this return..."
                                />

                                <p className="returns-modal-note-count">
                                    {adminNote.length}/1000
                                </p>
                            </div>

                            {/* APPROVE / REJECT */}
                            {selectedReturn.returnStatus === "Requested" && (
                                <section className="returns-action-panel review">
                                    <div className="returns-action-heading">
                                        <AlertCircle size={19} />
                                        <div>
                                            <h3>
                                                Review Return Request
                                            </h3>
                                            <p>
                                                Approve the request to begin pickup, or reject it.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="returns-action-buttons">
                                        <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() => handleReview("approve")}
                                            className="returns-action-btn approve"
                                        >
                                            {actionLoading ? (
                                                <Loader2 size={17} className="animate-spin" />
                                            ) : (
                                                <CheckCircle size={17} />
                                            )}
                                            Approve Return
                                        </button>

                                        <button
                                            type="button"
                                            disabled={actionLoading}
                                            onClick={() => handleReview("reject")}
                                            className="returns-action-btn reject"
                                        >
                                            <XCircle size={17} />
                                            Reject Return
                                        </button>
                                    </div>
                                </section>
                            )}

                            {/* RETURN PROGRESS */}
                            {getNextReturnStatus(selectedReturn.returnStatus) && (
                                <section className="returns-action-panel progress">
                                    <div className="returns-action-heading">
                                        <Truck size={18} />
                                        <h3>Return Progress</h3>
                                    </div>

                                    <p className="returns-action-description">
                                        Move this return to its next stage.
                                    </p>

                                    {selectedReturn.returnStatus === "Inspected" &&
                                        selectedReturn.refundStatus !== "Refunded" && (
                                            <p className="returns-action-description">
                                                <AlertCircle size={15} />
                                                Complete the refund before completing this return.
                                            </p>
                                        )}

                                    <button
                                        type="button"
                                        disabled={
                                            actionLoading ||
                                            (selectedReturn.returnStatus === "Inspected" &&
                                                selectedReturn.refundStatus !== "Refunded")
                                        }
                                        onClick={() =>
                                            handleReturnStatus(
                                                getNextReturnStatus(selectedReturn.returnStatus)
                                            )
                                        }
                                        className="returns-action-btn primary"
                                    >
                                        {actionLoading ? (
                                            <Loader2 size={17} className="animate-spin" />
                                        ) : selectedReturn.returnStatus === "Approved" ? (
                                            <Truck size={17} />
                                        ) : (
                                            <CheckCircle size={17} />
                                        )}

                                        {selectedReturn.returnStatus === "Approved"
                                            ? "Schedule Pickup"
                                            : selectedReturn.returnStatus === "Pickup Scheduled"
                                                ? "Mark Product Received"
                                                : selectedReturn.returnStatus === "Received"
                                                    ? "Mark Product Inspected"
                                                    : "Complete Return"}
                                    </button>
                                </section>
                            )}

                            {/* REFUND MANAGEMENT */}
                            {["Received", "Inspected"].includes(
                                selectedReturn.returnStatus
                            ) && (
                                    <section className="returns-action-panel refund">
                                        <div className="returns-action-heading">
                                            <Wallet size={18} />
                                            <h3>Refund Management</h3>
                                        </div>

                                        <p className="returns-action-description">
                                            Refund can be processed after the returned product is received.
                                            Mark it Refunded only after the money has actually been transferred.
                                        </p>

                                        {selectedReturn.refundStatus === "Pending" && (
                                            <button
                                                type="button"
                                                disabled={actionLoading}
                                                onClick={() => handleRefundStatus("Processing")}
                                                className="returns-action-btn primary"
                                            >
                                                <Loader2 size={17} />
                                                Start Refund Processing
                                            </button>
                                        )}

                                        {selectedReturn.refundStatus === "Processing" && (
                                            <div className="returns-action-buttons">
                                                <button
                                                    type="button"
                                                    disabled={actionLoading}
                                                    onClick={() => handleRefundStatus("Refunded")}
                                                    className="returns-action-btn approve"
                                                >
                                                    <CheckCircle size={17} />
                                                    Mark as Refunded
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={actionLoading}
                                                    onClick={() => handleRefundStatus("Failed")}
                                                    className="returns-action-btn reject"
                                                >
                                                    <XCircle size={17} />
                                                    Mark as Failed
                                                </button>
                                            </div>
                                        )}

                                        {selectedReturn.refundStatus === "Refunded" && (
                                            <div className="returns-action-message">
                                                <CheckCircle size={18} />
                                                Refund successfully marked as Refunded.
                                            </div>
                                        )}

                                        {selectedReturn.refundStatus === "Failed" && (
                                            <div className="returns-action-message">
                                                <XCircle size={18} />
                                                Refund marked as Failed.
                                            </div>
                                        )}
                                    </section>
                                )}

                            {/* COMPLETED / REJECTED MESSAGE */}
                            {selectedReturn.returnStatus === "Completed" && (
                                <div className="returns-action-panel success">
                                    <div className="returns-action-message">
                                        <CheckCircle size={18} />
                                        This return has been completed.
                                    </div>
                                </div>
                            )}

                            {selectedReturn.returnStatus === "Rejected" && (
                                <div className="returns-action-panel rejected">
                                    <div className="returns-action-message">
                                        <XCircle size={18} />
                                        This return request has been rejected.
                                    </div>
                                </div>
                            )}

                            {/* MODAL FOOTER */}
                            <div className="returns-modal-footer">
                                <button
                                    type="button"
                                    disabled={actionLoading}
                                    onClick={() => {
                                        setSelectedReturn(null);
                                        setAdminNote("");
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Returns;
