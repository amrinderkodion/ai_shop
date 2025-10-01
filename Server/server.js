// server/server.js 
import { DynamicStructuredTool } from 'langchain/tools';
import { z } from 'zod';
import express from 'express';
import cors from 'cors';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { createToolCallingAgent } from 'langchain/agents'; 
import { AgentExecutor } from 'langchain/agents';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { HumanMessage, AIMessage, SystemMessage } from '@langchain/core/messages'; 
import { searchProductsTool,db } from './tools.js'; 
import 'dotenv/config'; 

const app = express();
const port = 3001;

app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());

const llm = new ChatGoogleGenerativeAI({
    model: 'gemini-2.5-flash',
    apiKey: process.env.GEMINI_API_KEY,
    maxRetries: 1,
    timeout: 30000,
});


const DATABASE_SCHEMA = `
-- Table: users
-- Contains user ID and name.
CREATE TABLE users (id INT PRIMARY KEY, name VARCHAR(255) NOT NULL);
-- Table: products
-- Contains product details and vector embedding.
CREATE TABLE products (
    id INT PRIMARY KEY, 
    name VARCHAR(255) NOT NULL, 
    price NUMERIC(10, 2), 
    description TEXT, 
    category VARCHAR(100), 
    tags TEXT[], -- PostgreSQL Array Type
    image VARCHAR(255),
    embedding VECTOR(768)
);
-- Table: orders
-- Contains order information, linked to users by user_id.
CREATE TABLE orders (
    id INT PRIMARY KEY, 
    user_id INT REFERENCES users(id), -- Use user_id convention for PostgreSQL
    total NUMERIC(10, 2),
    products INT[] -- PostgreSQL Array Type (list of product IDs)
);
`;

if (!db) {
    console.error("🚫 Cannot start agent: Database connection failed during startup.");
    process.exit(1); 
}
// ------------------------------------------------------------------
// MANUALLY CREATE querySql TOOL (Using DynamicStructuredTool)
// ------------------------------------------------------------------
const querySqlTool = new DynamicStructuredTool({
    name: "querySql",
    description: "Execute a PostgreSQL query against the 'users', 'products', and 'orders' tables. Input should be a valid, single PostgreSQL query.",
    
    // Define the expected input schema using Zod
    schema: z.object({
        query: z.string().describe("A valid PostgreSQL query to execute. DO NOT include newlines or comments. Remember to use 'user_id' for the orders table."),
    }),
    
    // The func remains the same, but now receives 'query' as a destructured argument
    func: async ({ query }) => {
        try {
            // db.run is defined in tools.js to execute the query and return stringified results
            const result = await db.run(query);
            console.log(`Query Result: ${result}`); 
            return `Query Result: ${result}`;
        } catch (error) {
            // Update error message to reflect PostgreSQL
            return `SQL execution failed. Review the schema and ensure your query is valid PostgreSQL: ${error.message}`;
        }
    },
});

const sqlTools = [querySqlTool,searchProductsTool];

const llmWithTools = llm.bindTools(sqlTools);


const FULL_SYSTEM_PROMPT = `You are a helpful assistant for e-commerce data. You have two primary tools:
1. 'querySql': Use for specific data lookups (users, orders, product details by ID).
2. 'searchProducts': Use for natural language product searches (e.g., 'camping gear').

You MUST use the 'querySql' tool when a user asks for structured data. The database is PostgreSQL. The schema is:
${DATABASE_SCHEMA}

When you successfully use the 'searchProducts' tool, your FINAL ANSWER to the user MUST be a JSON object with two required keys: 'text' (a string response for the user) and 'products' (an array of product objects).

The structure MUST be: 
{ "text": "...", "products": [ {id: 101, name: "...", price: ..., description: "...", image: "..."}, {...} ] }

Do NOT include any additional explanatory text or markdown formatting outside of the final JSON object.

If you use 'querySql' or if no products are found, your FINAL ANSWER must be a simple string (the text response).

---
`;
const systemMessage = new SystemMessage(FULL_SYSTEM_PROMPT);
const prompt = ChatPromptTemplate.fromMessages([
    systemMessage, // Pass the pre-constructed, safe SystemMessage object
    ['placeholder', '{chat_history}'],
    ['human', '{input}'],
    ['placeholder', '{agent_scratchpad}'],
]);


const agent = await createToolCallingAgent({
    llm: llmWithTools,
    tools: sqlTools, 
    prompt,
});

const agentExecutor = new AgentExecutor({
    agent,
    tools: sqlTools,
    // verbose: true,
});
// NEW HELPER FUNCTION (re-added from previous steps)
function formatChatHistory(messages) {
    return messages.map(msg => 
        msg.sender === 'user' 
            ? new HumanMessage(msg.text) 
            : new AIMessage(msg.text)
    );
}

app.post('/chat', async (req, res) => {
    try {
        const { input, history = [] } = req.body; 
        console.log("User Input:", input);
        
        if (!input) {
            return res.status(400).json({ error: 'Input is required' });
        }

        const chat_history = formatChatHistory(history);

        const result = await agentExecutor.invoke({
            input,
            chat_history, 
        });

        let responseData = result.output;
        try {
            // Attempt to parse the output if the agent returns JSON
            responseData = JSON.parse(result.output);
        } catch (e) {
            // If it fails, it's a simple string, so we keep result.output
        }

        res.json({ response: responseData });
    } catch (error) {
        console.error('Agent invocation failed:', error);
        res.status(500).json({ error: 'Agent failed to process the request' });
    }
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});