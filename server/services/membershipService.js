
import Order from "../models/Order.js";
import MembershipTier from "../models/MembershipTier.js";
import UserMembership from "../models/UserMembership.js";
import MembershipHistory from "../models/MembershipHistroy.js";

// ==========================================
// DEFAULT MEMBERSHIP TIERS
// ==========================================

export const ensureDefaultMembershipTiers = async (session) => {
  const count = await MembershipTier.countDocuments().session(
    session || null
  );

  if (count > 0) return;

  const defaultTiers = [
    {
      name: "Bronze",
      slug: "bronze",
      description: "Welcome to Shopora membership.",
      minLifetimeSpend: 0,
      rewardMultiplier: 1,
      discountPercentage: 0,
      freeShipping: false,
      prioritySupport: false,
      sortOrder: 1,
      isActive: true,   
    },
    {
      name: "Silver",
      slug: "silver",
      description: "Enjoy enhanced reward points.",
      minLifetimeSpend: 10000,
      rewardMultiplier: 1.25,
      discountPercentage: 2,
      freeShipping: false,
      prioritySupport: false,
      sortOrder: 2,
      isActive: true,
    },
    {
      name: "Gold",
      slug: "gold",
      description: "Enjoy additional shopping benefits.",
      minLifetimeSpend: 25000,
      rewardMultiplier: 1.5,
      discountPercentage: 5,
      freeShipping: true,
      prioritySupport: true,
      sortOrder: 3,
      isActive: true,
    },
    {
      name: "Platinum",
      slug: "platinum",
      description: "Enjoy premium Shopora benefits.",
      minLifetimeSpend: 50000,
      rewardMultiplier: 2,
      discountPercentage: 10,
      freeShipping: true,
      prioritySupport: true,
      sortOrder: 4,
      isActive: true,
    },
  ];

  if (session) {
    await MembershipTier.insertMany(defaultTiers, { session });
  } else {
    await MembershipTier.insertMany(defaultTiers);
  }
};

// ==========================================
// CALCULATE CUSTOMER LIFETIME SPENDING
// ==========================================

export const calculateLifetimeSpend = async (userId, session) => {
  const pipeline = [
    {
      $match: {
        user: userId,
        orderStatus: "Delivered",
        paymentStatus: "Paid",
      },
    },
    {
      $addFields: {
        refundedAmount: {
          $reduce: {
            input: { $ifNull: ["$returns", []] },
            initialValue: 0,
            in: {
              $add: [
                "$$value",
                {
                  $cond: [
                    { $eq: ["$$this.refundStatus", "Refunded"] },
                    { $ifNull: ["$$this.refundAmount", 0] },
                    0,
                  ],
                },
              ],
            },
          },
        },
      },
    },
    {
      $group: {
        _id: null,
        lifetimeSpend: {
          $sum: {
            $max: [
              0,
              {
                $subtract: [
                  {
                    $subtract: [
                      {
                        $subtract: [
                          { $ifNull: ["$subtotal", 0] },
                          { $ifNull: ["$discount", 0] },
                        ],
                      },
                      { $ifNull: ["$walletDiscount", 0] },
                    ],
                  },
                  "$refundedAmount",
                ],
              },
            ],
          },
        },
      },
    },
  ];

  let aggregate = Order.aggregate(pipeline);

  if (session) {
    aggregate = aggregate.session(session);
  }

  const result = await aggregate;

  return Number(result[0]?.lifetimeSpend || 0);
};

// ==========================================
// FIND ELIGIBLE MEMBERSHIP TIER
// ==========================================

export const getEligibleMembershipTier = async (
  lifetimeSpend,
  session
) => {
  let query = MembershipTier.findOne({
    isActive: true,
    minLifetimeSpend: { $lte: lifetimeSpend },
  }).sort({
    minLifetimeSpend: -1,
    sortOrder: -1,
  });

  if (session) query = query.session(session);

  const tier = await query;

  if (!tier) {
    throw new Error(
      "No active membership tier is available for this customer."
    );
  }

  return tier;
};

// ==========================================
// RECALCULATE CUSTOMER MEMBERSHIP
// ==========================================

export const recalculateUserMembership = async ({
  userId,
  session,
  reason = "Membership recalculated",
}) => {
  if (!userId) {
    throw new Error("Customer ID is required.");
  }

  await ensureDefaultMembershipTiers(session);

  const lifetimeSpend = await calculateLifetimeSpend(
    userId,
    session
  );

  const eligibleTier = await getEligibleMembershipTier(
    lifetimeSpend,
    session
  );

  let membershipQuery = UserMembership.findOne({
    user: userId,
  });

  if (session) {
    membershipQuery = membershipQuery.session(session);
  }

  let membership = await membershipQuery;

  if (!membership) {
    membership = new UserMembership({
      user: userId,
      tier: eligibleTier._id,
      lifetimeSpend,
      lastEvaluatedAt: new Date(),
    });

    await membership.save(session ? { session } : {});

    return membership;
  }

  const previousTierId = membership.tier.toString();

  const nextTierId = eligibleTier._id.toString();

  const tierChanged = previousTierId !== nextTierId;

  membership.tier = eligibleTier._id;
  membership.lifetimeSpend = lifetimeSpend;
  membership.lastEvaluatedAt = new Date();

  await membership.save(session ? { session } : {});

  if (tierChanged) {
    const historyData = {
      user: userId,
      fromTier: membership.tier,
      toTier: eligibleTier._id,
      lifetimeSpend,
      reason,
      changedAt: new Date(),
    };

    // Preserve the old tier ID before recording history.
    historyData.fromTier = membership._previousTierId || previousTierId;

    if (session) {
      await MembershipHistory.create([historyData], { session });
    } else {
      await MembershipHistory.create(historyData);
    }
  }

  return membership;
};

// ==========================================
// GET CUSTOMER MEMBERSHIP
// ==========================================

export const getOrCreateUserMembership = async (userId) => {
  await ensureDefaultMembershipTiers();

  let membership = await UserMembership.findOne({
    user: userId,
  }).populate("tier");

  if (!membership) {
    membership = await recalculateUserMembership({
      userId,
      reason: "Initial membership assignment",
    });

    membership = await UserMembership.findById(
      membership._id
    ).populate("tier");
  }

  return membership;
};

// ==========================================
// GET CURRENT REWARD MULTIPLIER
// ==========================================

export const getMembershipRewardMultiplier = async (
  userId,
  session
) => {
  await ensureDefaultMembershipTiers(session);

  let query = UserMembership.findOne({
    user: userId,
  }).populate("tier");

  if (session) query = query.session(session);

  let membership = await query;

  if (!membership) {
    membership = await recalculateUserMembership({
      userId,
      session,
      reason: "Initial membership assignment",
    });

    let refreshedQuery = UserMembership.findById(
      membership._id
    ).populate("tier");

    if (session) refreshedQuery = refreshedQuery.session(session);

    membership = await refreshedQuery;
  }

  return {
    tier: membership?.tier || null,
    multiplier: Number(
      membership?.tier?.rewardMultiplier || 1
    ),
  };
};
