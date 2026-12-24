
import { Link } from "react-router-dom";
import {
    Heart,
    ShoppingCart,
    Trash2,
    ArrowRight,
    ShoppingBag,
    HeartOff,
} from "lucide-react";
import toast from "react-hot-toast";

import { useWishlist } from "../context/WishlistContext";
import { useCart } from "../context/CartContext";
import { getImageUrl } from "../services/api";
import { getProductCategoryLabel } from "../utils/productCategories";

const Wishlist = () => {
    const { wishlist, toggleWishlist } = useWishlist();
    const { addToCart } = useCart();

    const handleRemove = (product) => {
        toggleWishlist(product);
        toast.success("Removed from wishlist");
    };

    const handleAddToCart = (product) => {
        addToCart(product);
        toast.success("Added to cart");
    };

    if (!wishlist || wishlist.length === 0) {
        return (
            <div className="min-h-[70vh] flex items-center justify-center bg-[#F8F6F2] px-4 dark:bg-gray-950">
                <div className="text-center max-w-md">
                    <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <HeartOff size={38} className="text-[#BD9567]" />
                    </div>

                    <h1 className="text-3xl font-display font-bold text-[#171717] mb-3">
                        Your Wishlist is Empty
                    </h1>

                    <p className="text-gray-500 leading-7 mb-7">
                        You haven't saved any products yet.
                        Explore our collection and save your favorites here.
                    </p>

                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 bg-[#171717] text-white px-7 py-3.5 rounded-lg hover:bg-[#BD9567] transition"
                    >
                        <ShoppingBag size={18} />
                        Explore Products
                        <ArrowRight size={17} />
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white dark:bg-gray-950">
            {/* Header */}
            <section className="bg-[#F8F6F2] py-14 md:py-20 dark:bg-gray-900">
                <div className="mx-auto w-full px-5 md:px-8">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                        <Link to="/" className="hover:text-[#BD9567]">
                            Home
                        </Link>
                        <span>/</span>
                        <span className="text-[#171717]">Wishlist</span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                        <div>
                            <p className="text-[#BD9567] uppercase tracking-[3px] text-xs font-bold mb-3">
                                Your Favorites
                            </p>

                            <h1 className="text-4xl md:text-5xl font-display font-bold text-[#171717]">
                                My Wishlist
                            </h1>

                            <p className="text-gray-500 mt-3">
                                Your favorite products, all in one place.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Heart size={19} className="text-[#BD9567]" />
                            {wishlist.length} Saved Products
                        </div>
                    </div>
                </div>
            </section>

            {/* Wishlist Products */}
            <section className="mx-auto w-full px-5 py-12 md:px-8">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-xl font-semibold">
                        Saved Items ({wishlist.length})
                    </h2>

                    <Link
                        to="/shop"
                        className="text-sm font-semibold text-[#BD9567] hover:text-black flex items-center gap-2 dark:hover:text-white"
                    >
                        Continue Shopping
                        <ArrowRight size={16} />
                    </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {wishlist.map((product) => {
                        const image =
                            product.images?.[0]?.url ||
                            product.image ||
                            "";

                        return (
                            <div
                                key={product._id || product.id}
                                className="group border border-gray-100 rounded-xl overflow-hidden bg-white hover:shadow-xl transition duration-300"
                            >
                                {/* Image */}
                                <div className="relative h-64 bg-[#F8F6F2] p-5 dark:bg-gray-800">
                                    <Link to={`/product/${product._id || product.id}`}>
                                        <img
                                            src={getImageUrl(image)}
                                            alt={product.name || product.title}
                                            className="w-full h-full object-contain group-hover:scale-105 transition duration-500"
                                        />
                                    </Link>

                                    <button
                                        onClick={() => handleRemove(product)}
                                        className="absolute top-4 right-4 w-10 h-10 bg-white rounded-full flex items-center justify-center text-red-500 shadow hover:bg-red-500 hover:text-white transition"
                                        title="Remove from wishlist"
                                    >
                                        <Trash2 size={17} />
                                    </button>

                                    {product.stock === 0 && (
                                        <span className="absolute bottom-4 left-4 bg-red-500 text-white text-xs px-3 py-1 rounded-full">
                                            Out of Stock
                                        </span>
                                    )}
                                </div>

                                {/* Product Information */}
                                <div className="p-5">
                                    <p className="text-xs uppercase tracking-widest text-[#BD9567] mb-2">
                                        {getProductCategoryLabel(product.category) || "Shopora Collection"}
                                    </p>

                                    <Link to={`/product/${product._id || product.id}`}>
                                        <h3 className="font-semibold text-[#171717] text-lg truncate hover:text-[#BD9567] transition">
                                            {product.name || product.title}
                                        </h3>
                                    </Link>

                                    <div className="flex items-center gap-3 mt-3 mb-5">
                                        <span className="text-xl font-bold">
                                            ₹{Number(product.price || 0).toLocaleString("en-IN")}
                                        </span>

                                        {product.compareAtPrice > product.price && (
                                            <span className="text-sm text-gray-400 line-through">
                                                ₹{Number(product.compareAtPrice).toLocaleString("en-IN")}
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        onClick={() => handleAddToCart(product)}
                                        disabled={product.stock === 0}
                                        className="w-full flex items-center justify-center gap-2 bg-[#171717] text-white py-3 rounded-lg text-sm font-semibold hover:bg-[#BD9567] transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                                    >
                                        <ShoppingCart size={17} />
                                        {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                                    </button>

                                    <button
                                        onClick={() => handleRemove(product)}
                                        className="w-full mt-3 text-sm text-gray-500 hover:text-red-500 transition"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
};

export default Wishlist;
