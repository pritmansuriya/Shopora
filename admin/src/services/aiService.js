import API from "./api";

// GET AI SETTINGS

export const getAISettings = async () => {
    const response = await API.get("/admin/ai/settings");
    return response.data;
};

// UPDATE AI SETTINGS
    
export const updateAISettings = async (settings) => {
    const response = await API.put(
        "/admin/ai/settings",
        settings
    );

    return response.data;
};

// GET AI ANALYTICS

export const getAIAnalytics = async () => {
    const response = await API.get("/admin/ai/analytics");
    return response.data;
};

// GET CUSTOMER CONVERSACTIONS

export const getAIConversations = async () => {
    const response = await API.get("/admin/ai/conversactions");
    return response.data;
};