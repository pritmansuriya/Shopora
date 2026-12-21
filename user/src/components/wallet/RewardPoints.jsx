
import React from "react";
import { Gift, ShoppingBag, RotateCcw, Info } from "lucide-react";

const RewardPoints = () => {
  const benefits = [
    {
      icon: ShoppingBag,
      title: "Earn Reward Points",
      description:
        "Earn points when your order is delivered and payment is completed.",
    },
    {
      icon: Gift,
      title: "Redeem at Checkout",
      description:
        "Use your available reward points to get a discount on eligible orders.",
    },
    {
      icon: RotateCcw,
      title: "Return Policy",
      description:
        "Points earned from returned orders are reversed. Previously redeemed points are not restored.",
    },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-5">
        <Gift className="text-[#b58b43]" size={22} />
        <h2 className="text-lg font-bold">How Reward Points Work</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {benefits.map((item, index) => {
          const Icon = item.icon;

          return (
            <div key={index} className="bg-[#faf8f3] rounded-xl p-4">
              <div className="bg-[#e8d7b5] w-10 h-10 flex items-center justify-center rounded-lg mb-3">
                <Icon size={20} />
              </div>

              <h3 className="font-semibold mb-2">{item.title}</h3>

              <p className="text-sm text-gray-500 leading-6">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 items-start bg-blue-50 text-blue-800 rounded-lg p-3 mt-5">
        <Info size={18} className="mt-0.5 shrink-0" />

        <p className="text-xs leading-5">
          Reward earning and redemption limits are controlled by Shopora.
          The available redemption amount is calculated at checkout.
        </p>
      </div>
    </div>
  );
};

export default RewardPoints;
