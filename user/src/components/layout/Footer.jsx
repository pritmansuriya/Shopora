
import { Link } from "react-router-dom";
import {
    Camera,
    CircleUserRound,
    Send,
    Mail,
    ArrowRight,
    MapPin,
    Phone,
} from "lucide-react";

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-[#171717] text-white">

            {/* Newsletter */}
            <div className="border-b border-white/10">
                <div className="container-page py-14 grid md:grid-cols-2 gap-8 items-center">

                    <div>
                        <p className="text-xs uppercase tracking-[0.25em] text-[#bd9567]">
                            Stay connected
                        </p>

                        <h2 className="font-display text-3xl md:text-4xl mt-3">
                            Get the latest from Shopora.
                        </h2>

                        <p className="text-gray-400 text-sm mt-3">
                            Discover new collections, product updates and
                            shopping inspiration.
                        </p>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            alert("Newsletter subscription feature will be available soon!");
                            e.currentTarget.reset();
                        }}
                        className="flex bg-white rounded-full p-1.5"
                    >
                        <input
                            type="email"
                            required
                            placeholder="Enter your email address"
                            className="flex-1 min-w-0 px-4 bg-transparent text-black text-sm outline-none"
                        />

                        <button
                            type="submit"
                            className="bg-[#bd9567] text-white px-5 sm:px-7 py-3 rounded-full flex items-center gap-2 text-sm hover:bg-[#a98155] transition"
                        >
                            Subscribe
                            <ArrowRight size={16} />
                        </button>
                    </form>
                </div>
            </div>

            {/* Footer Content */}
            <div className="container-page py-14">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

                    {/* Brand */}
                    <div>
                        <Link to="/" className="inline-block">
                            <h2 className="font-display text-3xl font-bold tracking-wider">
                                SHOPORA
                            </h2>

                            <p className="text-[9px] tracking-[0.3em] uppercase text-[#bd9567] mt-1">
                                Style your world
                            </p>
                        </Link>

                        <p className="text-gray-400 text-sm leading-7 mt-6 max-w-xs">
                            Shopora brings you a curated shopping experience
                            with products selected for quality, comfort and style.
                        </p>

                        <div className="flex gap-3 mt-6">
                            <a
                                href="https://www.instagram.com/"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Instagram"
                                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-[#bd9567] hover:border-[#bd9567] transition"
                            >
                                <Camera size={17} />
                            </a>

                            <a
                                href="https://www.facebook.com/"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Facebook"
                                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-[#bd9567] hover:border-[#bd9567] transition"
                            >
                                <CircleUserRound size={17} />
                            </a>

                            <a
                                href="https://x.com/"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="X"
                                className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-[#bd9567] hover:border-[#bd9567] transition"
                            >
                                <Send size={17} />
                            </a>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div>
                        <h3 className="font-semibold text-lg mb-6">
                            Quick Links
                        </h3>

                        <ul className="space-y-4 text-sm text-gray-400">
                            <li>
                                <Link to="/" className="hover:text-[#bd9567] transition">
                                    Home
                                </Link>
                            </li>

                            <li>
                                <Link to="/shop" className="hover:text-[#bd9567] transition">
                                    Shop All
                                </Link>
                            </li>

                            <li>
                                <Link to="/cart" className="hover:text-[#bd9567] transition">
                                    Shopping Cart
                                </Link>
                            </li>

                            <li>
                                <Link to="/wishlist" className="hover:text-[#bd9567] transition">
                                    Wishlist
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Customer Service */}
                    <div>
                        <h3 className="font-semibold text-lg mb-6">
                            Customer Service
                        </h3>

                        <ul className="space-y-4 text-sm text-gray-400">
                            <li>
                                <Link to="/profile" className="hover:text-[#bd9567] transition">
                                    My Account
                                </Link>
                            </li>

                            <li>
                                <Link to="/my-orders" className="hover:text-[#bd9567] transition">
                                    My Orders
                                </Link>
                            </li>

                            <li>
                                <Link to="/login" className="hover:text-[#bd9567] transition">
                                    Login / Register
                                </Link>
                            </li>

                            <li>
                                <a href="mailto:support@shopora.com" className="hover:text-[#bd9567] transition">
                                    Contact Support
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div>
                        <h3 className="font-semibold text-lg mb-6">
                            Contact Us
                        </h3>

                        <div className="space-y-5 text-sm text-gray-400">

                            <div className="flex items-start gap-3">
                                <Mail size={18} className="text-[#bd9567] shrink-0" />
                                <a href="mailto:support@shopora.com" className="hover:text-white">
                                    support@shopora.com
                                </a>
                            </div>

                            <div className="flex items-start gap-3">
                                <Phone size={18} className="text-[#bd9567] shrink-0" />
                                <span>Customer Support</span>
                            </div>

                            <div className="flex items-start gap-3">
                                <MapPin size={18} className="text-[#bd9567] shrink-0" />
                                <span>India</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="border-t border-white/10">
                <div className="container-page py-6 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-500">
                    <p>
                        © {currentYear} Shopora. All rights reserved.
                    </p>

                    <div className="flex gap-5">
                        <Link to="/shop" className="hover:text-white transition">
                            Shop
                        </Link>

                        <Link to="/login" className="hover:text-white transition">
                            My Account
                        </Link>

                        <Link to="/cart" className="hover:text-white transition">
                            Cart
                        </Link>
                    </div>

                    <p>
                        Designed with care by Shopora
                    </p>
                </div>
            </div>

        </footer>
    );
};

export default Footer;
