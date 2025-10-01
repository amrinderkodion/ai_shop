// server/tools.js
import { Client } from 'pg'; // Use direct pg client
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { DynamicStructuredTool } from 'langchain/tools';
import { z } from 'zod';
import 'dotenv/config';

// --- POSTGRESQL CONFIGURATION ---
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 5432, // Use default PG port
};

// Initialize PostgreSQL client (will be used by the agent's SQL tool)
const client = new Client(dbConfig);
let db; // Exported object with a 'run' method

try {
    console.log("\n--- DB Connection Check for Agent Tools ---");
    await client.connect();
    // Wrap the client's query function to match the simple 'db.run(query)' 
    // signature expected by the agent.
    db = {
        run: async (query) => {
            const result = await client.query(query);
            // Return stringified JSON of the rows for the agent.
            return JSON.stringify(result.rows); 
        }
    };
    console.log("✅ PostgreSQL Client Connected for Tools.");
} catch (error) {
    console.error("❌ Failed to connect to PostgreSQL for Tools:", error.message);
    db = null; // Set to null if connection fails
}

//////////////////////////////////////

// Pinecone is removed.

const embeddings = new GoogleGenerativeAIEmbeddings({
    model: "text-embedding-004",
    apiKey: process.env.GEMINI_API_KEY,
});

// Tool: Semantic Product Search using pgvector
const searchProductsTool = new DynamicStructuredTool({
    name: "searchProducts",
    description: "Search for products by description or keywords using vector similarity. Use this tool when the user is looking for a product but doesn't have an ID. The input should be a descriptive natural language query.",
    schema: z.object({
        query: z.string().describe("The user's query for a product search."),
    }),
    func:async ({ query }) => {
        if (!client) return "Database connection is not available for search.";

        try {
            // 1. Get the embedding for the query
            const embeddingVector = await embeddings.embedQuery(query);
            
            // pgvector requires the vector to be passed as a stringified array.
            const queryEmbeddingString = JSON.stringify(embeddingVector);
            
            // 2. Query the PostgreSQL database using the pgvector operator <=>
            const sqlQuery = `
                SELECT 
                    id, name, price, description, category, image
                FROM 
                    products 
                WHERE 
                    embedding IS NOT NULL
                ORDER BY 
                    embedding <=> $1 
                LIMIT 5
            `;

            // Use the original pg client (not the wrapped 'db' object) for parameter binding
            const result = await client.query(sqlQuery, [queryEmbeddingString]);

            if (result.rows.length === 0) {
                return "No products found matching that description.";
            }

            // 3. Return the fetched details as JSON
            return JSON.stringify(result.rows);
        } catch (error) {
            return `SQL execution failed while fetching product details from PostgreSQL: ${error.message}`;
        }
    }
});

// Export the 'db' object with the 'run' method and the tool
export { db }; 
export { searchProductsTool };