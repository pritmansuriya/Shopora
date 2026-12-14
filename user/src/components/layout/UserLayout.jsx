import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import Footer from "./Footer";

import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";

const UserLayout = () => {
    const {cartCount} = useCart();
    const {wishlistCount} = useWishlist();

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

        </div>
    );
};

export default UserLayout;