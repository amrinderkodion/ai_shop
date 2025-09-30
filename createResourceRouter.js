// createResourceRouter.js (FIXED: Handles missing foreignTable property)

import express from 'express';
// Assuming dbPool is imported elsewhere or passed in
// import dbPool from './db.js'; 

// Helper function to safely extract keys and values for SQL insertion
const getQueryParts = (body) => {
    const fields = Object.keys(body);
    const values = Object.values(body);
    const placeholders = values.map(() => '?').join(', ');
    const setClauses = fields.map(field => `${field} = ?`).join(', ');
    return { fields, values, placeholders, setClauses };
};

/**
 * Creates a generic Express router with CRUD operations for a single MySQL table.
 * It handles standard FK lookups (JOIN) and denormalized array lookups (two queries).
 */
function createResourceRouter(dbPool, resourceName, schema) {
    const router = express.Router();
    const resourceConfig = schema[resourceName];
    const tableName = resourceName; 
    const relationFields = resourceConfig.fields.filter(f => f.relation);
    
    // Separate relations into standard FK joins and denormalized array lookups
    const fkRelationFields = relationFields.filter(f => !f.relation.isArray);
    const arrayRelationFields = relationFields.filter(f => f.relation.isArray);
    
    // --- 1. BUILD SELECT QUERY WITH FK JOINS (Only for non-array relations) ---
    let selectFields = [`${tableName}.*`];
    let joins = [];

    fkRelationFields.forEach((field, index) => {
        const relation = field.relation;
        const alias = `r${index}`;
        const labelAlias = `${field.name}${relation.labelKey.charAt(0).toUpperCase() + relation.labelKey.slice(1)}`;
        
        selectFields.push(`${alias}.${relation.labelKey} AS ${labelAlias}`);
        
        // FIX: Use relation.resource as a fallback if relation.foreignTable is missing
        const foreignTableName = relation.foreignTable || relation.resource;
        
        joins.push(`LEFT JOIN ${foreignTableName} ${alias} ON ${alias}.${relation.valueKey} = ${tableName}.${field.name}`);
    });

    const baseSelectQuery = `SELECT ${selectFields.join(', ')} FROM ${tableName} ${joins.join(' ')}`;
    
    // --- 2. ARRAY LOOKUP HELPER ---
    const populateArrayRelations = async (rows) => {
        if (!rows || rows.length === 0 || arrayRelationFields.length === 0) return rows;

        for (const row of rows) {
            for (const field of arrayRelationFields) {
                const relation = field.relation;
                let columnValue = row[field.name]; // Get the raw value (string, null, or number)
                
                // CRITICAL FIX: Ensure columnValue is a string, defaulting to an empty string if null/undefined
                if (columnValue === null || columnValue === undefined) {
                    columnValue = "";
                } else if (typeof columnValue !== 'string') {
                    // This handles cases where the driver might return 0 or a number if the column type is ambiguous or if the product list is empty
                    columnValue = String(columnValue);
                }
                
                if (columnValue.length === 0) {
                    row[field.name] = [];
                    continue;
                }

                // Now it's safe to split the string
                const ids = columnValue.split(',').map(id => id.trim()).filter(id => id);

                if (ids.length > 0) {
                    const productIds = ids.map(() => '?').join(',');
                    
                    const foreignTableName = relation.foreignTable || relation.resource;

                    const [relatedRows] = await dbPool.query(
                        `SELECT ${relation.valueKey} AS id, ${relation.labelKey} AS name FROM ${foreignTableName} WHERE ${relation.valueKey} IN (${productIds})`, 
                        ids
                    );

                    row[field.name] = relatedRows;
                } else {
                    row[field.name] = [];
                }
            }
        }
        return rows;
    };

    // ----------------------------------------------------
    // GET /resource (Get All)
    // ----------------------------------------------------
    router.get('/', async (req, res) => {
        try {
            const [rows] = await dbPool.query(baseSelectQuery);
            const finalRows = await populateArrayRelations(rows);
            res.json(finalRows);
        } catch (error) {
            console.error(`Error fetching all ${tableName}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    // ----------------------------------------------------
    // GET /resource/:id (Get One)
    // ----------------------------------------------------
    router.get('/:id', async (req, res) => {
        try {
            const [rows] = await dbPool.query(`${baseSelectQuery} WHERE ${tableName}.id = ?`, [req.params.id]);

            if (rows.length === 0) {
                return res.status(404).json({ message: `${resourceName.slice(0, -1)} not found` });
            }

            const finalRow = (await populateArrayRelations(rows))[0];
            res.json(finalRow);
        } catch (error) {
            console.error(`Error fetching ${tableName} by ID:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });
    // --- POST, PUT, DELETE methods remain the same (they only update the single row) ---
    
    router.post('/', async (req, res) => {
        if (Object.keys(req.body).length === 0) return res.status(400).json({ message: 'Request body cannot be empty' });
        // NOTE: If the client sends an array for 'products', you must convert it 
        // to a comma-separated string before inserting here. 
        // This generic router assumes the input is already in the correct format 
        // (i.e., the client sends the comma-separated string).

        try {
            const { fields, values, placeholders } = getQueryParts(req.body);
            const sql = `INSERT INTO ${tableName} (${fields.join(', ')}) VALUES (${placeholders})`;
            const [result] = await dbPool.query(sql, values);
            res.status(201).json({ id: result.insertId, ...req.body });
        } catch (error) {
            console.error(`Error creating ${tableName}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.put('/:id', async (req, res) => {
        if (Object.keys(req.body).length === 0) return res.status(400).json({ message: 'Request body cannot be empty' });

        try {
            const { values, setClauses } = getQueryParts(req.body);
            const sql = `UPDATE ${tableName} SET ${setClauses} WHERE id = ?`;
            const [result] = await dbPool.query(sql, [...values, req.params.id]);

            if (result.affectedRows === 0) return res.status(404).json({ message: `${resourceName.slice(0, -1)} not found` });
            res.json({ id: parseInt(req.params.id), ...req.body });
        } catch (error) {
            console.error(`Error updating ${tableName}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });
    
    router.delete('/:id', async (req, res) => {
        try {
            const [result] = await dbPool.query(`DELETE FROM ${tableName} WHERE id = ?`, [req.params.id]);

            if (result.affectedRows === 0) return res.status(404).json({ message: `${resourceName.slice(0, -1)} not found` });
            res.status(204).end(); 
        } catch (error) {
            console.error(`Error deleting ${tableName}:`, error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    return router;
}

export default createResourceRouter;