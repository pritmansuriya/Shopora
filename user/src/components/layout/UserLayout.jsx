import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";

import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";

import AIChatWidget from "../ai/AIChatWidget";

const UserLayout = () => {
    const { cartCount } = useCart();
    const { wishlistCount } = useWishlist();
    const { isAuthenticated, loading } = useAuth();

    return (
        <div className="min-h-screen flex flex-col bg-white text-[#171717]">

            {/* Navbar */}
            <Navbar
                cartCount={cartCount}
                wishlistCount={wishlistCount}
            />

            {/* Main Page Content */}
            <main className="flex-1">
                <Outlet />
            </main>

            {/* Footer */}
            <Footer />

            {!loading && isAuthenticated && (
                <AIChatWidget />
            )}
        </div>
    );
};

export default UserLayout;