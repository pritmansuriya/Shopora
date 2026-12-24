import mongoose from "mongoose";

const pushTokenSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        token: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        platform: {
            type: String,
            enum: ["web", "android", "ios"],
            default: "web",
        },

        deviceName: {
            type: String,
            default: "Unknown Device",
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        lastUsedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,   
    }
);

pushTokenSchema.index({ user: 1, isActive: 1 });

const PushToken = mongoose.model("PushToken", pushTokenSchema);

export default PushToken;