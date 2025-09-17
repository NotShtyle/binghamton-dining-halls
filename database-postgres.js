// Alternative PostgreSQL database implementation
// This would replace your SQLite database for free hosting

const { Pool } = require('pg');

class Database {
    constructor() {
        // Use Supabase free PostgreSQL database
        this.pool = new Pool({
            connectionString: process.env.DATABASE_URL || 'postgresql://localhost/dining',
            ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
        });
        this.init();
    }

    async init() {
        try {
            // Create tables
            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    username VARCHAR(255) UNIQUE NOT NULL,
                    email VARCHAR(255) UNIQUE NOT NULL,
                    password_hash VARCHAR(255) NOT NULL,
                    is_verified BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS ratings (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id),
                    food_item TEXT NOT NULL,
                    rating REAL NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(user_id, food_item)
                )
            `);

            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS comments (
                    id SERIAL PRIMARY KEY,
                    user_id INTEGER REFERENCES users(id),
                    food_item TEXT NOT NULL,
                    comment TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `);

            await this.pool.query(`
                CREATE TABLE IF NOT EXISTS email_subscriptions (
                    id SERIAL PRIMARY KEY,
                    email VARCHAR(255) NOT NULL,
                    dining_hall VARCHAR(255) NOT NULL,
                    is_active BOOLEAN DEFAULT TRUE,
                    unsubscribe_token VARCHAR(255) UNIQUE NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(email, dining_hall)
                )
            `);

            console.log('PostgreSQL database initialized successfully');
        } catch (error) {
            console.error('Database initialization error:', error);
        }
    }

    // Add all your existing methods here, but using PostgreSQL syntax
    // This is just a template - you'd need to convert all SQLite queries to PostgreSQL
}

module.exports = Database;
