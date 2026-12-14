
import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

const WishlistContext = createContext();

const getProductId = (product) => {
    if (!product) return null;

    const id = typeof product === "object"
        ? product._id || product.id
        : product;

    return id ? String(id) : null;
};

export const WishlistProvider = ({ children }) => {
    const [wishlist, setWishlist] = useState(() => {
        try {
            const savedWishlist = localStorage.getItem("shopora-wishlist");
            return savedWishlist ? JSON.parse(savedWishlist) : [];
        } catch (error) {
            console.error("Wishlist loading error:", error);
            return [];
        }
    });

    // Save wishlist whenever it changes
    useEffect(() => {
        localStorage.setItem(
            "shopora-wishlist",
            JSON.stringify(wishlist)
        );
    }, [wishlist]);

    // Add or remove product
    const toggleWishlist = (product) => {
        const productId = getProductId(product);

        if (!productId) {
            console.error("Product ID is missing:", product);
            return;
        }

        setWishlist((previousWishlist) => {
            const alreadyExists = previousWishlist.some(
                (item) => getProductId(item) === productId
            );

            if (alreadyExists) {
                return previousWishlist.filter(
                    (item) => getProductId(item) !== productId
                );
            }

            return [...previousWishlist, product];
        });
    };

    // Check whether product is saved
    const isWishlisted = (product) => {
        const productId = getProductId(product);

        if (!productId) return false;

        return wishlist.some(
            (item) => getProductId(item) === productId
        );
    };

    // Remove product
    const removeFromWishlist = (product) => {
        const productId = getProductId(product);

        setWishlist((previousWishlist) =>
            previousWishlist.filter(
                (item) => getProductId(item) !== productId
            )
        );
    };

    // Clear wishlist
    const clearWishlist = () => {
        setWishlist([]);
    };

    const wishlistCount = wishlist.length;

    return (
        <WishlistContext.Provider
            value={{
                wishlist,
                wishlistCount,
                toggleWishlist,
                isWishlisted,
                removeFromWishlist,
                clearWishlist,
            }}
        >
            {children}
        </WishlistContext.Provider>
    );
};

export const useWishlist = () => {
    const context = useContext(WishlistContext);

    if (!context) {
        throw new Error(
            "useWishlist must be used inside WishlistProvider"
        );
    }

    return context;
};
