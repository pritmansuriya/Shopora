
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

import api from "../services/api";
import WalletHistory from "../components/wallet/WalletHistory.jsx";

const WalletTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });

  const [loading, setLoading] = useState(true);

  const fetchTransactions = async (page = 1) => {
    try {
      setLoading(true);

      const response = await api.get(
        `/wallet/transactions?page=${page}&limit=10`
      );

      setTransactions(response.data.transactions || []);

      setPagination(
        response.data.pagination || {
          page,
          totalPages: 1,
          total: 0,
        }
      );
    } catch (error) {
      console.error("Transaction history error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to load transaction history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(1);
  }, []);

  return (
    <div className="bg-[#faf9f6] min-h-screen py-10 px-4">
      <div className="max-w-5xl mx-auto">

        <Link
          to="/wallet"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-6"
        >
          <ArrowLeft size={17} />
          Back to Wallet
        </Link>

        <div className="flex justify-between items-center gap-3 mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Transaction History
            </h1>

            <p className="text-sm text-gray-500 mt-2">
              View all your wallet and reward point transactions.
            </p>
          </div>

          <button
            onClick={() => fetchTransactions(pagination.page)}
            className="p-3 border rounded-lg hover:bg-white"
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <RefreshCw
              className="animate-spin text-[#b58b43]"
              size={30}
            />
          </div>
        ) : (
          <>
            <WalletHistory transactions={transactions} />

            <div className="flex justify-between items-center mt-6">
              <p className="text-sm text-gray-500">
                Total transactions: {pagination.total}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    fetchTransactions(pagination.page - 1)
                  }
                  className="px-4 py-2 border rounded-lg disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="px-3 py-2 text-sm">
                  {pagination.page} / {pagination.totalPages}
                </span>

                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    fetchTransactions(pagination.page + 1)
                  }
                  className="px-4 py-2 border rounded-lg disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default WalletTransactions;
