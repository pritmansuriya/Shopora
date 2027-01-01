import {Bot, User} from "lucide-react";
import AIProductCard from "./AIProductCard";

const AIChatMessage = ({ message }) => {
    const isAssistant = message.role === "assistant";

    return (
        <div 
            className={`ai-message ${
                isAssistant ? "ai-message-assistant" : "ai-message-user"
            }`}
        >
            <div className="ai-message-avatar">
                {isAssistant ? <Bot size={19} /> : <User size={19} />}
            </div>

            <div className="ai-message-content">
                <span className="ai-message-author">
                    {isAssistant ? "Shopora AI" : "You"}
                </span>

                <div className="ai-message-bubble">
                    {message.content}
                </div>

                {isAssistant && message.products?.length > 0 && (
                    <div className="ai-product-list">
                        {message.products.map((product) => (
                            <AIProductCard
                                key={product.id || product._id}
                                product={product}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AIChatMessage;