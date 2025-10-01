// src/contexts/ProductContext.js

import { createContext, useContext } from 'react';

// 1. Create the Context object with default/initial values
const ProductContext = createContext({
  suggestedProducts: [],
  setSuggestedProducts: () => {}, // Placeholder function
});

// 2. Create a custom hook for easy consumption
export const useProductContext = () => {
  const context = useContext(ProductContext);
  // Optional: add a check to ensure the hook is used inside the Provider
  if (context === undefined) {
    throw new Error('useProductContext must be used within a ProductContextProvider');
  }
  return context;
};

export default ProductContext;