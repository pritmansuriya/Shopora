
import { useEffect, useMemo, useState } from "react";
import {
    Search,
    Users,
    UserCheck,
    UserX,
    Mail,
    Phone,
    CalendarDays,
    RefreshCw,
    ShieldCheck,
    CircleCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../services/api";

const Customers = () => {
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    // Fetch customers from backend
    const fetchCustomers = async () => {
        try {
            setLoading(true);

            const { data } = await api.get("/users/customers");

            setCustomers(data.customers || []);
        } catch (error) {
            console.error(
                "Customers error:",
                error.response?.data || error
            );

            toast.error(
                error.response?.data?.message ||
                "Unable to load customers"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomers();
    }, []);

    // Search functionality
    const filteredCustomers = useMemo(() => {
        const value = search.trim().toLowerCase();

        return customers.filter((customer) =>
            customer.name?.toLowerCase().includes(value) ||
            customer.email?.toLowerCase().includes(value) ||
            customer.phone?.toLowerCase().includes(value)
        );
    }, [customers, search]);

    const activeCount = customers.filter(
        (customer) => customer.status === "active"
    ).length;

    const blockedCount = customers.filter(
        (customer) => customer.status === "blocked"
    ).length;

    const stats = [
        {
            title: "Total Customers",
            value: customers.length,
            description: "All registered accounts",
            icon: Users,
            color: "purple",
        },
        {
            title: "Active Customers",
            value: activeCount,
            description: "Accounts with active access",
            icon: UserCheck,
            color: "green",
        },
        {
            title: "Blocked Customers",
            value: blockedCount,
            description: "Restricted accounts",
            icon: UserX,
            color: "red",
        },
    ];

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    return (
        <div className="customers-page">
            <style>{`
                .customers-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    box-sizing: border-box;
                    font-family: Inter, system-ui, sans-serif;
                }
                .customers-page *, .customers-page *::before, .customers-page *::after { box-sizing: border-box; }
                .customers-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 26px; }
                .customers-breadcrumb { margin-bottom: 10px; color: #94a3b8; font-size: 13px; }
                .customers-breadcrumb span { margin: 0 8px; color: #c4b5fd; }
                .customers-header h1 { margin: 0; color: #172033; font-size: 28px; font-weight: 800; }
                .customers-header p { margin: 8px 0 0; color: #8993a7; font-size: 14px; }
                .customers-refresh { display: inline-flex; min-height: 43px; align-items: center; justify-content: center; gap: 9px; padding: 0 17px; border: 1px solid #edf0f6; border-radius: 10px; background: white; color: #7139d6; font-size: 13px; font-weight: 700; cursor: pointer; }
                .customers-refresh:hover { border-color: #c4b5fd; background: #f5f0ff; }
                .customers-refresh:disabled { cursor: not-allowed; opacity: .6; }
                .customers-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 17px; margin-bottom: 25px; }
                .customers-stat { display: flex; min-width: 0; align-items: flex-start; gap: 13px; padding: 19px 16px; border: 1px solid #edf0f6; border-radius: 15px; background: white; box-shadow: 0 4px 15px rgba(35,27,70,.035); }
                .customers-stat-icon { display: grid; width: 43px; height: 43px; flex: 0 0 43px; place-items: center; border-radius: 12px; }
                .customers-stat-icon.purple { background: #f0eaff; color: #7139d6; }
                .customers-stat-icon.green { background: #e6f9ef; color: #15945c; }
                .customers-stat-icon.red { background: #fff0f0; color: #dc5252; }
                .customers-stat-copy { min-width: 0; }
                .customers-stat-copy p { margin: 1px 0 7px; color: #8490a5; font-size: 12px; font-weight: 600; }
                .customers-stat-copy h2 { margin: 0 0 6px; color: #202a40; font-size: 20px; font-weight: 800; }
                .customers-stat-copy span { color: #a0a9b8; font-size: 10px; }
                .customers-container { overflow: hidden; border: 1px solid #edf0f6; border-radius: 16px; background: white; box-shadow: 0 5px 20px rgba(35,27,70,.035); }
                .customers-container-header { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 23px 24px; border-bottom: 1px solid #f0f1f6; }
                .customers-container-header h2 { margin: 0; color: #202a40; font-size: 18px; font-weight: 800; }
                .customers-container-header p { margin: 6px 0 0; color: #9aa3b3; font-size: 12px; }
                .customers-count { padding: 8px 13px; border-radius: 8px; background: #f1ecff; color: #6d35c9; font-size: 12px; font-weight: 800; white-space: nowrap; }
                .customers-layout { display: grid; grid-template-columns: minmax(0, 1fr) 270px; }
                .customers-main { min-width: 0; padding: 0 24px 24px; }
                .customers-nav { display: flex; flex-wrap: wrap; gap: 7px; padding: 16px 0; border-bottom: 1px solid #f0f1f6; }
                .customers-nav span { display: inline-flex; min-height: 36px; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #d7c8fa; border-radius: 8px; background: #f7f3ff; color: #6d35c9; font-size: 12px; font-weight: 700; }
                .customers-section { padding: 23px 0; }
                .customers-section-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
                .customers-section-icon { display: grid; width: 38px; height: 38px; flex: 0 0 38px; place-items: center; border-radius: 10px; background: #f0eaff; color: #7139d6; }
                .customers-section-heading h3 { margin: 0; color: #202a40; font-size: 16px; font-weight: 800; }
                .customers-section-heading p { margin: 5px 0 0; color: #8993a7; font-size: 12px; }
                .customers-search { position: relative; margin-bottom: 14px; }
                .customers-search svg { position: absolute; top: 50%; left: 13px; color: #9aa3b3; transform: translateY(-50%); pointer-events: none; }
                .customers-search input { width: 100%; min-height: 43px; padding: 0 13px 0 40px; border: 1px solid #e2e6ef; border-radius: 9px; background: white; color: #263248; font: inherit; font-size: 13px; outline: none; }
                .customers-search input:focus { border-color: #9b75e8; box-shadow: 0 0 0 3px rgba(113,57,214,.1); }
                .customers-aside { padding: 24px 20px; border-left: 1px solid #f0f1f6; background: #fcfcfe; }
                .customers-aside-section { padding: 0 0 20px; margin-bottom: 20px; border-bottom: 1px solid #eceef4; }
                .customers-aside-section:last-child { padding-bottom: 0; margin-bottom: 0; border-bottom: 0; }
                .customers-aside-section h3 { margin: 0 0 14px; color: #202a40; font-size: 14px; font-weight: 800; }
                .customers-summary-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f0f1f6; font-size: 12px; }
                .customers-summary-row:last-child { border-bottom: 0; }
                .customers-summary-row span { color: #8993a7; }
                .customers-summary-row strong { color: #334155; text-align: right; }
                .customers-protected { display: flex; align-items: center; gap: 8px; color: #12835a; font-size: 12px; font-weight: 700; }
                .customers-security-copy { margin: 10px 0 0; color: #8993a7; font-size: 11px; line-height: 1.6; }
                .customers-footer { display: flex; justify-content: space-between; gap: 12px; padding: 14px 0 0; color: #8993a7; font-size: 11px; }
                @media (max-width: 900px) {
                    .customers-layout { grid-template-columns: 1fr; }
                    .customers-aside { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 20px; border-top: 1px solid #f0f1f6; border-left: 0; }
                    .customers-aside-section { margin: 0; }
                }
                @media (max-width: 800px) {
                    .customers-page { padding: 18px 13px; }
                    .customers-header h1 { font-size: 22px; }
                    .customers-stats { gap: 10px; }
                    .customers-stat { gap: 9px; padding: 13px 10px; }
                    .customers-stat-icon { width: 35px; height: 35px; flex-basis: 35px; }
                    .customers-stat-copy h2 { font-size: 17px; }
                    .customers-container-header { padding: 17px; }
                    .customers-main { padding: 0 17px 18px; }
                    .customers-aside { padding: 18px 17px; }
                }
                @media (max-width: 560px) {
                    .customers-header { align-items: flex-start; flex-direction: column; }
                    .customers-header h1 { font-size: 20px; }
                    .customers-refresh { width: 100%; }
                    .customers-stats { grid-template-columns: 1fr; }
                    .customers-aside { grid-template-columns: 1fr; }
                    .customers-container-header { align-items: flex-start; }
                    .customers-count { font-size: 11px; }
                    .customers-footer { flex-direction: column; }
                }
            `}</style>

            {/* Page Header */}
            <header className="customers-header">
                <div>
                    <div className="customers-breadcrumb">
                        Dashboard <span>/</span> Customers
                    </div>
                    <h1>Customer Management</h1>
                    <p>Manage registered customers and account access.</p>
                </div>

                <button
                    type="button"
                    onClick={fetchCustomers}
                    disabled={loading}
                    className="customers-refresh"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </header>

            {/* Statistics Grid */}
            <section className="customers-stats">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.title}
                            className="customers-stat"
                        >
                            <div className={`customers-stat-icon ${stat.color}`}>
                                <Icon size={22} />
                            </div>
                            <div className="customers-stat-copy">
                                <p>{stat.title}</p>
                                <h2>{stat.value}</h2>
                                <span>{stat.description}</span>
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* Customer Management Container */}
            <section className="customers-container">
                <div className="customers-container-header">
                    <div>
                        <h2>Customer Overview</h2>
                        <p>View and manage registered customer accounts.</p>
                    </div>
                    <span className="customers-count">Customer directory</span>
                </div>

                <div className="customers-layout">
                    <main className="customers-main">
                        <nav className="customers-nav" aria-label="Customer sections">
                            <span><Users size={15} /> Customer Directory</span>
                        </nav>

                        <section className="customers-section">
                            <div className="customers-section-heading">
                                <span className="customers-section-icon"><Users size={18} /></span>
                                <div>
                                    <h3>All Customers</h3>
                                    <p>View and manage all registered Shopora customers.</p>
                                </div>
                            </div>

                            <div className="customers-search">
                                <Search size={17} />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search customer name, email or phone..."
                                    aria-label="Search customers by name, email, or phone"
                                />
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-left">

                                    <thead className="bg-[#faf9fc]">
                                        <tr className="border-b border-[#f0f1f6] text-[11px] font-bold uppercase tracking-wider text-[#8993a7]">
                                            <th className="px-6 py-4">
                                                Customer Details
                                            </th>

                                            <th className="px-6 py-4">
                                                Contact Information
                                            </th>

                                            <th className="px-6 py-4">
                                                Registration Date
                                            </th>

                                            <th className="px-6 py-4">
                                                Account Status
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-[#f0f1f6]">

                                        {loading ? (
                                            <tr>
                                                <td colSpan="4" className="py-16 text-center">
                                                    <div className="flex flex-col items-center justify-center gap-3">
                                                        <RefreshCw
                                                            size={25}
                                                            className="animate-spin text-[#7139d6]"
                                                        />

                                                        <p className="text-sm font-medium text-[#8993a7]">
                                                            Loading customers...
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : filteredCustomers.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-[#f1ecff] text-[#7139d6]">
                                                            <Users size={25} />
                                                        </div>

                                                        <h3 className="font-bold text-[#202a40]">
                                                            No Customers Found
                                                        </h3>

                                                        <p className="mt-2 text-sm text-[#9aa3b3]">
                                                            {search
                                                                ? "Try searching with another name, email or phone."
                                                                : "No registered customers are available yet."}
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredCustomers.map((customer) => {
                                                const isActive = customer.status === "active";

                                                return (
                                                    <tr
                                                        key={customer._id}
                                                        className="transition hover:bg-[#fcfbff]"
                                                    >
                                                        {/* Customer Details */}
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center gap-3">
                                                                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f0eaff] text-sm font-extrabold text-[#7139d6]">
                                                                    {customer.name
                                                                        ?.charAt(0)
                                                                        ?.toUpperCase() || "U"}
                                                                </div>

                                                                <div className="min-w-0">
                                                                    <p className="truncate text-sm font-bold text-[#263248]">
                                                                        {customer.name || "Unnamed Customer"}
                                                                    </p>

                                                                    <p className="mt-1 text-[11px] text-[#a0a9b8]">
                                                                        ID: {customer._id?.slice(-8) || "N/A"}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Contact */}
                                                        <td className="px-6 py-5">
                                                            <div className="space-y-2">
                                                                <p className="flex items-center gap-2 text-xs font-medium text-[#64748b]">
                                                                    <Mail
                                                                        size={14}
                                                                        className="shrink-0 text-[#9b75e8]"
                                                                    />
                                                                    {customer.email || "No email"}
                                                                </p>

                                                                <p className="flex items-center gap-2 text-xs text-[#94a3b8]">
                                                                    <Phone
                                                                        size={13}
                                                                        className="shrink-0"
                                                                    />
                                                                    {customer.phone || "Not provided"}
                                                                </p>
                                                            </div>
                                                        </td>

                                                        {/* Registration Date */}
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center gap-2 text-xs font-medium text-[#64748b]">
                                                                <CalendarDays
                                                                    size={15}
                                                                    className="shrink-0 text-[#9b75e8]"
                                                                />
                                                                {formatDate(customer.createdAt)}
                                                            </div>
                                                        </td>

                                                        {/* Account Status */}
                                                        <td className="px-6 py-5">
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold ${isActive
                                                                    ? "bg-[#e6f9ef] text-[#15945c]"
                                                                    : "bg-[#fff0f0] text-[#dc5252]"
                                                                    }`}
                                                            >
                                                                {isActive ? (
                                                                    <CircleCheck size={13} />
                                                                ) : (
                                                                    <ShieldCheck size={13} />
                                                                )}

                                                                {isActive ? "Active" : "Blocked"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}

                                    </tbody>
                                </table>
                            </div>

                            {/* Table Footer */}
                            {!loading && (
                                <div className="customers-footer">
                                    <p className="text-xs text-[#8993a7]">
                                        Showing{" "}
                                        <span className="font-bold text-[#334155]">
                                            {filteredCustomers.length}
                                        </span>{" "}
                                        of{" "}
                                        <span className="font-bold text-[#334155]">
                                            {customers.length}
                                        </span>{" "}
                                        customers
                                    </p>

                                    <div className="flex items-center gap-2 text-xs font-medium text-[#15945c]">
                                        <CircleCheck size={14} />
                                        Customer data loaded
                                    </div>
                                </div>
                            )}
                        </section>
                    </main>

                    <aside className="customers-aside">
                        <section className="customers-aside-section">
                            <h3>Customer Summary</h3>
                            <div className="customers-summary-row"><span>Total customers</span><strong>{customers.length}</strong></div>
                            <div className="customers-summary-row"><span>Active</span><strong>{activeCount}</strong></div>
                            <div className="customers-summary-row"><span>Blocked</span><strong>{blockedCount}</strong></div>
                            <div className="customers-summary-row"><span>Currently shown</span><strong>{filteredCustomers.length}</strong></div>
                        </section>
                        <section className="customers-aside-section">
                            <h3>Account Security</h3>
                            <div className="customers-protected"><CircleCheck size={15} /> Protected Admin Access</div>
                            <p className="customers-security-copy">
                                Customer data is available only to authenticated administrators. Passwords are excluded from the customer API response.
                            </p>
                        </section>
                    </aside>
                </div>
            </section>
        </div>
    );
};

export default Customers;
