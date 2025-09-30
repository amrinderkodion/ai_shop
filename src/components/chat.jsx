import { useState } from "react";
import { sendMessageToAI } from "../api/ai";

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    const response = await sendMessageToAI(input);
    setMessages([
      ...messages,
      { user: input },
      { ai: response.reply } // unwrap the reply string
    ]);
    setInput("");
  };
  

  return (
    <div className="flex flex-col gap-2">
      <div className="border p-2 h-64 overflow-auto">
        {messages.map((m, i) => (
          <div key={i} className={m.user ? "text-right" : "text-left"}>
            {m.user || m.ai}
          </div>
        ))}
      </div>
      <input
        className="border p-1"
        value={input}
        onChange={e => setInput(e.target.value)}
      />
      <button onClick={sendMessage} className="bg-blue-500 text-white p-1 mt-1">
        Send
      </button>
    </div>
  );
}
