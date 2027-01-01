import { Sparkles } from "lucide-react";

const questions = [
    "Show me products under $1,000",
    "Recommend products for me",
    "Show me discounted products",
    "Help me find a product",
];


const AISuggestedQuestions = ({ onSelect, disabled }) => {
    return (
        <div className="ai-suggestions">
            <div className="ai-suggestions-heading">
                <Sparkles size={16} />
                Suggested questions
            </div>

            <div className="ai-suggestions-list">
                {questions.map((question) => (
                    <button
                        type="button"
                        key={question}
                        disabled={disabled}
                        onClick={() => onSelect(question)}
                    >
                        {question}
                    </button> 
                ))}
            </div>
        </div>
    );
};

export default AISuggestedQuestions;