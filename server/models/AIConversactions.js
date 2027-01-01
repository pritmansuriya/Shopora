import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
    {
        role: {
            type: String,
            enum: ["user", "assistant"],
            requried: true,
        },

        content: {
            type: String,
            requried: true,
            maxlength: 5000,
        },

        products: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
            },
        ],
    },
    {
        timestamps: true,
    }
);

const aiConversationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            requried: true,
            index: true,
        },

        messages: {
            type: [messageSchema],
            default: [],
        },

        lastMessageAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

aiConversationSchema.index({
    user: 1,
    lastMessageAt: -1,
});

const AIConversation = mongoose.model(
    "AIConversation",
    aiConversationSchema
);

export default AIConversation;