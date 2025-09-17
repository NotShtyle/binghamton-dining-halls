// PostgreSQL database implementation for Railway
const { Pool } = require('pg');

class Database {
    constructor() {
        // Railway provides DATABASE_URL environment variable
        this.pool = new Pool({
            connectionString: process.env.DATABASE_URL,
            ssl: { rejectUnauthorized: false }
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

    // User methods
    async createUser(username, email, passwordHash) {
        const result = await this.pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING *',
            [username, email, passwordHash]
        );
        return result.rows[0];
    }

    async getUserByUsername(username) {
        const result = await this.pool.query('SELECT * FROM users WHERE username = $1', [username]);
        return result.rows[0];
    }

    async getUserByEmail(email) {
        const result = await this.pool.query('SELECT * FROM users WHERE email = $1', [email]);
        return result.rows[0];
    }

    async verifyUser(userId) {
        await this.pool.query('UPDATE users SET is_verified = TRUE WHERE id = $1', [userId]);
    }

    // Rating methods
    async addRating(userId, foodItem, rating) {
        const result = await this.pool.query(
            'INSERT INTO ratings (user_id, food_item, rating) VALUES ($1, $2, $3) ON CONFLICT (user_id, food_item) DO UPDATE SET rating = $3 RETURNING *',
            [userId, foodItem, rating]
        );
        return result.rows[0];
    }

    async getRatings(foodItem) {
        const result = await this.pool.query(
            'SELECT rating FROM ratings WHERE food_item = $1',
            [foodItem]
        );
        return result.rows.map(row => row.rating);
    }

    async getUserRating(userId, foodItem) {
        const result = await this.pool.query(
            'SELECT rating FROM ratings WHERE user_id = $1 AND food_item = $2',
            [userId, foodItem]
        );
        return result.rows[0]?.rating || null;
    }

    async removeRating(userId, foodItem) {
        await this.pool.query(
            'DELETE FROM ratings WHERE user_id = $1 AND food_item = $2',
            [userId, foodItem]
        );
    }

    // Comment methods
    async addComment(userId, foodItem, comment) {
        const result = await this.pool.query(
            'INSERT INTO comments (user_id, food_item, comment) VALUES ($1, $2, $3) RETURNING *',
            [userId, foodItem, comment]
        );
        return result.rows[0];
    }

    async getComments(foodItem) {
        const result = await this.pool.query(
            'SELECT c.*, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.food_item = $1 ORDER BY c.created_at DESC',
            [foodItem]
        );
        return result.rows;
    }

    async updateComment(commentId, userId, newComment) {
        const result = await this.pool.query(
            'UPDATE comments SET comment = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND user_id = $3 RETURNING *',
            [newComment, commentId, userId]
        );
        return result.rows[0];
    }

    async deleteComment(commentId, userId) {
        await this.pool.query(
            'DELETE FROM comments WHERE id = $1 AND user_id = $2',
            [commentId, userId]
        );
    }

    // Email subscription methods
    async addSubscription(email, diningHall, unsubscribeToken) {
        const result = await this.pool.query(
            'INSERT INTO email_subscriptions (email, dining_hall, unsubscribe_token) VALUES ($1, $2, $3) ON CONFLICT (email, dining_hall) DO UPDATE SET is_active = TRUE RETURNING *',
            [email, diningHall, unsubscribeToken]
        );
        return result.rows[0];
    }

    async getActiveSubscriptions(diningHall = null) {
        let query = 'SELECT * FROM email_subscriptions WHERE is_active = TRUE';
        let params = [];
        
        if (diningHall) {
            query += ' AND dining_hall = $1';
            params.push(diningHall);
        }
        
        const result = await this.pool.query(query, params);
        return result.rows;
    }

    async unsubscribeByToken(token) {
        await this.pool.query(
            'UPDATE email_subscriptions SET is_active = FALSE WHERE unsubscribe_token = $1',
            [token]
        );
    }

    async getSubscriptionByToken(token) {
        const result = await this.pool.query(
            'SELECT * FROM email_subscriptions WHERE unsubscribe_token = $1',
            [token]
        );
        return result.rows[0];
    }

    async isSubscribed(email, diningHall) {
        const result = await this.pool.query(
            'SELECT * FROM email_subscriptions WHERE email = $1 AND dining_hall = $2 AND is_active = TRUE',
            [email, diningHall]
        );
        return result.rows.length > 0;
    }
}

module.exports = Database;
