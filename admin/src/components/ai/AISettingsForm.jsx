import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { updateAISettings } from "../../services/aiService";

const defaultSettings = {
    isEnabled: true,
    assistantName: "Shopora AI Assistant",
    welcomeMessage: "Hello! Welcome to Shopora. How can I help you today?",
    model: "gemini-3.5-flash-lite",
    maxMessage: 20,
    suggestedQuestion: [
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
        defaultSettings.suggestedQuestion.join("\n")
    );

    useEffect(() => {
        if (!settings) return;

        const updatedSettings = {
            ...defaultSettings,
            ...settings,
            model: settings.model?.startsWith("gemini-") &&
                settings.model !== "gemini-2.5-flash"
                ? settings.model
                : defaultSettings.model,
        };

        setFormData(updatedSettings);

        setQuestionText(
            (updatedSettings.suggestedQuestion || []).join("\n")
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

        const suggestedQuestion = questionText
            .split("\n")
            .map((question) => question.trim())
            .filter(Boolean);

        if (!formData.assistantName.trim()) {
            toast.error("Please enter an asistant name.");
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

        if (suggestedQuestion.length > 10) {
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
                suggestedQuestion,
            };

            const response = await updateAISettings(payload);

            toast.success(
                response.message || "AI settings updated successfully!"
            );

            onUpdated?.(response.settings || payload);
        }
        catch (error) {
            toast.error(
                error.response?.data?.message ||
                "Failed to update AI settings."
            );
        }
        finally {
            setSaving(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-5"
        >
            <div>
                <h2 className="text-lg font-semibold text-gray-800">
                    AI Assistant Settings
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                    Manage your Shopora customer AI assistant.
                </p>
            </div>

            {/* Emable / Disable */}
            <div className="flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-lg">
                <div>
                    <h3 className="font-medium text-gray-800">
                        AI Assistant Status
                    </h3>

                    <p className="text-sm text-gray-500">
                        Enable or disbale the customer AI Assistant.
                    </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                    <input
                        type="checkbox"
                        name="isEnabled"
                        checked={Boolean(formData.isEnabled)}
                        onChange={handleChange}
                        className="sr-only peer"
                    />

                    <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:bg-purple-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:border-gray-300 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                </label>
            </div>

            {/* Assistant Name */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assiatant Name
                </label>

                <input
                    type="text"
                    name="assistantName"
                    value={formData.assistantName}
                    onChange={handleChange}
                    maxLength={100}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Shopora AI Assistant"
                />
            </div>

            {/* Welcome Message */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Welcome Message
                </label>

                <textarea
                    name="welcomeMessage"
                    value={formData.welcomeMessage}
                    onChange={handleChange}
                    rows={3}
                    maxLength={1000}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                    placeholder="Enter welcome message..."
                />
            </div>

            {/* Model */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Gemini Model
                </label>

                <input
                    type="text"
                    name="model"
                    value={formData.model}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2
                    focus:ring-purple-500"
                    placeholder="gemini-3.5-flash-lite"
                />

                <p className="text-xs text-gray-500 mt-1">
                    Enter a model available to your Gemini API account.
                </p>
            </div>

            {/* Maximum Messages */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Maximum Conversation Messages
                </label>

                <input
                    type="number"
                    name="maxMessage"
                    min="2"
                    max="50"
                    value={formData.maxMessage}
                    onChange={handleChange}
                    required
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500"
                />

                <p className="text-xs text-gray-50 mt-1">
                    Allowed range: 2 to 50 mesages per conversation.
                </p>
            </div>

            {/* Suggested Questions */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Suggested Questions
                </label>

                <textarea
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                    placeholder={"Show me products under $1,000\nRecommend products for me"}
                />

                <p className="text-xs text-gray-500 mt-1">
                    Enter one question per line. Maximum 10 questions.
                </p>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg
                    font-medium transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {saving ? "Saving..." : "Save AI Settings"}
                </button>
            </div>
        </form>
    );
};

export default AISettingsForm;