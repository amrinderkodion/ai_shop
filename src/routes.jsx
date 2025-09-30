import {
  createRouter,
  createRootRoute,
  createRoute,
} from "@tanstack/react-router";

import AppLayout from "./layouts/AppLayout";
import CrudFeature from "./features/CrudFeature";
import Shop from "./pages/Shop";
import ProductPage from "./pages/ProductPage";
import Dashboard from "./pages/Dashboard";
import { resources } from "./api/resources";

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: Dashboard,
});


const rootRoute = createRootRoute({
  component: AppLayout, // Wraps all pages with layout
});

// ✅ Existing CRUD routes
const usersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/users",
  component: () => (
    <CrudFeature
      resourceKey="users"
      endpoint={resources.users.endpoint}
      fields={resources.users.fields}
    />
  ),
});

const productsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/products",
  component: () => (
    <CrudFeature
      resourceKey="products"
      endpoint={resources.products.endpoint}
      fields={resources.products.fields}
    />
  ),
});

const ordersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/orders",
  component: () => (
    <CrudFeature
      resourceKey="orders"
      endpoint={resources.orders.endpoint}
      fields={resources.orders.fields}
    />
  ),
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
  usersRoute,
  productsRoute,
  ordersRoute,
  shopRoute,
  productDetailRoute, // <-- must come after productsRoute (to avoid conflict)
  dashboardRoute
]);

export const router = createRouter({ routeTree });
