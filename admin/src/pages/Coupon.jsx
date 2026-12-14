
import { useEffect, useMemo, useState } from "react";

import {
    Plus,
    Search,
    Tag,
    TicketPercent,
    Pencil,
    Trash2,
    X,
    Loader2,
    CheckCircle,
    Ban,
    RefreshCw,
    ToggleLeft,
    ToggleRight,
} from "lucide-react";

import toast from "react-hot-toast";
import api from "../services/api";

// ==========================================
// COUPON MANAGEMENT
// ==========================================

const Coupons = () => {
    const [coupons, setCoupons] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const [showModal, setShowModal] = useState(false);
    const [editingCoupon, setEditingCoupon] = useState(null);

    const [form, setForm] = useState({
        code: "",
        discountType: "percentage",
        discountValue: "",
        minimumOrderAmount: 0,
        maximumDiscount: "",
        expiryDate: "",
        usageLimit: "",
        isActive: true,
    });

    // ======================================
    // FETCH COUPONS
    // ======================================

    const fetchCoupons = async () => {
        try {
            setLoading(true);

            const { data } = await api.get("/coupons");

            setCoupons(data.coupons || []);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to fetch coupons"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCoupons();
    }, []);

    // ======================================
    // FORM INPUT HANDLER
    // ======================================

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // ======================================
    // RESET FORM
    // ======================================

    const resetForm = () => {
        setForm({
            code: "",
            discountType: "percentage",
            discountValue: "",
            minimumOrderAmount: 0,
            maximumDiscount: "",
            expiryDate: "",
            usageLimit: "",
            isActive: true,
        });

        setEditingCoupon(null);
    };

    // ======================================
    // OPEN CREATE MODAL
    // ======================================

    const openCreateModal = () => {
        resetForm();
        setShowModal(true);
    };

    // ======================================
    // OPEN EDIT MODAL
    // ======================================

    const openEditModal = (coupon) => {
        setEditingCoupon(coupon);

        setForm({
            code: coupon.code,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            minimumOrderAmount: coupon.minimumOrderAmount ?? 0,
            maximumDiscount: coupon.maximumDiscount ?? "",
            expiryDate: new Date(coupon.expiryDate)
                .toISOString()
                .slice(0, 10),
            usageLimit: coupon.usageLimit ?? "",
            isActive: coupon.isActive,
        });

        setShowModal(true);
    };

    // ======================================
    // CLIENT SIDE VALIDATION
    // ======================================

    const validateForm = () => {
        const code = form.code.trim();

        if (!code) {
            toast.error("Coupon code is required");
            return false;
        }

        if (!/^[a-zA-Z0-9_-]{3,20}$/.test(code)) {
            toast.error(
                "Coupon code must be 3-20 characters (letters, numbers, _ or -)"
            );
            return false;
        }

        const discount = Number(form.discountValue);

        if (
            !Number.isFinite(discount) ||
            discount <= 0
        ) {
            toast.error("Enter a valid discount value");
            return false;
        }

        if (
            form.discountType === "percentage" &&
            discount > 100
        ) {
            toast.error("Percentage cannot exceed 100%");
            return false;
        }

        const minimum = Number(form.minimumOrderAmount);

        if (!Number.isFinite(minimum) || minimum < 0) {
            toast.error("Minimum order amount cannot be negative");
            return false;
        }

        if (form.maximumDiscount !== "") {
            const maximum = Number(form.maximumDiscount);

            if (!Number.isFinite(maximum) || maximum < 0) {
                toast.error("Maximum discount cannot be negative");
                return false;
            }
        }

        if (!form.expiryDate) {
            toast.error("Expiry date is required");
            return false;
        }

        const expiry = new Date(
            `${form.expiryDate}T23:59:59`
        );

        if (expiry <= new Date()) {
            toast.error("Please select a future expiry date");
            return false;
        }

        if (form.usageLimit !== "") {
            const limit = Number(form.usageLimit);

            if (
                !Number.isInteger(limit) ||
                limit < 1
            ) {
                toast.error("Usage limit must be at least 1");
                return false;
            }
        }

        return true;
    };

    // ======================================
    // CREATE / UPDATE COUPON
    // ======================================

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        try {
            setSaving(true);

            const payload = {
                code: form.code.trim().toUpperCase(),
                discountType: form.discountType,
                discountValue: Number(form.discountValue),
                minimumOrderAmount: Number(
                    form.minimumOrderAmount
                ),
                maximumDiscount:
                    form.maximumDiscount === ""
                        ? null
                        : Number(form.maximumDiscount),
                expiryDate: new Date(
                    `${form.expiryDate}T23:59:59`
                ).toISOString(),
                usageLimit:
                    form.usageLimit === ""
                        ? null
                        : Number(form.usageLimit),
                isActive: form.isActive,
            };

            if (editingCoupon) {
                await api.put(
                    `/coupons/${editingCoupon._id}`,
                    payload
                );

                toast.success("Coupon updated successfully");
            } else {
                await api.post("/coupons", payload);

                toast.success("Coupon created successfully");
            }

            setShowModal(false);
            resetForm();

            await fetchCoupons();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Something went wrong"
            );
        } finally {
            setSaving(false);
        }
    };

    // ======================================
    // DELETE COUPON
    // ======================================

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this coupon?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/coupons/${id}`);

            toast.success("Coupon deleted successfully");

            setCoupons((prev) =>
                prev.filter((coupon) => coupon._id !== id)
            );

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to delete coupon"
            );
        }
    };

    // ======================================
    // TOGGLE COUPON STATUS
    // ======================================

    const handleToggle = async (id) => {
        try {
            const { data } = await api.patch(
                `/coupons/${id}/toggle`
            );

            setCoupons((prev) =>
                prev.map((coupon) =>
                    coupon._id === id
                        ? data.coupon
                        : coupon
                )
            );

            toast.success(data.message);

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update coupon status"
            );
        }
    };

    // ======================================
    // COUPON STATISTICS
    // ======================================

    const stats = useMemo(() => {
        const now = new Date();

        return {
            total: coupons.length,

            active: coupons.filter(
                (coupon) =>
                    coupon.isActive &&
                    new Date(coupon.expiryDate) > now
            ).length,

            expired: coupons.filter(
                (coupon) =>
                    new Date(coupon.expiryDate) <= now
            ).length,
        };
    }, [coupons]);

    // ======================================
    // SEARCH AND FILTER
    // ======================================

    const filteredCoupons = useMemo(() => {
        return coupons.filter((coupon) => {
            const matchesSearch = coupon.code
                .toLowerCase()
                .includes(search.toLowerCase());

            const expired =
                new Date(coupon.expiryDate) <= new Date();

            let matchesFilter = true;

            if (filter === "active") {
                matchesFilter =
                    coupon.isActive && !expired;
            }

            if (filter === "inactive") {
                matchesFilter = !coupon.isActive && !expired;
            }

            if (filter === "expired") {
                matchesFilter = expired;
            }

            return matchesSearch && matchesFilter;
        });
    }, [coupons, search, filter]);

    // ======================================
    // FORMAT DATE
    // ======================================

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    // ======================================
    // RENDER
    // ======================================

    return (
        <div className="coupon-page">
            <style>{`
                .coupon-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    box-sizing: border-box;
                    font-family: Inter, system-ui, sans-serif;
                }
                .coupon-page * { box-sizing: border-box; }
                .coupon-header {
                    display: flex;
                    align-items: flex-end;
                    justify-content: space-between;
                    gap: 20px;
                    margin-bottom: 26px;
                }
                .coupon-header-actions {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .coupon-breadcrumb { margin-bottom: 10px; color: #94a3b8; font-size: 13px; }
                .coupon-breadcrumb span { margin: 0 8px; color: #c4b5fd; }
                .coupon-header h1 { margin: 0; color: #172033; font-size: 28px; font-weight: 800; }
                .coupon-header p { margin: 8px 0 0; color: #8993a7; font-size: 14px; }
                .coupon-create {
                    display: inline-flex;
                    min-height: 43px;
                    align-items: center;
                    gap: 9px;
                    padding: 0 17px;
                    border: 0;
                    border-radius: 10px;
                    background: #7139d6;
                    color: white;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }
                .coupon-create:hover { background: #5f2dbb; }
                .coupon-refresh-header {
                    display: inline-flex;
                    min-height: 43px;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 0 16px;
                    border: 1px solid #edf0f6;
                    border-radius: 10px;
                    background: white;
                    color: #7139d6;
                    font-size: 13px;
                    font-weight: 700;
                    cursor: pointer;
                }
                .coupon-refresh-header:hover {
                    border-color: #c4b5fd;
                    background: #f5f0ff;
                }
                .coupon-refresh-header:disabled {
                    cursor: not-allowed;
                    opacity: 0.55;
                }
                .coupon-stats {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 17px;
                    margin-bottom: 25px;
                }
                .coupon-stat {
                    display: flex;
                    align-items: flex-start;
                    gap: 13px;
                    min-width: 0;
                    padding: 19px 16px;
                    border: 1px solid #edf0f6;
                    border-radius: 15px;
                    background: white;
                    box-shadow: 0 4px 15px rgba(35, 27, 70, 0.035);
                }
                .coupon-stat-icon {
                    display: grid;
                    width: 43px;
                    height: 43px;
                    flex: 0 0 43px;
                    place-items: center;
                    border-radius: 12px;
                }
                .coupon-stat-icon.purple { background: #f0eaff; color: #7139d6; }
                .coupon-stat-icon.green { background: #e6f9ef; color: #15945c; }
                .coupon-stat-icon.red { background: #fff0f2; color: #dc3d64; }
                .coupon-stat-copy p { margin: 1px 0 7px; color: #8490a5; font-size: 12px; font-weight: 600; }
                .coupon-stat-copy h2 { margin: 0 0 6px; color: #202a40; font-size: 20px; font-weight: 800; }
                .coupon-stat-copy span { color: #a0a9b8; font-size: 10px; }
                .coupon-container {
                    overflow: hidden;
                    border: 1px solid #edf0f6;
                    border-radius: 16px;
                    background: white;
                    box-shadow: 0 5px 20px rgba(35, 27, 70, 0.035);
                }
                .coupon-container-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                    padding: 23px 24px;
                    border-bottom: 1px solid #f0f1f6;
                }
                .coupon-container-header h2 { margin: 0; color: #202a40; font-size: 18px; font-weight: 800; }
                .coupon-container-header p { margin: 6px 0 0; color: #9aa3b3; font-size: 12px; }
                .coupon-toolbar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 14px;
                    padding: 18px 24px;
                    border-bottom: 1px solid #f0f1f6;
                }
                .coupon-search { position: relative; width: min(360px, 100%); }
                .coupon-search svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
                .coupon-search input {
                    width: 100%;
                    height: 42px;
                    padding: 0 12px 0 40px;
                    border: 1px solid #e3e7ef;
                    border-radius: 9px;
                    outline: none;
                    background: #fbfbff;
                    color: #354158;
                    font-size: 12px;
                }
                .coupon-search input:focus { border-color: #7139d6; box-shadow: 0 0 0 3px rgba(113,57,214,.09); }
                .coupon-filter-group { display: flex; align-items: center; gap: 7px; }
                .coupon-filter {
                    height: 36px;
                    padding: 0 12px;
                    border: 0;
                    border-radius: 8px;
                    background: #f3f4f8;
                    color: #667085;
                    font-size: 12px;
                    font-weight: 650;
                    cursor: pointer;
                    text-transform: capitalize;
                }
                .coupon-filter.active { background: #7139d6; color: white; }
                .coupon-refresh { width: 36px; height: 36px; display: grid; place-items: center; border: 1px solid #e7e9f0; border-radius: 8px; background: white; color: #667085; cursor: pointer; }
                .coupon-table-wrap { overflow-x: auto; }
                .coupon-table { width: 100%; min-width: 850px; border-collapse: collapse; text-align: left; }
                .coupon-table th { padding: 13px 16px; border-bottom: 1px solid #f0f1f6; background: #fafaff; color: #8d96a8; font-size: 10px; text-transform: uppercase; letter-spacing: .04em; }
                .coupon-table td { padding: 15px 16px; border-bottom: 1px solid #f5f6fa; color: #475569; font-size: 12px; }
                .coupon-table tbody tr:last-child td { border-bottom: 0; }
                .coupon-table tbody tr:hover { background: #fbfbfe; }
                .coupon-code-cell { display: flex; align-items: center; gap: 10px; }
                .coupon-code-icon { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 10px; background: #f0eaff; color: #7139d6; }
                .coupon-code-cell strong { display: block; color: #29344a; }
                .coupon-code-cell span { display: block; margin-top: 4px; color: #a0a9b8; font-size: 10px; }
                .coupon-status { display: inline-flex; padding: 6px 9px; border-radius: 999px; font-size: 10px; font-weight: 700; }
                .coupon-status.active { background: #e7f8ef; color: #168957; }
                .coupon-status.inactive { background: #f1f3f6; color: #667085; }
                .coupon-status.expired { background: #fff0f2; color: #dc3d64; }
                .coupon-actions { display: flex; gap: 5px; }
                .coupon-action { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }
                .coupon-action.edit { color: #7139d6; }
                .coupon-action.toggle { color: #15945c; }
                .coupon-action.delete { color: #dc3d64; }
                .coupon-action:hover { background: #f4f1fb; }
                .coupon-action:disabled { opacity: .4; cursor: not-allowed; }
                .coupon-empty { padding: 55px 20px; text-align: center; color: #a0a9b8; }
                .coupon-modal-backdrop {
                    position: fixed; inset: 0; z-index: 50; display: grid; place-items: center;
                    padding: 20px; background: rgba(30,41,59,.48); backdrop-filter: blur(4px);
                }
                .coupon-modal { width: 100%; max-width: 680px; max-height: 90vh; overflow-y: auto; border-radius: 16px; background: white; box-shadow: 0 20px 60px rgba(30,41,59,.22); }
                .coupon-modal-header { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; padding: 20px 22px; border-bottom: 1px solid #f0f1f6; background: white; }
                .coupon-modal-header h2 { margin: 0; color: #202a40; font-size: 18px; }
                .coupon-modal-header p { margin: 5px 0 0; color: #9aa3b3; font-size: 12px; }
                .coupon-modal-close { width: 34px; height: 34px; display: grid; place-items: center; border: 0; border-radius: 8px; background: #f5f6fa; color: #667085; cursor: pointer; }
                .coupon-form { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px; padding: 22px; }
                .coupon-field { display: flex; flex-direction: column; gap: 7px; color: #4b5565; font-size: 12px; font-weight: 700; }
                .coupon-field.full { grid-column: 1 / -1; }
                .coupon-field input, .coupon-field select { width: 100%; height: 42px; padding: 0 12px; border: 1px solid #e3e7ef; border-radius: 9px; outline: none; background: #fbfbff; color: #354158; font-size: 12px; }
                .coupon-field input:focus, .coupon-field select:focus { border-color: #7139d6; box-shadow: 0 0 0 3px rgba(113,57,214,.09); }
                .coupon-active-row { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; padding: 14px; border-radius: 10px; background: #f7f8fc; cursor: pointer; }
                .coupon-active-row input { accent-color: #7139d6; }
                .coupon-active-row strong { display: block; color: #354158; font-size: 12px; }
                .coupon-active-row span { display: block; margin-top: 3px; color: #98a1b1; font-size: 10px; }
                .coupon-modal-actions { grid-column: 1 / -1; display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid #f0f1f6; }
                .coupon-modal-actions button { height: 42px; border-radius: 9px; padding: 0 16px; font-size: 12px; font-weight: 700; cursor: pointer; }
                .coupon-cancel { border: 1px solid #e3e7ef; background: white; color: #667085; }
                .coupon-submit { border: 0; background: #7139d6; color: white; }
                @media (max-width: 800px) {
                    .coupon-page { padding: 18px 13px; }
                    .coupon-header { align-items: flex-start; flex-direction: column; }
                    .coupon-header h1 { font-size: 22px; }
                    .coupon-create { width: 100%; justify-content: center; }
                    .coupon-stats { grid-template-columns: 1fr; }
                    .coupon-toolbar { align-items: stretch; flex-direction: column; }
                    .coupon-search { width: 100%; }
                    .coupon-filter-group { flex-wrap: wrap; }
                    .coupon-form { grid-template-columns: 1fr; }
                    .coupon-field.full, .coupon-active-row, .coupon-modal-actions { grid-column: 1; }
                }
            `}</style>

            <header className="coupon-header">
                <div>
                    <div className="coupon-breadcrumb">Dashboard <span>/</span> Coupons</div>
                    <h1>Coupon Management</h1>
                    <p>Create and manage your store discount coupons.</p>
                </div>
                <div className="coupon-header-actions">
                    <button
                        type="button"
                        onClick={fetchCoupons}
                        disabled={loading}
                        className="coupon-refresh-header"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>
                    <button onClick={openCreateModal} className="coupon-create">
                        <Plus size={16} /> Create Coupon
                    </button>
                </div>
            </header>

            <div className="coupon-stats">
                <div className="coupon-stat">
                    <div className="coupon-stat-icon purple"><TicketPercent size={21} /></div>
                    <div className="coupon-stat-copy"><p>Total Coupons</p><h2>{stats.total}</h2><span>Coupon records</span></div>
                </div>
                <div className="coupon-stat">
                    <div className="coupon-stat-icon green"><CheckCircle size={21} /></div>
                    <div className="coupon-stat-copy"><p>Active Coupons</p><h2>{stats.active}</h2><span>Available to customers</span></div>
                </div>
                <div className="coupon-stat">
                    <div className="coupon-stat-icon red"><Ban size={21} /></div>
                    <div className="coupon-stat-copy"><p>Expired Coupons</p><h2>{stats.expired}</h2><span>Past expiry date</span></div>
                </div>
            </div>

            <div className="coupon-container">
                <div className="coupon-container-header">
                    <div>
                        <h2>Coupon Directory</h2>
                        <p>Search, filter, and manage discount coupons.</p>
                    </div>
                    <span>{filteredCoupons.length} found</span>
                </div>
                <div className="coupon-toolbar">
                    <div className="coupon-search">
                        <Search size={17} />
                        <input
                            type="text"
                            placeholder="Search coupon code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="coupon-filter-group">
                        {["all", "active", "inactive", "expired"].map((item) => (
                            <button
                                key={item}
                                onClick={() => setFilter(item)}
                                className={`coupon-filter ${filter === item ? "active" : ""}`}
                            >
                                {item}
                            </button>
                        ))}
                        <button onClick={fetchCoupons} className="coupon-refresh" title="Refresh coupons">
                            <RefreshCw size={16} />
                        </button>
                    </div>
                </div>

                {loading ? (

                    <div className="coupon-empty">
                        <Loader2
                            className="animate-spin text-indigo-600"
                            size={32}
                        />
                    </div>

                ) : filteredCoupons.length === 0 ? (

                    <div className="coupon-empty">

                        <Tag size={42} style={{ margin: "0 auto 12px", color: "#cbd5e1" }} />

                        <h3 style={{ color: "#475569", fontWeight: 700 }}>No coupons found</h3>

                        <p>Create a new coupon or change your search.</p>

                    </div>

                ) : (

                    <div className="coupon-table-wrap">

                        <table className="coupon-table">

                            <thead>

                                <tr>
                                    <th>Coupon</th>
                                    <th>Discount</th>
                                    <th>Min. Order</th>
                                    <th>Usage</th>
                                    <th>Expiry</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>

                            </thead>

                            <tbody>

                                {filteredCoupons.map((coupon) => {

                                    const expired =
                                        new Date(coupon.expiryDate) <= new Date();

                                    const status = expired
                                        ? "Expired"
                                        : coupon.isActive
                                            ? "Active"
                                            : "Inactive";

                                    const usage = coupon.usageLimit
                                        ? `${coupon.usedCount}/${coupon.usageLimit}`
                                        : `${coupon.usedCount}/Unlimited`;

                                    return (

                                        <tr
                                            key={coupon._id}
                                            className=""
                                        >

                                            <td>
                                                <div className="coupon-code-cell">
                                                    <div className="coupon-code-icon"><TicketPercent size={18} /></div>
                                                    <div>
                                                        <strong>{coupon.code}</strong>
                                                        <span>Created {formatDate(coupon.createdAt)}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td style={{ fontWeight: 700, color: "#344057" }}>

                                                {coupon.discountType === "percentage"
                                                    ? `${coupon.discountValue}%`
                                                    : `₹${coupon.discountValue}`
                                                }

                                                {coupon.maximumDiscount !== null &&
                                                    coupon.maximumDiscount !== undefined &&
                                                    coupon.discountType === "percentage" && (
                                                        <p className="text-xs font-normal text-slate-400">
                                                            Max ₹{coupon.maximumDiscount}
                                                        </p>
                                                    )}

                                            </td>

                                            <td>
                                                ₹{coupon.minimumOrderAmount || 0}
                                            </td>

                                            <td>
                                                {usage}
                                            </td>
                                            <td>
                                                {formatDate(coupon.expiryDate)}
                                            </td>
                                            <td>
                                                <span className={`coupon-status ${status.toLowerCase()}`}>{status}</span>
                                            </td>
                                            <td>
                                                <div className="coupon-actions">

                                                    <button
                                                        onClick={() => openEditModal(coupon)}
                                                        className="coupon-action edit"
                                                        title="Edit coupon"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        onClick={() => handleToggle(coupon._id)}
                                                        disabled={expired}
                                                        className="coupon-action toggle"
                                                        title="Activate / Deactivate"
                                                    >
                                                        {coupon.isActive
                                                            ? <ToggleRight size={19} />
                                                            : <ToggleLeft size={19} />
                                                        }
                                                    </button>

                                                    <button
                                                        onClick={() => handleDelete(coupon._id)}
                                                        className="coupon-action delete"
                                                        title="Delete coupon"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>

                                    );
                                })}

                            </tbody>

                        </table>

                    </div>

                )}

            </div>

            {/* CREATE / EDIT MODAL */}

            {showModal && (

                <div className="coupon-modal-backdrop">

                    <div className="coupon-modal">

                        <div className="coupon-modal-header">

                            <div>
                                <h2>
                                    {editingCoupon
                                        ? "Edit Coupon"
                                        : "Create New Coupon"
                                    }
                                </h2>

                                <p>
                                    Configure your discount coupon.
                                </p>
                            </div>

                            <button
                                onClick={() => {
                                    setShowModal(false);
                                    resetForm();
                                }}
                                className="coupon-modal-close"
                            >
                                <X size={21} />
                            </button>

                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="coupon-form"
                        >

                            {/* COUPON CODE */}

                            <label className="coupon-field full">
                                Coupon Code *

                                <input
                                    type="text"
                                    name="code"
                                    value={form.code}
                                    onChange={handleChange}
                                    placeholder="e.g. SHOPORA20"
                                    maxLength={20}
                                    style={{ textTransform: "uppercase" }}
                                />
                            </label>

                            {/* DISCOUNT TYPE + VALUE */}

                            <label className="coupon-field">
                                Discount Type *
                                <select name="discountType" value={form.discountType} onChange={handleChange}>
                                    <option value="percentage">Percentage (%)</option>
                                    <option value="fixed">Fixed Amount (₹)</option>
                                </select>
                            </label>

                            <label className="coupon-field">
                                Discount Value *
                                <input
                                    type="number"
                                    name="discountValue"
                                    value={form.discountValue}
                                    onChange={handleChange}
                                    min="0.01"
                                    max={form.discountType === "percentage" ? 100 : undefined}
                                    step="0.01"
                                    placeholder="Enter value"
                                />
                            </label>

                            {/* MINIMUM + MAXIMUM */}

                            <label className="coupon-field">
                                Minimum Order Amount (₹)
                                <input
                                    type="number"
                                    name="minimumOrderAmount"
                                    value={form.minimumOrderAmount}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                />
                            </label>

                            <label className="coupon-field">
                                Maximum Discount (₹)
                                <input
                                    type="number"
                                    name="maximumDiscount"
                                    value={form.maximumDiscount}
                                    onChange={handleChange}
                                    min="0"
                                    step="0.01"
                                    disabled={form.discountType === "fixed"}
                                    placeholder={form.discountType === "fixed" ? "Not required for fixed" : "Optional"}
                                />
                            </label>

                            {/* EXPIRY + USAGE */}

                            <label className="coupon-field">
                                Expiry Date *
                                <input
                                    type="date"
                                    name="expiryDate"
                                    value={form.expiryDate}
                                    onChange={handleChange}
                                    min={new Date().toLocaleDateString("en-CA")}
                                />
                            </label>

                            <label className="coupon-field">
                                Usage Limit
                                <input
                                    type="number"
                                    name="usageLimit"
                                    value={form.usageLimit}
                                    onChange={handleChange}
                                    min="1"
                                    step="1"
                                    placeholder="Unlimited if empty"
                                />
                            </label>

                            {/* STATUS */}

                            <label className="coupon-active-row">

                                <input
                                    type="checkbox"
                                    name="isActive"
                                    checked={form.isActive}
                                    onChange={handleChange}

                                />

                                <div>
                                    <div>
                                        <strong>Activate Coupon</strong>
                                        <span>Allow customers to use this coupon.</span>
                                    </div>
                                </div>

                            </label>

                            {/* ACTION BUTTONS */}

                            <div className="coupon-modal-actions">

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowModal(false);
                                        resetForm();
                                    }}
                                    className="coupon-cancel"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="coupon-submit"
                                >
                                    {saving ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <Plus size={18} />
                                    )}

                                    {editingCoupon
                                        ? "Update Coupon"
                                        : "Create Coupon"
                                    }

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
};


export default Coupons;
