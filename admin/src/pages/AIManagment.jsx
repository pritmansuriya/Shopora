import { useEffect, useState } from "react";

import { Bot,
         Settings,
         BarChart3,
         RefreshCw, 
 } from "lucide-react"; 

 import toast from "react-hot-toast";

 import AISettingsForm from "../components/ai/AISettingsForm";
 import AIAnalytics from "../components/ai/AIAnalytics";

 import { getAISettings } from "../services/aiService";

 const AIManagment = () => {
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("settings");

    const loadSettings = async () => {
        setLoading(true);

        try {
            const response = await getAISettings();

            setSettings(response.settings || response);
        }
        catch (error) {
            console.error("AI settings error:", error);
            
            toast.error(
                error.response?.data?.message || 
                "Unable to load AI settings."
            );
        }
        finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSettings(); 
    }, []);

    const tabs = [
        {
            id: "settings",
            label: "AI Settings",
            icon: Settings,
        },
        {
            id: "analytics",
            label: "Analytics",
            icon: BarChart3,   
        },
    ];

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                <div>
                    <div className="flex items-center gap-3">
                        <div className="bg-purple-100 text-purple-700 p-3 rounded-xl">
                            <Bot size={28} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">
                                AI Shopping Assistant
                            </h1>

                            <p className="text-sm text-gray-500 mt-1">
                                Manage your Shopora AI Assistant and monitor customer activity.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={loadSettings}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300
                    rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh Settings
                </button>
            </div>

            {/* AI Status */}
            {!loading && settings && (
                <div className="bg-white border border-gray-200 rounded-xl flex items-center 
                justify-between gap-3">
                    <div>
                        <h3 className="font-semibold text-gray-800">
                            Assistant Status
                        </h3>

                        <p className="text-sm text-gray-500 mt-1">
                            {settings.isEnabled
                                ? "Customers can use the AI Shopping Assistant."
                                : "The AI Shopping Assistant is currently disabled."}
                        </p>
                    </div>

                    <span
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                            settings.isEnabled
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                        }`}
                    >
                        {settings.isEnabled ? "Enabled" : "Disabled"}
                    </span>
                </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-gray-200">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2
                                transition ${
                                    isActive
                                        ? "border-purple-600 text-purple-700"
                                        : "border-transparent text-gray-500 hover:text-gray-800"
                                }`}
                        >
                            <Icon size={17} />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Tab Content */}
            {activeTab === "settings" && (
                loading ? (
                    <div className="bg-white border rounded-xl p-10 text-center text-gray-500">
                        Loading AI settings...
                    </div>
                ) : settings ? (
                    <AISettingsForm 
                        settings={settings}
                        onUpdated={setSettings}
                    />
                ) : (
                    <div className="bg-white border rounded-xl p-8 text-center">
                        <p className="text-gray-600">
                            Unable to load AI settings.
                        </p>

                        <button
                            type="button"
                            onClick={loadSettings}
                            className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                        >
                                Try Again
                        </button>
                    </div>
                )
            )}

            {activeTab === "analytics" && (
                <AIAnalytics />
            )}
        </div>
    );
 };

 export default AIManagment;