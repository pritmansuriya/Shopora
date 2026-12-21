
import React from "react";
import { Wallet, Gift, ArrowUpRight } from "lucide-react";

const WalletBalance = ({ wallet }) => {
  const balance = Number(wallet?.balance || 0);
  const points = Number(wallet?.pointsBalance || 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className="bg-[#171717] text-white rounded-2xl p-6 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-300">Wallet Balance</p>
            <h2 className="text-3xl font-bold mt-3">
              ₹{balance.toFixed(2)}
            </h2>
          </div>

          <div className="bg-white/10 p-3 rounded-xl">
            <Wallet size={27} />
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-6">
          Your available Shopora wallet money
        </p>
      </div>

      <div className="bg-[#d9b66f] text-[#171717] rounded-2xl p-6 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm opacity-75">Reward Points</p>
            <h2 className="text-3xl font-bold mt-3">
              {points.toLocaleString("en-IN")}
            </h2>
          </div>

          <div className="bg-black/10 p-3 rounded-xl">
            <Gift size={27} />
          </div>
        </div>

        <p className="text-xs opacity-75 mt-6">
          Redeem your points during checkout
        </p>
      </div>

      <div className="md:col-span-2 bg-white border border-gray-200 rounded-xl p-5">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-500">Lifetime Points Earned</p>
            <h3 className="text-xl font-bold mt-1">
              {Number(wallet?.totalEarnedPoints || 0).toLocaleString("en-IN")}
            </h3>
          </div>

          <ArrowUpRight className="text-green-600" />
        </div>

        <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t">
          <div>
            <p className="text-xs text-gray-500">Redeemed Points</p>
            <p className="font-semibold mt-1">
              {Number(wallet?.totalRedeemedPoints || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Reversed Points</p>
            <p className="font-semibold mt-1">
              {Number(wallet?.totalReversedPoints || 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletBalance;
