import { useEffect, useState } from "react";
import {
    MessageSquare,
    Users,
    MessagesSquare,
    RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import {
    getAIAnalytics,
    getAIConversations,
} from "../../services/aiService";

const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    });
};

const AIAnalytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadAnalytics = async () => {
        setLoading(true);

        try {
            const [analyticsResponse, conversationResponse] =
                await Promise.all([
                    getAIAnalytics(),
                    getAIConversations(),
                ]);

            setAnalytics(
                analyticsResponse.analytics || analyticsResponse
            );
            setConversations(conversationResponse.conversations || []);
        } catch (error) {
            console.error("AI analytics error:", error);
            toast.error(
                error.response?.data?.message ||
                "Unable to load AI analytics."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAnalytics();
    }, []);

    const statistics = [
        {
            title: "Total Conversations",
            value: analytics?.totalConversations ?? 0,
            description: "All customer AI conversations",
            icon: MessageSquare,
            color: "violet",
        },
        {
            title: "Total Customers",
            value: analytics?.totalCustomers ?? 0,
            description: "Customers who have used the assistant",
            icon: Users,
            color: "blue",
        },
        {
            title: "Total Messages",
            value: analytics?.totalMessages ?? 0,
            description: "Messages across all conversations",
            icon: MessagesSquare,
            color: "green",
        },
    ];

    return (
        <div className="ai-analytics">
            <div className="ai-analytics-header">
                <div>
                    <h2>AI Analytics</h2>
                    <p>Monitor customer usage and recent conversations.</p>
                </div>
                <button
                    type="button"
                    onClick={loadAnalytics}
                    disabled={loading}
                    className="ai-management-refresh"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "ai-management-spinning" : ""}
                    />
                    Refresh
                </button>
            </div>

            {loading ? (
                <div className="ai-management-panel ai-management-loading">
                    Loading AI analytics...
                </div>
            ) : (
                <>
                    <div className="ai-analytics-stats">
                        {statistics.map((item) => {
                            const Icon = item.icon;

                            return (
                                <div
                                    key={item.title}
                                    className="ai-analytics-stat-card"
                                >
                                    <div
                                        className="ai-analytics-stat-icon"
                                        data-color={item.color}
                                    >
                                        <Icon size={21} />
                                    </div>
                                    <div className="ai-analytics-stat-content">
                                        <p>{item.title}</p>
                                        <h3>
                                            {Number(item.value).toLocaleString("en-IN")}
                                        </h3>
                                        <span>{item.description}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <section className="ai-conversations-card">
                        <header className="ai-conversations-header">
                            <div>
                                <h3>Recent Customer Conversations</h3>
                                <p>Latest conversations handled by Shopora AI.</p>
                            </div>
                            <span className="ai-management-count">
                                {conversations.length} Conversations
                            </span>
                        </header>

                        {conversations.length === 0 ? (
                            <div className="ai-management-empty">
                                <div className="ai-management-empty-icon">
                                    <MessagesSquare size={27} />
                                </div>
                                <h3>No AI conversations found</h3>
                                <p>Customer conversations will appear here.</p>
                            </div>
                        ) : (
                            <div className="ai-conversations-table-wrap">
                                <table className="ai-conversations-table">
                                    <thead>
                                        <tr>
                                            <th>Customer</th>
                                            <th>Messages</th>
                                            <th>Last Activity</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {conversations.map((conversation) => (
                                            <tr key={conversation._id}>
                                                <td>
                                                    <strong>
                                                        {conversation.user?.name ||
                                                            "Unknown customer"}
                                                    </strong>
                                                    <span>
                                                        {conversation.user?.email ||
                                                            "Email unavailable"}
                                                    </span>
                                                </td>
                                                <td>
                                                    {conversation.messages?.length || 0}
                                                </td>
                                                <td className="ai-conversations-date">
                                                    {formatDate(
                                                        conversation.lastMessageAt ||
                                                        conversation.updatedAt
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <footer className="ai-conversations-note">
                            Conversation records may contain customer-provided
                            information. Restrict access to authorized administrators.
                        </footer>
                    </section>
                </>
            )}
        </div>
    );
};

export default AIAnalytics;
