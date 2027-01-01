import mongoose from "mongoose";

import AIConversation from "../models/AIConversactions.js";
import { getAISettings, generateShoppingResponse  } from "../services/aiShoppingService.js";

export const chatWithAI = async (req, res) => {
    try {
        const { message, conversationId } = req.body;

        if (
            typeof message !== "string" || 
            !message.trim() ||
            message.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a message between 1 and 1000 characters.",
            });
        }

        const settings = await getAISettings();

        if (!settings.isEnabled) {
            return res.status(503).json({
                success: false,
                message: "AI Assistant is currently unavilable.",
            });
        }

        let conversation;

        if (conversationId) {
            if(!mongoose.Types.ObjectId.isValid(conversationId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid conversation ID.",
                });
            }

            conversation = await AIConversation.findOne({
                _id: conversationId,
                user: req.userId,
            });

            if(!conversation) {
                return res.status(404).json({
                    success: false,
                    message: "Conversation not found.",
                });
            }
        }
        else 
        {
            conversation = await AIConversation.create({
                user: req.userId,
                messages: [],
            });
        }

        const previousMessages = conversation.messages.map((item) => ({
            role: item.role,
            content: item.content,
        }));

        conversation.messages.push({
            role: "user",
            content: message.trim(),
        });

        const result = await generateShoppingResponse({
            message: message.trim(),
            previousMessages,
        });

        const productIds = result.products.map((product) => product.id);

        conversation.messages.push({
            role: "assistant",
            content: result.reply,
            products: productIds,
        });

        // Keep the most recent messages only.
        const maxMessage = settings.maxMessage;

        if(conversation.messages.length > maxMessage) {
            conversation.messages = conversation.messages.slice(-maxMessage);
        }

        conversation.lastMessageAt = new Date();

        await conversation.save();

        return res.status(200).json({
            success: true,
            conversationId: conversation._id,
            reply: result.reply,
            products: result.products,
        });
    }
    catch (error) {
        console.error("AI Chat Error:",error);
        
        return res.status(error.status || 500).json({
            success: false,
            message: 
                error.status === 503
                    ? error.message
                    : "Unable to process your message. Please try again.",
        });
    }
};

export const getChatHistory = async (req, res) => {
    try {
        const conversations = await AIConversation.find({
            user: req.userId,
        })
            .sort({ lastMessageAt: -1 })
            .limit(20)
            .select("messages lastMessageAt createdAt");

            return res.status(200).json({
                success: true,
                conversations,
            });
    }
    catch (error) {
        console.error("Get AI History Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to fetch chat history.",
        });
    }
};

export const clearChatHistory = async (req, res) => {
    try {
        await AIConversation.deleteMany({
            user: req.userId,
        });

        return res.status(200).json({
            success: true,
            message: "Chat history cleared successfully.",
        });
    }
    catch (error) {
        console.error("Clear AI History Error:", error);
        
        return res.status(500).json({
            success: false,
            message: "Unable to clear chat history.",
        });
    }
};