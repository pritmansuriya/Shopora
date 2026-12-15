import { useEffect, useMemo, useState } from "react";

import {
    Plus,
    Download,
    Search,
    Edit,
    Trash2,
    Package,
    X,
    ImagePlus,
    ChevronLeft,
    ChevronRight,
    Loader2,
} from "lucide-react";

import toast from "react-hot-toast";
import API, { API_URL } from "../services/api";

const IMAGE_BASE_URL = API_URL.replace(/\/api\/?$/, "");

const initialForm = {
    name: "",
    description: "",
    price: "",
    compareAtPrice: "",
    category: "",
    brand: "",
    sku: "",
    stock: "",
    status: "active",
    displayPriority: 0,
    publishAt: "",
};

const Products = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 1,
    });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    const [form, setForm] = useState(initialForm);
    const [selectedImages, setSelectedImages] = useState([]);
    const [previewImages, setPreviewImages] = useState([]);
    const [replaceImages, setReplaceImages] = useState(false);

    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [importing, setImporting] = useState(false);

    const toLocalDateTimeInput = (value) => {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "";

        const timezoneOffset = date.getTimezoneOffset();

        return new Date(
            date.getTime() - timezoneOffset * 60000
        ).toISOString().slice(0, 16);
    };

    const categories = useMemo(() => {
        return [
            ...new Set(
                products
                    .map((product) => product.category)
                    .filter(Boolean)
            ),
        ].sort();
    }, [products]);

    const activeCount = products.filter(
        (product) => product.status === "active"
    ).length;

    const lowStockCount = products.filter(
        (product) => product.stock < 10
    ).length;

    // FETCH PRODUCTS
    const fetchProducts = async () => {
        try {
            setLoading(true);

            const response = await API.get("/products", {
                params: {
                    search,
                    category: categoryFilter,
                    page,
                    limit: 10,
                },
            });

            setProducts(response.data.products || []);

            setPagination(
                response.data.pagination || {
                    total: 0,
                    totalPages: 1,
                }
            );
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to load products"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleImportDummyProducts = async () => {
        try {
            setImporting(true);
            const response = await API.post("/products/import-dummy", {
                limit: 30,
            });

            toast.success(
                `Imported ${response.data.inserted} products; ${response.data.skipped} already existed`
            );
            await fetchProducts();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to import demo products"
            );
        } finally {
            setImporting(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, [search, categoryFilter, page]);

    // OPEN ADD MODAL
    const openAddModal = () => {
        setEditingProduct(null);
        setForm(initialForm);
        setSelectedImages([]);
        setPreviewImages([]);
        setReplaceImages(false);
        setIsModalOpen(true);
    };

    // OPEN EDIT MODAL
    const openEditModal = (product) => {
        setEditingProduct(product);

        setForm({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            compareAtPrice: product.compareAtPrice ?? "",
            category: product.category || "",
            brand: product.brand || "",
            sku: product.sku || "",
            stock: product.stock ?? "",
            status: product.status || "active",
            displayPriority: product.displayPriority ?? 0,
            publishAt: toLocalDateTimeInput(product.publishAt),
        });

        setSelectedImages([]);
        setPreviewImages([]);
        setReplaceImages(false);
        setIsModalOpen(true);
    };

    // CLOSE MODAL
    const closeModal = () => {
        setIsModalOpen(false);
        setEditingProduct(null);
        setForm(initialForm);
        setSelectedImages([]);
        setPreviewImages([]);
        setReplaceImages(false);
    };

    // FORM INPUT
    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // IMAGE SELECTION
    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || []);

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (files.some((file) => !allowedTypes.includes(file.type))) {
            toast.error("Only JPG, PNG and WEBP images are allowed");
            e.target.value = "";
            return;
        }

        if (files.some((file) => file.size > 5 * 1024 * 1024)) {
            toast.error("Each image must be smaller than 5 MB");
            e.target.value = "";
            return;
        }

        const remaining = editingProduct
            ? replaceImages
                ? 5
                : 5 - editingProduct.images.length
            : 5;

        if (files.length > remaining) {
            toast.error(
                `You can upload only ${remaining} more image(s)`
            );
            e.target.value = "";
            return;
        }

        setSelectedImages(files);

        setPreviewImages(
            files.map((file) => URL.createObjectURL(file))
        );
    };

    // SAVE PRODUCT
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim() || !form.description.trim()) {
            toast.error("Please enter product name and description");
            return;
        }

        if (!form.category.trim() || !form.sku.trim()) {
            toast.error("Please enter category and SKU");
            return;
        }

        if (
            form.price === "" ||
            form.stock === "" ||
            Number(form.price) < 0 ||
            !Number.isInteger(Number(form.stock)) ||
            Number(form.stock) < 0
        ) {
            toast.error("Please enter valid price and stock values");
            return;
        }

        if (
            Number(form.compareAtPrice || 0) < 0 ||
            (
                Number(form.compareAtPrice || 0) > 0 &&
                Number(form.compareAtPrice) < Number(form.price)
            )
        ) {
            toast.error("Please enter a valid original price");
            return;
        }

        if (
            !Number.isInteger(Number(form.displayPriority)) ||
            Number(form.displayPriority) < 0
        ) {
            toast.error("Please enter a valid display Priority");
            return;
        }

        if (!editingProduct && selectedImages.length === 0) {
            toast.error("Please select at least one product image");
            return;
        }

        try {
            setSaving(true);

            const formData = new FormData();

            Object.entries(form).forEach(([key, value]) => {
                if (key === "publishAt" && value) {
                    formData.append(
                        key,
                        new Date(value).toISOString()
                    );
                }
                else {
                    formData.append(key, value);
                }
            });

            selectedImages.forEach((image) => {
                formData.append("images", image);
            });
            formData.append("replaceImages", String(replaceImages));

            if (editingProduct) {
                await API.put(
                    `/products/${editingProduct._id}`,
                    formData
                );

                toast.success("Product updated successfully");
            } else {
                await API.post("/products", formData);

                toast.success("Product added successfully");
            }

            closeModal();
            await fetchProducts();
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Something went wrong"
            );
        } finally {
            setSaving(false);
        }
    };

    // DELETE PRODUCT
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this product?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(id);

            await API.delete(`/products/${id}`);

            toast.success("Product deleted successfully");

            if (products.length === 1 && page > 1) {
                setPage((prev) => prev - 1);
            } else {
                await fetchProducts();
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Unable to delete product"
            );
        } finally {
            setDeletingId(null);
        }
    };

    const getImageUrl = (url) => {
        if (!url) return "";

        if (url.startsWith("http")) return url;

        return `${IMAGE_BASE_URL}${url}`;
    };

    return (
        <div className="product-management products-page">
            <style>{`
                .products-page {
                    width: 100%;
                    min-height: 100vh;
                    padding: 28px;
                    background: #f5f6fc;
                    color: #1e293b;
                    font-family: Inter, system-ui, sans-serif;
                }
                .products-page *, .products-page *::before, .products-page *::after { box-sizing: border-box; }
                .products-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 26px; }
                .products-breadcrumb { margin-bottom: 10px; color: #94a3b8; font-size: 13px; }
                .products-breadcrumb span { margin: 0 8px; color: #c4b5fd; }
                .products-header h1 { margin: 0; color: #172033; font-size: 28px; font-weight: 800; }
                .products-header p { margin: 8px 0 0; color: #8993a7; font-size: 14px; }
                .products-header-actions { display: flex; align-items: center; gap: 10px; }
                .products-import, .products-add { display: inline-flex; min-height: 43px; align-items: center; justify-content: center; gap: 8px; padding: 0 15px; border-radius: 10px; font-size: 12px; font-weight: 700; cursor: pointer; }
                .products-import { border: 1px solid #e4d9fb; background: white; color: #7139d6; }
                .products-import:hover { background: #f7f3ff; }
                .products-add { border: 0; background: #7139d6; color: white; }
                .products-add:hover { background: #5f2dbb; }
                .products-import:disabled, .products-add:disabled { cursor: not-allowed; opacity: .6; }
                .products-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 17px; margin-bottom: 25px; }
                .products-stat { display: flex; min-width: 0; align-items: flex-start; gap: 13px; padding: 19px 16px; border: 1px solid #edf0f6; border-radius: 15px; background: white; box-shadow: 0 4px 15px rgba(35,27,70,.035); }
                .products-stat-icon { display: grid; width: 43px; height: 43px; flex: 0 0 43px; place-items: center; border-radius: 12px; }
                .products-stat-icon.purple { background: #f0eaff; color: #7139d6; }
                .products-stat-icon.blue { background: #e9f3ff; color: #3182ce; }
                .products-stat-icon.amber { background: #fff5d9; color: #c77608; }
                .products-stat-copy { min-width: 0; }
                .products-stat-copy p { margin: 1px 0 7px; color: #8490a5; font-size: 12px; font-weight: 600; }
                .products-stat-copy h2 { margin: 0 0 6px; color: #202a40; font-size: 20px; font-weight: 800; }
                .products-stat-copy span { color: #a0a9b8; font-size: 10px; }
                .products-container { overflow: hidden; border: 1px solid #edf0f6; border-radius: 16px; background: white; box-shadow: 0 5px 20px rgba(35,27,70,.035); }
                .products-container-header { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding: 23px 24px; border-bottom: 1px solid #f0f1f6; }
                .products-container-header h2 { margin: 0; color: #202a40; font-size: 18px; font-weight: 800; }
                .products-container-header p { margin: 6px 0 0; color: #9aa3b3; font-size: 12px; }
                .products-count { padding: 8px 13px; border-radius: 8px; background: #f1ecff; color: #6d35c9; font-size: 12px; font-weight: 800; white-space: nowrap; }
                .products-layout { display: grid; grid-template-columns: minmax(0,1fr) 270px; }
                .products-main { min-width: 0; padding: 0 24px 24px; }
                .products-nav { display: flex; flex-wrap: wrap; gap: 7px; padding: 16px 0; border-bottom: 1px solid #f0f1f6; }
                .products-nav a { display: inline-flex; min-height: 36px; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #d7c8fa; border-radius: 8px; background: #f7f3ff; color: #6d35c9; font-size: 12px; font-weight: 700; text-decoration: none; }
                .products-section { padding-top: 23px; }
                .products-section-heading { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
                .products-section-icon { display: grid; width: 38px; height: 38px; flex: 0 0 38px; place-items: center; border-radius: 10px; background: #f0eaff; color: #7139d6; }
                .products-section-heading h3 { margin: 0; color: #202a40; font-size: 16px; font-weight: 800; }
                .products-section-heading p { margin: 5px 0 0; color: #8993a7; font-size: 12px; }
                .products-filters { display: grid; grid-template-columns: minmax(0,1fr) 220px; gap: 16px; margin-bottom: 18px; }
                .products-filters label { display: block; margin-bottom: 7px; color: #475569; font-size: 11px; font-weight: 700; }
                .products-filters input, .products-filters select { width: 100%; height: 42px; padding: 0 12px; border: 1px solid #e2e6ef; border-radius: 9px; background: white; color: #263248; font-size: 12px; outline: none; }
                .products-filters input:focus, .products-filters select:focus { border-color: #9b75e8; box-shadow: 0 0 0 3px rgba(113,57,214,.1); }
                .products-search { position: relative; }
                .products-search svg { position: absolute; top: 50%; left: 12px; color: #9aa3b3; transform: translateY(-50%); }
                .products-search input { padding-left: 39px; }
                .products-table-card { overflow: hidden; border: 1px solid #edf0f6; border-radius: 12px; }
                .products-table-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 16px; border-bottom: 1px solid #f0f1f6; }
                .products-table-heading h4 { margin: 0; color: #202a40; font-size: 13px; font-weight: 800; }
                .products-table-heading p { margin: 4px 0 0; color: #9aa3b3; font-size: 11px; }
                .products-table-heading span { color: #8993a7; font-size: 11px; white-space: nowrap; }
                .products-table-card table thead { background: #faf9fc; }
                .products-table-card table thead th { border-bottom: 1px solid #f0f1f6; color: #8993a7; }
                .products-table-card table tbody tr { border-bottom: 1px solid #f0f1f6; }
                .products-table-card table tbody tr:last-child { border-bottom: 0; }
                .products-table-card table tbody tr:hover { background: #fcfbff; }
                .products-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 16px; border-top: 1px solid #f0f1f6; background: #fcfcfe; }
                .products-aside { padding: 24px 20px; border-left: 1px solid #f0f1f6; background: #fcfcfe; }
                .products-aside-section { padding: 0 0 20px; margin-bottom: 20px; border-bottom: 1px solid #eceef4; }
                .products-aside-section:last-child { padding-bottom: 0; margin-bottom: 0; border-bottom: 0; }
                .products-aside-section h3 { margin: 0 0 14px; color: #202a40; font-size: 14px; font-weight: 800; }
                .products-summary-row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f0f1f6; font-size: 12px; }
                .products-summary-row:last-child { border-bottom: 0; }
                .products-summary-row span { color: #8993a7; }
                .products-summary-row strong { color: #334155; text-align: right; }
                .products-aside-note { margin: 10px 0 0; color: #8993a7; font-size: 11px; line-height: 1.6; }
                .product-modal-panel { max-width: 760px; border: 1px solid #edf0f6; border-radius: 16px; background: white; box-shadow: 0 20px 60px rgba(30,41,59,.22); }
                .product-modal-header { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 20px 24px; border-bottom: 1px solid #f0f1f6; background: white; }
                .product-modal-header h2 { margin: 0; color: #202a40; font-size: 18px; font-weight: 800; }
                .product-modal-header p { margin: 6px 0 0; color: #8993a7; font-size: 12px; }
                .product-modal-close { display: grid; width: 36px; height: 36px; flex: 0 0 36px; place-items: center; border: 0; border-radius: 9px; background: #f5f6fa; color: #64748b; cursor: pointer; }
                .product-modal-close:hover { background: #eee9f8; color: #7139d6; }
                .product-modal-form { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 17px 18px; padding: 22px 24px 24px; }
                .product-modal-form > div { min-width: 0; grid-column: 1 / -1; }
                .product-modal-form label:not(.product-image-upload) { display: block; margin-bottom: 7px; color: #475569; font-size: 12px; font-weight: 700; }
                .product-modal-form input:not([type="file"]), .product-modal-form textarea, .product-modal-form select {
                    width: 100%;
                    min-height: 43px;
                    padding: 10px 13px;
                    border: 1px solid #e2e6ef;
                    border-radius: 9px;
                    background: white;
                    color: #263248;
                    font: inherit;
                    font-size: 13px;
                    outline: none;
                }
                .product-modal-form textarea { min-height: 100px; resize: vertical; }
                .product-modal-form input:focus, .product-modal-form textarea:focus, .product-modal-form select:focus { border-color: #9b75e8; box-shadow: 0 0 0 3px rgba(113,57,214,.1); }
                .product-modal-form input::placeholder, .product-modal-form textarea::placeholder { color: #a0a9b8; }
                .product-modal-form .product-image-upload {
                    display: flex;
                    min-height: 150px;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 22px;
                    border: 1px dashed #cdb9f5;
                    border-radius: 12px;
                    background: #faf8ff;
                    color: #7139d6;
                    cursor: pointer;
                    text-align: center;
                }
                .product-image-upload:hover { border-color: #8b5cdd; background: #f7f3ff; }
                .product-image-upload p { margin: 4px 0 0; color: #8993a7; font-size: 11px; }
                .product-image-upload .product-image-title { margin-top: 8px; color: #334155; font-size: 13px; font-weight: 700; }
                .product-modal-form .product-modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 17px; border-top: 1px solid #f0f1f6; }
                .product-modal-actions button { min-height: 42px; padding: 0 17px; border-radius: 9px; font-size: 12px; font-weight: 700; cursor: pointer; }
                .product-modal-cancel { border: 1px solid #e2e6ef; background: white; color: #64748b; }
                .product-modal-cancel:hover { background: #f8fafc; }
                .product-modal-submit { border: 0; background: #7139d6; color: white; }
                .product-modal-submit:hover { background: #5f2dbb; }
                .product-modal-submit:disabled { cursor: not-allowed; opacity: .6; }
                @media (max-width: 1100px) { .products-layout { grid-template-columns: minmax(0,1fr) 240px; } }
                @media (max-width: 900px) {
                    .products-layout { grid-template-columns: 1fr; }
                    .products-aside { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 20px; border-top: 1px solid #f0f1f6; border-left: 0; }
                    .products-aside-section { margin: 0; }
                }
                @media (max-width: 800px) {
                    .products-page { padding: 18px 13px; }
                    .products-header h1 { font-size: 22px; }
                    .products-container-header { padding: 17px; }
                    .products-main { padding: 0 17px 18px; }
                    .products-aside { padding: 18px 17px; }
                    .products-stat { gap: 9px; padding: 13px 10px; }
                    .products-stat-icon { width: 35px; height: 35px; flex-basis: 35px; }
                    .products-stat-copy h2 { font-size: 17px; }
                }
                @media (max-width: 600px) {
                    .products-header { align-items: flex-start; flex-direction: column; }
                    .products-header h1 { font-size: 20px; }
                    .products-header-actions { width: 100%; flex-direction: column; }
                    .products-import, .products-add { width: 100%; }
                    .products-stats { grid-template-columns: 1fr; }
                    .products-aside { grid-template-columns: 1fr; }
                    .products-filters { grid-template-columns: 1fr; }
                    .products-container-header { align-items: flex-start; }
                    .products-count { font-size: 11px; }
                    .products-pagination { align-items: flex-start; flex-direction: column; }
                }
                @media (max-width: 640px) {
                    .product-modal-form { grid-template-columns: 1fr; gap: 14px; padding: 18px; }
                    .product-modal-header { padding: 17px 18px; }
                    .product-modal-form .grid { grid-template-columns: 1fr; }
                    .product-modal-form .product-modal-actions { flex-direction: column-reverse; }
                    .product-modal-actions button { width: 100%; }
                }
            `}</style>

            {/* HEADER */}
            <header className="products-header">
                <div>
                    <div className="products-breadcrumb">Dashboard <span>/</span> Products</div>
                    <h1>Products</h1>
                    <p>Manage product details, pricing, and inventory.</p>
                </div>

                <div className="products-header-actions">
                    <button
                        onClick={handleImportDummyProducts}
                        disabled={importing}
                        className="products-import"
                    >
                        <Download size={18} />
                        {importing ? "Importing..." : "Import Demo Products"}
                    </button>
                    <button
                        onClick={openAddModal}
                        className="products-add"
                    >
                        <Plus size={18} />
                        Add Product
                    </button>
                </div>
            </header>

            {/* STATISTICS */}
            <section className="products-stats">

                <div className="products-stat">
                    <div className="products-stat-icon purple"><Package size={21} /></div>
                    <div className="products-stat-copy"><p>Total Products</p><h2>{pagination.total}</h2><span>Catalog products</span></div>
                </div>

                <div className="products-stat">
                    <div className="products-stat-icon blue"><Package size={21} /></div>
                    <div className="products-stat-copy"><p>Active Products</p><h2>{activeCount}</h2><span>Available in storefront</span></div>
                </div>

                <div className="products-stat">
                    <div className="products-stat-icon amber"><Package size={21} /></div>
                    <div className="products-stat-copy"><p>Low Stock</p><h2>{lowStockCount}</h2><span>Fewer than 10 items</span></div>
                </div>

            </section>

            <section className="products-container">
                <div className="products-container-header">
                    <div>
                        <h2>Product Management</h2>
                        <p>Manage your catalog, pricing, and inventory levels.</p>
                    </div>
                    <span className="products-count">{pagination.total} Products</span>
                </div>

                <div className="products-layout">
                    <main className="products-main">
                        <nav className="products-nav" aria-label="Product sections">
                            <a href="#product-inventory"><Package size={15} /> Product Inventory</a>
                            <a href="#product-filters"><Search size={15} /> Search &amp; Filters</a>
                        </nav>

                        <section className="products-section" id="product-inventory">
                            <div className="products-section-heading">
                                <span className="products-section-icon"><Package size={18} /></span>
                                <div>
                                    <h3>Product Inventory</h3>
                                    <p>Product details, availability, and pricing.</p>
                                </div>
                            </div>

                            <div className="products-filters" id="product-filters">
                                <div>
                                    <label htmlFor="product-search">Search inventory</label>
                                    <div className="products-search">
                                        <Search size={17} />
                                        <input
                                            id="product-search"
                                            type="text"
                                            placeholder="Search product name, SKU or brand..."
                                            value={search}
                                            onChange={(e) => {
                                                setSearch(e.target.value);
                                                setPage(1);
                                            }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="product-category">Filter category</label>
                                    <select
                                        id="product-category"
                                        value={categoryFilter}
                                        onChange={(e) => {
                                            setCategoryFilter(e.target.value);
                                            setPage(1);
                                        }}
                                    >
                                        <option value="">All Categories</option>
                                        {categories.map((category) => (
                                            <option key={category} value={category}>
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* PRODUCT TABLE */}
                            <div className="products-table-card">
                                <div className="products-table-heading">
                                    <div>
                                        <h4>Catalog Items</h4>
                                        <p>Products matching your current filters</p>
                                    </div>
                                    <span>{pagination.total} items</span>
                                </div>

                                <div className="overflow-x-auto">

                                    <table className="w-full min-w-[900px] text-left">

                                        <thead className="border-b border-slate-200 bg-slate-100/80">
                                            <tr>
                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Product
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    SKU
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Category
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Price
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Stock
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                                                    Priority
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                                                    Schedule
                                                </th>

                                                <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Status
                                                </th>

                                                <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-slate-100">

                                            {loading ? (
                                                <tr>
                                                    <td colSpan="7" className="px-5 py-14 text-center">
                                                        <Loader2
                                                            className="mx-auto animate-spin text-violet-600"
                                                            size={30}
                                                        />

                                                        <p className="mt-3 text-sm text-slate-500">
                                                            Loading products...
                                                        </p>
                                                    </td>
                                                </tr>
                                            ) : products.length === 0 ? (
                                                <tr>
                                                    <td colSpan="7" className="px-5 py-14 text-center">
                                                        <Package
                                                            size={40}
                                                            className="mx-auto text-slate-300"
                                                        />

                                                        <p className="mt-3 text-sm font-semibold text-slate-700">
                                                            No products found
                                                        </p>
                                                        <p className="mt-1 text-xs text-slate-500">Try changing your search or category filter.</p>
                                                    </td>
                                                </tr>
                                            ) : (
                                                products.map((product) => (
                                                    <tr
                                                        key={product._id}
                                                        className="h-[76px] transition-colors hover:bg-violet-50/50"
                                                    >

                                                        <td className="px-5 py-3">
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-slate-400">
                                                                    <Package size={19} />
                                                                    {product.images?.[0]?.url && (
                                                                        <img
                                                                            src={getImageUrl(product.images[0].url)}
                                                                            alt={product.name}
                                                                            onError={(event) => { event.currentTarget.style.display = "none"; }}
                                                                            className="absolute inset-0 h-full w-full object-cover"
                                                                        />
                                                                    )}
                                                                </div>

                                                                <div className="min-w-0">
                                                                    <p className="truncate text-sm font-semibold text-slate-800">
                                                                        {product.name}
                                                                    </p>

                                                                    <p className="mt-1 truncate text-xs text-slate-500">
                                                                        {product.brand || "No brand"}
                                                                    </p>
                                                                </div>

                                                            </div>
                                                        </td>

                                                        <td className="px-5 py-3 text-sm text-slate-600">
                                                            {product.sku}
                                                        </td>

                                                        <td className="px-5 py-3 text-sm text-slate-600">
                                                            {product.category}
                                                        </td>

                                                        <td className="px-5 py-3 text-sm font-semibold text-slate-800">
                                                            ₹{Number(product.price).toLocaleString("en-IN")}
                                                        </td>

                                                        <td className="px-5 py-3">
                                                            <span className={`inline-flex min-w-9 justify-center rounded-md px-2 py-1 text-xs font-semibold ${product.stock < 10
                                                                ? "bg-rose-50 text-rose-700"
                                                                : "bg-emerald-50 text-emerald-700"
                                                                }`}>
                                                                {product.stock}
                                                            </span>
                                                        </td>

                                                        <td className="px-5 py-3 text-sm font-semibold text-slate-600">
                                                            {product.displayPriority ?? 0}
                                                        </td>

                                                        <td className="px-5 py-3 text-xs text-slate-600">
                                                            {product.publishAt
                                                                ? new Date(product.publishAt).toLocaleDateString("en-IN")
                                                                : "Immediate"}
                                                        </td>

                                                        <td className="px-5 py-3">
                                                            <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold capitalize ${product.status === "active"
                                                                ? "bg-emerald-50 text-emerald-700"
                                                                : "bg-slate-100 text-slate-600"
                                                                }`}>
                                                                {product.status}
                                                            </span>
                                                        </td>

                                                        <td className="px-5 py-3">
                                                            <div className="flex items-center justify-center gap-2">

                                                                <button
                                                                    onClick={() => openEditModal(product)}
                                                                    className="rounded-md bg-indigo-50 p-2 text-indigo-700 transition hover:bg-indigo-100"
                                                                    title="Edit product"
                                                                >
                                                                    <Edit size={17} />
                                                                </button>

                                                                <button
                                                                    onClick={() => handleDelete(product._id)}
                                                                    disabled={deletingId === product._id}
                                                                    className="rounded-md bg-rose-50 p-2 text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                                                                    title="Delete product"
                                                                >
                                                                    {deletingId === product._id ? (
                                                                        <Loader2 size={17} className="animate-spin" />
                                                                    ) : (
                                                                        <Trash2 size={17} />
                                                                    )}
                                                                </button>

                                                            </div>
                                                        </td>

                                                    </tr>
                                                ))
                                            )}

                                        </tbody>

                                    </table>

                                </div>

                                {/* PAGINATION */}
                                <div className="products-pagination">

                                    <p className="text-xs font-medium text-slate-500">
                                        Total: {pagination.total} products
                                    </p>

                                    <div className="flex items-center gap-2">

                                        <button
                                            disabled={page <= 1}
                                            onClick={() => setPage((prev) => prev - 1)}
                                            className="rounded-md border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                                        >
                                            <ChevronLeft size={18} />
                                        </button>

                                        <span className="min-w-12 text-center text-xs font-medium text-slate-600">
                                            {page} / {Math.max(1, pagination.totalPages)}
                                        </span>

                                        <button
                                            disabled={page >= pagination.totalPages}
                                            onClick={() => setPage((prev) => prev + 1)}
                                            className="rounded-md border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                                        >
                                            <ChevronRight size={18} />
                                        </button>

                                    </div>

                                </div>

                            </div>
                        </section>
                    </main>

                    <aside className="products-aside">
                        <section className="products-aside-section">
                            <h3>Inventory Summary</h3>
                            <div className="products-summary-row"><span>Total products</span><strong>{pagination.total}</strong></div>
                            <div className="products-summary-row"><span>Active products</span><strong>{activeCount}</strong></div>
                            <div className="products-summary-row"><span>Low stock</span><strong>{lowStockCount}</strong></div>
                            <div className="products-summary-row"><span>Categories</span><strong>{categories.length}</strong></div>
                        </section>
                        <section className="products-aside-section">
                            <h3>Stock Guidance</h3>
                            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                                <Package size={15} /> Low stock threshold: 10
                            </div>
                            <p className="products-aside-note">
                                Products with fewer than 10 items are flagged as low stock. Review inventory regularly to avoid running out.
                            </p>
                        </section>
                    </aside>
                </div>
            </section>

            {/* ADD / EDIT MODAL */}
            {isModalOpen && (

                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">

                    <div className="product-modal-panel max-h-[90vh] w-full overflow-y-auto">

                        <div className="product-modal-header">

                            <div>
                                <h2 className="text-lg font-bold tracking-tight text-slate-950">
                                    {editingProduct ? "Edit Product" : "Add New Product"}
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Enter your product information
                                </p>
                            </div>

                            <button
                                onClick={closeModal}
                                className="product-modal-close"
                                aria-label="Close product form"
                            >
                                <X size={22} />
                            </button>

                        </div>

                        <form onSubmit={handleSubmit} className="product-modal-form">

                            {/* PRODUCT NAME */}
                            <div>
                                <label className="mb-2 block text-xs font-semibold text-slate-700">
                                    Product Name *
                                </label>

                                <input
                                    name="name"
                                    value={form.name}
                                    onChange={handleChange}
                                    required
                                    placeholder="Enter product name"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            {/* DESCRIPTION */}
                            <div>
                                <label className="mb-2 block text-xs font-semibold text-slate-700">
                                    Description *
                                </label>

                                <textarea
                                    name="description"
                                    value={form.description}
                                    onChange={handleChange}
                                    required
                                    rows="4"
                                    placeholder="Enter product description"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                />
                            </div>

                            {/* PRICE */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Selling Price (₹) *
                                    </label>

                                    <input
                                        type="number"
                                        name="price"
                                        value={form.price}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        required
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Original Price (₹)
                                    </label>

                                    <input
                                        type="number"
                                        name="compareAtPrice"
                                        value={form.compareAtPrice}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                            </div>

                            {/* CATEGORY AND BRAND */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Category *
                                    </label>

                                    <input
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        required
                                        placeholder="Example: Electronics"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Brand
                                    </label>

                                    <input
                                        name="brand"
                                        value={form.brand}
                                        onChange={handleChange}
                                        placeholder="Example: Nike"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                            </div>

                            {/* SKU AND STOCK */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <div>
                                    <label className="block text-sm font-medium mb-2">
                                        SKU *
                                    </label>

                                    <input
                                        name="sku"
                                        value={form.sku}
                                        onChange={handleChange}
                                        required
                                        placeholder="Example: NIK-SHOE-001"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium mb-2">
                                        Stock Quantity *
                                    </label>

                                    <input
                                        type="number"
                                        name="stock"
                                        value={form.stock}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        required
                                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                    />
                                </div>

                            </div>

                            {/* STATUS */}
                            <div>
                                <label className="mb-2 block text-xs font-semibold text-slate-700">
                                    Product Status
                                </label>

                                <select
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            {/* DISPLAY PRIORITY AND SCHEDULE */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Display Priority
                                    </label>

                                    <input
                                        type="number"
                                        name="displayPriority"
                                        value={form.displayPriority}
                                        onChange={handleChange}
                                        min="0"
                                        step="1"
                                        placeholder="Example: 10"
                                    />

                                    <p className="mt-1 text-xs text-slate-500">
                                        Higher number means higher display position.
                                    </p>
                                </div>

                                {/* SCHEDULE PRODUCT */}
                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Schedule Publication
                                    </label>

                                    <input
                                        type="datetime-local"
                                        name="publishAt"
                                        value={form.publishAt}
                                        onChange={handleChange}
                                    />

                                    <p className="mt-1 text-xs text-slate-500">
                                        Leave empty to publish immediately.
                                    </p>
                                </div>
                            </div>

                            {/* IMAGE UPLOAD */}
                            <div>

                                <label className="mb-2 block text-xs font-semibold text-slate-700">
                                    Product Images *
                                </label>

                                <label className="product-image-upload">

                                    <ImagePlus
                                        size={35}
                                        className="text-violet-600 mb-2"
                                    />

                                    <p className="product-image-title">
                                        Click to upload images
                                    </p>

                                    <p className="text-xs text-gray-500 mt-1">
                                        JPG, PNG, WEBP (maximum 5 MB each)
                                    </p>

                                    <p className="text-xs text-gray-500 mt-1">
                                        Maximum 5 images per product
                                    </p>

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        multiple
                                        onChange={handleImageChange}
                                        className="hidden"
                                    />

                                </label>

                                {editingProduct?.images?.length > 0 && (
                                    <label className="mb-3 mt-4 flex items-center gap-2 text-sm text-slate-600">
                                        <input
                                            type="checkbox"
                                            checked={replaceImages}
                                            onChange={(event) => {
                                                const shouldReplace = event.target.checked;

                                                if (
                                                    !shouldReplace &&
                                                    selectedImages.length + editingProduct.images.length > 5
                                                ) {
                                                    setSelectedImages([]);
                                                    setPreviewImages([]);
                                                    toast.error("Selected images were cleared because the product can have a maximum of 5 images.");
                                                }

                                                setReplaceImages(shouldReplace);
                                            }}
                                        />
                                        Replace existing images with the selected images
                                    </label>
                                )}

                                {/* EXISTING IMAGES */}
                                {editingProduct?.images?.length > 0 && (
                                    <div className="mt-4">
                                        <p className="text-sm font-medium mb-2">
                                            Existing Images
                                        </p>

                                        <div className="flex flex-wrap gap-3">
                                            {editingProduct.images.map((image, index) => (
                                                <img
                                                    key={index}
                                                    src={getImageUrl(image.url)}
                                                    alt="Existing product"
                                                    className="w-20 h-20 object-cover rounded-lg border"
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* NEW IMAGE PREVIEWS */}
                                {previewImages.length > 0 && (
                                    <div className="mt-4">
                                        <p className="text-sm font-medium mb-2">
                                            New Images
                                        </p>

                                        <div className="flex flex-wrap gap-3">
                                            {previewImages.map((image, index) => (
                                                <img
                                                    key={index}
                                                    src={image}
                                                    alt={`Preview ${index + 1}`}
                                                    className="w-20 h-20 object-cover rounded-lg border"
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                            </div>

                            {/* ACTIONS */}
                            <div className="product-modal-actions">

                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="product-modal-cancel"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="product-modal-submit inline-flex items-center justify-center gap-2"
                                >
                                    {saving && (
                                        <Loader2 size={18} className="animate-spin" />
                                    )}

                                    {saving
                                        ? "Saving..."
                                        : editingProduct
                                            ? "Update Product"
                                            : "Save Product"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
};

export default Products;