
import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";
import RewardSettings from "../models/RewardSettngs.js";
import { getMembershipRewardMultiplier } from "./membershipService.js";

// ==========================================
// GET OR CREATE CUSTOMER WALLET
// ==========================================

const getWallet = async (userId, session) => {
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true,
      session,
    }
  );

  if (!wallet.isActive) {
    throw new Error("Customer wallet is inactive.");
  }

  return wallet;
};

// ==========================================
// GET REWARD SETTINGS
// ==========================================

const getRewardSettings = async (session) => {
  let query = RewardSettings.findOne({ key: "default" });

  if (session) {
    query = query.session(session);
  }

  let settings = await query;

  if (!settings) {
    settings = new RewardSettings({ key: "default" });
    await settings.save(session ? { session } : {});
  }

  return settings;
};

// ==========================================
// GENERIC POINT BONUS HELPER
// ==========================================

const awardBonusPoints = async ({
  userId,
  points,
  description,
  idempotencyKey,
  session,
}) => {
  if (!userId || !idempotencyKey) {
    throw new Error("Missing reward bonus information.");
  }

  const bonusPoints = Number(points);

  if (!Number.isSafeInteger(bonusPoints) || bonusPoints < 0) {
    throw new Error("Invalid bonus points.");
  }

  if (bonusPoints === 0) {
    return 0;
  }

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session || null);

  if (existing) {
    return Number(existing.points || 0);
  }

  const wallet = await getWallet(userId, session);

  const debt = Number(wallet.pointsDebt || 0);
  const debtPayment = Math.min(bonusPoints, debt);
  const pointsToCredit = bonusPoints - debtPayment;

  wallet.pointsDebt = debt - debtPayment;
  wallet.pointsBalance =
    Number(wallet.pointsBalance || 0) + pointsToCredit;

  wallet.totalEarnedPoints =
    Number(wallet.totalEarnedPoints || 0) + bonusPoints;

  await wallet.save(session ? { session } : {});

  const transactionData = {
    wallet: wallet._id,
    user: userId,
    transactionType: "POINTS_EARNED",
    amount: 0,
    points: bonusPoints,
    direction: "CREDIT",
    description,
    idempotencyKey,
    balanceAfter: wallet.balance,
    pointsBalanceAfter: wallet.pointsBalance,
  };

  if (session) {
    await WalletTransaction.create([transactionData], { session });
  } else {
    await WalletTransaction.create(transactionData);
  }

  return bonusPoints;
};

// ==========================================
// DEBIT WALLET FOR ORDER
// ==========================================

export const debitWalletForOrder = async ({
  userId,
  order,
  amountDue,
  session,
}) => {
  if (!userId || !order?._id || !session) {
    throw new Error("Missing wallet checkout information.");
  }

  const due = Number(amountDue);

  if (!Number.isFinite(due) || due < 0) {
    throw new Error("Invalid order amount for wallet payment.");
  }

  if (due === 0) {
    return 0;
  }

  const idempotencyKey = `order:${order._id}:wallet-debit`;

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session);

  if (existing) {
    return Number(existing.amount || 0);
  }

  const wallet = await getWallet(userId, session);

  const balance = Number(wallet.balance || 0);
  const amountUsed = Number(Math.min(balance, due).toFixed(2));

  if (amountUsed <= 0) {
    return 0;
  }

  wallet.balance = Number((balance - amountUsed).toFixed(2));

  await wallet.save({ session });

  await WalletTransaction.create(
    [
      {
        wallet: wallet._id,
        user: userId,
        transactionType: "WALLET_DEBIT",
        amount: amountUsed,
        points: 0,
        direction: "DEBIT",
        description: `Wallet balance used for order ${order.orderNumber}`,
        order: order._id,
        idempotencyKey,
        balanceAfter: wallet.balance,
        pointsBalanceAfter: wallet.pointsBalance,
      },
    ],
    { session }
  );

  return amountUsed;
};

// ==========================================
// 1. CREDIT WALLET REFUND
// ==========================================

