// src/api/ai.js
import axios from "axios";

const gemini = axios.create({
  baseURL: "http://localhost:4000",
});

export const sendMessageToAI = async (message) => {
  const res = await gemini.post("/chat", { message });
  return res.data;
};

export const getAIAnalytics = async () => {
  const res = await gemini.get("/analytics");
  return res.data;
};

export const generateAIReport = async (params) => {
  const res = await gemini.post("/report", params, { responseType: "blob" });
  return res.data;
};
