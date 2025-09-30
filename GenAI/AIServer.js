import express from "express";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import cors from "cors";
// --- PostgreSQL Import ---
import { Client } from 'pg'; 
// --------------------

dotenv.config();

const __filename = fileURLToPath(import.meta.url);

const app = express();
app.use(cors());
app.use(express.json()); // Add this to parse JSON bodies

const port = 4000;

// --- POSTGRESQL CONFIGURATION & CLIENT ---
const config = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 5432, 
};

// Create the client connection (using Client for simplicity)
const client = new Client(config);

// Connect once at startup
(async () => {
    try {
        await client.connect();
        console.log("✅ Database client connected successfully.");
    } catch (error) {
        console.error("❌ Failed to connect to PostgreSQL:", error.message);
        process.exit(1);
    }
})();

// --------------------------------------------------------------------------
// Products Endpoints
// --------------------------------------------------------------------------

app.get("/products/:id", async (req, res) => {
  const productId = parseInt(req.params.id);
  
  try {
    // Use $1 placeholder for PG
    const result = await client.query("SELECT * FROM products WHERE id = $1", [productId]);
    const product = result.rows[0];

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    res.json(product);
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/products", async (req, res) => {
  const page = parseInt(req.query._page) || 1;
  const limit = parseInt(req.query._limit) || 12;
  const offset = (page - 1) * limit;

  try {
    // 1. Get the total count for the header
    const countResult = await client.query("SELECT COUNT(*) AS total FROM products");
    const totalCount = countResult.rows[0].total;

    // 2. Get the paginated results using $n placeholders
    const result = await client.query("SELECT * FROM products LIMIT $1 OFFSET $2", [limit, offset]);
    
    res.header("X-Total-Count", totalCount);
    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching paginated products:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// --------------------------------------------------------------------------
// AI & Search Endpoints
// --------------------------------------------------------------------------
app.get("/ai-search", async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ error: "Missing query" });
  
  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const queryEmbedding = (await model.embedContent(query)).embedding.values;

    // CORRECT: queryEmbedding is an array of numbers and MUST be stringified.
    const queryEmbeddingString = JSON.stringify(queryEmbedding);

    // Use the pgvector cosine distance operator: <=>
    const sql = `
      SELECT 
          *,
          embedding <=> $1 AS distance 
      FROM 
          products 
      WHERE 
          embedding IS NOT NULL
      ORDER BY 
          distance ASC 
      LIMIT 10
    `;
    
    const result = await client.query(sql, [queryEmbeddingString]);
      
    res.json(result.rows);
  } catch (error) {
    console.error("Error in AI search:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/simple-search", async (req, res) => {
  const query = req.query.q;
  if (!query) return res.status(400).json({ error: "Missing query" });
  
  try {
    const searchString = `%${query.toLowerCase()}%`;

    // Perform case-insensitive search in SQL
    const sql = `
      SELECT * FROM products 
      WHERE LOWER(name) LIKE $1 OR LOWER(description) LIKE $2 OR LOWER(category) LIKE $3
      LIMIT 10
    `;
    
    // Pass parameters corresponding to $1, $2, $3
    const result = await client.query(sql, [searchString, searchString, searchString]);
    
    res.json(result.rows);
  } catch (error) {
    console.error("Error in simple search:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/recommendations", async (req, res) => {
  const productId = parseInt(req.query.productId);
  
  try {
    // 1. Get the target product's embedding directly from the database
    const productResult = await client.query(
        "SELECT embedding FROM products WHERE id = $1", 
        [productId]
    );
    const current = productResult.rows[0];

    if (!current || !current.embedding) {
        return res.json([]);
    }

    // FIX APPLIED HERE: current.embedding is ALREADY a string in the required format "[f1, f2, ...]".
    // We use the string directly without JSON.stringify().
    const targetEmbeddingString = current.embedding; 

    // 2. Query for similar products using the pgvector <=> operator (cosine distance)
    const sql = `
        SELECT 
          *,
          embedding <=> $1 AS distance 
        FROM 
            products 
        WHERE 
            embedding IS NOT NULL AND id != $2
        ORDER BY 
            distance ASC 
        LIMIT 5;
    `;
    
    // Pass the target vector string as $1 and the ID to exclude as $2
    const result = await client.query(sql, [targetEmbeddingString, productId]);

    res.json(result.rows);
  } catch (error) {
    console.error("Error in recommendations:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// --------------------------------------------------------------------------
// Chat Endpoint
// --------------------------------------------------------------------------

app.post("/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "Missing message" });

  try {
      const { GoogleGenerativeAI } = await import("@google/generative-ai");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const result = await model.generateContent(message);
      const reply = result.response.text();

      res.json({ reply });
  } catch (error) {
      console.error("Error in chat endpoint:", error);
      res.status(500).json({ error: "Failed to generate content" });
  }
});


// --------------------------------------------------------------------------
// Analytics & Report Endpoints
// --------------------------------------------------------------------------

app.get("/analytics", async (req, res) => {
  try {
    // 1. Fetch orders from PostgreSQL
    const result = await client.query("SELECT user_id, total FROM orders");
    const orders = result.rows;

    // 2. Perform in-memory processing 
    const stats = {};
    orders.forEach(order => {
      const user = order.user_id; 
      stats[user] = (stats[user] || 0) + (parseFloat(order.total) || 0); 
    });

    // Convert to array for frontend charts
    const analytics = Object.entries(stats).map(([userId, total]) => ({
      userId: parseInt(userId),
      totalRevenue: total
    }));

    // Overall totals
    const overallRevenue = orders.reduce((sum, order) => sum + (parseFloat(order.total) || 0), 0);
    const orderCount = orders.length;

    res.json({ analytics, overallRevenue, orderCount });
  } catch (error) {
    console.error("Error fetching analytics data:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

import PDFDocument from "pdfkit";

app.post("/report", async (req, res) => {
  const { type = "all" } = req.body; 
  
  try {
    // 1. Fetch orders from PostgreSQL
    const result = await client.query("SELECT id, user_id, total FROM orders");
    const orders = result.rows;
    
    // 2. Generate PDF
    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=report.pdf`);

    doc.pipe(res);
    doc.fontSize(18).text(`Report: ${type}`, { underline: true });

    orders.forEach(order => {
      doc.fontSize(12).text(`Order #${order.id} - $${order.total} - User ${order.user_id}`);
    });

    doc.end();
  } catch (error) {
    console.error("Error generating report:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


app.listen(port, () => console.log(`AI server running at http://localhost:${port}`));