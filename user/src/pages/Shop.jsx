
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X } from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/products/ProductCard";
import {
    productBelongsToCategory,
    productCategories,
} from "../utils/productCategories";

const extractProducts = (data) => {
    if (Array.isArray(data)) return data;
    return data?.products || data?.data?.products || data?.data || [];
};

const Shop = () => {
    const [searchParams, setSearchParams] = useSearchParams();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [category, setCategory] = useState(searchParams.get("category") || "");
    const [sort, setSort] = useState("newest");

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/products", {
                    params: {
                        limit: 100,
                    },
                });
                const items = extractProducts(response.data);

                setProducts(
                    items.filter((product) => product.status === "active")
                );
            } catch (err) {
                console.error(err);
                setError(
                    err.response?.data?.message ||
                    "Unable to load products. Please check your backend server."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    useEffect(() => {
        setSearch(searchParams.get("search") || "");
        setCategory(searchParams.get("category") || "");
    }, [searchParams]);

    const categories = useMemo(() => {
        const groupedCategories = new Set(
            productCategories.flatMap((item) => item.sourceCategories)
        );
        const customCategories = [
            ...new Set(
                products
                    .map((product) => product.category)
                    .filter((item) => item && !groupedCategories.has(item))
            ),
        ].map((item) => ({ value: item, label: item }));

        return [...productCategories, ...customCategories];
    }, [products]);

    const filteredProducts = useMemo(() => {
        let result = [...products];

        if (search.trim()) {
            const term = search.toLowerCase();

            result = result.filter((product) =>
                [
                    product.name,
                    product.brand,
                    product.category,
                    product.description,
                    product.sku,
                ]
                    .filter(Boolean)
                    .some((value) => value.toLowerCase().includes(term))
            );
        }

        if (category) {
            result = result.filter(
                (product) =>
                    productBelongsToCategory(product.category, category)
            );
        }

        if (sort === "price-low") {
            result.sort((a, b) => a.price - b.price);
        } else if (sort === "price-high") {
            result.sort((a, b) => b.price - a.price);
        } else if (sort === "name") {
            result.sort((a, b) => a.name.localeCompare(b.name));
        } else if (sort === "newest") {
            result.sort(
                (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            );
        }

        return result;
    }, [products, search, category, sort]);

    const clearFilters = () => {
        setSearch("");
        setCategory("");
        setSort("newest");
        setSearchParams({});
    };

    const handleSearch = (value) => {
        setSearch(value);

        const next = new URLSearchParams(searchParams);
        if (value.trim()) next.set("search", value);
        else next.delete("search");

        setSearchParams(next, { replace: true });
    };

    const handleCategory = (value) => {
        setCategory(value);

        const next = new URLSearchParams(searchParams);
        if (value) next.set("category", value);
        else next.delete("category");

        setSearchParams(next, { replace: true });
    };

    return (
        <div className="min-h-screen bg-white">
            <section className="bg-[#f7f4ef] py-14 md:py-20 dark:bg-gray-900">
                <div className="container-page text-center">
                    <p className="text-xs uppercase tracking-[0.25em] text-[#bd9567]">
                        Discover Shopora
                    </p>
                    <h1 className="font-display text-4xl md:text-6xl mt-3 dark:text-gray-100">
                        Our Collection
                    </h1>
                    <p className="text-gray-500 mt-4">
                        Find the products that fit your style.
                    </p>
                </div>
            </section>

            <section className="container-page py-12">
                <div className="flex flex-col lg:flex-row gap-5 lg:items-center lg:justify-between mb-9">
                    <div className="relative w-full lg:max-w-md">
                        <Search
                            size={19}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => handleSearch(e.target.value)}
                            placeholder="Search products, brands..."
                            className="w-full border border-gray-200 rounded-full py-3.5 pl-12 pr-5 outline-none focus:border-[#bd9567]"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal size={18} className="text-gray-500" />
                            <select
                                value={category}
                                onChange={(e) => handleCategory(e.target.value)}
                                className="w-full border border-gray-200 rounded-full px-4 py-3 outline-none focus:border-[#bd9567] bg-white"
                            >
                                <option value="">All Categories</option>
                                {categories.map((item) => (
                                    <option key={item.value} value={item.value}>
                                        {item.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                            className="border border-gray-200 rounded-full px-4 py-3 outline-none focus:border-[#bd9567] bg-white"
                        >
                            <option value="newest">Newest First</option>
                            <option value="price-low">Price: Low to High</option>
                            <option value="price-high">Price: High to Low</option>
                            <option value="name">Name: A to Z</option>
                        </select>
                    </div>
                </div>

                <div className="flex justify-between items-center mb-6">
                    <p className="text-sm text-gray-500">
                        Showing <strong className="text-black">{filteredProducts.length}</strong> products
                    </p>

                    {(search || category || sort !== "newest") && (
                        <button
                            onClick={clearFilters}
                            className="flex items-center gap-1 text-sm text-[#bd9567] font-semibold"
                        >
                            <X size={15} /> Clear filters
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="animate-pulse">
                                <div className="aspect-[4/5] bg-gray-100 rounded-2xl" />
                                <div className="h-4 bg-gray-100 rounded mt-4 w-3/4" />
                                <div className="h-4 bg-gray-100 rounded mt-2 w-1/3" />
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <div className="text-center py-20">
                        <p className="text-red-500">{error}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-5 bg-[#171717] text-white px-6 py-3 rounded-full"
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product._id} product={product} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 bg-[#f8f6f2] rounded-2xl">
                        <h2 className="font-display text-2xl">No products found</h2>
                        <p className="text-gray-500 mt-2">
                            Try changing your search or category.
                        </p>
                        <button
                            onClick={clearFilters}
                            className="mt-6 bg-[#171717] text-white px-6 py-3 rounded-full"
                        >
                            Clear Filters
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default Shop;
