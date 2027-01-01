
import { useEffect, useRef, useState } from "react";
import "./ai.css";

import {
  Bot,
  X,
  Send,
  Sparkles,
  Trash2,
  LoaderCircle,
  Minimize2,
  MessageCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  sendAIMessage,
  getAIChatHistory,
  clearAIChatHistory,
} from "../../services/aiService";

import AIChatMessage from "./AIChatMessage";
import AISuggestedQuestions from "./AISuggestedQuestions";

const welcomeMessage = {
  role: "assistant",
  content:
    "Hello! Welcome to Shopora. I'm your AI assistant. Tell me what you're looking for, and I'll help you find suitable products.",
};

const AIChatWidget = ({ fullPage = false }) => {
  const [isOpen, setIsOpen] = useState(fullPage);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([welcomeMessage]);
  const [conversationId, setConversationId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);

  const messageEndRef = useRef(null);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const data = await getAIChatHistory();

        if (!active) return;

        const conversations = data.conversations || [];
        const latest = conversations[0];

        if (latest?.messages?.length) {
          setConversationId(latest._id);

          setMessages([
            welcomeMessage,
            ...latest.messages.map((item) => ({
              role: item.role,
              content: item.content,
              products: [],
            })),
          ]);
        }
      } catch (error) {
        if (active && error.response?.status !== 401) {
          console.error("AI history error:", error);
        }
      } finally {
        if (active) setHistoryLoading(false);
      }
    };

    loadHistory();

    return () => {
      active = false;
    };
  }, []);

  const handleSend = async (question = input) => {
    const message = question.trim();

    if (!message || loading || historyLoading) return;

    if (message.length > 1000) {
      toast.error("Message cannot exceed 1000 characters.");
      return;
    }

    setInput("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: message,
      },
    ]);

    setLoading(true);

    try {
      const data = await sendAIMessage(message, conversationId);

      setConversationId(data.conversationId);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
          products: data.products || [],
        },
      ]);
    } catch (error) {
      console.error("AI Chat Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Unable to connect to Shopora AI. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (loading) return;

    try {
      await clearAIChatHistory();

      setMessages([welcomeMessage]);
      setConversationId(null);

      toast.success("Chat history cleared.");
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Unable to clear chat history."
      );
    }
  };

  const chatContent = (
    <>
      <div className="ai-chat-header">
        <div className="ai-chat-header-info">
          <div className="ai-header-avatar">
            <Bot size={23} />
          </div>

          <div>
            <h3>Shopora AI Assistant</h3>
            <span>
              <span className="ai-online-dot" />
              Your shopping companion
            </span>
          </div>
        </div>

        <div className="ai-chat-actions">
          <button
            type="button"
            title="Clear conversation"
            disabled={loading}
            onClick={handleClear}
          >
            <Trash2 size={18} />
          </button>

          {!fullPage && (
            <button
              type="button"
              title="Minimize"
              onClick={() => setIsOpen(false)}
            >
              <Minimize2 size={18} />
            </button>
          )}

          {fullPage && (
            <button
              type="button"
              title="Close chat"
              onClick={() => window.history.back()}
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="ai-chat-body">
        {historyLoading ? (
          <div className="ai-loading-history">
            <LoaderCircle className="ai-spinner" size={24} />
            Loading conversation...
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <AIChatMessage
                key={`${index}-${message.role}`}
                message={message}
              />
            ))}

            {messages.length === 1 && (
              <AISuggestedQuestions
                onSelect={handleSend}
                disabled={loading}
              />
            )}

            {loading && (
              <div className="ai-typing">
                <Bot size={18} />
                <span>Shopora AI is thinking...</span>
                <LoaderCircle
                  size={17}
                  className="ai-spinner"
                />
              </div>
            )}

            <div ref={messageEndRef} />
          </>
        )}
      </div>

      <form
        className="ai-chat-input-area"
        onSubmit={(event) => {
          event.preventDefault();
          handleSend();
        }}
      >
        <input
          type="text"
          placeholder="Ask me anything about products..."
          value={input}
          maxLength={1000}
          disabled={loading || historyLoading}
          onChange={(event) => setInput(event.target.value)}
        />

        <button
          type="submit"
          disabled={!input.trim() || loading || historyLoading}
          title="Send message"
        >
          {loading ? (
            <LoaderCircle className="ai-spinner" size={19} />
          ) : (
            <Send size={19} />
          )}
        </button>
      </form>

      <div className="ai-chat-footer">
        Powered by Shopora AI - Product information from Shopora
      </div>
    </>
  );

  if (fullPage) {
    return (
      <div className="ai-full-page">
        <div className="ai-full-page-heading">
          <div>
            <span>
              <Sparkles size={16} /> SMART SHOPPING
            </span>
            <h1>Your Personal AI Shopping Assistant</h1>
            <p>
              Find products, explore options and get shopping
              recommendations.
            </p>
          </div>
        </div>

        <div className="ai-full-chat">{chatContent}</div>
      </div>
    );
  }

  return (
    <div className="ai-widget-container">
      {isOpen ? (
        <div className="ai-floating-chat">{chatContent}</div>
      ) : (
        <button
          type="button"
          className="ai-floating-button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Shopora AI Assistant"
        >
          <MessageCircle size={25} />
          <span>Ask AI</span>
        </button>
      )}
    </div>
  );
};

export default AIChatWidget;
