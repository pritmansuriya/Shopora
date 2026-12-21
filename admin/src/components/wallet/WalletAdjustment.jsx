import { useState } from "react";
import api from "../../services/api";

const WalletAdjustment = ({ userId, onSuccess }) => {
    const [type, setType] = useState("balance");
    const [action, setAction] = useState("credit");
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");

        if (!userId) {
            setError("Please select a customer first.");
            return;
        }

        const value = Number(amount);

        if(!Number.isFinite(value) || value <= 0) {
            setError("Enter a valid amount.");
            return;
        }

        if (type === "points" && !Number.isSafeInteger(value)) {
            setError("Reward points must be a whole number.");
            return;
        }

        if(!reason.trim()) {
            setError("Please enter a reason.");
            return;
        }

        try {
            setLoading(true);

            const endpoint =
                type === "balance"
                    ? `/admin/wallet/${userId}/balance`
                    : `/admin/wallet/${userId}/points`;

            const payload = 
                type === "balance"
                    ? { amount: value, action, reason: reason.trim() }
                    : { points: value, action, reason: reason.trim() };

            const { data } = await api.patch(endpoint, payload);
            
            setMessage(data.message || "Adjustment completed successfully.");
            setAmount("");
            setReason("");

            if (onSuccess) {
                await onSuccess();
            }
        }
        catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update customer wallet.",
            );
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="wallet-panel wallet-adjustment-card">
            <div className="wallet-panel-header">
                <h2>Adjust Customer Wallet</h2>
            </div>

            {message && (
                <div className="wallet-success">
                    {message}
                </div>
            )}

            {error && (
                <div className="wallet-error">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="wallet-adjustment-form">
                <div>
                    <label>
                        Adjustment Type
                    </label>
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                    >
                        <option value="balance">Wallet Balance</option>
                        <option value="points">Reward Points</option>
                    </select>
                </div>

                <div>
                    <label>
                        Action
                    </label>
                    <select
                        value={action}
                        onChange={(e) => setAction(e.target.value)}
                    >
                        <option value="credit">Credit / Add</option>
                        <option value="debit">Debit / Deduct</option>
                    </select>
                </div>

                <div>
                    <label>
                        {type === "balance" ? "Amount " : "Points"}
                    </label>
                    <input
                        type="number"
                        min="0.01"
                        step={type === "balance" ? "0.01" : "1"}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder={type === "balance" ? "Enter amount" : "Enter points"}
                        required
                    />
                </div>

                <div>
                    <label>
                        Reason
                    </label>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        rows="3"
                        placeholder="Enter reason for adjustment..."
                        required
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading || !userId}
                    className="wallet-submit-button"
                >
                    {loading ? "Processing..." : "Submit Adjustment"}
                </button>
            </form>
        </div>
    );
};

export default WalletAdjustment;