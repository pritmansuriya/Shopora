
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    Heart,
    ShoppingCart,
    Minus,
    Plus,
    ArrowLeft,
    CheckCircle,
    Star,
    Camera,
    ShieldCheck,
    MessageSquare,
} from "lucide-react";
import toast from "react-hot-toast";

import api, { getImageUrl } from "../services/api";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { getProductCategoryLabel } from "../utils/productCategories";

const extractProduct = (data) => {
    if (data?.product) return data.product;
    if (data?.data?.product) return data.data.product;
    if (data?.data && !Array.isArray(data.data)) return data.data;
    return data;
};

const ProductDetails = () => {
    const { id } = useParams();

    const { addToCart } = useCart();
    const { toggleWishlist, isWishlisted } = useWishlist();

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedImage, setSelectedImage] = useState(0);
    const [quantity, setQuantity] = useState(1);

    // Review data
    const [reviews, setReviews] = useState([]);
    const [ratingSummary, setRatingSummary] = useState({
        averageRating: 0,
        totalReviews: 0,
    });
    const [reviewLoading, setReviewLoading] = useState(true);

    const [myReview, setMyReview] = useState(null);

    // Review form
    const [rating, setRating] = useState(5);
    const [reviewTitle, setReviewTitle] = useState("");
    const [reviewComment, setReviewComment] = useState("");
    const [reviewImages, setReviewImages] = useState([]);
    const [submittingReview, setSubmittingReview] = useState(false);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                setError("");
                setSelectedImage(0);
                setQuantity(1);

                const response = await api.get(`/products/${id}`);
                const item = extractProduct(response.data);

                if (!item?._id) {
                    throw new Error("Product not found");
                }

                setProduct(item);
            } catch (err) {
                console.error(err);
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load this product."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    const fetchReviews = useCallback(async () => {
        try {
            setReviewLoading(true);

            const response = await api.get(`/reviews/product/${id}`);

            setReviews(response.data.reviews || []);

            setRatingSummary(
                response.data.summary || {
                    averageRating: 0,
                    totalReviews: 0,
                }
            );
        }
        catch (error) {
            console.error("Reviews erro:", error);
            setReviews([]);
        }
        finally {
            setReviewLoading(false);
        }
    }, [id]);

    // Fetch loggen-in customer's review
    const fetchMyReview = useCallback(async () => {
        try {
            const response = await api.get("/reviews/my");

            const existingReview = (response.data.reviews || []).find(
                (review) =>
                    String(review.product?._id || review.product) === String(id)
            );

            setMyReview(existingReview || null);
        }
        catch (error) {
            setMyReview(null);
        }
    }, [id]);

    // Load reviews when product changes
    useEffect(() => {
        fetchReviews();
        fetchMyReview();
    }, [fetchReviews, fetchMyReview]);

    const handleAddToCart = () => {
        if (!product || product.stock <= 0) {
            toast.error("This product is out of stock");
            return;
        }

        if (quantity > product.stock) {
            toast.error(`Only ${product.stock} items are available`);
            return;
        }

        // Add one item at a time to support the existing CartContext.
        for (let i = 0; i < quantity; i++) {
            addToCart(product);
        }

        toast.success(`${quantity} item(s) added to cart`);
    };

    const handleWishlist = () => {
        toggleWishlist(product);

        toast.success(
            isWishlisted(product._id)
                ? "Removed from wishlist"
                : "Added to wishlist"
        );
    };

    const handleReviewImages = (event) => {
        const files = Array.from(event.target.files || []);

        if (files.length > 5) {
            toast.error("Maximum 5 images allowed");
            event.target.value = "";
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (files.some((file) => !allowedTypes.includes(file.type))) {
            toast.error("Only JPG, PNG and WEBP images are allowed");
            event.target.value = "";
            return;
        }

        if (files.some((file) => file.size > 5 * 1024 * 1024)) {
            toast.error("Each image must be smaller than 5 MB");
            event.target.value = "";
            return;
        }

        setReviewImages(files);
    };

    const handleSubmitReview = async (event) => {
        event.preventDefault();

        if (!reviewTitle.trim() || !reviewComment.trim()) {
            toast.error("Please enter review title and comment");
            return;
        }

        try {
            setSubmittingReview(true);

            const formData = new FormData();

            formData.append("productId", product._id);
            formData.append("rating", String(rating));
            formData.append("title", reviewTitle.trim());
            formData.append("comment", reviewComment.trim());

            reviewImages.forEach((file) => {
                formData.append("images", file);
            });

            const response = await api.post("/reviews", formData);

            toast.success(
                response.data.message || "Review submitted successfully"
            );

            setReviewTitle("");
            setReviewComment("");
            setRating(5);
            setReviewImages([]);

            await fetchMyReview();
        }

        catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to submit review. Please log in and try again."
            );
        }
        finally {
            setSubmittingReview(false);
        }
    };

    if (loading) {
        return (
            <div className="container-page py-24 animate-pulse">
                <div className="grid md:grid-cols-2 gap-10">
                    <div className="aspect-square rounded-2xl bg-gray-100" />
                    <div>
                        <div className="h-5 bg-gray-100 rounded w-1/3" />
                        <div className="h-10 bg-gray-100 rounded mt-5 w-3/4" />
                        <div className="h-5 bg-gray-100 rounded mt-6 w-1/2" />
                        <div className="h-24 bg-gray-100 rounded mt-8" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="container-page text-center py-28">
                <h2 className="font-display text-3xl">Product not found</h2>
                <p className="text-gray-500 mt-3">{error}</p>
                <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 mt-7 bg-[#171717] text-white px-6 py-3 rounded-full"
                >
                    <ArrowLeft size={17} /> Back to Shop
                </Link>
            </div>
        );
    }

    const images = product.images?.filter((image) => image?.url) || [];
    const currentImage = images[selectedImage]?.url;
    const discount =
        product.compareAtPrice > product.price && product.compareAtPrice > 0
            ? Math.round(
                ((product.compareAtPrice - product.price) /
                    product.compareAtPrice) *
                100
            )
            : 0;

    return (
        <div className="bg-white min-h-screen">
            <div className="container-page py-8">
                <div className="text-sm text-gray-400 mb-8 flex gap-2 flex-wrap">
                    <Link to="/" className="hover:text-[#bd9567]">Home</Link>
                    <span>/</span>
                    <Link to="/shop" className="hover:text-[#bd9567]">Shop</Link>
                    <span>/</span>
                    <span className="text-gray-700">{product.name}</span>
                </div>

                <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
                    {/* Product images */}
                    <div>
                        <div className="relative aspect-[4/5] bg-[#f7f4ef] rounded-2xl overflow-hidden">
                            {currentImage ? (
                                <img
                                    src={getImageUrl(currentImage)}
                                    alt={product.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                    No product image
                                </div>
                            )}

                            {discount > 0 && (
                                <span className="absolute top-5 left-5 bg-[#bd9567] text-white px-4 py-2 rounded-full text-sm">
                                    {discount}% OFF
                                </span>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="grid grid-cols-4 gap-3 mt-4">
                                {images.map((image, index) => (
                                    <button
                                        key={`${image.url}-${index}`}
                                        onClick={() => setSelectedImage(index)}
                                        className={`aspect-square rounded-xl overflow-hidden border-2 ${selectedImage === index
                                            ? "border-[#bd9567]"
                                            : "border-transparent"
                                            }`}
                                    >
                                        <img
                                            src={getImageUrl(image.url)}
                                            alt={`${product.name} ${index + 1}`}
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Product information */}
                    <div className="py-2 md:py-5">
                        <p className="text-xs uppercase tracking-[0.2em] text-[#bd9567]">
                            {getProductCategoryLabel(product.category)}
                        </p>

                        <h1 className="font-display text-3xl md:text-5xl mt-4 leading-tight">
                            {product.name}
                        </h1>

                        <div className="flex items-center gap-2 mt-4">
                            <div className="flex text-amber-400">
                                {[1, 2, 3, 4, 5].map((number) => (
                                    <Star
                                        key={number}
                                        size={17}
                                        fill={
                                            number <= Math.round(ratingSummary.averageRating)
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />
                                ))}
                            </div>

                            <span className="text-sm font-semibold">
                                {ratingSummary.averageRating.toFixed(1)}
                            </span>

                            <a
                                href="#product-reviews"
                                className="text-sm text-gray-500 underline"
                            >
                                ({ratingSummary.totalReviews} reviews)
                            </a>
                        </div>

                        {product.brand && (
                            <p className="text-gray-500 mt-3">
                                Brand: {product.brand}
                            </p>
                        )}

                        <div className="flex items-center gap-3 mt-6">
                            <span className="text-3xl font-bold">
                                ₹{product.price?.toLocaleString("en-IN")}
                            </span>

                            {product.compareAtPrice > product.price && (
                                <span className="text-lg text-gray-400 line-through">
                                    ₹{product.compareAtPrice?.toLocaleString("en-IN")}
                                </span>
                            )}
                        </div>

                        {discount > 0 && (
                            <p className="text-sm text-green-700 mt-2">
                                You save ₹{(product.compareAtPrice - product.price).toLocaleString("en-IN")}
                            </p>
                        )}

                        <div className="h-px bg-gray-100 my-7" />

                        <h2 className="font-semibold mb-3">Product Description</h2>
                        <p className="text-gray-500 leading-8 whitespace-pre-line">
                            {product.description}
                        </p>

                        <div className="mt-7 flex items-center gap-2 text-sm">
                            {product.stock > 0 ? (
                                <>
                                    <CheckCircle size={17} className="text-green-600" />
                                    <span className="text-green-700">
                                        In Stock ({product.stock} available)
                                    </span>
                                </>
                            ) : (
                                <span className="text-red-500">Out of Stock</span>
                            )}
                        </div>

                        {product.sku && (
                            <p className="text-xs text-gray-400 mt-3">
                                SKU: {product.sku}
                            </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 mt-8">
                            <div className="flex items-center border border-gray-200 rounded-full">
                                <button
                                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                    disabled={quantity <= 1}
                                    className="p-3 disabled:opacity-30"
                                    aria-label="Decrease quantity"
                                >
                                    <Minus size={16} />
                                </button>

                                <span className="min-w-8 text-center font-semibold">
                                    {quantity}
                                </span>

                                <button
                                    onClick={() =>
                                        setQuantity((q) =>
                                            Math.min(product.stock, q + 1)
                                        )
                                    }
                                    disabled={quantity >= product.stock}
                                    className="p-3 disabled:opacity-30"
                                    aria-label="Increase quantity"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>

                            <button
                                onClick={handleAddToCart}
                                disabled={product.stock <= 0}
                                className="flex-1 min-w-40 flex justify-center items-center gap-2 bg-[#171717] text-white rounded-full py-4 px-5 hover:bg-[#bd9567] transition disabled:bg-gray-400"
                            >
                                <ShoppingCart size={18} />
                                Add to Cart
                            </button>

                            <button
                                onClick={handleWishlist}
                                aria-label="Toggle wishlist"
                                className="border border-gray-200 rounded-full p-4 hover:text-red-500 transition"
                            >
                                <Heart
                                    size={19}
                                    fill={isWishlisted(product._id) ? "currentColor" : "none"}
                                    className={isWishlisted(product._id) ? "text-red-500" : ""}
                                />
                            </button>
                        </div>

                        <div className="bg-[#f8f6f2] rounded-2xl p-5 mt-9">
                            <p className="font-semibold">Shopora Shopping Experience</p>
                            <p className="text-sm text-gray-500 mt-2 leading-6">
                                Browse our collection and add your favourite products
                                to your shopping cart.
                            </p>
                        </div>
                    </div>
                </div>


                {/* CUSTOMER REVIEWS */}
                <section
                    id="product-reviews"
                    className="mt-20 border-t border-gray-100 pt-12"
                >
                    <div className="flex flex-col md:flex-row md:justify-between gap-6 mb-10">
                        <div>
                            <p className="text-xs uppercase tracking-widest text-[#bd9567]">
                                Customer Feedback
                            </p>

                            <h2 className="font-display text-3xl mt-3">
                                Customer Reviews
                            </h2>

                            <p className="text-gray-500 mt-2">
                                See what customers think about this product.
                            </p>
                        </div>

                        <div className="bg-[#f8f6f2] rounded-2xl p-5">
                            <p className="text-4xl font-bold">
                                {ratingSummary.averageRating.toFixed(1)}
                            </p>

                            <div className="flex text-amber-400 mt-2">
                                {[1, 2, 3, 4, 5].map((number) => (
                                    <Star
                                        key={number}
                                        size={16}
                                        fill={
                                            number <= Math.round(ratingSummary.averageRating)
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />
                                ))}
                            </div>

                            <p className="text-sm text-gray-500 mt-2">
                                {ratingSummary.totalReviews} reviews
                            </p>
                        </div>
                    </div>

                    {/* REVIEW FORM */}
                    <div className="bg-[#faf9f7] rounded-2xl p-6 md:p-8 mb-12">
                        <h3 className="text-xl font-semibold mb-6">
                            Write a Review
                        </h3>

                        {myReview ? (
                            <div className="bg-white border rounded-xl p-5">
                                <p className="font-semibold">
                                    You have already reviewed this product.
                                </p>

                                <p className="text-sm text-gray-500 mt-2">
                                    Status:
                                    {" "}
                                    <span className="font-semibold">
                                        {myReview.status}
                                    </span>
                                </p>

                                <p className="text-sm text-gray-500 mt-2">
                                    {myReview.status === "Pending"
                                        ? "Your review is waiting for admin approval."
                                        : myReview.status === "Approved"
                                            ? "Your review is visible to customers."
                                            : "Your review was rejected."}
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitReview}>
                                {/* STAR RATING */}
                                <label className="block font-semibold text-sm mb-3">
                                    Your Rating
                                </label>

                                <div className="flex items-center gap-2 mb-6">
                                    {[1, 2, 3, 4, 5].map((number) => (
                                        <button
                                            key={number}
                                            type="button"
                                            onClick={() => setRating(number)}
                                        >
                                            <Star
                                                size={29}
                                                fill={number <= rating ? "#f59e0b" : "none"}
                                                className={
                                                    number <= rating
                                                        ? "text-amber-400"
                                                        : "text-gray-300"
                                                }
                                            />
                                        </button>
                                    ))}

                                    <span className="text-sm text-gray-500">
                                        {rating}/5
                                    </span>
                                </div>

                                {/* TITLE */}
                                <label className="block font-semibold text-sm mb-2">
                                    Review Title
                                </label>

                                <input
                                    type="text"
                                    value={reviewTitle}
                                    onChange={(e) => setReviewTitle(e.target.value)}
                                    placeholder="Give your review a title"
                                    maxLength={100}
                                    required
                                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 mb-5 outline-none focus:border-[#bd9567]"
                                />

                                {/* COMMENT */}
                                <label className="block font-semibold text-sm mb-2">
                                    Your Review
                                </label>

                                <textarea
                                    value={reviewComment}
                                    onChange={(e) => setReviewComment(e.target.value)}
                                    placeholder="Tell us about your experience..."
                                    rows={5}
                                    maxLength={2000}
                                    required
                                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#bd9567] resize-none"
                                />

                                {/* IMAGE UPLOAD */}
                                <div className="mt-5">
                                    <label className="block font-semibold text-sm mb-3">
                                        Add Product Photos
                                    </label>

                                    <label className="inline-flex items-center gap-2 bg-white border rounded-xl px-5 py-3 cursor-pointer hover:border-[#bd9567]">
                                        <Camera size={18} />
                                        Choose Images

                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            multiple
                                            onChange={handleReviewImages}
                                            className="hidden"
                                        />
                                    </label>

                                    <p className="text-xs text-gray-400 mt-2">
                                        Maximum 5 images, 5 MB each.
                                    </p>

                                    {reviewImages.map((file, index) => (
                                        <div
                                            key={`${file.name}-${index}`}
                                            className="flex justify-between text-sm mt-2"
                                        >
                                            <span>{file.name}</span>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setReviewImages((current) =>
                                                        current.filter((_, i) => i !== index)
                                                    )
                                                }
                                                className="text-red-500"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="submit"
                                    disabled={submittingReview}
                                    className="mt-7 bg-[#171717] text-white px-8 py-3 rounded-full hover:bg-[#bd9567] disabled:opacity-50"
                                >
                                    {submittingReview ? "Submitting..." : "Submit Review"}
                                </button>

                                <p className="text-xs text-gray-400 mt-3">
                                    Only customers who have received this product can submit
                                    reviews. Reviews appear after admin approval.
                                </p>
                            </form>
                        )}
                    </div>

                    {/* APPROVED REVIEWS */}
                    <div>
                        <h3 className="text-xl font-semibold mb-6">
                            What Our Customers Say
                        </h3>

                        {reviewLoading ? (
                            <p className="text-center py-10 text-gray-400">
                                Loading reviews...
                            </p>
                        ) : reviews.length === 0 ? (
                            <div className="text-center py-14 bg-[#faf9f7] rounded-2xl">
                                <MessageSquare
                                    size={35}
                                    className="mx-auto text-gray-300"
                                />

                                <h4 className="font-semibold mt-4">
                                    No reviews yet
                                </h4>

                                <p className="text-sm text-gray-500 mt-2">
                                    Be the first customer to review this product.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-5">
                                {reviews.map((review) => (
                                    <article
                                        key={review._id}
                                        className="border border-gray-100 rounded-2xl p-5 md:p-7"
                                    >
                                        <div className="flex justify-between gap-3">
                                            <div>
                                                <h4 className="font-semibold text-lg">
                                                    {review.title}
                                                </h4>

                                                <div className="flex text-amber-400 mt-2">
                                                    {[1, 2, 3, 4, 5].map((number) => (
                                                        <Star
                                                            key={number}
                                                            size={15}
                                                            fill={
                                                                number <= review.rating
                                                                    ? "currentColor"
                                                                    : "none"
                                                            }
                                                        />
                                                    ))}
                                                </div>
                                            </div>

                                            <span className="text-xs text-gray-400">
                                                {new Date(review.createdAt).toLocaleDateString("en-IN")}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-3 mt-3">
                                            <span className="text-sm font-medium">
                                                {review.user?.name || "Customer"}
                                            </span>

                                            {review.isVerifiedPurchase && (
                                                <span className="inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 px-3 py-1 rounded-full">
                                                    <ShieldCheck size={14} />
                                                    Verified Purchase
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-gray-600 leading-7 mt-4 whitespace-pre-line">
                                            {review.comment}
                                        </p>

                                        {review.images?.length > 0 && (
                                            <div className="flex flex-wrap gap-3 mt-5">
                                                {review.images.map((image, index) => (
                                                    <img
                                                        key={`${image}-${index}`}
                                                        src={getImageUrl(image)}
                                                        alt={`Customer review ${index + 1}`}
                                                        className="w-24 h-24 object-cover rounded-xl"
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

            </div>
        </div>
    );
};

export default ProductDetails;
