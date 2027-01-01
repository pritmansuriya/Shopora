import AISettings from "../models/AISettings.js";
import AIConversation from "../models/AIConversactions.js";
import { getAISettings } from "../services/aiShoppingService.js";

export const getAIAdminSettings = async (req, res) => {
    try {
        const settings = await getAISettings();

        return res.status(200).json({
            success: true,
            settings,
        });
    }
    catch (error) {
        console.error(error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to fetch AI settings.",
        });
    }
};

export const updateAISettings = async (req, res) => {
    try {
        const {
            isEnabled,
            assistantName,
            welcomeMessage,
            model,
            maxMessages,
            suggestedQuestions,
        } = req.body;

        const updates = {};

        if (typeof isEnabled === "boolean") {
            updates.isEnabled = isEnabled;
        }

        if (typeof assistantName === "string") {
            updates.assistantName = assistantName.trim().slice(0, 80);
        }

        if (typeof welcomeMessage === "string") {
            updates.welcomeMessage  = welcomeMessage.trim().slice(0, 500);
        }

        if (typeof model === "string" && model.trim()) {
            updates.model = model.trim().slice(0, 100);
        }

        if (maxMessages !== undefined) {
            const value = Number(maxMessages);

            if (!Number.isInteger(value) || value < 2 || value > 50) {
                return res.status(400).json({
                    success: false,
                    message: "Maximum messages must be between 2 and 50.",
                });
            }

            updates.maxMessages = value;
        }

        if(suggestedQuestions !== undefined) {
            if (
                !Array.isArray(suggestedQuestions) ||
                suggestedQuestions.length > 8 ||
                !suggestedQuestions.every(
                    (question) => 
                        typeof question === "string" &&
                        question.trim().length > 0 &&
                        question.length <= 150
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide up to 8 valid suggested question.",
                });
            }

            updates.suggestedQuestions = suggestedQuestions.map((item) => 
                item.trim()
        );
        }

        const settings = await AISettings.findOneAndUpdate(
            { key: "default" },
            {
                $set: updates,
                $setOnInsert: { key: "default" },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "AI settings updated successfully.",
            settings,
        });
    }
    catch (error) {
        console.error("Update AI Settings Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to update AI settings.",   
        });
    }
};

export const getAIAnalytics = async (req, res) => {
    try {
        const [
            totalConversations,
            totalCustomers,
            recentconversations,
            messageCounts,
        ] = await Promise.all([
            AIConversation.countDocuments(),

            AIConversation.distinct("user").then((users) => users.length),

            AIConversation.find()
                .sort({ lastMessageAt: -1 })
                .limit(10)
                .populate("user", "name email")
                .select("user messages lastMessageAt"),

            AIConversation.aggregate([
                {
                    $project: {
                        messageCount: { $size: "$messages" },
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalMessages: { $sum: "$messageCount" },
                    },
                },
            ]),
        ]);

        const totalMessages = messageCounts[0]?.totalMessages || 0;

        return res.status(200).json({
            success: true,
            analytics: {
                totalConversations,
                totalCustomers,
                totalMessages,
                recentconversations,
            },
        });
    }
    catch (error) {
        console.error("AI Analytics Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to fetch AI analytics.",
        });
    }
};                                            

export const getAIConversations = async (req, res) => {
    try {
        const conversactions = await AIConversation.fnd()
            .sort({ lastMessageAt: -1 })
            .limit(50)
            .populate("user", "name email")
            .select("user messages lastMessageAt createdAt");

        return res.status(200).json({
            success: true,
            conversactions,
        });
    }
    catch (error) {
        console.error("Admin AI Conversations Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to fetch conversactions.",
        });
    }
};