export const creditWalletRefund = async ({
  userId,
  orderId,
  amount,
  idempotencyKey,
  session,
}) => {
  if (!userId || !orderId || !idempotencyKey || !session) {
    throw new Error("Missing wallet refund information.");
  }

  const refundAmount = Math.round(Number(amount) * 100) / 100;

  if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
    throw new Error("Invalid wallet refund amount.");
  }

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session);

  if (existing) {
    return existing;
  }

  const wallet = await getWallet(userId, session);

  wallet.balance =
    Math.round(
      (Number(wallet.balance || 0) + refundAmount) * 100
    ) / 100;

  await wallet.save({ session });

  const [transaction] = await WalletTransaction.create(
    [
      {
        wallet: wallet._id,
        user: userId,
        transactionType: "WALLET_REFUND",
        amount: refundAmount,
        points: 0,
        direction: "CREDIT",
        description: `Return refund for order ${orderId}`,
        order: orderId,
        idempotencyKey,
        balanceAfter: wallet.balance,
        pointsBalanceAfter: wallet.pointsBalance,
      },
    ],
    { session }
  );

  return transaction;
};

// ==========================================
// 2. AWARD ORDER REWARD POINTS
// ==========================================

export const awardOrderRewardPoints = async ({
  order,
  session,
}) => {
  if (!session) {
    throw new Error("A database session is required.");
  }

  if (
    order.orderStatus !== "Delivered" ||
    order.paymentStatus !== "Paid"
  ) {
    return 0;
  }

  if (order.rewardPointsAwardedAt) {
    return Number(order.earnedPoints || 0);
  }

  const idempotencyKey = `order:${order._id}:points-earned`;

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session);

  if (existing) {
    order.earnedPoints = Number(existing.points || 0);
    order.rewardPointsAwardedAt =
      existing.createdAt || new Date();

    return Number(existing.points || 0);
  }

  const settings = await getRewardSettings(session);

  if (!settings.isEnabled) {
    return 0;
  }

  // Eligible merchandise amount after discounts.
  // Shipping charges are not included.
  const eligibleAmount = Math.max(
    0,
    Number(order.subtotal || 0) -
      Number(order.discount || 0) -
      Number(order.walletDiscount || 0)
  );

  const earnPointsPerAmount = Number(
    settings.earnPointsPerAmount ?? 100
  );

  const pointsEarnedPerAmount = Number(
    settings.pointsEarnedPerAmount ?? 5
  );

  if (
    !Number.isFinite(earnPointsPerAmount) ||
    earnPointsPerAmount <= 0 ||
    !Number.isFinite(pointsEarnedPerAmount) ||
    pointsEarnedPerAmount < 0
  ) {
    throw new Error("Invalid reward earning settings.");
  }

  // Example: ₹250 / ₹100 = 2 complete blocks.
  // 2 × 5 = 10 reward points.
  const completedBlocks = Math.floor(
    eligibleAmount / earnPointsPerAmount
  );

  // APPLY VIP MEMBERSHIP MULTIPLIER

  const basePoints = Math.floor(
    completedBlocks * pointsEarnedPerAmount
  );

  const membershipReward = await getMembershipRewardMultiplier(
    order.user,
    session
  );

  const membershipMultiplier = membershipReward.multiplier;

  const points = Math.floor(
    basePoints * membershipMultiplier
  );

  // Save membership details on the order of auditing.
  order.membershipTierReward =
    membershipReward.tier?._id || null;

  order.membershipTierNameAtReward = 
    membershipReward.tier?.name || "Bronze";

  order.getMembershipRewardMultiplier = membershipMultiplier;

  order.rewardEligibleAmount = eligibleAmount;
  order.earnedPoints = points;
  order.rewardPointsAwardedAt = new Date();

  if (points <= 0) {
    return 0;
  }

  const wallet = await getWallet(order.user, session);

  const debt = Number(wallet.pointsDebt || 0);
  const debtPayment = Math.min(points, debt);
  const pointsToCredit = points - debtPayment;

  wallet.pointsDebt = debt - debtPayment;

  wallet.pointsBalance =
    Number(wallet.pointsBalance || 0) + pointsToCredit;

  wallet.totalEarnedPoints =
    Number(wallet.totalEarnedPoints || 0) + points;

  await wallet.save({ session });

  await WalletTransaction.create(
    [
      {
        wallet: wallet._id,
        user: order.user,
        transactionType: "POINTS_EARNED",
        amount: 0,
        points,
        direction: "CREDIT",
        description: `Reward points for order ${order.orderNumber}`,
        order: order._id,
        idempotencyKey,
        balanceAfter: wallet.balance,
        pointsBalanceAfter: wallet.pointsBalance,
      },
    ],
    { session }
  );

  return points;
};

// ==========================================
// 3. REVERSE ORDER REWARD POINTS
// ==========================================

