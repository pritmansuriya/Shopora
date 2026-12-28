import mongoose from "mongoose";

const membershipHistroySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            requried: true,
        },

        fromTier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MembershipTier",
            default: null,
        },

        toTier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MembershipTier",
            requried: true,
        },

        lifetimeSpend: {
            type: Number,
            default: 0,
        },

        reason: {
            type: String,
            default: "Membership recalculation.",
        },

        changedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true }
);

membershipHistroySchema.index({
    user: 1,
    changedAt: -1,
});

const MembershipHistroy = mongoose.model(
    "MembershipHistroy",
    membershipHistroySchema
);

export default  MembershipHistroy;