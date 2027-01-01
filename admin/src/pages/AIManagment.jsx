import { useEffect, useState } from "react";
import {
    Bot,
    Settings,
    BarChart3,
    RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import AISettingsForm from "../components/ai/AISettingsForm";
import AIAnalytics from "../components/ai/AIAnalytics";
import { getAISettings } from "../services/aiService";
import "../components/ai/aiManagement.css";

const tabs = [
    { id: "settings", label: "AI Settings", icon: Settings },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const AIManagment = () => {
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("settings");

    const loadSettings = async () => {
        setLoading(true);

        try {
            const response = await getAISettings();
            setSettings(response.settings || response);
        } catch (error) {
            console.error("AI settings error:", error);
            toast.error(
                error.response?.data?.message ||
                "Unable to load AI settings."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    return (
        <div className="ai-management-page">
            <header className="ai-management-header">
                <div>
                    <div className="ai-management-breadcrumb">
                        Dashboard <span>/</span> AI Management
                    </div>
                    <div className="ai-management-title">
                        <div className="ai-management-title-icon">
                            <Bot size={24} />
                        </div>
                        <div>
                            <h1>AI Shopping Assistant</h1>
                            <p>
                                Manage your Shopora AI assistant and monitor
                                customer activity.
                            </p>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={loadSettings}
                    disabled={loading}
                    className="ai-management-refresh"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "ai-management-spinning" : ""}
                    />
                    Refresh
                </button>
            </header>

            {!loading && settings && (
                <section className="ai-management-status">
                    <div className="ai-management-status-icon">
                        <Bot size={20} />
                    </div>
                    <div>
                        <h2>Assistant Status</h2>
                        <p>
                            {settings.isEnabled
                                ? "Customers can use the AI Shopping Assistant."
                                : "The AI Shopping Assistant is currently disabled."}
                        </p>
                    </div>
                    <span
                        className={`ai-management-status-badge ${
                            settings.isEnabled ? "is-enabled" : "is-disabled"
                        }`}
                    >
                        <span />
                        {settings.isEnabled ? "Enabled" : "Disabled"}
                    </span>
                </section>
            )}

            <nav className="ai-management-tabs" aria-label="AI management tabs">
                {tabs.map((tab) => {
                    const Icon = tab.icon;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={
                                activeTab === tab.id
                                    ? "ai-management-tab is-active"
                                    : "ai-management-tab"
                            }
                        >
                            <Icon size={17} />
                            {tab.label}
                        </button>
                    );
                })}
            </nav>

            {activeTab === "settings" && (
                loading ? (
                    <div className="ai-management-panel ai-management-loading">
                        Loading AI settings...
                    </div>
                ) : settings ? (
                    <AISettingsForm
                        settings={settings}
                        onUpdated={setSettings}
                    />
                ) : (
                    <div className="ai-management-panel ai-management-error">
                        <p>Unable to load AI settings.</p>
                        <button
                            type="button"
                            onClick={loadSettings}
                            className="ai-management-primary-button"
                        >
                            Try Again
                        </button>
                    </div>
                )
            )}

            {activeTab === "analytics" && <AIAnalytics />}
        </div>
    );
};

export default AIManagment;
