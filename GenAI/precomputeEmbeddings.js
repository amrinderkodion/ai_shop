import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, "../db.json");
const db = JSON.parse(fs.readFileSync(dbPath, "utf-8"));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function main() {
  const model = genAI.getGenerativeModel({ model: "text-embedding-004" });

  for (let product of db.products) {
    if (product.embedding) {
      console.log(`Skipping product ${product.id} (already has embedding)`);
      continue;
    }

    console.log(`Generating embedding for product: ${product.name}`);
    const result = await model.embedContent(product.name);
    product.embedding = result.embedding.values; // Store array of floats
  }

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
  console.log("✅ Embeddings added to db.json");
}

main().catch(console.error);
