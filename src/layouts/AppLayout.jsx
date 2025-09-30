// src/layouts/AppLayout.jsx
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import ChatWidget from "../components/ChatWidget";

export default function AppLayout() {
  const { location } = useRouterState();
  const pathname = location.pathname;

  // Global chat widget view state so it persists across pages
  const [globalView, setGlobalView] = useState("widget");
  const isFullPage = globalView === "fullpage";
  const toggleFullPage = () => setGlobalView(isFullPage ? "widget" : "fullpage");

  // Helper to add active styling
  const getLinkClass = (path) => {
    const isActive = pathname === path || pathname.startsWith(path + "/");
    return `transition hover:text-blue-600 ${
      isActive ? "text-blue-600 font-semibold" : "text-gray-600"
    }`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <nav className="flex gap-4 mb-4">
        <Link to="/shop" className={getLinkClass("/shop")}>Shop</Link>
        <Link to="/users" className={getLinkClass("/users")}>Users</Link>
        <Link to="/products" className={getLinkClass("/products")}>Products</Link>
        <Link to="/orders" className={getLinkClass("/orders")}>Orders</Link>
      </nav>
      <Outlet /> {/* This renders the current route's component */}

      {/* Persistent ChatWidget across all pages */}
      <ChatWidget isFullPage={isFullPage} onToggleFullPage={toggleFullPage} />
    </div>
  );
}
