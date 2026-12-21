
import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Gift,
  RotateCcw,
  Wallet,
} from "lucide-react";

const transactionLabels = {
  WALLET_CREDIT: "Wallet Credit",
  WALLET_DEBIT: "Wallet Debit",
  WALLET_REFUND: "Wallet Refund",
  ADMIN_CREDIT: "Admin Credit",
  ADMIN_DEBIT: "Admin Debit",
  POINTS_EARNED: "Points Earned",
  POINTS_REDEEMED: "Points Redeemed",
  POINTS_REVERSED: "Points Reversed",
  POINTS_REFUNDED: "Points Refunded",
};

const WalletHistory = ({ transactions = [] }) => {
  const getIcon = (type) => {
    if (type?.startsWith("POINTS")) return Gift;
    if (type === "WALLET_REFUND") return RotateCcw;
    if (type?.includes("CREDIT")) return ArrowDownLeft;
    return ArrowUpRight;
  };

  if (!transactions.length) {
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
        <Wallet className="mx-auto text-gray-400 mb-3" size={35} />
        <h3 className="font-semibold">No transactions yet</h3>
        <p className="text-sm text-gray-500 mt-2">
          Your wallet activity will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="divide-y">
        {transactions.map((transaction) => {
          const Icon = getIcon(transaction.transactionType);
          const isCredit = transaction.direction === "CREDIT";
          const isPoints = transaction.transactionType?.startsWith("POINTS");

          return (
            <div
              key={transaction._id}
              className="p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-[#f5f1e8] p-3 rounded-full shrink-0">
                  <Icon size={19} className="text-[#94713a]" />
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-sm">
                    {transactionLabels[transaction.transactionType] ||
                      transaction.transactionType}
                  </h3>

                  <p className="text-xs text-gray-500 mt-1 truncate">
                    {transaction.description}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {transaction.createdAt
                      ? new Date(transaction.createdAt).toLocaleString("en-IN")
                      : ""}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <p
                  className={`font-bold ${
                    isCredit ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {isCredit ? "+" : "-"}
                  {isPoints
                    ? `${Number(transaction.points || 0)} pts`
                    : `₹${Number(transaction.amount || 0).toFixed(2)}`}
                </p>

                <p className="text-xs text-gray-400 mt-1">
                  {isPoints
                    ? `${transaction.pointsBalanceAfter || 0} pts balance`
                    : `₹${Number(transaction.balanceAfter || 0).toFixed(2)} balance`}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WalletHistory;
