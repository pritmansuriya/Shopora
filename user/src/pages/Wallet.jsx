
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, RefreshCw, Wallet as WalletIcon } from "lucide-react";
import toast from "react-hot-toast";

import api from "../services/api";
import WalletBalance from "../components/wallet/WalletBalance";
import RewardPoints from "../components/wallet/RewardPoints";
import WalletHistory from "../components/wallet/WalletHistory.jsx";

const Wallet = () => {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchWallet = async () => {
    try {
      setLoading(true);

      const [walletResponse, transactionResponse] = await Promise.all([
        api.get("/wallet"),
        api.get("/wallet/transactions?page=1&limit=5"),
      ]);

      setWallet(walletResponse.data.wallet);

      setTransactions(
        transactionResponse.data.transactions || []
      );
    } catch (error) {
      console.error("Wallet fetch error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load wallet."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <RefreshCw className="animate-spin text-[#b58b43]" size={32} />
      </div>
    );
  }

  return (
    <div className="bg-[#faf9f6] min-h-screen py-10 px-4">
      <div className="max-w-6xl mx-auto">

        <Link
          to="/profile"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-black mb-6"
        >
          <ArrowLeft size={17} />
          Back to Profile
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <WalletIcon size={27} />
              <h1 className="text-3xl font-bold">My Wallet</h1>
            </div>

            <p className="text-gray-500 text-sm mt-2">
              Manage your Shopora wallet and reward points.
            </p>
          </div>

          <button
            onClick={fetchWallet}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-white"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {wallet ? (
          <>
            <WalletBalance wallet={wallet} />

            <div className="mt-8">
              <RewardPoints />
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  Recent Transactions
                </h2>

                <Link
                  to="/wallet/transactions"
                  className="flex items-center gap-1 text-sm font-semibold text-[#94713a] hover:underline"
                >
                  View All
                  <ArrowRight size={16} />
                </Link>
              </div>

              <WalletHistory transactions={transactions} />
            </div>
          </>
        ) : (
          <p className="text-center py-10 text-gray-500">
            Wallet information is unavailable.
          </p>
        )}
      </div>
    </div>
  );
};

export default Wallet;
