import mongoose from "mongoose";
import { trim } from "zod";

const membershipTierSchema = new mongoose.Schema(
    {
        name : {
            type: String,
            requried: true,
            trim: true,
            unique: true,
        },

        slug: {
            type: String,
            requried: true,
            lowercase: true,
            trim: true,
            unique: true,
        },

        description: {
            type: String,
            default: "",
            trim: true,
        },

        minLifetimeSpend: {
            type: Number,
            requried: true,
            min: 0,
        },

        rewardMultiplier: {
            type: Number,
            default: 1,
            min: 0.1,
        },

        discountPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        freeShipping: {
            type: Boolean,
            default: false,
        },

        prioritySupport: {
            type: Boolean,
            default:false,
        },

        sortOrder: {
            type: Number,
            default: 0,
        },

        isActive: {
            type:Boolean,
            default: true,
        },
    },
    {
        timestamps: true
    }
);

membershipTierSchema.index({
    isActive: 1,
    minLifetimeSpend: -1,
});

const MembershipTier = mongoose.model(
    "MembershipTier",
    membershipTierSchema
);

export default MembershipTier;