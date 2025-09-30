import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from "fs";
import path from "path";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config();

const rootDir = path.resolve(path.join(import.meta.dirname, ".."));
const dbPath = path.join(rootDir, "db.json");
const imagesDir = path.join(rootDir, "public", "images");

const countArg = process.argv.find(arg => arg.startsWith("--count="));
const count = countArg ? parseInt(countArg.split("=")[1], 10) : 3;

if (!process.env.GEMINI_API_KEY) {
  console.error("❌ Missing GEMINI_API_KEY. Please set it in a .env file at project root.");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// Ensure public/images exists at project root
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

// ✅ Fetch free, relevant image from Unsplash and save locally
async function downloadUnsplashImage(productName) {
  if (!process.env.UNSPLASH_ACCESS_KEY) {
    console.warn("⚠️ No UNSPLASH_ACCESS_KEY found in .env. Using placeholder.");
    return "https://placehold.co/600x600?text=No+Image";
  }

  try {
    const query = encodeURIComponent(productName);
    const apiUrl = `https://api.unsplash.com/search/photos?query=${query}&per_page=1&client_id=${process.env.UNSPLASH_ACCESS_KEY}`;

    const res = await fetch(apiUrl);
    if (!res.ok) throw new Error(`Unsplash API error ${res.status}`);
    const data = await res.json();

    if (!data.results || data.results.length === 0) {
      console.warn(`⚠️ No image found for "${productName}". Using placeholder.`);
      return "https://placehold.co/600x600?text=No+Image";
    }

    const imageUrl = data.results[0].urls.small;
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) throw new Error(`Failed to download image`);

    const buffer = await imgRes.arrayBuffer();
    const safeName = productName.toLowerCase().replace(/\s+/g, "-");
    const imagePath = path.join(imagesDir, `${safeName}.jpg`);
    fs.writeFileSync(imagePath, Buffer.from(buffer));

    return `/images/${safeName}.jpg`;
  } catch (err) {
    console.error(`❌ Failed to fetch Unsplash image for "${productName}":`, err.message);
    return "https://placehold.co/600x600?text=No+Image";
  }
}


async function generateDummyData() {
  const schema = {
    users: {
      endpoint: "/users",
      fields: [{ name: "name", label: "Name", type: "text" }],
    },
    products: {
      endpoint: "/products",
      fields: [
        { name: "name", label: "Product Name", type: "text" },
        { name: "price", label: "Price", type: "number" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "category", label: "Category", type: "text" },
        { name: "tags", label: "Tags", type: "array" },
        { name: "image", label: "Image URL", type: "text" },
      ],
    },
    orders: {
      endpoint: "/orders",
      fields: [
        {
          name: "userId",
          label: "User ID",
          type: "number",
          relation: { resource: "users", valueKey: "id", labelKey: "name" },
        },
        { name: "total", label: "Total Amount", type: "number" },
        {
          name: "products",
          label: "Products",
          type: "text",
          relation: {
            resource: "products",
            valueKey: "id",
            labelKey: "name",
            isArray: true,
          },
        },
      ],
    },
  };

  const prompt = `
Generate dummy data as valid JSON for this schema:
${JSON.stringify(schema, null, 2)}

Rules:
- Include ${count} new users, ${count} new products, ${count} new orders.
- Products must include realistic descriptions (2-3 sentences), a single category, and 3-5 tags.
- Use descriptive product names (e.g. "Wireless Mechanical Keyboard").
- Orders must reference users by userId.
- Orders.products must be an array of product IDs.
- Keep numbers realistic (price 5-500, totals should match products).
- Output JSON only, no explanation text.
`;

  const result = await model.generateContent(prompt);
  let text = result.response.text();

  text = text.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\n/, "").replace(/\n```$/, "");
  }

  let newData;
  try {
    newData = JSON.parse(text);
  } catch (err) {
    console.error("❌ Gemini returned invalid JSON after cleanup:", text);
    process.exit(1);
  }

  // Read db.json or initialize
  let existingData = {};
  if (fs.existsSync(dbPath)) {
    existingData = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
  }

  existingData.users ??= [];
  existingData.products ??= [];
  existingData.orders ??= [];

  // Get last IDs
  const lastUserId = existingData.users.at(-1)?.id ?? 0;
  const lastProductId = existingData.products.at(-1)?.id ?? 0;
  const lastOrderId = existingData.orders.at(-1)?.id ?? 0;

  const productIdMap = {};
  for (let i = 0; i < newData.products.length; i++) {
    const p = newData.products[i];
    const oldId = p.id;
    const newId = lastProductId + i + 1;
    p.id = newId;
    productIdMap[oldId] = newId;

    // ✅ Fetch and save image locally
    p.image = await downloadUnsplashImage(p.name);

    existingData.products.push(p);
  }

  const userIdMap = {};
  for (let i = 0; i < newData.users.length; i++) {
    const u = newData.users[i];
    const oldId = u.id;
    const newId = lastUserId + i + 1;
    u.id = newId;
    userIdMap[oldId] = newId;
    existingData.users.push(u);
  }

  for (let i = 0; i < newData.orders.length; i++) {
    const o = newData.orders[i];
    o.id = lastOrderId + i + 1;
    if (userIdMap[o.userId]) o.userId = userIdMap[o.userId];
    if (Array.isArray(o.products)) {
      o.products = o.products.map(pid => productIdMap[pid] ?? pid);
    }
    existingData.orders.push(o);
  }

  fs.writeFileSync(dbPath, JSON.stringify(existingData, null, 2), "utf-8");
  console.log(`✅ Appended ${count} records (users, products, orders) with Unsplash images.`);
}

generateDummyData().catch(console.error);
