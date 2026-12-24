import PushToken from "../models/PushToken.js";

// REGISTER PUSH TOKEN

export const registerPushToken = async (req, res) => {
    try {
        const { token, platform = "web", deviceName } = req.body;

        if (!token || typeof token !== "string" || !token.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid push token is requried.",
            });
        }

        if (!["web", "android", "ios"].includes(platform)) {
            return res.status(400).json({
                success: false,
                message: "Invalid platform.",
            });
        }

        const userId = req.user._id;

        // A token can only belong to one cutomer.
        const pushToken = await PushToken.findOneAndUpdate(
            { token: token.trim() },
            {
                $set: {
                    user: userId,
                    platform,
                    deviceName: deviceName || "Unknown Device",
                    isActive: true,
                    lastUsedAt: new Date(),
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Push token registrected successfully.",
            data: pushToken,
        });
    }

    catch (error) {
        console.error("Register push token error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to register push token.",
        });
    }
};

// REMOVE PUSH TOKEN

export const removePushToken = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: "Push token is requied.",
            });
        }

        await PushToken.deleteOne({
            user: req.user._id,
            token,
        });

        return res.status(200).json({
            success: true,
            message: "Push token removed successfully.",
        });
    }

    catch (error) {
        console.error("Remove push token error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to remove push token.",
        });
    }
};

// GET CUSTOMER PUSH TOKENS

export const getMyPushTokens = async (req, res) => {
    try {
        const tokens = await PushToken.find({
            user: req.user._id,
            isActive: true,
        }).select("-token");

        return res.status(200).json({
            success: true,
            count: tokens.length,
            data: tokens,
        });
    }
    catch (error) {
        console.error("Get push tokens error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch push tokens.",
        });   
    }
};