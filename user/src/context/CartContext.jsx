
import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

const CartContext = createContext();

const getProductId = (product) =>
    String(product?._id || product?.id || "");

export const CartProvider = ({ children }) => {
    const [cart, setCart] = useState(() => {
        try {
            const savedCart = localStorage.getItem("shopora-cart");
            return savedCart ? JSON.parse(savedCart) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem("shopora-cart", JSON.stringify(cart));
    }, [cart]);

    const addToCart = (product, quantity = 1) => {
        const productId = getProductId(product);

        if (!productId) return;

        if (product.stock === 0) return;

        setCart((previousCart) => {
            const existing = previousCart.find(
                (item) => getProductId(item) === productId
            );

            if (existing) {
                return previousCart.map((item) =>
                    getProductId(item) === productId
                        ? {
                            ...item,
                            quantity: Math.min(
                                item.quantity + quantity,
                                item.stock ?? Infinity
                            ),
                        }
                        : item
                );
            }

            return [
                ...previousCart,
                {
                    ...product,
                    quantity: Math.min(quantity, product.stock ?? Infinity),
                },
            ];
        });
    };

    const updateQuantity = (productId, quantity) => {
        setCart((previousCart) =>
            previousCart.map((item) =>
                getProductId(item) === String(productId)
                    ? {
                        ...item,
                        quantity: Math.max(
                            1,
                            Math.min(
                                quantity,
                                item.stock ?? Infinity
                            )
                        ),
                    }
                    : item
            )
        );
    };

    const removeFromCart = (productId) => {
        setCart((previousCart) =>
            previousCart.filter(
                (item) => getProductId(item) !== String(productId)
            )
        );
    };

    const clearCart = () => {
        setCart([]);
    };

    const cartCount = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const subtotal = cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    return (
        <CartContext.Provider
            value={{
                cart,
                cartItems: cart,
                cartCount,
                subtotal,
                addToCart,
                updateQuantity,
                removeFromCart,
                clearCart,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error("useCart must be used inside CartProvider");
    }

    return context;
};
