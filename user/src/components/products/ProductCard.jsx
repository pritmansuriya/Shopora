
import { Link } from "react-router-dom";
import { Heart, ShoppingCart, Eye } from "lucide-react";
import { getImageUrl } from "../../services/api";
import { useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import toast from "react-hot-toast";
import { getProductCategoryLabel } from "../../utils/productCategories";

const ProductCard = ({ product }) => {
    const { addToCart } = useCart();
    const { toggleWishlist, isWishlisted } = useWishlist();

    const image = product.images?.[0]?.url;
    const discount =
        product.compareAtPrice > product.price && product.compareAtPrice > 0
            ? Math.round(
                ((product.compareAtPrice - product.price) /
                    product.compareAtPrice) *
                100
            )
            : 0;

    const handleCart = () => {
        if (product.stock <= 0) {
            toast.error("Product is out of stock");
            return;
        }

        addToCart(product);
        toast.success("Added to cart");
    };

    const handleWishlist = () => {
        toggleWishlist(product);
        toast.success(
            isWishlisted(product._id)
                ? "Removed from wishlist"
                : "Added to wishlist"
        );
    };

    return (
        <article className="group">
            <div className="relative overflow-hidden rounded-2xl bg-[#f6f4f0] aspect-[4/5]">
                <Link to={`/product/${product._id}`}>
                    {image ? (
                        <img
                            src={getImageUrl(image)}
                            alt={product.name}
                            className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                            No image available
                        </div>
                    )}
                </Link>

                {discount > 0 && (
                    <span className="absolute top-3 left-3 bg-[#bd9567] text-white text-xs font-semibold px-3 py-1.5 rounded-full">
                        {discount}% OFF
                    </span>
                )}

                <button
                    onClick={handleWishlist}
                    aria-label="Toggle wishlist"
                    className="absolute top-3 right-3 bg-white rounded-full p-2.5 shadow-sm hover:text-red-500 transition"
                >
                    <Heart
                        size={18}
                        fill={isWishlisted(product._id) ? "currentColor" : "none"}
                        className={isWishlisted(product._id) ? "text-red-500" : ""}
                    />
                </button>

                <div className="absolute bottom-3 left-3 right-3 flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                    <button
                        onClick={handleCart}
                        disabled={product.stock <= 0}
                        className="flex-1 bg-[#171717] text-white py-3 rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-[#bd9567] disabled:bg-gray-400"
                    >
                        <ShoppingCart size={16} />
                        {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                    </button>

                    <Link
                        to={`/product/${product._id}`}
                        aria-label="View product"
                        className="bg-white p-3 rounded-xl flex items-center justify-center hover:text-[#bd9567]"
                    >
                        <Eye size={18} />
                    </Link>
                </div>
            </div>

            <div className="pt-4">
                <p className="text-xs uppercase tracking-widest text-gray-400 mb-2">
                    {getProductCategoryLabel(product.category)}
                </p>

                <Link to={`/product/${product._id}`}>
                    <h3 className="font-semibold text-[#171717] truncate hover:text-[#bd9567] transition">
                        {product.name}
                    </h3>
                </Link>

                <div className="flex items-center gap-2 mt-2">
                    <span className="font-bold">₹{product.price?.toLocaleString("en-IN")}</span>

                    {product.compareAtPrice > product.price && (
                        <span className="text-sm text-gray-400 line-through">
                            ₹{product.compareAtPrice?.toLocaleString("en-IN")}
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
};

export default ProductCard;
