// src/api/db.js
import axios from "axios";

const db = axios.create({ baseURL: "http://localhost:3000" });

export const fetchOrders = async () => {
  const res = await db.get("/orders");
  return res.data;
};

export const fetchUsers = async () => {
  const res = await db.get("/users");
  return res.data;
};
