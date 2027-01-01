import mongoose from "mongoose";

const aiSettingsSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "default",
            unique: true,
        },

        isEnabled: {
            type: Boolean,
            default: true,
        },

        assistantName: {
            type: String,
            default: "Shopora AI Assistant",
            trim: true,
        },

        welcomeMessage: {
            type: String,
            default: "Hello! I'm your Shopora shopping assistant. How can I help you today?",
        },

        model: {
            type: String,
            default: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        },

        maxMessage: {
            type: Number,
            default: 20,
            min: 2,
            max: 50,
        },

        suggestedQuestions: {
            type: [String],
            default: [
                "Show me products under $1,000",
                "Recommend popular products",
                "Help me find a product",
                "Show me discounted products",
            ],
        },
    },
    {
        timestamps: true,
    }
);

const  AISettings = mongoose.model(
    "AISettings",
    aiSettingsSchema
);

export default AISettings;