export const reverseOrderRewardPoints = async ({
  order,
  returnRequest,
  session,
}) => {
  if (!session) {
    throw new Error("A database session is required.");
  }

  if (!order || !returnRequest) {
    throw new Error("Order and return request are required.");
  }

  if (returnRequest.pointsReversalProcessed) {
    return Number(returnRequest.pointsReversed || 0);
  }

  const earnedPoints = Number(order.earnedPoints || 0);
  const eligibleAmount = Number(
    order.rewardEligibleAmount || 0
  );

  if (earnedPoints <= 0 || eligibleAmount <= 0) {
    returnRequest.pointsReversed = 0;
    returnRequest.pointsReversalProcessed = true;
    return 0;
  }

  const idempotencyKey =
    `return:${returnRequest._id}:points-reversal`;

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session);

  if (existing) {
    returnRequest.pointsReversed = Number(existing.points || 0);
    returnRequest.pointsReversalProcessed = true;

    return Number(existing.points || 0);
  }

  const refundedValue = (order.returns || []).reduce(
    (total, item) => {
      if (item.refundStatus !== "Refunded") {
        return total;
      }

      return total + Number(item.refundAmount || 0);
    },
    0
  );

  const cappedRefundValue = Math.min(
    refundedValue,
    eligibleAmount
  );

  const targetReversedPoints =
    cappedRefundValue >= eligibleAmount
      ? earnedPoints
      : Math.floor(
          (earnedPoints * cappedRefundValue) / eligibleAmount
        );

  const alreadyReversed = Number(
    order.rewardPointsReversed || 0
  );

  const pointsToReverse = Math.max(
    0,
    targetReversedPoints - alreadyReversed
  );

  if (pointsToReverse <= 0) {
    returnRequest.pointsReversed = 0;
    returnRequest.pointsReversalProcessed = true;

    order.rewardPointsReversed = Math.max(
      alreadyReversed,
      targetReversedPoints
    );

    return 0;
  }

  const wallet = await getWallet(order.user, session);

  const availablePoints = Number(wallet.pointsBalance || 0);

  const deductFromBalance = Math.min(
    availablePoints,
    pointsToReverse
  );

  const remainingDebt = pointsToReverse - deductFromBalance;

  wallet.pointsBalance = availablePoints - deductFromBalance;

  wallet.pointsDebt =
    Number(wallet.pointsDebt || 0) + remainingDebt;

  wallet.totalReversedPoints =
    Number(wallet.totalReversedPoints || 0) + pointsToReverse;

  order.rewardPointsReversed =
    alreadyReversed + pointsToReverse;

  returnRequest.pointsReversed = pointsToReverse;
  returnRequest.pointsReversalProcessed = true;

  await wallet.save({ session });

  await WalletTransaction.create(
    [
      {
        wallet: wallet._id,
        user: order.user,
        transactionType: "POINTS_REVERSED",
        amount: 0,
        points: pointsToReverse,
        direction: "DEBIT",
        description: `Reward points reversed for return ${returnRequest.returnNumber}`,
        order: order._id,
        idempotencyKey,
        balanceAfter: wallet.balance,
        pointsBalanceAfter: wallet.pointsBalance,
      },
    ],
    { session }
  );

  return pointsToReverse;
};

// ==========================================
// 4. REDEEM REWARD POINTS FOR AN ORDER
// ==========================================

