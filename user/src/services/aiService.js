
import api from "./api";

// Send message to AI
export const sendAIMessage = async (message, conversationId = null) => {
  const response = await api.post("/ai/chat", {
    message,
    conversationId,
  });

  return response.data;
};

// Get AI chat history
export const getAIChatHistory = async () => {
  const response = await api.get("/ai/history");

  return response.data;
};

// Clear AI chat history
export const clearAIChatHistory = async () => {
  const response = await api.delete("/ai/history");

  return response.data;
};
