import { useEffect, useState } from "react";
import { Save, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import { updateAISettings } from "../../services/aiService";

const defaultSettings = {
    isEnabled: true,
    assistantName: "Shopora AI Assistant",
    welcomeMessage: "Hello! Welcome to Shopora. How can I help you today?",
    model: "gemini-3.5-flash-lite",
    maxMessage: 20,
    suggestedQuestions: [
        "Show me products under $1,000",
        "Recommend products for me",
        "Show me discounted products",
        "Help me find a product",
    ],
};

const AISettingsForm = ({ settings, onUpdated }) => {
    const [formData, setFormData] = useState(defaultSettings);
    const [saving, setSaving] = useState(false);
    const [questionText, setQuestionText] = useState(
        defaultSettings.suggestedQuestions.join("\n")
    );

    useEffect(() => {
        if (!settings) return;

        const updatedSettings = {
            ...defaultSettings,
            ...settings,
            suggestedQuestions:
                settings.suggestedQuestions ||
                settings.suggestedQuestion ||
                defaultSettings.suggestedQuestions,
            model: settings.model?.startsWith("gemini-") &&
                settings.model !== "gemini-2.5-flash"
                ? settings.model
                : defaultSettings.model,
        };

        setFormData(updatedSettings);
        setQuestionText(
            updatedSettings.suggestedQuestions.join("\n")
        );
    }, [settings]);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const suggestedQuestions = questionText
            .split("\n")
            .map((question) => question.trim())
            .filter(Boolean);

        if (!formData.assistantName.trim()) {
            toast.error("Please enter an assistant name.");
            return;
        }

        if (!formData.welcomeMessage.trim()) {
            toast.error("Please enter a welcome message.");
            return;
        }

        if (
            !Number.isInteger(Number(formData.maxMessage)) ||
            Number(formData.maxMessage) < 2 ||
            Number(formData.maxMessage) > 50
        ) {
            toast.error("Maximum messages must be between 2 and 50.");
            return;
        }

        if (suggestedQuestions.length > 10) {
            toast.error("You can add a maximum of 10 suggested questions.");
            return;
        }

        setSaving(true);

        try {
            const payload = {
                isEnabled: formData.isEnabled,
                assistantName: formData.assistantName.trim(),
                welcomeMessage: formData.welcomeMessage.trim(),
                model: formData.model.trim(),
                maxMessage: Number(formData.maxMessage),
                suggestedQuestions,
            };

            const response = await updateAISettings(payload);
            toast.success(
                response.message || "AI settings updated successfully!"
            );
            onUpdated?.(response.settings || payload);
        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update AI settings."
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <form className="ai-settings-card" onSubmit={handleSubmit}>
            <div className="ai-settings-card-header">
                <div className="ai-settings-card-icon">
                    <Sparkles size={19} />
                </div>
                <div>
                    <h2>AI Assistant Settings</h2>
                    <p>Configure how the assistant helps your customers.</p>
                </div>
            </div>

            <div className="ai-settings-card-body">
                <div className="ai-settings-toggle-row">
                    <div>
                        <h3>AI Assistant Status</h3>
                        <p>Enable or disable the customer-facing assistant.</p>
                    </div>
                    <label className="ai-settings-switch">
                        <input
                            type="checkbox"
                            name="isEnabled"
                            checked={Boolean(formData.isEnabled)}
                            onChange={handleChange}
                        />
                        <span />
                    </label>
                </div>

                <div className="ai-settings-grid">
                    <div className="ai-settings-field">
                        <label htmlFor="ai-assistant-name">Assistant Name</label>
                        <input
                            id="ai-assistant-name"
                            type="text"
                            name="assistantName"
                            value={formData.assistantName}
                            onChange={handleChange}
                            maxLength={100}
                            required
                        />
                    </div>

                    <div className="ai-settings-field">
                        <label htmlFor="ai-model">Gemini Model</label>
                        <input
                            id="ai-model"
                            type="text"
                            name="model"
                            value={formData.model}
                            onChange={handleChange}
                            required
                            placeholder="gemini-3.5-flash-lite"
                        />
                        <span>Use a model available to your Gemini API account.</span>
                    </div>

                    <div className="ai-settings-field ai-settings-field-wide">
                        <label htmlFor="ai-welcome-message">Welcome Message</label>
                        <textarea
                            id="ai-welcome-message"
                            name="welcomeMessage"
                            value={formData.welcomeMessage}
                            onChange={handleChange}
                            rows={3}
                            maxLength={500}
                            required
                        />
                    </div>

                    <div className="ai-settings-field">
                        <label htmlFor="ai-max-messages">
                            Maximum Conversation Messages
                        </label>
                        <input
                            id="ai-max-messages"
                            type="number"
                            name="maxMessage"
                            min="2"
                            max="50"
                            value={formData.maxMessage}
                            onChange={handleChange}
                            required
                        />
                        <span>Allowed range: 2 to 50 messages per conversation.</span>
                    </div>

                    <div className="ai-settings-field">
                        <label htmlFor="ai-suggested-questions">
                            Suggested Questions
                        </label>
                        <textarea
                            id="ai-suggested-questions"
                            value={questionText}
                            onChange={(event) => setQuestionText(event.target.value)}
                            rows={4}
                            placeholder={"Show me products under $1,000\nRecommend products for me"}
                        />
                        <span>Enter one question per line, up to 10 questions.</span>
                    </div>
                </div>
            </div>

            <div className="ai-settings-card-footer">
                <button
                    type="submit"
                    disabled={saving}
                    className="ai-management-primary-button"
                >
                    <Save size={16} />
                    {saving ? "Saving..." : "Save AI Settings"}
                </button>
            </div>
        </form>
    );
};

export default AISettingsForm;
