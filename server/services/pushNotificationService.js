
import admin from "firebase-admin";

import { getFirebaseAdmin } from "../config/firebaseAdmin.js";
import PushToken from "../models/PushToken.js";

// ==========================================
// SEND PUSH NOTIFICATION TO ONE CUSTOMER
// ==========================================

export const sendPushNotificationToUser = async ({
    userId,
    title,
    body,
    data = {},
    imageUrl,
}) => {
    try {
        if (!userId || !title || !body) {
            throw new Error(
                "userId, title and body are required."
            );
        }

        // Get active customer tokens

        const pushTokens = await PushToken.find({
            user: userId,
            isActive: true,
        }).select("token");

        if (!pushTokens.length) {
            return {
                success: true,
                message: "No active push tokens found.",
                successCount: 0,
                failureCount: 0,
            };
        }

        const tokens = pushTokens.map((item) => item.token);

        // Initialize Firebase Admin

        const app = getFirebaseAdmin();
        const messaging = admin.messaging(app);

        // Firebase data values must be strings

        const formattedData = Object.fromEntries(
            Object.entries(data).map(([key, value]) => [
                key,
                typeof value === "string"
                    ? value
                    : JSON.stringify(value ?? ""),
            ])
        );

        // Firebase supports a maximum of 500 tokens per batch

        let totalSuccessCount = 0;
        let totalFailureCount = 0;

        const invalidTokens = [];

        for (let i = 0; i < tokens.length; i += 500) {
            const tokenBatch = tokens.slice(i, i + 500);

            const response = await messaging.sendEachForMulticast({
                tokens: tokenBatch,

                notification: {
                    title,
                    body,
                    ...(imageUrl ? { imageUrl } : {}),
                },

                data: formattedData,

                webpush: {
                    notification: {
                        icon: "/logo.png",
                        badge: "/logo.png",
                        requireInteraction: true,
                        ...(imageUrl ? { image: imageUrl } : {}),
                    },
                },
            });

            totalSuccessCount += response.successCount;
            totalFailureCount += response.failureCount;

            // Check failed tokens

            response.responses.forEach((result, index) => {
                if (!result.success) {
                    const errorCode = result.error?.code;

                    console.error(
                        "Push notification failed:",
                        errorCode,
                        result.error?.message
                    );

                    // Remove invalid or expired FCM tokens

                    if (
                        errorCode ===
                            "messaging/registration-token-not-registered" ||
                        errorCode ===
                            "messaging/invalid-registration-token"
                    ) {
                        invalidTokens.push(tokenBatch[index]);
                    }
                }
            });
        }

        // Delete invalid tokens from MongoDB

        if (invalidTokens.length > 0) {
            await PushToken.deleteMany({
                token: { $in: invalidTokens },
            });
        }

        console.log("Push notification result:", {
            userId,
            successCount: totalSuccessCount,
            failureCount: totalFailureCount,
            removedInvalidTokens: invalidTokens.length,
        });

        return {
            success: totalSuccessCount > 0,
            message:
                totalSuccessCount > 0
                    ? "Push notification sent successfully."
                    : "Push notification could not be delivered.",
            successCount: totalSuccessCount,
            failureCount: totalFailureCount,
            removedInvalidTokens: invalidTokens.length,
        };

    } catch (error) {
        console.error(
            "Push notification service error:",
            error
        );

        throw error;
    }
};

// ==========================================
// SEND PUSH NOTIFICATION TO MULTIPLE USERS
// ==========================================

export const sendPushNotificationToUsers = async ({
    userIds,
    title,
    body,
    data = {},
}) => {
    if (!Array.isArray(userIds) || userIds.length === 0) {
        return {
            success: true,
            message: "No users provided.",
            results: [],
        };
    }

    const results = [];

    for (const userId of userIds) {
        try {
            const sendResult = await sendPushNotificationToUser({
                userId,
                title,
                body,
                data,
            });

            results.push({
                userId,
                ...sendResult,
            });

        } catch (error) {
            results.push({
                userId,
                success: false,
                message: error.message,
            });
        }
    }

    return {
        success: results.some((item) => item.success),
        results,
    };
};
