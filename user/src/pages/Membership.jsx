
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

import {
    Crown,
    Gift,
    Truck,
    Headset,
    Star,
    TrendingUp,
    History,
    Loader2,
    RefreshCw,
    ShieldCheck,
    Award,
} from "lucide-react";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API = `${API_URL}/api`;

const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong";

const Membership = () => {
    const [membership, setMembership] = useState(null);
    const [tiers, setTiers] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    // FETCH MEMBERSHIP DATA
    const fetchMembershipData = async () => {
        try {
            setLoading(true);

            const [tiersResponse, membershipResponse, historyResponse] =
                await Promise.all([
                    axios.get(`${API}/membership/tiers`, {
                        withCredentials: true,
                    }),

                    axios.get(`${API}/membership/my`, {
                        withCredentials: true,
                    }),

                    axios.get(`${API}/membership/history`, {
                        withCredentials: true,
                    }),
                ]);

            const tiersData = tiersResponse.data;
            const membershipData = membershipResponse.data;
            const historyData = historyResponse.data;

            setTiers(
                tiersData.tiers ||
                tiersData.data?.tiers ||
                []
            );

            setMembership(
                membershipData.membership ||
                membershipData.data?.membership ||
                membershipData.data ||
                null
            );

            setHistory(
                historyData.history ||
                historyData.membershipHistory ||
                historyData.data?.history ||
                []
            );
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMembershipData();
    }, []);

    // SORT ACTIVE TIERS
    const activeTiers = useMemo(() => {
        return tiers
            .filter((tier) => tier.isActive)
            .sort(
                (a, b) =>
                    Number(a.minLifetimeSpend || 0) -
                    Number(b.minLifetimeSpend || 0)
            );
    }, [tiers]);

    // CURRENT MEMBERSHIP TIER
    const currentTier = useMemo(() => {
        if (!membership) return null;

        // Prefer the populated tier returned by the API.
        if (
            membership.tier &&
            typeof membership.tier === "object"
        ) {
            return membership.tier;
        }

        const tierId =
            membership.tier?._id ||
            membership.tier;

        if (tierId) {
            const matchedTier = tiers.find(
                (tier) => tier._id === tierId
            );

            if (matchedTier) return matchedTier;
        }

        const lifetimeSpend = Number(
            membership.lifetimeSpend || 0
        );

        return (
            [...activeTiers]
                .reverse()
                .find(
                    (tier) =>
                        Number(tier.minLifetimeSpend || 0) <=
                        lifetimeSpend
                ) || activeTiers[0] || null
        );
    }, [membership, tiers, activeTiers]);

    // NEXT MEMBERSHIP TIER
    const nextTier = useMemo(() => {
        if (!membership) return null;

        const lifetimeSpend = Number(
            membership.lifetimeSpend || 0
        );

        return (
            activeTiers.find(
                (tier) =>
                    Number(tier.minLifetimeSpend || 0) >
                    lifetimeSpend
            ) || null
        );
    }, [membership, activeTiers]);

    const lifetimeSpend = Number(
        membership?.lifetimeSpend || 0
    );

    const nextTierAmount = Number(
        nextTier?.minLifetimeSpend || 0
    );

    const currentTierAmount = Number(
        currentTier?.minLifetimeSpend || 0
    );

    const remainingAmount = nextTier
        ? Math.max(0, nextTierAmount - lifetimeSpend)
        : 0;

    const progressPercentage = nextTier
        ? Math.min(
            100,
            Math.max(
                0,
                ((lifetimeSpend - currentTierAmount) /
                    (nextTierAmount - currentTierAmount)) *
                100
            )
        )
        : 100;

    if (loading) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <Loader2
                    size={36}
                    className="animate-spin text-purple-600"
                />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 py-8 md:px-6 space-y-8">

            {/* PAGE HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div>
                    <div className="flex items-center gap-2 text-purple-600 mb-2">
                        <Crown size={22} />

                        <span className="text-sm font-semibold uppercase tracking-wider">
                            Shopora VIP
                        </span>
                    </div>

                    <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                        My Membership
                    </h1>

                    <p className="text-gray-500 dark:text-gray-400 mt-2">
                        Enjoy exclusive rewards and benefits with Shopora.
                    </p>
                </div>

                <button
                    onClick={fetchMembershipData}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200"
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>

            </div>

            {!membership ? (
                <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-8 text-center">

                    <Crown
                        size={48}
                        className="mx-auto text-purple-500 mb-4"
                    />

                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        Membership not available
                    </h2>

                    <p className="text-gray-500 dark:text-gray-400 mt-2">
                        Your membership information could not be found.
                        Please refresh or contact support.
                    </p>

                </div>
            ) : (
                <>
                    {/* CURRENT MEMBERSHIP CARD */}
                    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-700 via-purple-600 to-indigo-700 p-6 md:p-9 text-white shadow-lg">

                        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10" />

                        <div className="absolute -right-5 -bottom-24 w-64 h-64 rounded-full bg-white/10" />

                        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">

                            <div>
                                <div className="flex items-center gap-2 text-purple-100 mb-4">
                                    <Crown size={22} />

                                    <span className="text-sm font-semibold uppercase tracking-wider">
                                        Current Membership
                                    </span>
                                </div>

                                <h2 className="text-4xl md:text-5xl font-bold">
                                    {currentTier?.name || "Membership"}
                                </h2>

                                <p className="text-purple-100 mt-3 max-w-md">
                                    {currentTier?.description ||
                                        "Enjoy your Shopora membership benefits."}
                                </p>

                                <div className="inline-flex items-center gap-2 mt-6 px-4 py-2 bg-white/15 rounded-full">
                                    <ShieldCheck size={18} />

                                    <span className="text-sm font-medium">
                                        Active Membership
                                    </span>
                                </div>
                            </div>

                            <div className="md:justify-self-end w-full md:max-w-xs bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl p-6">

                                <p className="text-purple-100 text-sm">
                                    Your reward multiplier
                                </p>

                                <div className="flex items-center gap-3 mt-2">
                                    <Star size={30} className="text-yellow-300" />

                                    <span className="text-5xl font-bold">
                                        {currentTier?.rewardMultiplier ?? 1}x
                                    </span>
                                </div>

                                <div className="border-t border-white/20 mt-5 pt-5">
                                    <p className="text-purple-100 text-sm">
                                        Lifetime spending
                                    </p>

                                    <p className="text-2xl font-bold mt-1">
                                        {formatCurrency(lifetimeSpend)}
                                    </p>
                                </div>

                            </div>

                        </div>
                    </div>

                    {/* MEMBERSHIP STATISTICS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

                        <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">

                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-xl">
                                    <TrendingUp size={23} />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Lifetime Spending
                                    </p>

                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                        {formatCurrency(lifetimeSpend)}
                                    </h3>
                                </div>
                            </div>

                        </div>

                        <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">

                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 rounded-xl">
                                    <Award size={23} />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Reward Multiplier
                                    </p>

                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                        {currentTier?.rewardMultiplier ?? 1}x
                                    </h3>
                                </div>
                            </div>

                        </div>

                        <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">

                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-xl">
                                    <Gift size={23} />
                                </div>

                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Membership Discount
                                    </p>

                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                        {currentTier?.discountPercentage || 0}%
                                    </h3>
                                </div>
                            </div>

                        </div>

                    </div>

                    {/* NEXT TIER PROGRESS */}
                    <section className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-6">

                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5">

                            <div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                    Membership Progress
                                </h2>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {nextTier
                                        ? `You are on your way to ${nextTier.name} membership.`
                                        : "Congratulations! You have reached the highest active tier."}
                                </p>
                            </div>

                            {nextTier && (
                                <div className="text-left sm:text-right">
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Amount remaining
                                    </p>

                                    <p className="text-xl font-bold text-purple-600">
                                        {formatCurrency(remainingAmount)}
                                    </p>
                                </div>
                            )}

                        </div>

                        <div className="flex justify-between text-sm mb-2">
                            <span className="font-semibold text-gray-700 dark:text-gray-300">
                                {currentTier?.name || "Current Tier"}
                            </span>

                            <span className="font-semibold text-purple-600">
                                {nextTier?.name || "Highest Tier"}
                            </span>
                        </div>

                        <div className="h-3 bg-gray-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-purple-600 to-indigo-500 rounded-full transition-all duration-500"
                                style={{
                                    width: `${progressPercentage}%`,
                                }}
                            />
                        </div>

                        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-2">
                            <span>
                                {formatCurrency(lifetimeSpend)}
                            </span>

                            <span>
                                {nextTier
                                    ? formatCurrency(nextTierAmount)
                                    : "Completed"}
                            </span>
                        </div>

                    </section>

                    {/* MEMBERSHIP BENEFITS */}
                    <section>
                        <div className="mb-5">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                Your Membership Benefits
                            </h2>

                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Benefits available with your current tier.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                            <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">
                                <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-xl w-fit">
                                    <Gift size={23} />
                                </div>

                                <h3 className="font-semibold text-gray-900 dark:text-white mt-4">
                                    Exclusive Discount
                                </h3>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {currentTier?.discountPercentage || 0}% membership discount.
                                </p>
                            </div>

                            <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">
                                <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-xl w-fit">
                                    <Truck size={23} />
                                </div>

                                <h3 className="font-semibold text-gray-900 dark:text-white mt-4">
                                    Free Shipping
                                </h3>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {currentTier?.freeShipping
                                        ? "Free shipping benefit is included."
                                        : "Not included in your current tier."}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">
                                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-xl w-fit">
                                    <Headset size={23} />
                                </div>

                                <h3 className="font-semibold text-gray-900 dark:text-white mt-4">
                                    Priority Support
                                </h3>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {currentTier?.prioritySupport
                                        ? "Priority customer support is included."
                                        : "Not included in your current tier."}
                                </p>
                            </div>

                            <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-5">
                                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 rounded-xl w-fit">
                                    <Star size={23} />
                                </div>

                                <h3 className="font-semibold text-gray-900 dark:text-white mt-4">
                                    Extra Reward Points
                                </h3>

                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Earn points at {currentTier?.rewardMultiplier ?? 1}x multiplier.
                                </p>
                            </div>

                        </div>
                    </section>

                    {/* ALL MEMBERSHIP TIERS */}
                    <section>
                        <div className="mb-5">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                Explore Membership Tiers
                            </h2>

                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Discover the benefits of each Shopora membership level.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

                            {activeTiers.map((tier) => {
                                const isCurrent =
                                    currentTier?._id === tier._id;

                                return (
                                    <div
                                        key={tier._id}
                                        className={`bg-white dark:bg-neutral-900 border rounded-2xl p-5 ${isCurrent
                                                ? "border-purple-500 ring-2 ring-purple-100 dark:ring-purple-900/40"
                                                : "border-gray-200 dark:border-neutral-800"
                                            }`}
                                    >

                                        <div className="flex items-center justify-between">
                                            <Crown
                                                size={26}
                                                className="text-purple-600"
                                            />

                                            {isCurrent && (
                                                <span className="text-xs font-semibold bg-purple-100 text-purple-700 px-3 py-1 rounded-full">
                                                    Current
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white mt-4">
                                            {tier.name}
                                        </h3>

                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 min-h-10">
                                            {tier.description || "Shopora membership benefits"}
                                        </p>

                                        <p className="text-2xl font-bold text-purple-600 mt-4">
                                            {tier.rewardMultiplier}x
                                        </p>

                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Reward multiplier
                                        </p>

                                        <div className="border-t border-gray-200 dark:border-neutral-800 mt-4 pt-4 space-y-2 text-sm">

                                            <p className="flex justify-between gap-2">
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    Required spend
                                                </span>

                                                <strong className="text-gray-900 dark:text-white">
                                                    {formatCurrency(tier.minLifetimeSpend)}
                                                </strong>
                                            </p>

                                            <p className="flex justify-between gap-2">
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    Discount
                                                </span>

                                                <strong className="text-gray-900 dark:text-white">
                                                    {tier.discountPercentage || 0}%
                                                </strong>
                                            </p>

                                            <p className="flex justify-between gap-2">
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    Free shipping
                                                </span>

                                                <strong className="text-gray-900 dark:text-white">
                                                    {tier.freeShipping ? "Yes" : "No"}
                                                </strong>
                                            </p>

                                            <p className="flex justify-between gap-2">
                                                <span className="text-gray-500 dark:text-gray-400">
                                                    Priority support
                                                </span>

                                                <strong className="text-gray-900 dark:text-white">
                                                    {tier.prioritySupport ? "Yes" : "No"}
                                                </strong>
                                            </p>

                                        </div>

                                    </div>
                                );
                            })}

                        </div>
                    </section>

                    {/* MEMBERSHIP HISTORY */}
                    <section className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-2xl p-6">

                        <div className="flex items-center gap-3 mb-5">
                            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-xl">
                                <History size={22} />
                            </div>

                            <div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                    Membership History
                                </h2>

                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Track your membership tier changes.
                                </p>
                            </div>
                        </div>

                        {history.length === 0 ? (
                            <div className="text-center py-8">
                                <History
                                    size={35}
                                    className="mx-auto text-gray-400 mb-3"
                                />

                                <p className="text-gray-500 dark:text-gray-400">
                                    No membership history available yet.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">

                                {history.map((item, index) => (
                                    <div
                                        key={item._id || index}
                                        className="flex gap-4 border-b border-gray-100 dark:border-neutral-800 last:border-0 pb-4 last:pb-0"
                                    >

                                        <div className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-full h-fit">
                                            <Crown size={18} />
                                        </div>

                                        <div className="flex-1">
                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                {item.fromTier?.name || "New"}{" "}
                                                <span className="text-purple-600">
                                                    →
                                                </span>{" "}
                                                {item.toTier?.name || "Membership"}
                                            </p>

                                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                {item.reason || "Membership updated"}
                                            </p>

                                            <p className="text-xs text-gray-400 mt-2">
                                                {formatDate(
                                                    item.changedAt || item.createdAt
                                                )}
                                            </p>
                                        </div>

                                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            {formatCurrency(item.lifetimeSpend)}
                                        </span>

                                    </div>
                                ))}

                            </div>
                        )}

                    </section>
                </>
            )}

        </div>
    );
};

export default Membership;
