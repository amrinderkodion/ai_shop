// src/layouts/AppLayout.jsx
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import ChatWidget from "../components/ChatWidget";
// Import the new component
import AgentSuggestedProducts from "../components/AgentSuggestedProducts"; // <--- NEW IMPORT
import { default as ProductContext } from "../contexts/ProductContext";


export default function AppLayout() {
  const { location } = useRouterState();
  const pathname = location.pathname;

  // Global chat widget view state so it persists across pages
  const [globalView, setGlobalView] = useState("widget");
  const isFullPage = globalView === "fullpage";
  const toggleFullPage = () => setGlobalView(isFullPage ? "widget" : "fullpage");

  // Global state for agent-suggested products
  const [suggestedProducts, setSuggestedProducts] = useState([]); // <--- NEW STATE

  // Helper to add active styling
  const getLinkClass = (path) => {
    const isActive = pathname === path || pathname.startsWith(path + "/");
    return `transition hover:text-blue-600 ${
      isActive ? "text-blue-600 font-semibold" : "text-gray-600"
    }`;
  };


  // Determine if we should show the suggested products view
  const isShopRoute = pathname === "/shop";
  const showSuggestions = isShopRoute && suggestedProducts.length > 0;

  const contextValue = { suggestedProducts, setSuggestedProducts }; // <--- CONTEXT VALUE

  // Function to pass to ChatWidget to update the state
  const handleAgentProducts = (products) => {
    setSuggestedProducts(products);
    // Optional: If products are suggested, ensure the widget is open/not minimized
    if (products.length > 0 && globalView === "widget") {
        // You would need to pass a setter for isMinimized state in ChatWidget 
        // up to AppLayout, but let's keep it simple for now and rely on user closing it.
    }
  };

  return (
    <ProductContext.Provider value={contextValue}>
      <div className="min-h-screen bg-gray-50 p-4">
        <nav className="flex gap-4 mb-4">
          <Link to="/shop" className={getLinkClass("/shop")}>Shop</Link>
          <Link to="/users" className={getLinkClass("/users")}>Users</Link>
          <Link to="/products" className={getLinkClass("/products")}>Products</Link>
          <Link to="/orders" className={getLinkClass("/orders")}>Orders</Link>
        </nav>
        
        {/* Conditionally render Agent Suggestions or the current route's Outlet */}
        {showSuggestions ? (
          // Pass state setters to AgentSuggestedProducts via OutletContext
          <AgentSuggestedProducts context={{ suggestedProducts, setSuggestedProducts }} /> // <--- NEW RENDER
        ) : (
          // Pass the product state/setter context to Outlet, which will be received by Shop.jsx
          // This is necessary because Shop.jsx might still need 'setSuggestedProducts' to clear the list.
          <Outlet context={{ suggestedProducts, setSuggestedProducts }} />
        )}

        {/* Pass handler to ChatWidget */}
        <ChatWidget 
          isFullPage={isFullPage} 
          onToggleFullPage={toggleFullPage} 
          onAgentProducts={handleAgentProducts} // <--- NEW PROP
        />
      </div>
    </ProductContext.Provider>
  );
}
