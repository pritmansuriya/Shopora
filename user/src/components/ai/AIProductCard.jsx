
import {
    ShoppingBag,
    PackageCheck,
    PackageX,
} from "lucide-react";

import toast from "react-hot-toast";

import { useCart } from "../../context/CartContext";
import { getImageUrl } from "../../services/api";

const AIProductCard = ({ product }) => {
    const { addToCart } = useCart();

    if (!product) return null;

    const productId = product._id || product.id;

    const image = getImageUrl(
        product.image || product.images?.[0]?.url
    );

    const isOutOfStock = Number(product.stock) <= 0;

    const handleAddToCart = () => {
        if (!productId) {
            toast.error("Product information is unavailable.");
            return;
        }

        if (isOutOfStock) {
            toast.error("This product is out of stock.");
            return;
        }

        addToCart(product, 1);
        toast.success(`${product.name} added to cart!`);
    };

    return (
        <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition">

            {/* Product Image */}
            <div className="w-full h-36 bg-gray-50 rounded-lg overflow-hidden flex items-center justify-center">
                {image ? (
                    <img
                        src={image}
                        alt={product.name}
                        className="w-full h-full object-contain"
                    />
                ) : (
                    <ShoppingBag
                        size={40}
                        className="text-gray-300"
                    />
                )}
            </div>

            {/* Product Information */}
            <div className="mt-3">

                <h3 className="font-semibold text-sm text-gray-800 line-clamp-2">
                    {product.name}
                </h3>

                {product.category && (
                    <p className="text-xs text-gray-500 mt-1">
                        {product.category}
                    </p>
                )}

                {product.brand && (
                    <p className="text-xs text-gray-500">
                        Brand: {product.brand}
                    </p>
                )}

                {/* Price */}
                <div className="flex items-center gap-2 mt-2">

                    <span className="font-bold text-purple-700">
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                    </span>

                    {product.compareAtPrice > product.price && (
                        <span className="text-xs text-gray-400 line-through">
                            ₹{Number(product.compareAtPrice).toLocaleString("en-IN")}
                        </span>
                    )}

                </div>

                {/* Stock Status */}
                <div className="mt-2 flex items-center gap-1 text-xs">

                    {isOutOfStock ? (
                        <>
                            <PackageX size={14} className="text-red-500" />
                            <span className="text-red-500">
                                Out of stock
                            </span>
                        </>
                    ) : (
                        <>
                            <PackageCheck size={14} className="text-green-600" />
                            <span className="text-green-600">
                                In stock
                            </span>
                        </>
                    )}

                </div>

                {/* Add to Cart */}
                <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isOutOfStock || !productId}
                    className="w-full mt-3 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-medium py-2 rounded-lg transition"
                >
                    <ShoppingBag size={16} />

                    {isOutOfStock ? "Unavailable" : "Add to Cart"}
                </button>

            </div>
        </div>
    );
};

export default AIProductCard;
