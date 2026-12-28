import MembershipTier from "../models/MembershipTier.js";
import MembershipHistroy from "../models/MembershipHistroy.js";
import {
    ensureDefaultMembershipTiers,
    getOrCreateUserMembership
} from "../services/membershipService.js"
import { success } from "zod";

// GET ALL ACTIVE TIERS

export const getMembershipTiers = async (rew, res) => {
    try {
        await ensureDefaultMembershipTiers();

        const tiers = await MembershipTier.find({
            isActive: true,
        }).sort({
            minLifetimeSpend: 1,
            sortOrder: 1,
        });

        return res.status(200).json({
            success: true,
            tiers,
        });
    }
    catch (error) {
        console.error("Get Membership Tiers Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Failed to fetch membership tiers.",
        });
    }
};

// GET MY MEMBERSHIP

export const getMyMembership = async (req, res) => {
    try {
        const membership = await getOrCreateUserMembership(
            req.userId
        );

        return res.status(200).json({
            success: true,
            membership,
        });
    }
    catch (error) {
        console.error("Get My Membership Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch your membership.",
        });
    }
};

// GET MY MEMBERSHIP HISTORY

export const getMyMembershipHistory = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(
            50,
            Math.max(1, Number(req.query.limit) || 10)
        );

        const [history, total] = await Promise.all([
            MembershipHistroy.find({
                user: req.userId,
            })
              .populate("fromTier", "name slug")
              .populate("toTier", "name slug")
              .sort({ changedAt: -1 })
              .skip((page - 1) * limit)
              .limit(limit)
              .lean(),

            MembershipHistroy.countDocuments({
                user: req.userId,
            }),
        ]);

        return res.status(200).json({
            success: true,
            history,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalRecords: total,
                limit,
            },
        });
    }
    catch (error) {
        console.error("Membership Histroy Error:",error);
        
        return res.status(500).json({
            success: false,
            message: "Failed to fetch membership history.",
        });
    }
};