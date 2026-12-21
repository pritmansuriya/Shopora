
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import api from "../services/api";
import WalletAdjustment from "../components/wallet/WalletAdjustment";
import RewardSettings from "../components/wallet/RewardSettings";
import "./walletManagement.css";

const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    });
};

const WalletManagement = () => {
    const [wallets, setWallets] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerDetails, setCustomerDetails] = useState(null);
    const [transactions, setTransactions] = useState([]);

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 1,
    });

    const [activeTab, setActiveTab] = useState("wallets");
    const [loading, setLoading] = useState(true);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchWallets = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const { data } = await api.get("/admin/wallet", {
                params: {
                    page,
                    limit: 10,
                    search: search.trim(),
                },
            });

            setWallets(data.wallets || []);
            setPagination(
                data.pagination || {
                    page: 1,
                    limit: 10,
                    total: 0,
                    totalPages: 1,
                },
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load customer wallets.",
            );
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    const fetchCustomerDetails = useCallback(async (userId) => {
        if (!userId) return;

        try {
            setDetailsLoading(true);
            setError("");

            const { data } = await api.get(`/admin/wallet/${userId}`);

            setCustomerDetails(data);
            setTransactions(data.transactions || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load customer wallet details.",
            );
        } finally {
            setDetailsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchWallets();
    }, [fetchWallets]);

    useEffect(() => {
        if (selectedCustomer?._id) {
            fetchCustomerDetails(selectedCustomer._id);
        } else {
            setCustomerDetails(null);
            setTransactions([]);
        }
    }, [selectedCustomer, fetchCustomerDetails]);

    const handleSearch = (e) => {
        setSearch(e.target.value);
        setPage(1);
    };

    const selectCustomer = (customer) => {
        setSelectedCustomer(customer);
        setActiveTab("wallets");
    };

    const refreshSelectedCustomer = async () => {
        await Promise.all([
            fetchWallets(),
            selectedCustomer?._id
                ? fetchCustomerDetails(selectedCustomer._id)
                : Promise.resolve(),
        ]);
    };

    const getTransactionLabel = (transaction) => {
        return String(transaction.transactionType || "Transaction")
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, (letter) => letter.toUpperCase());
    };

    return (
        <div className="wallet-page">
            <header className="wallet-header">
                <div>
                    <div className="wallet-breadcrumb">Dashboard <span>/</span> Wallets</div>
                    <h1>
                        Wallet Management
                    </h1>
                    <p>
                        Manage customer wallet balances, reward points, and reward settings.
                    </p>
                </div>
            </header>

            <div className="wallet-tabs">
                <button
                    onClick={() => setActiveTab("wallets")}
                    className={`wallet-tab ${activeTab === "wallets" ? "active" : ""}`}
                >
                    Customer Wallets
                </button>

                <button
                    onClick={() => setActiveTab("settings")}
                    className={`wallet-tab ${activeTab === "settings" ? "active" : ""}`}
                >
                    Reward Settings
                </button>
            </div>

            {activeTab === "settings" ? (
                <RewardSettings />
            ) : (
                <>
                    <div className="wallet-panel">
                        <div className="wallet-panel-header">
                            <div>
                                <h2>Customer Wallets</h2>
                                <p>Search and manage customer balances and reward points.</p>
                            </div>
                            <span className="wallet-result-count">{pagination.total} customers</span>
                        </div>

                        <div className="wallet-toolbar">
                            <div className="wallet-search">
                                <Search size={17} aria-hidden="true" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={handleSearch}
                                    placeholder="Search customer name or email..."
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="wallet-error">
                                {error}
                            </div>
                        )}

                        {loading ? (
                            <p className="wallet-empty">
                                Loading customer wallets...
                            </p>
                        ) : wallets.length === 0 ? (
                            <p className="wallet-empty">
                                No customer wallets found.
                            </p>
                        ) : (
                            <div className="wallet-table-wrap">
                                <table className="wallet-table">
                                    <thead>
                                        <tr>
                                            <th>Customer</th>
                                            <th>Email</th>
                                            <th>Wallet Balance</th>
                                            <th>Reward Points</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {wallets.map((customer) => (
                                            <tr key={customer._id}>
                                                <td className="wallet-customer-name">
                                                    {customer.name || "Customer"}
                                                </td>

                                                <td>
                                                    {customer.email || "-"}
                                                </td>

                                                <td className="wallet-value">
                                                    {formatCurrency(customer.wallet?.balance)}
                                                </td>

                                                <td className="wallet-points">
                                                    {customer.wallet?.pointsBalance || 0}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`wallet-status ${customer.wallet?.isActive === false ? "inactive" : "active"}`}
                                                    >
                                                        {customer.wallet?.isActive === false
                                                            ? "Inactive"
                                                            : "Active"}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        onClick={() => selectCustomer(customer)}
                                                        className="wallet-manage-button"
                                                    >
                                                        Manage
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="wallet-pagination">
                            <p>
                                Total customers: {pagination.total}
                            </p>

                            <div>
                                <button
                                    disabled={page <= 1 || loading}
                                    onClick={() => setPage((prev) => prev - 1)}
                                >
                                    Previous
                                </button>

                                <span>
                                    Page {pagination.page} of {pagination.totalPages || 1}
                                </span>

                                <button
                                    disabled={
                                        page >= pagination.totalPages || loading
                                    }
                                    onClick={() => setPage((prev) => prev + 1)}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>

                    {selectedCustomer && (
                        <div className="wallet-customer-section">
                            <div className="wallet-customer-header">
                                <div>
                                    <h2>
                                        {selectedCustomer.name || "Customer"}'s Wallet
                                    </h2>
                                    <p>
                                        {selectedCustomer.email}
                                    </p>
                                </div>

                                <button
                                    onClick={() => setSelectedCustomer(null)}
                                    className="wallet-close-button"
                                >
                                    Close Customer
                                </button>
                            </div>

                            {detailsLoading ? (
                                <p className="wallet-empty">Loading wallet details...</p>
                            ) : customerDetails ? (
                                <>
                                    <div className="wallet-stat-grid">
                                        <div className="wallet-stat-card">
                                            <p>Wallet Balance</p>
                                            <h3>
                                                {formatCurrency(customerDetails.wallet?.balance)}
                                            </h3>
                                        </div>

                                        <div className="wallet-stat-card points">
                                            <p>Available Points</p>
                                            <h3>
                                                {customerDetails.wallet?.pointsBalance || 0}
                                            </h3>
                                        </div>

                                        <div className="wallet-stat-card earned">
                                            <p>Total Earned</p>
                                            <h3>
                                                {customerDetails.wallet?.totalEarnedPoints || 0}
                                            </h3>
                                        </div>

                                        <div className="wallet-stat-card redeemed">
                                            <p>Total Redeemed</p>
                                            <h3>
                                                {customerDetails.wallet?.totalRedeemedPoints || 0}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="wallet-details-grid">
                                        <WalletAdjustment
                                            userId={selectedCustomer._id}
                                            onSuccess={refreshSelectedCustomer}
                                        />

                                        <div className="wallet-panel wallet-customer-info">
                                            <div className="wallet-panel-header">
                                                <h2>Customer Information</h2>
                                            </div>

                                            <div className="wallet-info-content">
                                                <p>
                                                    <strong>Name:</strong>{" "}
                                                    {customerDetails.customer?.name || "-"}
                                                </p>
                                                <p>
                                                    <strong>Email:</strong>{" "}
                                                    {customerDetails.customer?.email || "-"}
                                                </p>
                                                <p>
                                                    <strong>Phone:</strong>{" "}
                                                    {customerDetails.customer?.phone || "-"}
                                                </p>
                                                <p>
                                                    <strong>Wallet Status:</strong>{" "}
                                                    {customerDetails.wallet?.isActive
                                                        ? "Active"
                                                        : "Inactive"}
                                                </p>
                                                <p>
                                                    <strong>Points Debt:</strong>{" "}
                                                    {customerDetails.wallet?.pointsDebt || 0}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="wallet-panel wallet-transactions">
                                        <div className="wallet-panel-header">
                                            <h2>Recent Wallet Transactions</h2>
                                        </div>

                                        {transactions.length === 0 ? (
                                            <p className="wallet-empty">
                                                No transactions found.
                                            </p>
                                        ) : (
                                            <div className="wallet-table-wrap">
                                                <table className="wallet-table">
                                                    <thead>
                                                        <tr>
                                                            <th>Transaction</th>
                                                            <th>Description</th>
                                                            <th>Amount</th>
                                                            <th>Points</th>
                                                            <th>Date</th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {transactions.map((transaction) => (
                                                            <tr key={transaction._id}>
                                                                <td className="wallet-customer-name">
                                                                    {getTransactionLabel(transaction)}
                                                                </td>

                                                                <td>
                                                                    {transaction.description || "-"}
                                                                </td>

                                                                <td
                                                                    className={`wallet-transaction-amount ${transaction.direction === "CREDIT" ? "credit" : "debit"}`}
                                                                >
                                                                    {transaction.amount
                                                                        ? `${transaction.direction === "CREDIT" ? "+" : "-"}${formatCurrency(transaction.amount)}`
                                                                        : "-"}
                                                                </td>

                                                                <td>
                                                                    {transaction.points
                                                                        ? `${transaction.direction === "CREDIT" ? "+" : "-"}${transaction.points}`
                                                                        : "-"}
                                                                </td>

                                                                <td>
                                                                    {formatDate(transaction.createdAt)}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : null}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default WalletManagement;
