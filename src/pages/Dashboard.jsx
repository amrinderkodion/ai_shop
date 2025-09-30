// Dashboard.jsx
import React from "react";
import { useQuery } from "@tanstack/react-query";
import client from "../api/client";
import Analytics from "../components/analytics";
import Chat from "../components/chat";
import Reports from "../components/Reports";

const axios = client;
const fetchUsers = async () => {
  const res = await axios.get("/users");
  return res.data; // Make sure this is an array
};

const fetchProducts = async () => {
  const res = await axios.get("/products");
  return res.data; // Make sure this is an array
};

const fetchOrders = async () => {
  const res = await axios.get("/orders");
  return res.data; // Make sure this is an array
};

export default function Dashboard() {
  // Fetch data
  const { data: users = [], isLoading: usersLoading, error: usersError } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });

  const { data: products = [], isLoading: productsLoading, error: productsError } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
  });

  const { data: orders = [], isLoading: ordersLoading, error: ordersError } = useQuery({
    queryKey: ["orders"],
    queryFn: fetchOrders,
  });

  // Loading / error states
  if (usersLoading || productsLoading || ordersLoading) return <div>Loading dashboard...</div>;
  if (usersError || productsError || ordersError) return <div>Error loading dashboard data!</div>;

  // Dashboard calculations
  // Ensure products is an array before using reduce
  const totalProductsValue = Array.isArray(products)
    ? products.reduce((sum, product) => sum + (product.price || 0), 0)
    : 0;

  const totalOrdersValue = Array.isArray(orders)
    ? orders.reduce((sum, order) => sum + (order.total || 0), 0)
    : 0;


  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="p-4 bg-gray-100 rounded shadow">
          <h2 className="text-lg font-semibold">Users</h2>
          <p className="text-xl">{users.length}</p>
        </div>

        <div className="p-4 bg-gray-100 rounded shadow">
          <h2 className="text-lg font-semibold">Products</h2>
          <p className="text-xl">{products.length}</p>
          <p>Total Value: ${totalProductsValue.toFixed(2)}</p>
        </div>

        <div className="p-4 bg-gray-100 rounded shadow">
          <h2 className="text-lg font-semibold">Orders</h2>
          <p className="text-xl">{orders.length}</p>
          <p>Total Value: ${totalOrdersValue.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <Analytics/>
        <Chat/>
        <br/>
        <Reports/>
        <h2 className="text-lg font-semibold mb-2">Recent Orders</h2>
        <ul>
            {Object.values(orders || {}).map((order, index) => {
                const key = order.id ?? index; // fallback to index if id is missing
                return (
                <li key={key}>
                    Order #{order.id} - Total: ${order.total} - User ID: {order.userId}
                </li>
                );
            })}
        </ul>
      </div>
    </div>
  );
}
