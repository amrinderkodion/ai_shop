// src/components/AgentSuggestedProducts.jsx

import { Link, useRouteContext  } from "@tanstack/react-router"; 
import { useProductContext } from "../contexts/ProductContext";
// Assuming useOutletContext is available via this import in your setup

export default function AgentSuggestedProducts() {
  // Get the shared state from AppLayout
  // This structure must match the object passed to the <Outlet context={{...}} /> prop in AppLayout.jsx
  const { suggestedProducts: products, setSuggestedProducts } = useProductContext();


  // Do not render this component if there are no suggested products.
  if (products.length === 0) {
    return null; 
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl shadow-md">
        <h1 className="text-xl font-bold text-blue-800">
          Agent Suggestions
        </h1>
        <button
          onClick={() => setSuggestedProducts([])} // Clear the products
          className="text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 py-2 px-4 rounded-full transition"
          aria-label="Clear suggestions"
        >
          &times; Clear Suggestions
        </button>
      </div>
      
      <p className="mb-6 text-gray-700">
          The chat agent found these {products.length} products for you.
      </p>

      {/* Product Grid (based on Shop.jsx structure) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {products.map((p) => (
          <Link
            key={p.id}
            to="/products/$productId"
            params={{ productId: p.id }}
            className="rounded-2xl border shadow hover:shadow-lg transition p-4 flex flex-col"
          >
            <img
              src={p.image || 'https://via.placeholder.com/300x200?text=No+Image'} // Added placeholder fallback
              alt={p.name}
              className="w-full h-48 object-cover rounded-xl mb-4"
            />
            <h2 className="text-lg font-semibold">{p.name}</h2>
            <p className="text-gray-600 text-sm line-clamp-2">{p.description}</p>
            <p className="mt-auto font-bold text-blue-600">${p.price}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}