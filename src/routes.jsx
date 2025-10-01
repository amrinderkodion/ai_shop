import {
  createRouter,
  createRootRoute,
  createRoute,
} from "@tanstack/react-router";

import AppLayout from "./layouts/AppLayout";
import Shop from "./pages/Shop";
import ProductPage from "./pages/ProductPage";

const rootRoute = createRootRoute({
  component: AppLayout, // Wraps all pages with layout
});

// ✅ New Shop page
const shopRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/shop",
  component: Shop,
});

// ✅ New Product Details page with dynamic param
const productDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/products/$productId",
  component: ProductPage,
});

// Build route tree with all routes
const routeTree = rootRoute.addChildren([
  shopRoute,
  productDetailRoute, // <-- must come after productsRoute (to avoid conflict)
]);

export const router = createRouter({ routeTree });
