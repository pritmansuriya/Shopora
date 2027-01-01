
import {
    LayoutDashboard,
    Package,
    ShoppingCart,
    Users,
    Settings,
    LogOut,
    ShieldCheck,
    TicketPercent,
    Bell,
    RotateCcw,
    Wallet,
    Crown,
    UserRoundCheck,
    Bot,
} from "lucide-react";

import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import toast from "react-hot-toast";

const AdminLayout = () => {
    const { admin, logout } = useAdminAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await logout();

            toast.success("Logged out successfully");

            navigate("/admin/login", { replace: true });

        } catch (error) {
            toast.error("Logout failed. Please try again.");
        }
    };

    const menuItems = [
        {
            name: "Dashboard",
            path: "/admin/dashboard",
            icon: LayoutDashboard,
        },
        {
            name: "Products",
            path: "/admin/products",
            icon: Package,
        },
        {
            name: "Orders",
            path: "/admin/orders",
            icon: ShoppingCart,
        },
        {
            name: "Customers",
            path: "/admin/customers",
            icon: Users,
        },
        {
            name: "Returns",
            path: "/admin/returns",
            icon: RotateCcw,
        },
        {
            name: "Coupons",
            path: "/admin/coupons",
            icon: TicketPercent,
        },
        {
            name: "Wallet Management",
            path: "/admin/wallet",
            icon: Wallet,
        },

        // VIP Membership Management
        {
            name: "Membership Management",
            path: "/admin/membership",
            icon: Crown,
        },
        {
            name: "Membership Customers",
            path: "/admin/membership/customers",
            icon: UserRoundCheck,
        },
        {
            name: "AI Management",
            path: "/admin/ai-management ",
            icon: Bot,
        },
        {
            name: "Settings",
            path: "/admin/settings",
            icon: Settings,
        },
        {
            name: "Notifications",
            path: "/admin/notifications",
            icon: Bell,
        },
    ];

    return (
        <div className="admin-layout">

            <aside className="admin-sidebar">

                <div className="sidebar-brand">
                    <span className="sidebar-brand-icon">
                        <ShieldCheck size={21} />
                    </span>

                    <img
                        className="sidebar-brand-logo"
                        src="/Shopora%20Purple%20Gradient%20Logo%20Transparent.png"
                        alt="Shopora"
                    />
                </div>

                <p className="sidebar-label">
                    MAIN MENU
                </p>

                <nav className="sidebar-nav">
                    {menuItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={
                                    item.path === "/admin/dashboard" ||
                                    item.path === "/admin/membership"
                                }
                                title={item.name}
                                className={({ isActive }) =>
                                    isActive
                                        ? "nav-link active"
                                        : "nav-link"
                                }
                            >
                                <Icon size={19} />
                                <span>{item.name}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">

                    <div className="admin-profile">
                        <div className="admin-avatar">
                            {admin?.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                            <h4>{admin?.name}</h4>
                            <p>Administrator</p>
                        </div>
                    </div>

                    <button
                        className="logout-button"
                        onClick={handleLogout}
                    >
                        <LogOut size={19} />
                        Logout
                    </button>

                </div>

            </aside>

            <main className="admin-main">

                <header className="admin-topbar">
                    <div>
                        <h2>Admin Panel</h2>
                        <p>Manage your Shopora store</p>
                    </div>

                    <div className="topbar-user">
                        <div className="admin-avatar">
                            {admin?.name?.charAt(0).toUpperCase()}
                        </div>

                        <span>{admin?.name}</span>
                    </div>
                </header>

                <section className="admin-content">
                    <Outlet />
                </section>

            </main>

        </div>
    );
};

export default AdminLayout;
