require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 5000
});

async function testConnection() {
    try {
        const result = await pool.query(
            'SELECT current_database(), NOW()'
        );

        console.log("PostgreSQL connected successfully!");
        console.log(result.rows);

    } catch (error) {
        console.error("Database connection failed!");
        console.error(error.message);
        process.exitCode = 1;

    } finally {
        await pool.end();
    }
}

testConnection();