export const redeemOrderRewardPoints = async ({
  userId,
  requestedPoints,
  eligibleAmount,
  order,
  session,
}) => {
  if (!session) {
    throw new Error("A database session is required.");
  }

  if (!userId || !order?._id) {
    throw new Error("User and order information are required.");
  }

  const points = Number(requestedPoints);

  if (!Number.isSafeInteger(points) || points < 0) {
    throw new Error("Invalid reward points requested.");
  }

  if (points === 0) {
    order.redeemedPoints = 0;
    order.walletDiscount = 0;

    return {
      redeemedPoints: 0,
      walletDiscount: 0,
    };
  }

  const amount = Number(eligibleAmount);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Invalid order amount for reward redemption.");
  }

  const settings = await getRewardSettings(session);

  if (!settings.isEnabled) {
    throw new Error("Reward points redemption is currently disabled.");
  }

  const minimumOrderAmount = Number(
    settings.minimumOrderAmount ?? 299
  );

  const minimumRedeemPoints = Number(
    settings.minimumRedeemPoints ?? 50
  );

  const pointsPerRupee = Number(
    settings.pointsPerRupee ?? 1
  );

  const maximumPercentage = Number(
    settings.maximumRedeemPercentage ?? 20
  );

  if (amount < minimumOrderAmount) {
    throw new Error(
      `Minimum order amount for redemption is ₹${minimumOrderAmount}.`
    );
  }

  if (
    !Number.isFinite(minimumRedeemPoints) ||
    minimumRedeemPoints < 1 ||
    !Number.isSafeInteger(minimumRedeemPoints) ||
    !Number.isFinite(pointsPerRupee) ||
    pointsPerRupee <= 0 ||
    !Number.isFinite(maximumPercentage) ||
    maximumPercentage <= 0 ||
    maximumPercentage > 100
  ) {
    throw new Error("Invalid reward redemption settings.");
  }

  if (points < minimumRedeemPoints) {
    throw new Error(
      `You must redeem at least ${minimumRedeemPoints} points.`
    );
  }

  const idempotencyKey = `order:${order._id}:points-redeemed`;

  const existing = await WalletTransaction.findOne({
    idempotencyKey,
  }).session(session);

  if (existing) {
    order.redeemedPoints = Number(existing.points || 0);
    order.walletDiscount = Number(existing.amount || 0);

    return {
      redeemedPoints: order.redeemedPoints,
      walletDiscount: order.walletDiscount,
    };
  }

  const wallet = await getWallet(userId, session);

  const availablePoints = Number(wallet.pointsBalance || 0);

  if (points > availablePoints) {
    throw new Error("Insufficient reward points balance.");
  }

  // Maximum discount is 20% of eligible order amount.
  const maximumDiscount = Number(
    ((amount * maximumPercentage) / 100).toFixed(2)
  );

  // Example: ₹200 maximum discount = 200 points.
  const maximumPointsAllowed = Math.floor(
    maximumDiscount * pointsPerRupee
  );

  if (points > maximumPointsAllowed) {
    throw new Error(
      `You can redeem a maximum of ${maximumPointsAllowed} points for this order.`
    );
  }

  // 1 point = ₹1 when pointsPerRupee is 1.
  const walletDiscount = Number(
    (points / pointsPerRupee).toFixed(2)
  );

  if (
    walletDiscount <= 0 ||
    walletDiscount > maximumDiscount
  ) {
    throw new Error("Invalid reward redemption discount.");
  }

  wallet.pointsBalance = availablePoints - points;

  wallet.totalRedeemedPoints =
    Number(wallet.totalRedeemedPoints || 0) + points;

  await wallet.save({ session });

  order.redeemedPoints = points;
  order.walletDiscount = walletDiscount;

  await WalletTransaction.create(
    [
      {
        wallet: wallet._id,
        user: userId,
        transactionType: "POINTS_REDEEMED",
        amount: walletDiscount,
        points,
        direction: "DEBIT",
        description: `Reward points redeemed for order ${order.orderNumber}`,
        order: order._id,
        idempotencyKey,
        balanceAfter: wallet.balance,
        pointsBalanceAfter: wallet.pointsBalance,
      },
    ],
    { session }
  );

  return {
    redeemedPoints: points,
    walletDiscount,
  };
};

// ==========================================
// 5. REGISTRATION BONUS
// ==========================================

export const awardRegistrationBonus = async ({ userId }) => {
  const settings = await getRewardSettings();

  if (!settings.isEnabled) {
    return 0;
  }

  const bonusPoints = Number(
    settings.registrationBonusPoints ?? 50
  );

  return awardBonusPoints({
    userId,
    points: bonusPoints,
    description: "Welcome bonus for creating a Shopora account",
    idempotencyKey: `registration:${userId}:bonus`,
  });
};

// ==========================================
// 6. VERIFIED REVIEW BONUS
// ==========================================

export const awardVerifiedReviewBonus = async ({
  userId,
  reviewId,
}) => {
  if (!userId || !reviewId) {
    throw new Error("User and review information are required.");
  }

  const settings = await getRewardSettings();

  if (!settings.isEnabled) {
    return 0;
  }

  const bonusPoints = Number(
    settings.verifiedReviewBonusPoints ?? 20
  );

  return awardBonusPoints({
    userId,
    points: bonusPoints,
    description: "Reward points for submitting a verified product review",
    idempotencyKey: `review:${reviewId}:bonus`,
  });
};
