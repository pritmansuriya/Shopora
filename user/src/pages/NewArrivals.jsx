
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
    ArrowRight,
    ShoppingBag,
    Heart,
    Eye,
    Sparkles,
} from "lucide-react";
import { getProductCategoryLabel } from "../utils/productCategories";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const NewArrivals = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [wishlist, setWishlist] = useState([]);

    useEffect(() => {
        fetchNewArrivals();
    }, []);

    const fetchNewArrivals = async () => {
        try {
            setLoading(true);

            const response = await axios.get(
                `${API_URL}/products/new-arrivals`
            );

            if (response.data.success) {
                setProducts(response.data.products || []);
            }
        } catch (error) {
            console.error(
                "New arrivals error:",
                error.response?.data || error
            );
        } finally {
            setLoading(false);
        }
    };

    const getImageUrl = (product) => {
        const image = product.images?.[0];

        if (!image) return "";

        const imageUrl = typeof image === "string"
            ? image
            : image.url;

        if (!imageUrl) return "";

        if (imageUrl.startsWith("http")) {
            return imageUrl;
        }

        return `http://localhost:5000${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
    };

    const toggleWishlist = (productId) => {
        setWishlist((previous) =>
            previous.includes(productId)
                ? previous.filter((id) => id !== productId)
                : [...previous, productId]
        );
    };

    const calculateDiscount = (price, compareAtPrice) => {
        if (!compareAtPrice || compareAtPrice <= price) {
            return 0;
        }

        return Math.round(
            ((compareAtPrice - price) / compareAtPrice) * 100
        );
    };

    return (
        <section className="bg-[#F8F6F2] px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Section Heading */}
                <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-[#BD9567]">
                            <Sparkles size={17} />
                            <span className="text-xs font-bold uppercase tracking-[0.25em]">
                                Fresh From Shopora
                            </span>
                        </div>

                        <h2 className="text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
                            New Arrivals
                        </h2>

                        <p className="mt-3 max-w-lg text-sm leading-6 text-gray-500">
                            Discover our latest collection, featuring
                            the newest styles and products selected for you.
                        </p>
                    </div>

                    <Link
                        to="/shop"
                        className="group inline-flex items-center gap-2 text-sm font-semibold text-[#171717] transition hover:text-[#BD9567]"
                    >
                        View All Products
                        <ArrowRight
                            size={18}
                            className="transition group-hover:translate-x-1"
                        />
                    </Link>
                </div>

                {/* Loading */}
                {loading ? (
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                        {[1, 2, 3, 4].map((item) => (
                            <div
                                key={item}
                                className="animate-pulse"
                            >
                                <div className="aspect-[4/5] rounded-2xl bg-gray-200" />
                                <div className="mt-4 h-4 w-3/4 rounded bg-gray-200" />
                                <div className="mt-3 h-4 w-1/3 rounded bg-gray-200" />
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
                        <ShoppingBag
                            size={40}
                            className="mx-auto text-gray-300"
                        />

                        <h3 className="mt-4 text-lg font-bold text-gray-800">
                            No New Arrivals Yet
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            New products will appear here soon.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">

                        {products.map((product) => {
                            const discount = calculateDiscount(
                                product.price,
                                product.compareAtPrice
                            );

                            const imageUrl = getImageUrl(product);

                            return (
                                <div
                                    key={product._id}
                                    className="group"
                                >
                                    {/* Product Image */}
                                    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#EEEAE3]">

                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={product.name}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-sm text-gray-400">
                                                No Image Available
                                            </div>
                                        )}

                                        {/* New Badge */}
                                        <span className="absolute left-3 top-3 rounded-full bg-[#171717] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                            New
                                        </span>

                                        {/* Discount */}
                                        {discount > 0 && (
                                            <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1.5 text-[10px] font-bold text-red-600 shadow-sm">
                                                {discount}% OFF
                                            </span>
                                        )}

                                        {/* Wishlist */}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                toggleWishlist(product._id)
                                            }
                                            aria-label="Toggle wishlist"
                                            className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-700 shadow-md transition hover:bg-[#171717] hover:text-white"
                                        >
                                            <Heart
                                                size={18}
                                                fill={
                                                    wishlist.includes(product._id)
                                                        ? "currentColor"
                                                        : "none"
                                                }
                                            />
                                        </button>

                                        {/* Quick View */}
                                        <Link
                                            to={`/product/${product._id}`}
                                            className="absolute bottom-3 left-3 flex h-10 items-center gap-2 rounded-full bg-white px-4 text-xs font-semibold text-[#171717] opacity-0 shadow-md transition duration-300 hover:bg-[#171717] hover:text-white group-hover:opacity-100"
                                        >
                                            <Eye size={16} />
                                            Quick View
                                        </Link>
                                    </div>

                                    {/* Product Details */}
                                    <div className="pt-4">
                                        <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#BD9567]">
                                            {product.brand || getProductCategoryLabel(product.category) || "Shopora Collection"}
                                        </p>

                                        <Link
                                            to={`/product/${product._id}`}
                                        >
                                            <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-[#171717] transition hover:text-[#BD9567] sm:text-base">
                                                {product.name}
                                            </h3>
                                        </Link>

                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-bold text-[#171717]">
                                                ₹{Number(product.price || 0).toLocaleString("en-IN")}
                                            </span>

                                            {discount > 0 && (
                                                <span className="text-xs text-gray-400 line-through">
                                                    ₹{Number(product.compareAtPrice).toLocaleString("en-IN")}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

                {/* Bottom Button */}
                {!loading && products.length > 0 && (
                    <div className="mt-12 text-center">
                        <Link
                            to="/shop"
                            className="inline-flex items-center justify-center gap-3 rounded-full border border-[#171717] px-8 py-3.5 text-sm font-semibold text-[#171717] transition hover:bg-[#171717] hover:text-white"
                        >
                            Explore All Products
                            <ArrowRight size={17} />
                        </Link>
                    </div>
                )}

            </div>
        </section>
    );
};

export default NewArrivals;
