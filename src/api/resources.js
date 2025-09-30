import client from "./client";

export const resources = {
  users: {
    endpoint: "/users",
    fields: [
      { name: "name", label: "Name", type: "text" }
    ],
  },
  products: {
    endpoint: "/products",
    fields: [
      { name: "name", label: "Product Name", type: "text" },
      { name: "price", label: "Price", type: "number" }
    ],
  },
  orders: {
    endpoint: "/orders",
    fields: [
      { name: "userId", label: "User ID", type: "number", relation: { resource: "users", valueKey: "id", labelKey: "name" } },
      { name: "total", label: "Total Amount", type: "number" },
      { name: "products", label: "Products", type: "text", relation: { resource: "products", valueKey: "id", labelKey: "name", isArray: true } } // for now just manual entry
    ]
  }
};

// CRUD API helpers
export const api = {
  fetch: (endpoint) => async () => (await client.get(endpoint)).data,
  create: (endpoint) => async (data) => (await client.post(endpoint, data)).data,
  update: (endpoint) => async (data) =>
    (await client.put(`${endpoint}/${data.id}`, data)).data,
  remove: (endpoint) => async (id) => (await client.delete(`${endpoint}/${id}`)).data,
};
