// frontend/src/ChatWidget.jsx

import { useState, useRef, useEffect } from 'react';

const ChatWidget = ({ isFullPage = false, onToggleFullPage, onAgentProducts }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(!isFullPage);

  const messagesEndRef = useRef(null);

  useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Lock background scroll when in full-screen mode
  useEffect(() => {
    if (isFullPage) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isFullPage]);



  // --- (Chat logic remains the same) ---
  const sendMessage = async () => {
    if (input.trim() === '') return;
    const userMessage = { sender: 'user', text: input };
    const historyToSend = messages;
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    const currentInput = input; 
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:3001/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: currentInput, history: historyToSend }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      let agentResponseText;
      let agentProducts = []; // <--- NEW: Initialize array for structured products

      // 2. NEW LOGIC: Check for structured JSON response
      if (data.response && typeof data.response === 'object' && !Array.isArray(data.response) && data.response.text) {
          agentResponseText = data.response.text;
          if (Array.isArray(data.response.products)) {
              agentProducts = data.response.products;
          }
      } 

      if (data.response && typeof data.response === 'object' && data.response.text) {
        // Case 1: Successful product search (JSON object with 'text' and 'products' keys)
          agentResponseText = data.response.text;
      } else if (typeof data.response === 'string') {
          // Case 2: Standard string response (e.g., SQL result or simple chat)
          agentResponseText = data.response;
      } else {
          // Case 3: Error or unexpected format. Change the string here:
          agentResponseText = "I apologize, but I received an incomplete or invalid response. Could you please try rephrasing your request?"; // <--- CHANGE THIS MESSAGE
      }
    

      setMessages((prevMessages) => [...prevMessages, { sender: 'agent', text: agentResponseText }]);

      // 3. NEW LOGIC: Pass structured products to the handler prop
      if (agentProducts.length > 0 && onAgentProducts) {
          onAgentProducts(agentProducts);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prevMessages) => [...prevMessages, { sender: 'agent', text: 'Error: Could not connect to the agent.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !loading) {
      sendMessage();
    }
  };
  // ------------------------------------

  const toggleWidget = () => {
    setIsMinimized(prev => !prev);
  };
  
  const getContainerClasses = () => {
    if (isFullPage) {
      return "fixed inset-0 z-[9999] w-screen h-screen bg-white flex flex-col";
    }
    // ENHANCED WIDGET VIEW: Added border-t-8 for a top accent, fixed size, and stronger shadow.
    return "fixed bottom-6 right-6 z-50 h-[400px] w-80 flex flex-col shadow-2xl rounded-xl overflow-hidden bg-white border-blue-600";
  };
  
  // 1. Minimized Icon View (No change)
  if (isMinimized && !isFullPage) {
    return (
      <div 
        onClick={toggleWidget} 
        // ENHANCED MINIMIZED ICON: Moved slightly higher/right to accommodate a typical bottom margin.
        className="fixed bottom-6 right-6 z-50 p-4 bg-blue-600 text-white rounded-full shadow-lg cursor-pointer hover:bg-blue-700 transition duration-150"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M16 14H8m12-4a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h4l2 3h4a2 2 0 012 2v2z" />
        </svg>
      </div>
    );
  }

  // 2. Small Widget / 3. Full-Page View
  return (
    <div className={getContainerClasses()}>
      {/* Header with Title and Buttons */}
      <header 
        className={`p-1 sm:p-1 font-bold flex justify-between items-center transition duration-200 shadow-sm
          ${isFullPage 
            ? 'text-xl text-gray-800 border-b border-gray-200 bg-white' 
            : 'text-lg bg-blue-600 text-white'}`
        }
      >
        <div className="flex items-center gap-2">
          <span>LangChain Agent Chat</span>
        </div>

        <div className='flex items-center space-x-2'>
            {/* Fullscreen/Minimize Button (icon only) */}
            {onToggleFullPage && (
              <button
                onClick={() => {
                  if (isFullPage) {
                    setIsMinimized(false);
                  }
                  onToggleFullPage();
                }}
                aria-label={isFullPage ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title={isFullPage ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                className={`${isFullPage ? 'bg-purple-500 hover:bg-purple-600 text-white' : 'bg-white text-blue-600 hover:bg-gray-100'}
                           inline-flex items-center justify-center h-9 w-9 rounded-full transition duration-150 shadow-sm`}
              >
                {isFullPage ? (
                  // Compress/exit fullscreen icon
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 4H5v4M5 5l6 6M15 20h4v-4M19 19l-6-6" />
                  </svg>
                ) : (
                  // Expand/fullscreen icon
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 9V5h4M5 5l6 6M20 15v4h-4M19 19l-6-6" />
                  </svg>
                )}
              </button>
            )}

            {/* Minimize/Close Button (only in Widget mode) */}
            {!isFullPage && (
              <button
                onClick={toggleWidget}
                aria-label="Minimize"
                title="Minimize"
                className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition duration-150 ml-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
        </div>
      </header>

      {/* Message Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50"> {/* Added a light gray background */}
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-3 rounded-2xl shadow-sm max-w-[75%] ${msg.sender === 'user' 
                ? 'bg-blue-600 text-white rounded-br-md'
                : 'bg-white text-gray-800 border border-gray-200 rounded-tl-md'}`
            }>
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="p-3 rounded-xl bg-gray-200 text-gray-700 animate-pulse">
              Agent is thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className={`p-3 bg-white ${!isFullPage ? 'rounded-b-xl' : 'border-t border-gray-200'} flex`}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          // ENHANCED INPUT: Better placeholder color, focus ring, and smoother corners.
          className="flex-1 p-3 border border-gray-300 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 placeholder-gray-500 shadow-sm"
          placeholder="Ask me about users, products, or orders..."
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          aria-label={loading ? 'Sending…' : 'Send message'}
          title={loading ? 'Sending…' : 'Send'}
          className="ml-2 h-11 w-11 inline-flex items-center justify-center bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 transition duration-150 disabled:bg-gray-400 shadow-sm"
        >
          {loading ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
              <path d="M3.105 2.289a.75.75 0 0 0-.826.96l1.448 4.34a.75.75 0 0 0 .584.536l8.807 1.845-.375 2.259-8.807-1.845a.75.75 0 0 0-.584.536l-1.448 4.34a.75.75 0 0 0 .826.961l16.126-7.319a.75.75 0 0 0 0-1.358L3.105 2.289Z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

export default ChatWidget;