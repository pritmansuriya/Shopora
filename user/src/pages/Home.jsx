
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Truck, Headphones } from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/products/ProductCard";
import {
    productBelongsToCategory,
    productCategories,
} from "../utils/productCategories";

const getProducts = (data) => {
    if (Array.isArray(data)) return data;
    return data?.products || data?.data?.products || data?.data || [];
};

const Home = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await api.get("/products", {
                    params: {
                        limit: 100,
                    },
                });
                const items = getProducts(response.data);

                setProducts(
                    items.filter((product) => product.status === "active")
                );
            } catch (error) {
                console.error("Failed to load products:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    const categories = productCategories.filter((category) =>
        products.some((product) =>
            productBelongsToCategory(product.category, category.value)
        )
    );

    const featuredProducts = products.slice(0, 8);

    return (
        <div className="bg-white text-[#171717] dark:text-gray-100">
            {/* Hero */}
            <section className="bg-[#f7f4ef] dark:bg-gray-900">
                <div className="container-page grid md:grid-cols-2 gap-10 items-center py-14 md:py-24">
                    <div>
                        <span className="inline-block text-xs font-semibold tracking-[0.25em] uppercase text-[#bd9567] mb-5">
                            Discover your style
                        </span>

                        <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-tight dark:text-gray-100">
                            Style that
                            <br />
                            speaks <span className="text-[#bd9567]">you.</span>
                        </h1>

                        <p className="text-gray-500 leading-7 max-w-md mt-6">
                            Discover thoughtfully selected products that bring
                            together quality, comfort and timeless style.
                        </p>

                        <Link
                            to="/shop"
                            className="inline-flex items-center gap-3 mt-8 bg-[#171717] text-white px-7 py-4 rounded-full hover:bg-[#bd9567] transition"
                        >
                            Explore Collection
                            <ArrowRight size={18} />
                        </Link>

                        <div className="flex gap-8 mt-10">
                            <div>
                                <p className="text-2xl font-bold">Quality</p>
                                <p className="text-xs text-gray-500 mt-1">Selected products</p>
                            </div>
                            <div>
                                <p className="text-2xl font-bold">Style</p>
                                <p className="text-xs text-gray-500 mt-1">Made for everyday</p>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <img
                            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000"
                            alt="Shopora collection"
                            className="w-full h-[380px] md:h-[520px] object-cover rounded-[2rem]"
                        />
                        <div className="absolute -bottom-5 -left-3 md:-left-8 bg-white shadow-xl rounded-2xl p-5">
                            <p className="text-xs text-gray-400 uppercase tracking-widest">
                                Shop with confidence
                            </p>
                            <p className="font-semibold mt-1">Your style, your choice.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Benefits */}
            <section className="container-page py-10 border-b border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-7">
                    <div className="flex items-center gap-4">
                        <Truck className="text-[#bd9567]" size={27} />
                        <div>
                            <h3 className="font-semibold">Easy Shopping</h3>
                            <p className="text-sm text-gray-500">Simple online ordering</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <ShieldCheck className="text-[#bd9567]" size={27} />
                        <div>
                            <h3 className="font-semibold">Quality Products</h3>
                            <p className="text-sm text-gray-500">Carefully selected items</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <Headphones className="text-[#bd9567]" size={27} />
                        <div>
                            <h3 className="font-semibold">Customer Support</h3>
                            <p className="text-sm text-gray-500">We're here to help</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="container-page py-16">
                <div className="flex justify-between items-end mb-8">
                    <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-[#bd9567]">
                            Browse by category
                        </p>
                        <h2 className="font-display text-3xl md:text-4xl mt-2">
                            Explore Categories
                        </h2>
                    </div>
                    <Link to="/shop" className="text-sm font-semibold hover:text-[#bd9567]">
                        View all <ArrowRight size={15} className="inline" />
                    </Link>
                </div>

                {categories.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {categories.map((category, index) => (
                            <Link
                                key={category.value}
                                to={`/shop?category=${encodeURIComponent(category.value)}`}
                                className="bg-[#f7f4ef] rounded-2xl p-6 md:p-9 min-h-36 flex flex-col justify-end hover:bg-[#eee7dc] transition dark:bg-gray-800 dark:hover:bg-gray-700"
                            >
                                <span className="text-xs text-[#bd9567]">
                                    0{index + 1}
                                </span>
                                <h3 className="font-display text-xl md:text-2xl mt-2 capitalize">
                                    {category.label}
                                </h3>
                                <span className="text-sm text-gray-500 mt-2">
                                    Explore collection →
                                </span>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-500">
                        Categories will appear here when products are added.
                    </p>
                )}
            </section>

            {/* Featured products */}
            <section className="container-page py-14">
                <div className="flex justify-between items-end mb-8">
                    <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-[#bd9567]">
                            Our collection
                        </p>
                        <h2 className="font-display text-3xl md:text-4xl mt-2">
                            Featured Products
                        </h2>
                    </div>
                    <Link to="/shop" className="text-sm font-semibold hover:text-[#bd9567]">
                        Shop all <ArrowRight size={15} className="inline" />
                    </Link>
                </div>

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index} className="animate-pulse">
                                <div className="aspect-[4/5] bg-gray-100 rounded-2xl" />
                                <div className="h-4 bg-gray-100 rounded mt-4 w-3/4" />
                                <div className="h-4 bg-gray-100 rounded mt-2 w-1/3" />
                            </div>
                        ))}
                    </div>
                ) : featuredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-9">
                        {featuredProducts.map((product) => (
                            <ProductCard key={product._id} product={product} />
                        ))}
                    </div>
                ) : (
                    <p className="text-center py-12 text-gray-500">
                        No active products available yet. Please check back soon.
                    </p>
                )}
            </section>

            {/* Promo banner */}
            <section className="container-page py-10">
                <div className="bg-[#171717] text-white rounded-[2rem] px-7 py-14 md:p-16 text-center">
                    <p className="text-xs uppercase tracking-[0.25em] text-[#bd9567]">
                        The Shopora edit
                    </p>
                    <h2 className="font-display text-3xl md:text-5xl mt-4">
                        Find something you'll love.
                    </h2>
                    <p className="text-gray-400 mt-4 max-w-lg mx-auto">
                        Explore our collection and discover something special
                        for your everyday life.
                    </p>
                    <Link
                        to="/shop"
                        className="inline-flex items-center gap-2 bg-[#bd9567] text-white px-7 py-3.5 rounded-full mt-8 hover:bg-white hover:text-black transition"
                    >
                        Shop Now <ArrowRight size={17} />
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default Home;
