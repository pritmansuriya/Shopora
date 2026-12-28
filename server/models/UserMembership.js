import mongoose from "mongoose";

const userMembershipSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            requried: true,
            unique: true,
        },

        tier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MembershipTier",
            requried: true,
        },

        lifetimeSpend: {
            type: Number,
            default: 0,
            min: 0,
        },

        lastEvalutedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { timestamps: true}
);

const UserMembership = mongoose.model(
    "UserMembership",
    userMembershipSchema
);

export default UserMembership;