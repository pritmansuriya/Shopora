
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import {
    Plus,
    Edit,
    Trash2,
    RefreshCw,
    Crown,
    X,
    Save,
    Loader2,
    Search,
    CheckCircle,
    Ban,
} from "lucide-react";

const initialForm = {
    name: "",
    slug: "",
    description: "",
    minLifetimeSpend: 0,
    rewardMultiplier: 1,
    discountPercentage: 0,
    freeShipping: false,
    prioritySupport: false,
    sortOrder: 0,
    isActive: true,
};

const MembershipManagement = () => {
    const [tiers, setTiers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");

    const getErrorMessage = (error) =>
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";

    // GET MEMBERSHIP TIERS
    const fetchTiers = async () => {
        try {
            setLoading(true);

            const response = await api.get("/admin/membership/tiers");

            const data = response.data;

            setTiers(
                data.tiers ||
                data.membershipTiers ||
                data.data?.tiers ||
                []
            );
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTiers();
    }, []);

    // HANDLE FORM INPUTS
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]:
                type === "checkbox"
                    ? checked
                    : [
                        "minLifetimeSpend",
                        "rewardMultiplier",
                        "discountPercentage",
                        "sortOrder",
                    ].includes(name)
                        ? Number(value)
                        : value,
        }));
    };

    // OPEN CREATE FORM
    const openCreateForm = () => {
        setEditingId(null);
        setForm(initialForm);
        setShowForm(true);
    };

    // OPEN EDIT FORM
    const openEditForm = (tier) => {
        setEditingId(tier._id);

        setForm({
            name: tier.name || "",
            slug: tier.slug || "",
            description: tier.description || "",
            minLifetimeSpend: tier.minLifetimeSpend ?? 0,
            rewardMultiplier: tier.rewardMultiplier ?? 1,
            discountPercentage: tier.discountPercentage ?? 0,
            freeShipping: tier.freeShipping ?? false,
            prioritySupport: tier.prioritySupport ?? false,
            sortOrder: tier.sortOrder ?? 0,
            isActive: tier.isActive ?? true,
        });

        setShowForm(true);
    };

    // SAVE MEMBERSHIP TIER
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim() || !form.slug.trim()) {
            return toast.error("Tier name and slug are required");
        }

        try {
            setSaving(true);

            if (editingId) {
                await api.put(
                    `/admin/membership/tiers/${editingId}`,
                    form
                );

                toast.success("Membership tier updated");
            } else {
                await api.post("/admin/membership/tiers", form);

                toast.success("Membership tier created");
            }

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);

            await fetchTiers();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    // DELETE MEMBERSHIP TIER
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this membership tier?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/admin/membership/tiers/${id}`);

            toast.success("Membership tier deleted");
            await fetchTiers();
        } catch (error) {
            toast.error(getErrorMessage(error));
        }
    };

    // TOGGLE ACTIVE STATUS
    const handleToggleStatus = async (tier) => {
        try {
            await api.put(
                `/admin/membership/tiers/${tier._id}`,
                {
                    ...tier,
                    isActive: !tier.isActive,
                }
            );

            toast.success(
                tier.isActive
                    ? "Membership tier deactivated"
                    : "Membership tier activated"
            );

            await fetchTiers();
        } catch (error) {
            toast.error(getErrorMessage(error));
        }
    };

    const stats = useMemo(() => ({
        total: tiers.length,
        active: tiers.filter((tier) => tier.isActive).length,
        inactive: tiers.filter((tier) => !tier.isActive).length,
    }), [tiers]);

    const filteredTiers = useMemo(() => {
        const query = search.trim().toLowerCase();

        return tiers.filter((tier) => {
            const matchesSearch = [
                tier.name,
                tier.slug,
                tier.description,
            ]
                .filter(Boolean)
                .some((value) => value.toLowerCase().includes(query));

            const matchesFilter =
                filter === "all" ||
                (filter === "active" && tier.isActive) ||
                (filter === "inactive" && !tier.isActive);

            return matchesSearch && matchesFilter;
        });
    }, [tiers, search, filter]);

    return (
        <div className="membership-page">
            <style>{`
                .membership-page {
                    width: 100%; min-height: 100vh; padding: 28px;
                    background: #f5f6fc; color: #1e293b;
                    box-sizing: border-box; font-family: Inter, system-ui, sans-serif;
                }
                .membership-page * { box-sizing: border-box; }
                .membership-header { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:26px; }
                .membership-breadcrumb { margin-bottom:10px; color:#94a3b8; font-size:13px; }
                .membership-breadcrumb span { margin:0 8px; color:#c4b5fd; }
                .membership-header h1 { margin:0; color:#172033; font-size:28px; font-weight:800; }
                .membership-header p { margin:8px 0 0; color:#8993a7; font-size:14px; }
                .membership-header-actions { display:flex; align-items:center; gap:10px; }
                .membership-create, .membership-refresh-header { display:inline-flex; min-height:43px; align-items:center; justify-content:center; gap:8px; padding:0 16px; border-radius:10px; font-size:13px; font-weight:700; cursor:pointer; }
                .membership-create { border:0; background:#7139d6; color:white; }
                .membership-create:hover { background:#5f2dbb; }
                .membership-refresh-header { border:1px solid #edf0f6; background:white; color:#7139d6; }
                .membership-refresh-header:hover { border-color:#c4b5fd; background:#f5f0ff; }
                .membership-refresh-header:disabled { cursor:not-allowed; opacity:.55; }
                .membership-stats { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:17px; margin-bottom:25px; }
                .membership-stat { display:flex; align-items:flex-start; gap:13px; min-width:0; padding:19px 16px; border:1px solid #edf0f6; border-radius:15px; background:white; box-shadow:0 4px 15px rgba(35,27,70,.035); }
                .membership-stat-icon { display:grid; width:43px; height:43px; flex:0 0 43px; place-items:center; border-radius:12px; }
                .membership-stat-icon.purple { background:#f0eaff; color:#7139d6; }
                .membership-stat-icon.green { background:#e6f9ef; color:#15945c; }
                .membership-stat-icon.gray { background:#f1f3f6; color:#667085; }
                .membership-stat-copy p { margin:1px 0 7px; color:#8490a5; font-size:12px; font-weight:600; }
                .membership-stat-copy h2 { margin:0 0 6px; color:#202a40; font-size:20px; font-weight:800; }
                .membership-stat-copy span { color:#a0a9b8; font-size:10px; }
                .membership-container { overflow:hidden; border:1px solid #edf0f6; border-radius:16px; background:white; box-shadow:0 5px 20px rgba(35,27,70,.035); }
                .membership-container-header { display:flex; align-items:center; justify-content:space-between; gap:15px; padding:23px 24px; border-bottom:1px solid #f0f1f6; }
                .membership-container-header h2 { margin:0; color:#202a40; font-size:18px; font-weight:800; }
                .membership-container-header p { margin:6px 0 0; color:#9aa3b3; font-size:12px; }
                .membership-container-count { color:#667085; font-size:12px; }
                .membership-toolbar { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:18px 24px; border-bottom:1px solid #f0f1f6; }
                .membership-search { position:relative; width:min(360px,100%); }
                .membership-search svg { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#94a3b8; }
                .membership-search input { width:100%; height:42px; padding:0 12px 0 40px; border:1px solid #e3e7ef; border-radius:9px; outline:none; background:#fbfbff; color:#354158; font-size:12px; }
                .membership-search input:focus { border-color:#7139d6; box-shadow:0 0 0 3px rgba(113,57,214,.09); }
                .membership-filter-group { display:flex; align-items:center; gap:7px; }
                .membership-filter { height:36px; padding:0 12px; border:0; border-radius:8px; background:#f3f4f8; color:#667085; font-size:12px; font-weight:650; cursor:pointer; text-transform:capitalize; }
                .membership-filter.active { background:#7139d6; color:white; }
                .membership-refresh { width:36px; height:36px; display:grid; place-items:center; border:1px solid #e7e9f0; border-radius:8px; background:white; color:#667085; cursor:pointer; }
                .membership-tier-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; padding:20px; }
                .membership-tier-card { min-width:0; padding:18px; border:1px solid #edf0f6; border-radius:13px; background:#fff; transition:box-shadow .2s,border-color .2s,transform .2s; }
                .membership-tier-card:hover { transform:translateY(-2px); border-color:#ddd1fb; box-shadow:0 8px 22px rgba(35,27,70,.07); }
                .membership-tier-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
                .membership-tier-identity { display:flex; align-items:center; gap:11px; min-width:0; }
                .membership-tier-icon { display:grid; width:42px; height:42px; flex:0 0 42px; place-items:center; border-radius:11px; background:#f0eaff; color:#7139d6; }
                .membership-tier-identity h3 { margin:0; color:#29344a; font-size:16px; font-weight:800; }
                .membership-tier-identity span { display:block; margin-top:4px; color:#a0a9b8; font-size:11px; }
                .membership-status { display:inline-flex; flex:0 0 auto; padding:6px 9px; border-radius:999px; font-size:10px; font-weight:700; }
                .membership-status.active { background:#e7f8ef; color:#168957; }
                .membership-status.inactive { background:#f1f3f6; color:#667085; }
                .membership-description { min-height:36px; margin:15px 0; color:#8993a7; font-size:12px; line-height:1.5; }
                .membership-benefits { display:grid; gap:10px; padding:14px 0; border-top:1px solid #f0f1f6; border-bottom:1px solid #f0f1f6; }
                .membership-benefit { display:flex; justify-content:space-between; gap:12px; color:#8490a5; font-size:12px; }
                .membership-benefit strong { color:#344057; font-weight:700; text-align:right; }
                .membership-benefit strong.accent { color:#7139d6; }
                .membership-tier-actions { display:flex; gap:7px; margin-top:14px; }
                .membership-action { min-height:36px; display:flex; flex:1; align-items:center; justify-content:center; gap:6px; padding:0 9px; border:0; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer; }
                .membership-action.edit { background:#f0eaff; color:#7139d6; }
                .membership-action.toggle { background:#f3f4f8; color:#667085; }
                .membership-action.delete { flex:0 0 36px; background:#fff0f2; color:#dc3d64; }
                .membership-action:hover { filter:brightness(.97); }
                .membership-empty { padding:55px 20px; text-align:center; color:#a0a9b8; }
                .membership-empty svg { margin:0 auto 12px; color:#cbd5e1; }
                .membership-empty h3 { margin:0; color:#475569; font-size:14px; font-weight:700; }
                .membership-empty p { margin:7px 0 0; color:#9aa3b3; font-size:12px; }
                .membership-modal-backdrop { position:fixed; inset:0; z-index:50; display:grid; place-items:center; padding:20px; background:rgba(30,41,59,.48); backdrop-filter:blur(4px); }
                .membership-modal { width:100%; max-width:680px; max-height:90vh; overflow-y:auto; border-radius:16px; background:white; box-shadow:0 20px 60px rgba(30,41,59,.22); }
                .membership-modal-header { position:sticky; top:0; z-index:2; display:flex; align-items:center; justify-content:space-between; padding:20px 22px; border-bottom:1px solid #f0f1f6; background:white; }
                .membership-modal-header h2 { margin:0; color:#202a40; font-size:18px; }
                .membership-modal-header p { margin:5px 0 0; color:#9aa3b3; font-size:12px; }
                .membership-modal-close { width:34px; height:34px; display:grid; place-items:center; border:0; border-radius:8px; background:#f5f6fa; color:#667085; cursor:pointer; }
                .membership-form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; padding:22px; }
                .membership-field { display:flex; flex-direction:column; gap:7px; color:#4b5565; font-size:12px; font-weight:700; }
                .membership-field.full { grid-column:1/-1; }
                .membership-field input, .membership-field textarea { width:100%; min-height:42px; padding:10px 12px; border:1px solid #e3e7ef; border-radius:9px; outline:none; background:#fbfbff; color:#354158; font:inherit; font-size:12px; resize:vertical; }
                .membership-field input:focus, .membership-field textarea:focus { border-color:#7139d6; box-shadow:0 0 0 3px rgba(113,57,214,.09); }
                .membership-checks { grid-column:1/-1; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; }
                .membership-check-row { display:flex; align-items:center; gap:9px; padding:13px 10px; border-radius:10px; background:#f7f8fc; color:#4b5565; font-size:11px; font-weight:650; cursor:pointer; }
                .membership-check-row input { accent-color:#7139d6; }
                .membership-modal-actions { grid-column:1/-1; display:flex; justify-content:flex-end; gap:10px; padding-top:16px; border-top:1px solid #f0f1f6; }
                .membership-modal-actions button { min-height:42px; display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:0 16px; border-radius:9px; font-size:12px; font-weight:700; cursor:pointer; }
                .membership-cancel { border:1px solid #e3e7ef; background:white; color:#667085; }
                .membership-submit { border:0; background:#7139d6; color:white; }
                .membership-submit:disabled { opacity:.6; cursor:not-allowed; }
                @media (max-width:1050px) { .membership-tier-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
                @media (max-width:800px) {
                    .membership-page { padding:18px 13px; }
                    .membership-header { align-items:flex-start; flex-direction:column; }
                    .membership-header h1 { font-size:22px; }
                    .membership-header-actions { width:100%; }
                    .membership-create, .membership-refresh-header { flex:1; }
                    .membership-stats { grid-template-columns:1fr; }
                    .membership-container-header, .membership-toolbar { align-items:stretch; flex-direction:column; }
                    .membership-toolbar { padding:16px; }
                    .membership-search { width:100%; }
                    .membership-filter-group { flex-wrap:wrap; }
                    .membership-tier-grid { grid-template-columns:1fr; padding:14px; }
                    .membership-form { grid-template-columns:1fr; }
                    .membership-field.full, .membership-checks, .membership-modal-actions { grid-column:1; }
                    .membership-checks { grid-template-columns:1fr; }
                }
            `}</style>

            <header className="membership-header">
                <div>
                    <div className="membership-breadcrumb">Dashboard <span>/</span> Membership</div>
                    <h1>Membership Management</h1>
                    <p>Create and manage VIP tiers and customer benefits.</p>
                </div>
                <div className="membership-header-actions">
                    <button
                        type="button"
                        onClick={fetchTiers}
                        disabled={loading}
                        className="membership-refresh-header"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </button>
                    <button onClick={openCreateForm} className="membership-create">
                        <Plus size={16} /> Add Tier
                    </button>
                </div>
            </header>

            <div className="membership-stats">
                <div className="membership-stat">
                    <div className="membership-stat-icon purple"><Crown size={21} /></div>
                    <div className="membership-stat-copy"><p>Total Tiers</p><h2>{stats.total}</h2><span>Membership levels</span></div>
                </div>
                <div className="membership-stat">
                    <div className="membership-stat-icon green"><CheckCircle size={21} /></div>
                    <div className="membership-stat-copy"><p>Active Tiers</p><h2>{stats.active}</h2><span>Available to customers</span></div>
                </div>
                <div className="membership-stat">
                    <div className="membership-stat-icon gray"><Ban size={21} /></div>
                    <div className="membership-stat-copy"><p>Inactive Tiers</p><h2>{stats.inactive}</h2><span>Not currently available</span></div>
                </div>
            </div>

            <section className="membership-container">
                <div className="membership-container-header">
                    <div>
                        <h2>Membership Tier Directory</h2>
                        <p>Search, filter, and manage tier benefits.</p>
                    </div>
                    <span className="membership-container-count">{filteredTiers.length} found</span>
                </div>
                <div className="membership-toolbar">
                    <div className="membership-search">
                        <Search size={17} />
                        <input
                            type="search"
                            placeholder="Search tier name or description..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <div className="membership-filter-group">
                        {["all", "active", "inactive"].map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => setFilter(item)}
                                className={`membership-filter ${filter === item ? "active" : ""}`}
                            >
                                {item}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={fetchTiers}
                            className="membership-refresh"
                            title="Refresh membership tiers"
                            disabled={loading}
                        >
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="membership-empty">
                        <Loader2 className="animate-spin" size={32} />
                    </div>
                ) : filteredTiers.length === 0 ? (
                    <div className="membership-empty">
                        <Crown size={42} />
                        <h3>{tiers.length === 0 ? "No membership tiers found" : "No matching tiers found"}</h3>
                        <p>{tiers.length === 0 ? "Create your first membership tier." : "Try another search or filter."}</p>
                    </div>
                ) : (
                    <div className="membership-tier-grid">
                        {filteredTiers.map((tier) => (
                            <article key={tier._id} className="membership-tier-card">
                                <div className="membership-tier-top">
                                    <div className="membership-tier-identity">
                                        <div className="membership-tier-icon"><Crown size={21} /></div>
                                        <div>
                                            <h3>{tier.name}</h3>
                                            <span>{tier.slug}</span>
                                        </div>
                                    </div>
                                    <span className={`membership-status ${tier.isActive ? "active" : "inactive"}`}>
                                        {tier.isActive ? "Active" : "Inactive"}
                                    </span>
                                </div>
                                <p className="membership-description">
                                    {tier.description || "No description available"}
                                </p>
                                <div className="membership-benefits">
                                    <div className="membership-benefit">
                                        <span>Minimum spending</span>
                                        <strong>₹{Number(tier.minLifetimeSpend || 0).toLocaleString("en-IN")}</strong>
                                    </div>
                                    <div className="membership-benefit">
                                        <span>Reward multiplier</span>
                                        <strong className="accent">{tier.rewardMultiplier}x</strong>
                                    </div>
                                    <div className="membership-benefit">
                                        <span>Discount</span>
                                        <strong>{tier.discountPercentage}%</strong>
                                    </div>
                                    <div className="membership-benefit">
                                        <span>Free shipping</span>
                                        <strong>{tier.freeShipping ? "Included" : "Not included"}</strong>
                                    </div>
                                    <div className="membership-benefit">
                                        <span>Priority support</span>
                                        <strong>{tier.prioritySupport ? "Included" : "Not included"}</strong>
                                    </div>
                                </div>
                                <div className="membership-tier-actions">
                                    <button
                                        type="button"
                                        onClick={() => openEditForm(tier)}
                                        className="membership-action edit"
                                    >
                                        <Edit size={15} /> Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleToggleStatus(tier)}
                                        className="membership-action toggle"
                                    >
                                        {tier.isActive ? "Deactivate" : "Activate"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(tier._id)}
                                        className="membership-action delete"
                                        title="Delete tier"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {showForm && (
                <div className="membership-modal-backdrop" onMouseDown={(event) => {
                    if (event.target === event.currentTarget && !saving) setShowForm(false);
                }}>
                    <div className="membership-modal" role="dialog" aria-modal="true" aria-labelledby="membership-modal-title">
                        <div className="membership-modal-header">
                            <div>
                                <h2 id="membership-modal-title">
                                    {editingId ? "Edit Membership Tier" : "Create Membership Tier"}
                                </h2>
                                <p>Configure tier details, spending threshold, and benefits.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowForm(false)}
                                className="membership-modal-close"
                                aria-label="Close"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="membership-form">
                            <label className="membership-field">
                                Tier name
                                <input name="name" value={form.name} onChange={handleChange} placeholder="Gold" required />
                            </label>
                            <label className="membership-field">
                                Slug
                                <input name="slug" value={form.slug} onChange={handleChange} placeholder="gold" required />
                            </label>
                            <label className="membership-field full">
                                Description
                                <textarea name="description" value={form.description} onChange={handleChange} rows="2" />
                            </label>
                            <label className="membership-field">
                                Minimum lifetime spending (₹)
                                <input type="number" name="minLifetimeSpend" min="0" value={form.minLifetimeSpend} onChange={handleChange} required />
                            </label>
                            <label className="membership-field">
                                Reward multiplier
                                <input type="number" name="rewardMultiplier" min="0" step="0.05" value={form.rewardMultiplier} onChange={handleChange} required />
                            </label>
                            <label className="membership-field">
                                Discount percentage (%)
                                <input type="number" name="discountPercentage" min="0" max="100" value={form.discountPercentage} onChange={handleChange} required />
                            </label>
                            <label className="membership-field">
                                Sort order
                                <input type="number" name="sortOrder" min="0" value={form.sortOrder} onChange={handleChange} />
                            </label>
                            <div className="membership-checks">
                                {[
                                    ["freeShipping", "Free Shipping"],
                                    ["prioritySupport", "Priority Support"],
                                    ["isActive", "Active Tier"],
                                ].map(([name, label]) => (
                                    <label key={name} className="membership-check-row">
                                        <input
                                            type="checkbox"
                                            name={name}
                                            checked={form[name]}
                                            onChange={handleChange}
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>
                            <div className="membership-modal-actions">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="membership-cancel"
                                    disabled={saving}
                                >
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="membership-submit">
                                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                    {editingId ? "Update Tier" : "Create Tier"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MembershipManagement;
