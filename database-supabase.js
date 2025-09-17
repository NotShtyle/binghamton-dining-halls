// Supabase PostgreSQL database implementation
const { createClient } = require('@supabase/supabase-js');

class Database {
    constructor() {
        // Supabase connection
        this.supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_ANON_KEY
        );
        this.init();
    }

    async init() {
        try {
            // Create tables using Supabase SQL editor or migrations
            console.log('Supabase database connected successfully');
        } catch (error) {
            console.error('Database initialization error:', error);
        }
    }

    // User methods
    async createUser(username, email, passwordHash) {
        const { data, error } = await this.supabase
            .from('users')
            .insert([{ username, email, password_hash: passwordHash }])
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    async getUserByUsername(username) {
        const { data, error } = await this.supabase
            .from('users')
            .select('*')
            .eq('username', username)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        return data;
    }

    async getUserByEmail(email) {
        const { data, error } = await this.supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        return data;
    }

    async verifyUser(userId) {
        const { error } = await this.supabase
            .from('users')
            .update({ is_verified: true })
            .eq('id', userId);
        
        if (error) throw error;
    }

    // Rating methods
    async addRating(userId, foodItem, rating) {
        const { data, error } = await this.supabase
            .from('ratings')
            .upsert([{ user_id: userId, food_item: foodItem, rating }])
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    async getRatings(foodItem) {
        const { data, error } = await this.supabase
            .from('ratings')
            .select('rating')
            .eq('food_item', foodItem);
        
        if (error) throw error;
        return data.map(row => row.rating);
    }

    async getUserRating(userId, foodItem) {
        const { data, error } = await this.supabase
            .from('ratings')
            .select('rating')
            .eq('user_id', userId)
            .eq('food_item', foodItem)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        return data?.rating || null;
    }

    async removeRating(userId, foodItem) {
        const { error } = await this.supabase
            .from('ratings')
            .delete()
            .eq('user_id', userId)
            .eq('food_item', foodItem);
        
        if (error) throw error;
    }

    // Comment methods
    async addComment(userId, foodItem, comment) {
        const { data, error } = await this.supabase
            .from('comments')
            .insert([{ user_id: userId, food_item: foodItem, comment }])
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    async getComments(foodItem) {
        const { data, error } = await this.supabase
            .from('comments')
            .select(`
                *,
                users!inner(username)
            `)
            .eq('food_item', foodItem)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        return data.map(row => ({
            ...row,
            username: row.users.username
        }));
    }

    async updateComment(commentId, userId, newComment) {
        const { data, error } = await this.supabase
            .from('comments')
            .update({ comment: newComment, updated_at: new Date().toISOString() })
            .eq('id', commentId)
            .eq('user_id', userId)
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    async deleteComment(commentId, userId) {
        const { error } = await this.supabase
            .from('comments')
            .delete()
            .eq('id', commentId)
            .eq('user_id', userId);
        
        if (error) throw error;
    }

    // Email subscription methods
    async addSubscription(email, diningHall, unsubscribeToken) {
        const { data, error } = await this.supabase
            .from('email_subscriptions')
            .upsert([{ 
                email, 
                dining_hall: diningHall, 
                unsubscribe_token: unsubscribeToken,
                is_active: true 
            }])
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    async getActiveSubscriptions(diningHall = null) {
        let query = this.supabase
            .from('email_subscriptions')
            .select('*')
            .eq('is_active', true);
        
        if (diningHall) {
            query = query.eq('dining_hall', diningHall);
        }
        
        const { data, error } = await query;
        if (error) throw error;
        return data;
    }

    async unsubscribeByToken(token) {
        const { error } = await this.supabase
            .from('email_subscriptions')
            .update({ is_active: false })
            .eq('unsubscribe_token', token);
        
        if (error) throw error;
    }

    async getSubscriptionByToken(token) {
        const { data, error } = await this.supabase
            .from('email_subscriptions')
            .select('*')
            .eq('unsubscribe_token', token)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        return data;
    }

    async isSubscribed(email, diningHall) {
        const { data, error } = await this.supabase
            .from('email_subscriptions')
            .select('*')
            .eq('email', email)
            .eq('dining_hall', diningHall)
            .eq('is_active', true);
        
        if (error) throw error;
        return data.length > 0;
    }
}

module.exports = Database;
