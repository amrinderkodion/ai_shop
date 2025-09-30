export const resourceSchema = {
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