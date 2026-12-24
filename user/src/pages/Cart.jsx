
import { Link } from "react-router-dom";
import {
    ShoppingBag,
    Trash2,
    Plus,
    Minus,
    ArrowRight,
    ArrowLeft,
    ShoppingCart,
    Truck,
    ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import { useCart } from "../context/CartContext";
import { getImageUrl } from "../services/api";
import { getProductCategoryLabel } from "../utils/productCategories";

const SHIPPING_CHARGE = 99;
const FREE_SHIPPING_LIMIT = 999;

const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

const Cart = () => {
    const {
        cart,
        updateQuantity,
        removeFromCart,
        clearCart,
    } = useCart();

    const subtotal = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const shipping =
        subtotal === 0 || subtotal >= FREE_SHIPPING_LIMIT
            ? 0
            : SHIPPING_CHARGE;

    const total = subtotal + shipping;

    const handleRemove = (product) => {
        removeFromCart(product._id || product.id);
        toast.success("Product removed from cart");
    };

    const handleQuantity = (product, quantity) => {
        const id = product._id || product.id;

        if (quantity < 1) return;

        if (product.stock != null && quantity > product.stock) {
            toast.error("Maximum available stock reached");
            return;
        }

        updateQuantity(id, quantity);
    };

    if (cart.length === 0) {
        return (
            <div className="min-h-[75vh] bg-[#F8F6F2] flex items-center justify-center px-5 dark:bg-gray-950">
                <div className="text-center max-w-md">
                    <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center mx-auto mb-6 shadow-sm">
                        <ShoppingCart
                            size={38}
                            className="text-[#BD9567]"
                        />
                    </div>

                    <h1 className="text-3xl md:text-4xl font-display font-bold text-[#171717] mb-3">
                        Your Cart is Empty
                    </h1>

                    <p className="text-gray-500 leading-7 mb-7">
                        Looks like you haven't added anything to your cart yet.
                        Explore our collection and find something you love.
                    </p>

                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 bg-[#171717] text-white px-7 py-3.5 rounded-lg hover:bg-[#BD9567] transition"
                    >
                        <ShoppingBag size={18} />
                        Start Shopping
                        <ArrowRight size={17} />
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white dark:bg-gray-950">

            {/* Page Header */}
            <section className="bg-[#F8F6F2] py-12 md:py-16 dark:bg-gray-900">
                <div className="mx-auto w-full px-5 md:px-8">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                        <Link to="/" className="hover:text-[#BD9567]">
                            Home
                        </Link>
                        <span>/</span>
                        <span className="text-[#171717]">Shopping Cart</span>
                    </div>

                    <p className="text-xs uppercase tracking-[3px] text-[#BD9567] font-bold mb-3">
                        Your Shopping Bag
                    </p>

                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                        <h1 className="text-4xl md:text-5xl font-display font-bold text-[#171717]">
                            Shopping Cart
                        </h1>

                        <p className="text-gray-500">
                            {cart.length} different products · {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                        </p>
                    </div>
                </div>
            </section>

            {/* Cart Content */}
            <section className="mx-auto w-full px-5 py-12 md:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">

                    {/* Products */}
                    <div className="lg:col-span-2">

                        <div className="flex items-center justify-between border-b border-gray-200 pb-5 mb-6">
                            <h2 className="text-xl font-semibold">
                                Cart Items
                            </h2>

                            <button
                                onClick={() => {
                                    clearCart();
                                    toast.success("Cart cleared");
                                }}
                                className="text-sm text-red-500 hover:text-red-700"
                            >
                                Clear Cart
                            </button>
                        </div>

                        <div className="space-y-6">
                            {cart.map((product) => {
                                const id = product._id || product.id;
                                const image =
                                    product.images?.[0]?.url ||
                                    product.image ||
                                    "";

                                return (
                                    <div
                                        key={id}
                                        className="flex flex-col sm:flex-row gap-5 border-b border-gray-100 pb-6"
                                    >
                                        {/* Image */}
                                        <Link
                                            to={`/product/${id}`}
                                            className="w-full sm:w-32 h-36 bg-[#F8F6F2] rounded-xl p-4 flex-shrink-0 dark:bg-gray-800"
                                        >
                                            <img
                                                src={getImageUrl(image)}
                                                alt={product.name}
                                                className="w-full h-full object-contain"
                                            />
                                        </Link>

                                        {/* Details */}
                                        <div className="flex-1">
                                            <div className="flex justify-between gap-3">
                                                <div>
                                                    <p className="text-xs uppercase tracking-widest text-[#BD9567] mb-2">
                                                        {getProductCategoryLabel(product.category) || "Shopora Collection"}
                                                    </p>

                                                    <Link
                                                        to={`/product/${id}`}
                                                        className="font-semibold text-lg hover:text-[#BD9567] transition"
                                                    >
                                                        {product.name || product.title}
                                                    </Link>

                                                    <p className="text-sm text-gray-500 mt-2">
                                                        SKU: {product.sku || "N/A"}
                                                    </p>
                                                </div>

                                                <button
                                                    onClick={() => handleRemove(product)}
                                                    className="text-gray-400 hover:text-red-500 transition"
                                                    title="Remove product"
                                                >
                                                    <Trash2 size={19} />
                                                </button>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
                                                {/* Quantity */}
                                                <div className="flex items-center border border-gray-200 rounded-lg">
                                                    <button
                                                        onClick={() =>
                                                            handleQuantity(
                                                                product,
                                                                product.quantity - 1
                                                            )
                                                        }
                                                        disabled={product.quantity <= 1}
                                                        className="p-2.5 hover:text-[#BD9567] disabled:opacity-40"
                                                    >
                                                        <Minus size={15} />
                                                    </button>

                                                    <span className="w-10 text-center font-semibold text-sm">
                                                        {product.quantity}
                                                    </span>

                                                    <button
                                                        onClick={() =>
                                                            handleQuantity(
                                                                product,
                                                                product.quantity + 1
                                                            )
                                                        }
                                                        disabled={
                                                            product.stock != null &&
                                                            product.quantity >= product.stock
                                                        }
                                                        className="p-2.5 hover:text-[#BD9567] disabled:opacity-40"
                                                    >
                                                        <Plus size={15} />
                                                    </button>
                                                </div>

                                                <div className="text-right">
                                                    <p className="text-xs text-gray-400">
                                                        Item Total
                                                    </p>
                                                    <p className="text-lg font-bold">
                                                        {formatPrice(
                                                            product.price * product.quantity
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-[#BD9567] hover:text-black mt-8 dark:hover:text-white"
                        >
                            <ArrowLeft size={17} />
                            Continue Shopping
                        </Link>
                    </div>

                    {/* Order Summary */}
                    <aside>
                        <div className="bg-[#F8F6F2] rounded-2xl p-6 md:p-7 sticky top-24 dark:bg-gray-800">
                            <h2 className="text-xl font-display font-bold mb-6">
                                Order Summary
                            </h2>

                            <div className="space-y-4 border-b border-gray-200 pb-6">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">
                                        Subtotal
                                    </span>
                                    <span className="font-semibold">
                                        {formatPrice(subtotal)}
                                    </span>
                                </div>

                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">
                                        Shipping
                                    </span>
                                    <span className={`font-semibold ${shipping === 0 ? "text-green-600" : ""}`}>
                                        {shipping === 0 ? "FREE" : formatPrice(shipping)}
                                    </span>
                                </div>

                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">
                                        Taxes
                                    </span>
                                    <span className="font-semibold">
                                        Included in price
                                    </span>
                                </div>
                            </div>

                            {subtotal < FREE_SHIPPING_LIMIT && (
                                <div className="my-5">
                                    <p className="text-xs text-gray-600 mb-2">
                                        Add {formatPrice(FREE_SHIPPING_LIMIT - subtotal)} more for free shipping.
                                    </p>

                                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#BD9567] rounded-full"
                                            style={{
                                                width: `${Math.min(
                                                    (subtotal / FREE_SHIPPING_LIMIT) * 100,
                                                    100
                                                )}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-between items-center py-5">
                                <span className="font-bold text-lg">
                                    Total
                                </span>
                                <span className="font-bold text-2xl text-[#BD9567]">
                                    {formatPrice(total)}
                                </span>
                            </div>

                            <Link
                                to="/checkout"
                                className="w-full flex justify-center items-center gap-2 bg-[#171717] text-white py-4 rounded-lg font-semibold hover:bg-[#BD9567] transition"
                            >
                                Proceed to Checkout
                                <ArrowRight size={18} />
                            </Link>

                            <div className="mt-6 space-y-4">
                                <div className="flex items-center gap-3 text-sm text-gray-500">
                                    <Truck size={19} className="text-[#BD9567]" />
                                    Secure and reliable delivery
                                </div>

                                <div className="flex items-center gap-3 text-sm text-gray-500">
                                    <ShieldCheck size={19} className="text-[#BD9567]" />
                                    Safe and secure checkout
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </section>
        </div>
    );
};

export default Cart;
