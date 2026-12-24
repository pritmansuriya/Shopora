
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  DollarSign,
  ShoppingBag,
  Package,
  Users,
  TrendingUp,
  ArrowUpRight,
  ArrowRight,
  Clock,
  CheckCircle,
  Truck,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import API from "../services/api";

// ========================================
// HELPERS
// ========================================

const formatCurrency = (amount) => {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
};

const formatRelativeTime = (date) => {
  if (!date) return "Recently";

  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

  if (Number.isNaN(seconds) || seconds < 0) return "Recently";
  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

// ========================================
// STATUS BADGE
// ========================================

const StatusBadge = ({ status }) => {
  const styles = {
    Delivered: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    Processing: "bg-blue-50 text-blue-700 ring-blue-100",
    Confirmed: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    Shipped: "bg-cyan-50 text-cyan-700 ring-cyan-100",
    Pending: "bg-amber-50 text-amber-700 ring-amber-100",
    Cancelled: "bg-red-50 text-red-700 ring-red-100",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${styles[status] || "bg-gray-100 text-gray-600 ring-gray-200"
        }`}
    >
      {status || "Unknown"}
    </span>
  );
};

// ========================================
// STAT CARD
// ========================================

const StatCard = ({ stat }) => {
  const Icon = stat.icon;

  return (
    <div className="dashboard-stat">
      <div className={`dashboard-stat-icon ${stat.iconBg}`}>
        <Icon size={21} />
      </div>
      <div className="dashboard-stat-copy">
        <p>{stat.title}</p>
        <h2>{stat.value}</h2>
        <span>{stat.description}</span>
      </div>
    </div>
  );
};

// ========================================
// ACTIVITY ICON HELPER
// ========================================

const getActivityStyle = (status) => {
  switch (status) {
    case "Delivered":
      return {
        icon: CheckCircle,
        color: "bg-emerald-100 text-emerald-600",
      };

    case "Shipped":
      return {
        icon: Truck,
        color: "bg-blue-100 text-blue-600",
      };

    case "Cancelled":
      return {
        icon: AlertCircle,
        color: "bg-red-100 text-red-600",
      };

    case "Processing":
    case "Confirmed":
      return {
        icon: ShoppingBag,
        color: "bg-violet-100 text-violet-600",
      };

    default:
      return {
        icon: Clock,
        color: "bg-amber-100 text-amber-600",
      };
  }
};

// ========================================
// ADMIN DASHBOARD
// ========================================

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [orders, setOrders] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [activities, setActivities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ========================================
  // FETCH DASHBOARD DATA
  // ========================================

  const fetchDashboard = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const { data } = await API.get("/orders/dashboard");

      if (!data.success) {
        throw new Error(data.message || "Unable to load dashboard");
      }

      const dashboardStats = data.stats || {};

      // Statistics cards
      setStats([
        {
          title: "Total Revenue",
          value: formatCurrency(dashboardStats.totalRevenue),
          description: "Delivered & paid orders",
          icon: DollarSign,
          iconBg: "purple",
        },
        {
          title: "Total Orders",
          value: Number(dashboardStats.totalOrders || 0).toLocaleString("en-IN"),
          description: "All orders in your store",
          icon: ShoppingBag,
          iconBg: "blue",
        },
        {
          title: "Total Products",
          value: Number(dashboardStats.totalProducts || 0).toLocaleString("en-IN"),
          description: "Products in your catalog",
          icon: Package,
          iconBg: "amber",
        },
        {
          title: "Total Customers",
          value: Number(dashboardStats.totalCustomers || 0).toLocaleString("en-IN"),
          description: "Registered user accounts",
          icon: Users,
          iconBg: "green",
        },
      ]);

      // Sales graph
      setSalesData(data.salesData || []);

      // Recent orders
      setOrders(data.recentOrders || []);

      // Top-selling products
      const productColors = [
        "bg-violet-500",
        "bg-blue-500",
        "bg-pink-500",
        "bg-amber-500",
      ];

      setTopProducts(
        (data.topProducts || []).map((product, index) => ({
          ...product,
          color: productColors[index % productColors.length],
        }))
      );

      // Recent activity
      setActivities(data.activities || []);

      setError("");
    } catch (err) {
      console.error("Dashboard fetch error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial fetch + auto refresh every 30 seconds
  useEffect(() => {
    fetchDashboard(true);

    const interval = setInterval(() => {
      fetchDashboard(false);
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchDashboard]);

  // ========================================
  // LOADING UI
  // ========================================

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-slate-50/70">
        <div className="mb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
            Overview
          </p>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-[30px]">
            Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Loading your store analytics...
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-lg border border-slate-200 bg-white p-5"
            >
              <div className="h-10 w-10 rounded-lg bg-slate-100" />
              <div className="mt-6 h-3 w-24 rounded bg-slate-100" />
              <div className="mt-3 h-7 w-32 rounded bg-slate-100" />
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="h-[360px] animate-pulse rounded-lg border border-slate-200 bg-white xl:col-span-2" />
          <div className="h-[360px] animate-pulse rounded-lg border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  // ========================================
  // ERROR UI
  // ========================================

  if (error && stats.length === 0) {
    return (
      <div className="min-h-[70vh] bg-slate-50/70">
        <div className="mb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
            Overview
          </p>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-[30px]">
            Dashboard
          </h1>
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
            <AlertCircle size={24} />
          </div>

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Unable to load dashboard
          </h2>

          <p className="mt-2 text-sm text-slate-500">{error}</p>

          <button
            onClick={() => fetchDashboard(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ========================================  
  // MAIN DASHBOARD
  // ========================================

  return (
    <div className="dashboard-page">
      <style>{`
        .dashboard-page {
          width: 100%;
          min-height: 100vh;
          padding: 28px;
          background: #f5f6fc;
          color: #1e293b;
          font-family: "Manrope", system-ui, sans-serif;
        }
        .dashboard-page *, .dashboard-page *::before, .dashboard-page *::after { box-sizing: border-box; }
        .dashboard-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 26px; }
        .dashboard-breadcrumb { margin-bottom: 10px; color: #94a3b8; font-size: 13px; }
        .dashboard-breadcrumb span { margin: 0 8px; color: #c4b5fd; }
        .dashboard-header h1 { margin: 0; color: #172033; font-size: 28px; font-weight: 800; }
        .dashboard-header p { margin: 8px 0 0; color: #8993a7; font-size: 14px; }
        .dashboard-refresh { display: inline-flex; min-height: 43px; align-items: center; justify-content: center; gap: 9px; padding: 0 17px; border: 1px solid #edf0f6; border-radius: 10px; background: white; color: #7139d6; font-size: 13px; font-weight: 700; cursor: pointer; }
        .dashboard-refresh:hover { border-color: #c4b5fd; background: #f5f0ff; }
        .dashboard-refresh:disabled { cursor: not-allowed; opacity: .6; }
        .dashboard-stats { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 17px; }
        .dashboard-stat { display: flex; min-width: 0; align-items: flex-start; gap: 13px; padding: 19px 16px; border: 1px solid #edf0f6; border-radius: 15px; background: white; box-shadow: 0 4px 15px rgba(35,27,70,.035); }
        .dashboard-stat-icon { display: grid; width: 43px; height: 43px; flex: 0 0 43px; place-items: center; border-radius: 12px; }
        .dashboard-stat-icon.purple { background: #f0eaff; color: #7139d6; }
        .dashboard-stat-icon.blue { background: #e9f3ff; color: #3182ce; }
        .dashboard-stat-icon.amber { background: #fff5d9; color: #c77608; }
        .dashboard-stat-icon.green { background: #e6f9ef; color: #15945c; }
        .dashboard-stat-copy { min-width: 0; }
        .dashboard-stat-copy p { margin: 1px 0 7px; color: #8490a5; font-size: 12px; font-weight: 600; }
        .dashboard-stat-copy h2 { overflow-wrap: anywhere; margin: 0 0 6px; color: #202a40; font-size: 20px; font-weight: 800; }
        .dashboard-stat-copy span { color: #a0a9b8; font-size: 10px; }
        .dashboard-content-grid { display: grid; grid-template-columns: minmax(0,2fr) minmax(280px,1fr); gap: 20px; margin-top: 25px; }
        .dashboard-panel { min-width: 0; overflow: hidden; border: 1px solid #edf0f6; border-radius: 16px; background: white; box-shadow: 0 5px 20px rgba(35,27,70,.035); }
        .dashboard-chart-panel, .dashboard-activity-panel, .dashboard-top-products { padding: 20px; }
        .dashboard-panel-header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding-bottom: 16px; margin-bottom: 17px; border-bottom: 1px solid #f0f1f6; }
        .dashboard-panel-header h2 { margin: 0; color: #202a40; font-size: 16px; font-weight: 800; }
        .dashboard-panel-header p { margin: 5px 0 0; color: #9aa3b3; font-size: 11px; }
        .dashboard-orders-panel { margin-top: 24px; }
        .dashboard-orders-header { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 23px 24px; border-bottom: 1px solid #f0f1f6; }
        .dashboard-orders-header h2 { margin: 0; color: #202a40; font-size: 16px; font-weight: 800; }
        .dashboard-orders-header p { margin: 5px 0 0; color: #9aa3b3; font-size: 11px; }
        .dashboard-view-orders { display: inline-flex; align-items: center; gap: 8px; padding: 9px 12px; border-radius: 9px; transition: background-color .18s ease, color .18s ease; }
        .dashboard-view-orders:hover { background: #f5f0ff; }
        .dashboard-orders-table-wrap { overflow-x: auto; padding: 0 14px 14px; }
        .dashboard-orders-table { width: 100%; min-width: 900px; table-layout: fixed; border-collapse: collapse; text-align: left; }
        .dashboard-orders-table thead { background: #faf9fc; }
        .dashboard-orders-table th { padding: 13px 12px; border-bottom: 1px solid #f0f1f6; color: #8993a7; font-size: 10px; font-weight: 700; letter-spacing: .08em; white-space: nowrap; }
        .dashboard-orders-table td { padding: 14px 12px; border-bottom: 1px solid #f0f1f6; color: #475569; font-size: 12px; line-height: 1.45; vertical-align: middle; }
        .dashboard-orders-table tr:last-child td { border-bottom: 0; }
        .dashboard-orders-table tbody tr { transition: background-color .18s ease; }
        .dashboard-orders-table tbody tr:hover { background: #fcfbff; }
        .dashboard-orders-table th:nth-child(1), .dashboard-orders-table td:nth-child(1) { width: 24%; overflow-wrap: anywhere; }
        .dashboard-orders-table th:nth-child(2), .dashboard-orders-table td:nth-child(2) { width: 20%; }
        .dashboard-orders-table th:nth-child(3), .dashboard-orders-table td:nth-child(3) { width: 25%; overflow-wrap: anywhere; }
        .dashboard-orders-table th:nth-child(4), .dashboard-orders-table td:nth-child(4) { width: 12%; white-space: nowrap; }
        .dashboard-orders-table th:nth-child(5), .dashboard-orders-table td:nth-child(5) { width: 12%; white-space: nowrap; }
        .dashboard-orders-table th:nth-child(6), .dashboard-orders-table td:nth-child(6) { width: 7%; text-align: center; }
        .dashboard-orders-customer { margin: 0; color: #334155; font-size: 12px; font-weight: 600; }
        .dashboard-orders-email { margin: 4px 0 0; color: #94a3b8; font-size: 11px; overflow-wrap: anywhere; }
        .dashboard-top-products { margin-top: 22px; }
        .dashboard-top-products .dashboard-panel-header { display: block; }
        @media (max-width: 1100px) {
          .dashboard-stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .dashboard-content-grid { grid-template-columns: minmax(0,1.7fr) minmax(250px,1fr); gap: 16px; }
        }
        @media (max-width: 800px) {
          .dashboard-page { padding: 18px 13px; }
          .dashboard-header h1 { font-size: 22px; }
          .dashboard-stat { gap: 9px; padding: 13px 10px; }
          .dashboard-stat-icon { width: 35px; height: 35px; flex-basis: 35px; }
          .dashboard-stat-copy h2 { font-size: 17px; }
          .dashboard-chart-panel, .dashboard-activity-panel, .dashboard-top-products { padding: 17px; }
          .dashboard-orders-header { padding: 19px; }
          .dashboard-orders-table-wrap { padding: 0 10px 10px; }
          .dashboard-orders-table { min-width: 820px; }
          .dashboard-orders-table th, .dashboard-orders-table td { padding: 12px 10px; }
        }
        @media (max-width: 640px) {
          .dashboard-header { align-items: flex-start; flex-direction: column; }
          .dashboard-header h1 { font-size: 20px; }
          .dashboard-refresh { width: 100%; }
          .dashboard-stats, .dashboard-content-grid { grid-template-columns: 1fr; }
          .dashboard-panel-header { align-items: flex-start; }
          .dashboard-orders-header { align-items: flex-start; flex-direction: column; gap: 12px; }
          .dashboard-view-orders { padding: 8px 10px; }
        }
        .dashboard-page {
          min-height: 0;
          padding: 0;
          background: transparent;
        }
        .dashboard-header {
          position: relative;
          overflow: hidden;
          align-items: center;
          padding: 25px 28px;
          border: 1px solid #e9e7f5;
          border-radius: 20px;
          background: radial-gradient(ellipse at 93% 15%, rgba(139, 112, 239, .24), transparent 38%), linear-gradient(115deg, #fff 0%, #f1edff 100%);
          box-shadow: 0 10px 30px rgba(58, 42, 115, .07);
        }
        .dashboard-breadcrumb {
          margin-bottom: 8px;
          color: #7457d8;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .13em;
          text-transform: uppercase;
        }
        .dashboard-breadcrumb span { color: #c7bdf1; }
        .dashboard-header h1 { color: #211b3a; font-size: 29px; font-weight: 800; letter-spacing: -.045em; }
        .dashboard-header p { margin-top: 6px; color: #716c83; font-size: 13px; }
        .dashboard-refresh {
          border-color: #694bd6;
          border-radius: 11px;
          background: #694bd6;
          color: white;
          box-shadow: 0 7px 16px rgba(105, 75, 214, .2);
          transition: transform .18s ease, background-color .18s ease, box-shadow .18s ease;
        }
        .dashboard-refresh:hover {
          border-color: #5639c2;
          background: #5639c2;
          color: white;
          box-shadow: 0 9px 20px rgba(105, 75, 214, .26);
          transform: translateY(-1px);
        }
        .dashboard-stats { gap: 15px; }
        .dashboard-stat {
          position: relative;
          min-height: 125px;
          align-items: center;
          gap: 15px;
          padding: 20px 18px;
          border-color: #eaecf3;
          border-radius: 17px;
          box-shadow: 0 5px 18px rgba(29, 35, 61, .035);
          transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
        }
        .dashboard-stat:hover {
          transform: translateY(-3px);
          border-color: #dcd6f5;
          box-shadow: 0 12px 25px rgba(29, 35, 61, .08);
        }
        .dashboard-stat-icon { width: 46px; height: 46px; flex-basis: 46px; border-radius: 14px; }
        .dashboard-stat-copy p { color: #737c91; font-size: 11px; font-weight: 700; }
        .dashboard-stat-copy h2 { color: #20263b; font-size: 22px; letter-spacing: -.035em; }
        .dashboard-stat-copy span { color: #9aa1b1; font-size: 10px; }
        .dashboard-content-grid { gap: 17px; margin-top: 20px; }
        .dashboard-panel {
          border-color: #eaecf3;
          border-radius: 18px;
          box-shadow: 0 6px 22px rgba(29, 35, 61, .04);
        }
        .dashboard-chart-panel, .dashboard-activity-panel, .dashboard-top-products { padding: 21px; }
        .dashboard-panel-header { border-bottom-color: #f0f1f6; }
        .dashboard-panel-header h2, .dashboard-orders-header h2 { color: #28213f; font-size: 15px; font-weight: 800; letter-spacing: -.02em; }
        .dashboard-panel-header p, .dashboard-orders-header p { color: #89849a; }
        .dashboard-orders-panel { margin-top: 20px; }
        .dashboard-orders-header { padding: 20px 22px; }
        .dashboard-orders-table thead { background: #f8f8fc; }
        .dashboard-orders-table th { color: #81899c; font-size: 9px; }
        .dashboard-orders-table td { color: #4c5367; }
        .dashboard-orders-table tbody tr:hover { background: #faf9ff; }
        .dashboard-view-orders { color: #6849d2; }
        .dashboard-top-products { margin-top: 20px; }
        @media (max-width: 800px) {
          .dashboard-header { padding: 21px; }
          .dashboard-stat { min-height: 112px; }
        }
        @media (max-width: 640px) {
          .dashboard-header { gap: 17px; padding: 20px; }
          .dashboard-header h1 { font-size: 24px; }
          .dashboard-stat { min-height: 104px; padding: 15px; }
        }
      `}</style>

      {/* Page Header */}
      <header className="dashboard-header">
        <div>
          <div className="dashboard-breadcrumb">Dashboard <span>/</span> Overview</div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here&apos;s what&apos;s happening with your store today.</p>
        </div>

        <button
          onClick={() => fetchDashboard(false)}
          disabled={refreshing}
          className="dashboard-refresh"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          <span>{refreshing ? "Refreshing..." : "Refresh Data"}</span>
        </button>
      </header>

      {/* Refresh error while existing data remains visible */}
      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertCircle size={17} />
          <span>{error} Showing previously loaded data.</span>
        </div>
      )}

      {/* Stats Cards */}
      <div className="dashboard-stats">
        {stats.map((stat) => (
          <StatCard key={stat.title} stat={stat} />
        ))}
      </div>

      {/* Chart + Activity */}
      <div className="dashboard-content-grid">
        {/* Sales Chart */}
        <div className="dashboard-panel dashboard-chart-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Sales Overview
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Delivered & paid sales over the last 7 days
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-600">
              <TrendingUp size={15} />
              <span>7 Days</span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={salesData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="salesGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="#f0f0f0" strokeDasharray="4 4" />

                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9ca3af", fontSize: 12 }}
                  tickFormatter={(value) =>
                    value >= 1000 ? `₹${value / 1000}k` : `₹${value}`
                  }
                />

                <Tooltip
                  formatter={(value) => [
                    formatCurrency(value),
                    "Sales",
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #eee",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fill="url(#salesGradient)"
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {salesData.every((item) => item.sales === 0) && (
            <p className="mt-2 text-center text-xs text-slate-400">
              No completed sales recorded for this period yet.
            </p>
          )}
        </div>

        {/* Recent Activity */}
        <div className="dashboard-panel dashboard-activity-panel">
          <div className="dashboard-panel-header">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Activity
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest order updates
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {activities.length > 0 ? (
              activities.map((activity, index) => {
                const activityStyle = getActivityStyle(activity.status);
                const Icon = activityStyle.icon;

                return (
                  <div key={index} className="flex gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${activityStyle.color}`}
                    >
                      <Icon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-800">
                        {activity.title}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        {activity.description}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {formatRelativeTime(activity.time)}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center">
                <Clock className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">
                  No recent activity yet.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="dashboard-panel dashboard-orders-panel">
        <div className="dashboard-orders-header">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Recent Orders
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Latest orders from your customers
            </p>
          </div>

          <button
            onClick={() => navigate("/admin/orders")}
            className="dashboard-view-orders text-sm font-semibold text-violet-600 hover:text-violet-800"
          >
            View All Orders
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="dashboard-orders-table-wrap">
          <table className="dashboard-orders-table">
            <thead className="bg-gray-50">
              <tr>
                {["Order ID", "Customer", "Product", "Amount", "Status", "Action"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500"
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {orders.length > 0 ? (
                orders.map((order) => (
                  <tr
                    key={order._id || order.id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                      {order.id}
                    </td>

                    <td className="px-5 py-4">
                      <p className="dashboard-orders-customer">
                        {order.customer}
                      </p>
                      <p className="dashboard-orders-email">
                        {order.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {order.product}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-800">
                      {formatCurrency(order.amount)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="px-5 py-4">
                      <button
                        title="View orders"
                        aria-label={`View order ${order.id}`}
                        onClick={() => navigate("/admin/orders")}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600"
                      >
                        <ArrowUpRight size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <ShoppingBag className="mx-auto h-9 w-9 text-slate-300" />
                    <p className="mt-3 text-sm font-medium text-slate-500">
                      No orders found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      New customer orders will appear here.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="dashboard-panel dashboard-top-products">
        <div className="dashboard-panel-header">
          <h2 className="text-base font-bold text-slate-900">
            Top Selling Products
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Best selling products based on order quantities
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {topProducts.length > 0 ? (
            topProducts.map((product) => (
              <div
                key={product.name}
                className="rounded-xl border border-gray-100 p-4 transition hover:border-violet-100 hover:bg-slate-50/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {product.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {product.category} · {formatCurrency(product.price)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-gray-900">
                      {product.sold} sold
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      All orders
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${product.color}`}
                    style={{
                      width: `${Math.min(100, Math.max(0, product.percentage || 0))}%`,
                    }}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center md:col-span-2">
              <Package className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-500">
                No product sales yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Products will appear here after customers place orders.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
