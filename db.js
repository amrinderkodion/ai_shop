// db.js (New ES Module Syntax)

import 'dotenv/config'; // Shorthand for require('dotenv').config();
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// The FIX: Use 'export default' to match 'import dbPool from ...'
export default pool;