
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import axios from "axios";

import {
    ShoppingBag,
    Heart,
    Search,
    Menu,
    X,
    UserRound,
    ChevronDown,
    LogOut,
    Package,
    Bell,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import ThemeToggle from "../common/ThemeToggle";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const Navbar = ({ cartCount = 0, wishlistCount = 0 }) => {
    const [mobileMenu, setMobileMenu] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [accountOpen, setAccountOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [unreadCount, setUnreadCount] = useState(0);

    const navigate = useNavigate();
    const accountMenuRef = useRef(null);

    const { user, isAuthenticated, logout, loading } = useAuth();

    // Fetch unread notification count
    useEffect(() => {
        if (!isAuthenticated) {
            setUnreadCount(0);
            return;
        }

        let isMounted = true;

        const fetchUnreadCount = async () => {
            try {
                const response = await axios.get(
                    `${API_URL}/user/notifications/unread-count`,
                    { withCredentials: true }
                );

                const count =
                    response.data?.unreadCount ??
                    response.data?.data?.unreadCount ??
                    0;

                if (isMounted) {
                    setUnreadCount(count);
                }
            } catch (error) {
                console.error(
                    "Failed to fetch notification count:",
                    error.response?.data?.message || error.message
                );
            }
        };

        fetchUnreadCount();

        // Refresh notification count every 30 seconds
        const interval = setInterval(fetchUnreadCount, 30000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [isAuthenticated]);

    useEffect(() => {
        if (!accountOpen) return undefined;

        const closeOnOutsideClick = (event) => {
            if (!accountMenuRef.current?.contains(event.target)) {
                setAccountOpen(false);
            }
        };
        document.addEventListener("pointerdown", closeOnOutsideClick);

        return () => {
            document.removeEventListener("pointerdown", closeOnOutsideClick);
        };
    }, [accountOpen]);

    useEffect(() => {
        if (!accountOpen && !mobileMenu && !searchOpen) return undefined;

        const closePanelsOnEscape = (event) => {
            if (event.key === "Escape") {
                setAccountOpen(false);
                setMobileMenu(false);
                setSearchOpen(false);
            }
        };

        document.addEventListener("keydown", closePanelsOnEscape);
        return () => document.removeEventListener("keydown", closePanelsOnEscape);
    }, [accountOpen, mobileMenu, searchOpen]);

    // Logout Handler
    const handleLogout = async () => {
        try {
            await logout();
            setMobileMenu(false);
            setAccountOpen(false);
            setUnreadCount(0);
            navigate("/");
        } catch (error) {
            console.error("Logout failed:", error);
        }
    };

    // Search Handler
    const handleSearch = (e) => {
        e.preventDefault();

        if (!search.trim()) return;

        navigate(`/shop?search=${encodeURIComponent(search.trim())}`);

        setSearch("");
        setSearchOpen(false);
        setMobileMenu(false);
    };

    // Navigation Links
    const navLinks = [
        { name: "Home", path: "/" },
        { name: "Shop", path: "/shop" },
        { name: "New Arrivals", path: "/newarrivals" },
    ];

    const closeMenu = () => {
        setMobileMenu(false);
        setAccountOpen(false);
        setSearchOpen(false);
    };

    // User initials
    const getInitials = (name = "") => {
        return name
            .trim()
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((word) => word[0])
            .join("")
            .toUpperCase();
    };

    return (
        <header className="sticky top-0 z-50 bg-white text-gray-900 transition-colors duration-300 dark:bg-gray-900 dark:text-white">


            {/* Main Navbar */}
            <div className="border-b border-gray-100">
                <div className="container-page">
                    <div className="h-[76px] flex items-center justify-between gap-4">

                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => {
                                setMobileMenu((open) => !open);
                                setSearchOpen(false);
                                setAccountOpen(false);
                            }}
                            className="lg:hidden p-2 rounded-lg hover:text-[#bd9567] transition"
                            aria-label={mobileMenu ? "Close navigation menu" : "Open navigation menu"}
                            aria-expanded={mobileMenu}
                            aria-controls="mobile-navigation"
                        >
                            {mobileMenu ? <X size={23} /> : <Menu size={23} />}
                        </button>

                        {/* Logo */}
                        <Link
                            to="/"
                            onClick={closeMenu}
                            className="flex shrink-0 items-center"
                        >
                            <img
                                src="/Shopora%20Purple%20Gradient%20Logo%20Transparent.png"
                                alt="Shopora"
                                className="h-16 w-40 object-contain sm:h-[72px] sm:w-[190px]"
                            />
                        </Link>

                        {/* Desktop Navigation */}
                        <nav className="hidden lg:flex items-center gap-9">
                            {navLinks.map((link) => (
                                <NavLink
                                    key={link.name}
                                    to={link.path}
                                    end={link.path === "/"}
                                    className={({ isActive }) =>
                                        `text-sm font-medium transition hover:text-[#bd9567] ${
                                            isActive
                                                ? "text-[#bd9567]"
                                                : "text-gray-700"
                                        }`
                                    }
                                >
                                    {link.name}
                                </NavLink>
                            ))}
                        </nav>

                        {/* Right Actions */}
                        <div className="flex items-center gap-2 sm:gap-4">
                            <ThemeToggle />

                            {/* Search */}
                            <button
                                onClick={() => {
                                    setSearchOpen((open) => !open);
                                    setMobileMenu(false);
                                    setAccountOpen(false);
                                }}
                                aria-label={searchOpen ? "Close search" : "Open search"}
                                aria-expanded={searchOpen}
                                aria-controls="navbar-search"
                                className="p-2 rounded-lg hover:text-[#bd9567] transition"
                            >
                                <Search size={20} />
                            </button>

                            {/* Notifications - Logged In Users */}
                            {!loading && isAuthenticated && (
                                <Link
                                    to="/notifications"
                                    aria-label="Notifications"
                                    title="Notifications"
                                    className="relative p-2 rounded-lg hover:text-[#bd9567] transition"
                                >
                                    <Bell size={21} />

                                    {unreadCount > 0 && (
                                        <span className="absolute -top-0.5 -right-0.5 bg-[#bd9567] text-white text-[9px] min-w-4 h-4 rounded-full flex items-center justify-center px-1">
                                            {unreadCount > 99 ? "99+" : unreadCount}
                                        </span>
                                    )}
                                </Link>
                            )}

                            {/* Desktop Account */}
                            <div className="hidden sm:block relative" ref={accountMenuRef}>

                                {!loading && isAuthenticated ? (
                                    <>
                                        {/* Profile Trigger */}
                                        <button
                                            type="button"
                                            onClick={() => setAccountOpen((open) => !open)}
                                            className="flex items-center gap-2 p-2 rounded-lg hover:text-[#bd9567] transition"
                                            aria-label="Account menu"
                                            aria-expanded={accountOpen}
                                            aria-haspopup="true"
                                        >
                                            <div className="w-8 h-8 rounded-full bg-[#f3ede5] text-[#171717] flex items-center justify-center text-xs font-bold border border-[#e8ddcf]">
                                                {getInitials(user?.name)}
                                            </div>

                                            <span className="hidden xl:block text-xs font-medium max-w-[100px] truncate">
                                                {user?.name?.split(" ")[0]}
                                            </span>

                                            <ChevronDown
                                                size={14}
                                                className={`transition-transform ${accountOpen ? "rotate-180" : ""}`}
                                            />
                                        </button>

                                        {/* Dropdown */}
                                        {accountOpen && (
                                        <div className="absolute right-0 top-full z-50 w-56 pt-3">
                                            <div className="bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden">

                                                {/* User Info */}
                                                <div className="px-4 py-4 bg-[#f8f6f2] border-b border-gray-100">
                                                    <p className="text-sm font-semibold text-[#171717] truncate">
                                                        {user?.name}
                                                    </p>

                                                    <p className="text-xs text-gray-500 truncate mt-1">
                                                        {user?.email}
                                                    </p>
                                                </div>

                                                {/* Profile */}
                                                <Link
                                                    to="/profile"
                                                    onClick={() => setAccountOpen(false)}
                                                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-[#f8f6f2] hover:text-[#bd9567] transition"
                                                >
                                                    <UserRound size={17} />
                                                    My Profile
                                                </Link>

                                                {/* Orders */}
                                                <Link
                                                    to="/my-orders"
                                                    onClick={() => setAccountOpen(false)}
                                                    className="flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-[#f8f6f2] hover:text-[#bd9567] transition"
                                                >
                                                    <Package size={17} />
                                                    My Orders
                                                </Link>

                                                {/* Notifications */}
                                                <Link
                                                    to="/notifications"
                                                    onClick={() => setAccountOpen(false)}
                                                    className="flex items-center justify-between px-4 py-3 text-sm text-gray-700 hover:bg-[#f8f6f2] hover:text-[#bd9567] transition"
                                                >
                                                    <span className="flex items-center gap-3">
                                                        <Bell size={17} />
                                                        Notifications
                                                    </span>

                                                    {unreadCount > 0 && (
                                                        <span className="rounded-full bg-[#bd9567] px-2 py-0.5 text-[10px] font-semibold text-white">
                                                            {unreadCount > 99 ? "99+" : unreadCount}
                                                        </span>
                                                    )}
                                                </Link>

                                                {/* Logout */}
                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 transition border-t border-gray-100"
                                                >
                                                    <LogOut size={17} />
                                                    Logout
                                                </button>
                                            </div>
                                        </div>
                                        )}
                                    </>
                                ) : (
                                    !loading && (
                                        <Link
                                            to="/login"
                                            aria-label="Login"
                                            className="flex items-center gap-2 p-2 hover:text-[#bd9567] transition"
                                        >
                                            <UserRound size={20} />

                                            <span className="hidden xl:block text-xs font-medium">
                                                Login
                                            </span>
                                        </Link>
                                    )
                                )}
                            </div>

                            {/* Wishlist */}
                            <Link
                                to="/wishlist"
                                aria-label="Wishlist"
                                className="relative p-2 rounded-lg hover:text-[#bd9567] transition"
                            >
                                <Heart size={20} />

                                {wishlistCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 bg-[#bd9567] text-white text-[9px] min-w-4 h-4 rounded-full flex items-center justify-center px-1">
                                        {wishlistCount}
                                    </span>
                                )}
                            </Link>

                            {/* Cart */}
                            <Link
                                to="/cart"
                                aria-label="Shopping cart"
                                className="relative p-2 rounded-lg hover:text-[#bd9567] transition"
                            >
                                <ShoppingBag size={21} />

                                {cartCount > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 bg-[#bd9567] text-white text-[9px] min-w-4 h-4 rounded-full flex items-center justify-center px-1">
                                        {cartCount}
                                    </span>
                                )}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Panel */}
            {searchOpen && (
                <div id="navbar-search" className="absolute top-full left-0 w-full bg-white shadow-lg border-t border-gray-100 p-4">
                    <form
                        onSubmit={handleSearch}
                        className="container-page flex gap-3"
                    >
                        <div className="flex-1 relative">
                            <Search
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                            />

                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search products..."
                                autoFocus
                                className="w-full bg-[#f8f6f2] rounded-lg py-3 pl-11 pr-4 outline-none focus:ring-1 focus:ring-[#bd9567]"
                            />
                        </div>

                        <button
                            type="submit"
                            className="bg-[#171717] text-white px-6 rounded-lg hover:bg-[#bd9567] transition"
                        >
                            Search
                        </button>

                        <button
                            type="button"
                            onClick={() => setSearchOpen(false)}
                            className="p-3 rounded-lg"
                            aria-label="Close search"
                        >
                            <X size={20} />
                        </button>
                    </form>
                </div>
            )}

            {/* Mobile Navigation */}
            {mobileMenu && (
                <div id="mobile-navigation" className="lg:hidden absolute top-full left-0 w-full bg-white shadow-xl border-t border-gray-100">
                    <nav className="container-page py-5 flex flex-col">

                        {/* Main Links */}
                        {navLinks.map((link) => (
                            <NavLink
                                key={link.name}
                                to={link.path}
                                end={link.path === "/"}
                                onClick={closeMenu}
                                className={({ isActive }) =>
                                    `py-4 border-b border-gray-100 text-sm font-medium ${
                                        isActive
                                            ? "text-[#bd9567]"
                                            : "text-gray-700"
                                    }`
                                }
                            >
                                {link.name}
                            </NavLink>
                        ))}

                        {/* Mobile Account */}
                        {!loading && (
                            isAuthenticated ? (
                                <>
                                    {/* User Info */}
                                    <Link
                                        to="/profile"
                                        onClick={closeMenu}
                                        className="py-4 border-b border-gray-100 flex items-center gap-3 text-sm"
                                    >
                                        <div className="w-9 h-9 rounded-full bg-[#f3ede5] text-[#171717] flex items-center justify-center text-xs font-bold border border-[#e8ddcf]">
                                            {getInitials(user?.name)}
                                        </div>

                                        <div className="flex flex-col">
                                            <span className="font-medium">
                                                {user?.name}
                                            </span>
                                            <span className="text-xs text-gray-500">
                                                My Profile
                                            </span>
                                        </div>
                                    </Link>

                                    {/* Orders */}
                                    <Link
                                        to="/my-orders"
                                        onClick={closeMenu}
                                        className="py-4 border-b border-gray-100 flex items-center gap-3 text-sm"
                                    >
                                        <Package size={18} />
                                        My Orders
                                    </Link>

                                    {/* Notifications */}
                                    <Link
                                        to="/notifications"
                                        onClick={closeMenu}
                                        className="py-4 border-b border-gray-100 flex items-center justify-between text-sm"
                                    >
                                        <span className="flex items-center gap-3">
                                            <Bell size={18} />
                                            Notifications
                                        </span>

                                        {unreadCount > 0 && (
                                            <span className="rounded-full bg-[#bd9567] px-2 py-0.5 text-[10px] font-semibold text-white">
                                                {unreadCount > 99 ? "99+" : unreadCount}
                                            </span>
                                        )}
                                    </Link>

                                    {/* Logout */}
                                    <button
                                        onClick={handleLogout}
                                        className="py-4 border-b border-gray-100 flex items-center gap-3 text-sm text-red-500 text-left"
                                    >
                                        <LogOut size={18} />
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <Link
                                    to="/login"
                                    onClick={closeMenu}
                                    className="py-4 border-b border-gray-100 flex items-center gap-3 text-sm"
                                >
                                    <UserRound size={18} />
                                    Login / Register
                                </Link>
                            )
                        )}

                        {/* Wishlist */}
                        <Link
                            to="/wishlist"
                            onClick={closeMenu}
                            className="py-4 border-b border-gray-100 flex items-center gap-3 text-sm"
                        >
                            <Heart size={18} />
                            My Wishlist ({wishlistCount})
                        </Link>

                        {/* Cart */}
                        <Link
                            to="/cart"
                            onClick={closeMenu}
                            className="py-4 flex items-center gap-3 text-sm"
                        >
                            <ShoppingBag size={18} />
                            My Cart ({cartCount})
                        </Link>
                    </nav>
                </div>
            )}
        </header>
    );
};

export default Navbar;
