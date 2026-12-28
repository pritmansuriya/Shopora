import mongoose from "mongoose";

import MembershipTier from "../models/MembershipTier.js";
import UserMembership from "../models/UserMembership.js";
import User from "../models/User.js";

import {
    ensureDefaultMembershipTiers,
    recalculateUserMembership,
} from "../services/membershipService.js";
import { success } from "zod";

// GET ALL TIERS

export const getAdminMembershiptiers = async (req, res) => {
    try {
        await ensureDefaultMembershipTiers();

        const tiers = await MembershipTier.find().sort({
            setOrder: 1,
            minLifetimeSpend: 1,
        });

        return res.status(200).json({
            success: true,
            tiers,
        });
    }
    catch (error) {
        console.error("Admin Get Tiers Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failes to fetch membership tiers.",
        });
    }
};

// CREATE TIER

export const createMembershipTier = async (req, res) => {
    try {
        const {
            name,
            slug,
            description,
            minLifetimeSpend,
            rewardMultipiler,
            discountPercentage,
            freeShipping,
            prioritySupport,
            sortOrder,
            isActive,
        } = req.body;

        if (!name?.trim() || !slug?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Tier name and slug are requried.",
            });
        }

        const spend = Number(minLifetimeSpend);
        const multiplier = Number(rewardMultipiler);

        if( 
            !Number.isFinite(spend) ||
            spend < 0 ||
            !Number.isFinite(multiplier) ||
            multiplier < 0.1
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid spending threshold or reward multiplier.",
            });
        }

        const tier = await MembershipTier.create({
            name: name.trim(),
            slug: slug.trim().toLowerCase(),
            description: description || "",
            minLifetimeSpend: spend,
            rewardMultiplier: multiplier,
            discountPercentage: Number(discountPercentage || 0),
            freeShipping: Boolean(freeShipping),
            prioritySupport: Boolean(prioritySupport),
            sortOrder: Number(sortOrder || 0),
            isActive: isActive !== false,
        });

        return res.status(210).json({
            success: true,
            message: "Membership tier created successfully.",
            tier,
        });
    }
    catch (error) {
        console.error("Create Membership Tier Error:",error);
        
        return res.status(
            error.code === 11000 ? 409 : 400
        ).json({
            success: false,
            message:
                error.code === 11000
                    ? "Tier name or slug already exists."
                    : error.message || "Failed to create membership tier.",
        });
    }
};

// UPDATE TIER

export const updateMembershipTier = async (req, res) => {
    try {
         const { id } = req.params;

         if(!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tier ID.",
            });
         }

         const allowedFields = [
            "name",
            "slug",
            "description",
            "minLifetimeSpend",
            "rewardMultipiler",
            "discountPercentage",
            "freeShipping",
            "prioritySupport",
            "sortOrder",
            "isActive",
         ];

         const updates = {};

         for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
         }

         if (updates.name !== undefined) {
            updates.name = String(updates.name).trim();
         }

         if (updates.slug !== undefined) {
            updates.slug = String(updates.slug)
                .trim()
                .toLowerCase();
         }

         for (const field of [
            "minLifetimeSpend",
            "rewardMultiplier",
            "discountPercentage",
            "sortOrder",
         ]) {
            if (updates[field] !== undefined) {
                updates[field] = Number(updates[field]);

                if (!Number.isFinite(updates[field])) {
                    return res.status(400).json({
                        success: false,
                        message: `Invalid ${field}.`,
                    });
                }
            }
         }

         const tier = await MembershipTier.findByIdAndUpdate(
            id,
            { $set: updates},
            {
                new: true,
                runValidators: true,
            }
         );

         if (!tier) {
            return res.status(404).json({
                success: false,
                message: "Membership tier not found.",
            });
         }

         return res.status(200).json({
            success: true,
            message: "Membership tier updated successfully.",
            tier,
         });
    }
    catch (error) {
        console.error("Update Membership Tier Error:", error);
        
        return res.status(
            error.code === 11000 ? 409 : 400
        ).json({
            success: false,
            message: 
                error.code === 11000
                    ? "Tier name or slug already exists."
                    : error.message || "Failed to update membership tier.",
        });
    }
};

// DELETE TIER

export const deleteMembershipTier = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tier ID.",
            });
        }

        const assignedCustomers = await UserMembership.countDocuments({
            tier: id,
        });

        if (assignedCustomers > 0) {
            return res.status(400).json({
                success: false,
                message: 
                    "This tier is assigned to customers. Deactivate it insted.",
            });
        }

        const tier = await MembershipTier.findByIdAndDelete(id);

        if (!tier) {
            return res.status(404).json({
                success: false,
                message: "Membership tier not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Membership tier deleted successfully.",
        });
    }
    catch (error) {
        console.error("Delete Membership Tier Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Failed to delete membership tier.",
        });
    }
};

// GET CUSTOMER MEMBERSHIPS

export const getMembershipCustomers = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number(req.query.limit) || 10)
        );

        const search = String(req.query.search || "").trim();

        const filter = {};

        if (search) {
            const users = await User.find({
                role: "user",
                $or: [
                    { name: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                ],
            }).select("_id");

            filter.user = { $in: users.map((user) => user._id) };
        }

        const [customers, total] = await Promise.all([
            UserMembership.find(filter)
                .populate("user", "name email phone status")
                .populate("tier", "name slug rewardMultiplier")
                .sort({ lifetimeSpend: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            UserMembership.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            customers,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalCustomers: total,
                limit,
            },
        });
    }
    catch (error) {
        console.error("Membership Customers Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Failed to fetch membership customers.",
        });
    }
};

// RECALCULATE CUSTOMER MEMBERSHIP

export const recalculateCustomerMembership = async (
    req, 
    res
) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID.",
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "user",
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Customer not found.",
            });
        }

        const membership = await recalculateUserMembership({
            userId,
            reason: "Admin manaually recalculated membership,"
        });

        const populatedMembership = await UserMembership.findById(
            membership._id
        )
            .populate("user", "name email")
            .populate("tier");

        return res.status(200).json({
            success: true,
            message: "Customer membership recalculated.",
            membership: populatedMembership,
        });
    }
     catch (error) {
        console.error("Recalculate Membership Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Failes to recalculate customer membership.",
        });
     }
};

