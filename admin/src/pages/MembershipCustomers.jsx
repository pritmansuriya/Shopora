
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";
import {
    Users,
    RefreshCw,
    Search,
    Crown,
    Loader2,
    RotateCw,
} from "lucide-react";

const MembershipCustomers = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [recalculatingId, setRecalculatingId] = useState(null);

    const getErrorMessage = (error) =>
        error.response?.data?.message ||
        error.message ||
        "Something went wrong";

    // FETCH MEMBERSHIP CUSTOMERS
    const fetchCustomers = async () => {
        try {
            setLoading(true);

            const response = await api.get("/admin/membership/customers");

            const data = response.data;

            setCustomers(
                data.customers ||
                data.membershipCustomers ||
                data.data?.customers ||
                []
            );
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    // RECALCULATE CUSTOMER MEMBERSHIP
    const handleRecalculate = async (userId) => {
        try {
            setRecalculatingId(userId);

            await api.post(
                `/admin/membership/recalculate/${userId}`,
                {}
            );

            toast.success("Customer membership recalculated");

            await fetchCustomers();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setRecalculatingId(null);
        }
    };

    // SEARCH CUSTOMERS
    const filteredCustomers = customers.filter((item) => {
        const user = item.user || {};

        const searchText = [
            user.name,
            user.email,
            user.phone,
            item.tier?.name,
            item.tier?.slug,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return searchText.includes(search.toLowerCase());
    });

    return (
        <div className="membership-customers-page">
            <style>{`
                .membership-customers-page {
                    width:100%; min-height:100vh; padding:28px;
                    background:#f5f6fc; color:#1e293b;
                    box-sizing:border-box; font-family:Inter,system-ui,sans-serif;
                }
                .membership-customers-page * { box-sizing:border-box; }
                .mc-header { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:26px; }
                .mc-breadcrumb { margin-bottom:10px; color:#94a3b8; font-size:13px; }
                .mc-breadcrumb span { margin:0 8px; color:#c4b5fd; }
                .mc-header h1 { margin:0; color:#172033; font-size:28px; font-weight:800; }
                .mc-header p { margin:8px 0 0; color:#8993a7; font-size:14px; }
                .mc-refresh-header { display:inline-flex; min-height:43px; align-items:center; justify-content:center; gap:8px; padding:0 16px; border:1px solid #edf0f6; border-radius:10px; background:white; color:#7139d6; font-size:13px; font-weight:700; cursor:pointer; }
                .mc-refresh-header:hover { border-color:#c4b5fd; background:#f5f0ff; }
                .mc-refresh-header:disabled { cursor:not-allowed; opacity:.55; }
                .mc-stats { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:17px; margin-bottom:25px; }
                .mc-stat { display:flex; align-items:flex-start; gap:13px; min-width:0; padding:19px 16px; border:1px solid #edf0f6; border-radius:15px; background:white; box-shadow:0 4px 15px rgba(35,27,70,.035); }
                .mc-stat-icon { display:grid; width:43px; height:43px; flex:0 0 43px; place-items:center; border-radius:12px; }
                .mc-stat-icon.purple { background:#f0eaff; color:#7139d6; }
                .mc-stat-icon.green { background:#e6f9ef; color:#15945c; }
                .mc-stat-copy p { margin:1px 0 7px; color:#8490a5; font-size:12px; font-weight:600; }
                .mc-stat-copy h2 { margin:0 0 6px; color:#202a40; font-size:20px; font-weight:800; }
                .mc-stat-copy span { color:#a0a9b8; font-size:10px; }
                .mc-container { overflow:hidden; border:1px solid #edf0f6; border-radius:16px; background:white; box-shadow:0 5px 20px rgba(35,27,70,.035); }
                .mc-container-header { display:flex; align-items:center; justify-content:space-between; gap:15px; padding:23px 24px; border-bottom:1px solid #f0f1f6; }
                .mc-container-header h2 { margin:0; color:#202a40; font-size:18px; font-weight:800; }
                .mc-container-header p { margin:6px 0 0; color:#9aa3b3; font-size:12px; }
                .mc-count { color:#667085; font-size:12px; }
                .mc-toolbar { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:18px 24px; border-bottom:1px solid #f0f1f6; }
                .mc-search { position:relative; width:min(420px,100%); }
                .mc-search svg { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#94a3b8; }
                .mc-search input { width:100%; height:42px; padding:0 12px 0 40px; border:1px solid #e3e7ef; border-radius:9px; outline:none; background:#fbfbff; color:#354158; font-size:12px; }
                .mc-search input:focus { border-color:#7139d6; box-shadow:0 0 0 3px rgba(113,57,214,.09); }
                .mc-refresh { width:36px; height:36px; display:grid; place-items:center; border:1px solid #e7e9f0; border-radius:8px; background:white; color:#667085; cursor:pointer; }
                .mc-table-wrap { overflow-x:auto; }
                .mc-table { width:100%; min-width:850px; border-collapse:collapse; text-align:left; }
                .mc-table th { padding:13px 16px; border-bottom:1px solid #f0f1f6; background:#fafaff; color:#8d96a8; font-size:10px; text-transform:uppercase; letter-spacing:.04em; }
                .mc-table td { padding:15px 16px; border-bottom:1px solid #f5f6fa; color:#475569; font-size:12px; }
                .mc-table tbody tr:last-child td { border-bottom:0; }
                .mc-table tbody tr:hover { background:#fbfbfe; }
                .mc-customer-cell { display:flex; align-items:center; gap:10px; min-width:190px; }
                .mc-customer-avatar { display:grid; width:38px; height:38px; flex:0 0 38px; place-items:center; border-radius:10px; background:#f0eaff; color:#7139d6; font-size:14px; font-weight:800; }
                .mc-customer-cell strong { display:block; color:#29344a; }
                .mc-customer-cell span { display:block; margin-top:4px; color:#8993a7; font-size:11px; }
                .mc-customer-cell small { display:block; margin-top:3px; color:#a0a9b8; font-size:10px; }
                .mc-tier-badge { display:inline-flex; align-items:center; gap:6px; padding:6px 9px; border-radius:999px; background:#f0eaff; color:#7139d6; font-size:11px; font-weight:700; white-space:nowrap; }
                .mc-multiplier { color:#7139d6; font-weight:800; }
                .mc-recalculate { min-height:34px; display:inline-flex; align-items:center; gap:7px; padding:0 10px; border:0; border-radius:8px; background:#f0eaff; color:#7139d6; font-size:11px; font-weight:700; white-space:nowrap; cursor:pointer; }
                .mc-recalculate:hover { background:#e8ddff; }
                .mc-recalculate:disabled { opacity:.45; cursor:not-allowed; }
                .mc-empty { padding:55px 20px; text-align:center; color:#a0a9b8; }
                .mc-empty svg { margin:0 auto 12px; color:#cbd5e1; }
                .mc-empty h3 { margin:0; color:#475569; font-size:14px; font-weight:700; }
                .mc-empty p { margin:7px 0 0; color:#9aa3b3; font-size:12px; }
                @media (max-width:800px) {
                    .membership-customers-page { padding:18px 13px; }
                    .mc-header { align-items:flex-start; flex-direction:column; }
                    .mc-header h1 { font-size:22px; }
                    .mc-refresh-header { width:100%; }
                    .mc-stats { grid-template-columns:1fr; }
                    .mc-container-header, .mc-toolbar { align-items:stretch; flex-direction:column; }
                    .mc-toolbar { padding:16px; }
                    .mc-search { width:100%; }
                }
            `}</style>

            <header className="mc-header">
                <div>
                    <div className="mc-breadcrumb">Dashboard <span>/</span> Membership Customers</div>
                    <h1>Membership Customers</h1>
                    <p>View and manage customer VIP memberships.</p>
                </div>
                <button
                    type="button"
                    onClick={fetchCustomers}
                    disabled={loading}
                    className="mc-refresh-header"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </header>

            <div className="mc-stats">
                <div className="mc-stat">
                    <div className="mc-stat-icon purple"><Users size={21} /></div>
                    <div className="mc-stat-copy">
                        <p>Total Membership Customers</p>
                        <h2>{customers.length}</h2>
                        <span>Customer membership records</span>
                    </div>
                </div>
                <div className="mc-stat">
                    <div className="mc-stat-icon green"><Crown size={21} /></div>
                    <div className="mc-stat-copy">
                        <p>Active Membership Customers</p>
                        <h2>{customers.filter((item) => item.tier?.isActive).length}</h2>
                        <span>Assigned to active tiers</span>
                    </div>
                </div>
            </div>

            <section className="mc-container">
                <div className="mc-container-header">
                    <div>
                        <h2>Customer Directory</h2>
                        <p>Search and manage customer membership details.</p>
                    </div>
                    <span className="mc-count">{filteredCustomers.length} found</span>
                </div>
                <div className="mc-toolbar">
                    <div className="mc-search">
                        <Search size={17} />
                        <input  
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by customer name, email or tier..."
                        />
                    </div>
                    <button
                        type="button"
                        onClick={fetchCustomers}
                        className="mc-refresh"
                        title="Refresh membership customers"
                        disabled={loading}
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>

                {loading ? (
                    <div className="mc-empty">
                        <Loader2 className="animate-spin" size={32} />
                    </div>
                ) : filteredCustomers.length === 0 ? (
                    <div className="mc-empty">
                        <Users size={42} />
                        <h3>{customers.length ? "No matching customers found" : "No membership customers found"}</h3>
                        <p>{customers.length ? "Try another search." : "Membership customers will appear here."}</p>
                    </div>
                ) : (
                    <div className="mc-table-wrap">
                        <table className="mc-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Membership</th>
                                    <th>Lifetime Spend</th>
                                    <th>Reward Multiplier</th>
                                    <th>Last Evaluated</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCustomers.map((item) => {
                                    const user = item.user || {};
                                    const tier = item.tier || {};

                                    return (
                                        <tr key={item._id}>
                                            <td>
                                                <div className="mc-customer-cell">
                                                    <div className="mc-customer-avatar">
                                                        {(user.name || "U").charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <strong>{user.name || "Unknown Customer"}</strong>
                                                        <span>{user.email || "-"}</span>
                                                        {user.phone && <small>{user.phone}</small>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="mc-tier-badge">
                                                    <Crown size={13} />
                                                    {tier.name || "No Tier"}
                                                </span>
                                            </td>
                                            <td style={{ fontWeight: 700, color: "#344057" }}>
                                                ₹{Number(item.lifetimeSpend || 0).toLocaleString("en-IN")}
                                            </td>
                                            <td>
                                                <span className="mc-multiplier">{tier.rewardMultiplier ?? 1}x</span>
                                            </td>
                                            <td>
                                                {item.lastEvaluatedAt
                                                    ? new Date(item.lastEvaluatedAt).toLocaleDateString("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    })
                                                    : "-"}
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRecalculate(user._id)}
                                                    disabled={!user._id || recalculatingId === user._id}
                                                    className="mc-recalculate"
                                                >
                                                    {recalculatingId === user._id
                                                        ? <Loader2 size={15} className="animate-spin" />
                                                        : <RotateCw size={15} />}
                                                    Recalculate
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
};

export default MembershipCustomers;
