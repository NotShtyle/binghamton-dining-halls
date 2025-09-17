const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const path = require('path');

class Database {
    constructor() {
        // Use persistent disk path if available (Render), otherwise local path
        const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'dining.db');
        this.db = new sqlite3.Database(dbPath);
        this.init();
    }

    init() {
        // Create tables
        this.db.serialize(() => {
            // Users table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    is_verified BOOLEAN DEFAULT 0,
                    verification_token TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `);

            // Add missing columns to existing users table
            this.db.run(`ALTER TABLE users ADD COLUMN is_verified BOOLEAN DEFAULT 0`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.error('Error adding is_verified column:', err);
                }
            });
            
            this.db.run(`ALTER TABLE users ADD COLUMN verification_token TEXT`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.error('Error adding verification_token column:', err);
                }
            });
            
            // Set existing users as verified (for users created before email verification was added)
            this.db.run(`UPDATE users SET is_verified = 1 WHERE is_verified = 0 AND verification_token IS NULL`, (err) => {
                if (err) {
                    console.error('Error updating existing users to verified:', err);
                } else {
                    console.log('Updated existing users to verified status');
                }
            });
            
            // Fix ratings table to support half-star ratings (0.5-5.0)
            this.db.run(`DROP TABLE IF EXISTS ratings_backup`, (err) => {
                if (err) console.error('Error dropping backup table:', err);
            });
            
            this.db.run(`CREATE TABLE ratings_backup AS SELECT * FROM ratings`, (err) => {
                if (err) {
                    console.error('Error creating backup:', err);
                } else {
                    this.db.run(`DROP TABLE ratings`, (err) => {
                        if (err) {
                            console.error('Error dropping old ratings table:', err);
                        } else {
                            this.db.run(`
                                CREATE TABLE ratings (
                                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                                    user_id INTEGER NOT NULL,
                                    food_item TEXT NOT NULL,
                                    rating REAL NOT NULL CHECK (rating >= 0.5 AND rating <= 5.0),
                                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                    FOREIGN KEY (user_id) REFERENCES users (id),
                                    UNIQUE(user_id, food_item)
                                )
                            `, (err) => {
                                if (err) {
                                    console.error('Error creating new ratings table:', err);
                                } else {
                                    this.db.run(`INSERT INTO ratings SELECT * FROM ratings_backup`, (err) => {
                                        if (err) {
                                            console.error('Error restoring ratings data:', err);
                                        } else {
                                            this.db.run(`DROP TABLE ratings_backup`, (err) => {
                                                if (err) console.error('Error dropping backup table:', err);
                                                console.log('Updated ratings table to support half-star ratings');
                                            });
                                        }
                                    });
                                }
                            });
                        }
                    });
                }
            });

            // Ratings table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS ratings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    food_item TEXT NOT NULL,
                    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id),
                    UNIQUE(user_id, food_item)
                )
            `);

            // Comments table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS comments (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    food_item TEXT NOT NULL,
                    comment TEXT NOT NULL,
                    image_url TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id)
                )
            `);

            // Email subscriptions table
            this.db.run(`
                CREATE TABLE IF NOT EXISTS email_subscriptions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL,
                    dining_hall TEXT NOT NULL,
                    is_active BOOLEAN DEFAULT 1,
                    unsubscribe_token TEXT UNIQUE NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(email, dining_hall)
                )
            `);

            // Add missing columns to existing comments table
            this.db.run(`ALTER TABLE comments ADD COLUMN image_url TEXT`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.error('Error adding image_url column:', err);
                }
            });
            
            this.db.run(`ALTER TABLE comments ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP`, (err) => {
                if (err && !err.message.includes('duplicate column name')) {
                    console.error('Error adding updated_at column:', err);
                }
            });
        });
    }

    // User management
    async createUser(username, email, password, verificationToken) {
        const hashedPassword = await bcrypt.hash(password, 10);
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO users (username, email, password_hash, verification_token) VALUES (?, ?, ?, ?)',
                [username, email, hashedPassword, verificationToken],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, username, email });
                }
            );
        });
    }

    async getUserByUsername(username) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE username = ?',
                [username],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async getUserById(id) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT id, username, email, is_verified, created_at FROM users WHERE id = ?',
                [id],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async verifyUser(token) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE users SET is_verified = 1, verification_token = NULL WHERE verification_token = ?',
                [token],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }

    async getUserByVerificationToken(token) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM users WHERE verification_token = ?',
                [token],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async verifyPassword(password, hashedPassword) {
        return bcrypt.compare(password, hashedPassword);
    }

    // Rating management
    async addRating(userId, foodItem, rating) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO ratings (user_id, food_item, rating) VALUES (?, ?, ?)',
                [userId, foodItem, rating],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID });
                }
            );
        });
    }

    async getRating(userId, foodItem) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM ratings WHERE user_id = ? AND food_item = ?',
                [userId, foodItem],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async getAverageRating(foodItem) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT AVG(rating) as average, COUNT(*) as count FROM ratings WHERE food_item = ?',
                [foodItem],
                (err, row) => {
                    if (err) reject(err);
                    else resolve({
                        average: row.average ? parseFloat(row.average.toFixed(1)) : 0,
                        count: row.count
                    });
                }
            );
        });
    }

    async removeRating(userId, foodItem) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM ratings WHERE user_id = ? AND food_item = ?',
                [userId, foodItem],
                function(err) {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(this.changes);
                    }
                }
            );
        });
    }

    // Comment management
    async addComment(userId, foodItem, comment) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT INTO comments (user_id, food_item, comment) VALUES (?, ?, ?)',
                [userId, foodItem, comment],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID });
                }
            );
        });
    }

    async updateComment(commentId, userId, comment) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE comments SET comment = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
                [comment, commentId, userId],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }

    async deleteComment(commentId, userId) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'DELETE FROM comments WHERE id = ? AND user_id = ?',
                [commentId, userId],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }

    async getCommentById(commentId) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM comments WHERE id = ?',
                [commentId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async getComments(foodItem, limit = 10) {
        return new Promise((resolve, reject) => {
            this.db.all(
                `SELECT c.*, u.username 
                 FROM comments c 
                 JOIN users u ON c.user_id = u.id 
                 WHERE c.food_item = ? 
                 ORDER BY c.created_at DESC 
                 LIMIT ?`,
                [foodItem, limit],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }

    async getUserComments(userId) {
        return new Promise((resolve, reject) => {
            this.db.all(
                'SELECT * FROM comments WHERE user_id = ? ORDER BY created_at DESC',
                [userId],
                (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                }
            );
        });
    }

    // Get all ratings and comments for menu items
    async getMenuDataWithRatings(menuItems) {
        const result = {};
        
        for (const [mealSection, items] of Object.entries(menuItems)) {
            result[mealSection] = [];
            
            for (const item of items) {
                const [averageRating, comments] = await Promise.all([
                    this.getAverageRating(item),
                    this.getComments(item, 5) // Get last 5 comments
                ]);
                
                result[mealSection].push({
                    name: item,
                    rating: averageRating,
                    comments: comments
                });
            }
        }
        
        return result;
    }

    // Email subscription management
    async addSubscription(email, diningHall, unsubscribeToken) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'INSERT OR REPLACE INTO email_subscriptions (email, dining_hall, unsubscribe_token) VALUES (?, ?, ?)',
                [email, diningHall, unsubscribeToken],
                function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID });
                }
            );
        });
    }

    async getActiveSubscriptions(diningHall = null) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM email_subscriptions WHERE is_active = 1';
            let params = [];
            
            if (diningHall) {
                query += ' AND dining_hall = ?';
                params.push(diningHall);
            }
            
            this.db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    async unsubscribeByToken(token) {
        return new Promise((resolve, reject) => {
            this.db.run(
                'UPDATE email_subscriptions SET is_active = 0 WHERE unsubscribe_token = ?',
                [token],
                function(err) {
                    if (err) reject(err);
                    else resolve({ changes: this.changes });
                }
            );
        });
    }

    async getSubscriptionByToken(token) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM email_subscriptions WHERE unsubscribe_token = ?',
                [token],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });
    }

    async isSubscribed(email, diningHall) {
        return new Promise((resolve, reject) => {
            this.db.get(
                'SELECT * FROM email_subscriptions WHERE email = ? AND dining_hall = ? AND is_active = 1',
                [email, diningHall],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(!!row);
                }
            );
        });
    }

    close() {
        this.db.close();
    }
}

module.exports = Database;
