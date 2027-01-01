import { useEffect, useState } from "react";

import {
    MessageSquare,
    Users,
    MessagesSquare,
    RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { getAIAnalytics,
         getAIConversations,
 } from "../../services/aiService";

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

            setConversations(
                conversationResponse.conversations || []
            );
        }
        catch (error) {
            console.error("AI analytics error:",error);
            
            toast.error(
                error.response?.data?.message ||
                "Unable to load AI analytics."
            );
        }
        finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAnalytics();
    }, []);

    const statistics = [
        {
            title: "Total Conversations",
            value: analytics?.totalConversation ?? 0,
            icon: MessageSquare,
        },
        {
            title: "Total Customers",
            value: analytics?.totalCustomers ?? 0,
            icon: Users,
        },
        {
            title: "Total Messages",
            value: analytics?.totalMessages ?? 0,
            icon: MessageSquare,
        },
    ];

    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "N/A";

        return parsedDate.toLocaleString("en-IN" , {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    if (loading) {
        return (
            <div className="bg-white rounded-xl border p-8 text-center text-gray-500">
                Loading AI analytics...
            </div>
        );
    }

    return (
        <div className="space-y-5">

            {/* Header */}
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                        AI Analytics
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                        Monitor customer usage an AI conversations.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadAnalytics}
                    disabled={loading}
                    className="flex items-center gap-2 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50"
                >
                    <RefreshCw  size={16} />
                    Refresh
                </button>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {statistics.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.title}
                            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        {item.title}
                                    </p>

                                    <h3 className="text-2xl font-bold text-gray-800 mt-2">
                                        {Number(item.value).toLocaleString("en-IN")}
                                    </h3>
                                </div>

                                <div className="bg-purple-100 text-purple-600 p-3 rounded-lg">
                                    <Icon size={22} />  
                            </div>
                        </div>
                        </div>
                    );
                })}
            </div>

            {/* Recent Conversations */}
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
                <div className="p-5 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-800">
                        Recent Customer Conversations
                    </h3>

                    <p className="text-sm text-gray-500 mt-1">
                        Latest conversations handled by Shopora AI.
                    </p>
                </div>

                {conversations.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">
                        No AI conversations found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600">
                                <tr>
                                    <th className="px-5 py-3 font-medium">
                                        Customer
                                    </th>

                                    <th className="px-5 py-3 font-medium">
                                        Messages
                                    </th>

                                    <th className="px-5 py-3 font-medium">
                                        Last Activity
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {conversations.map((conversation) => {
                                    const customer = conversation.user;

                                    return (
                                        <tr 
                                            key={conversation._id}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-gray-800">
                                                    {customer?.name || "Unknown customer"}
                                                </p>

                                                 <p className="text-xs text-gray-500 mt-1">
                                                    {customer?.email || "Email unavailable"}
                                                </p>   
                                            </td>

                                            <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                                                {formatDate (
                                                    conversation.lastMessageAt ||
                                                    conversation.updatedAt
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="px-5 py-3 border-t text-xs text-gray-500">
                    Conversation records my contain customer-provided information. Restrict access to 
                    authorized administractors.
                </div>  
            </div>
        </div>
    );
 };

 export default AIAnalytics;