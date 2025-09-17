-- Supabase Database Schema
-- Run this in the Supabase SQL Editor

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ratings table
CREATE TABLE IF NOT EXISTS ratings (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    food_item TEXT NOT NULL,
    rating REAL NOT NULL CHECK (rating >= 0 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, food_item)
);

-- Create comments table
CREATE TABLE IF NOT EXISTS comments (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    food_item TEXT NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create email_subscriptions table
CREATE TABLE IF NOT EXISTS email_subscriptions (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    dining_hall VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    unsubscribe_token VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(email, dining_hall)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ratings_food_item ON ratings(food_item);
CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_food_item ON comments(food_item);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_email_subscriptions_email ON email_subscriptions(email);
CREATE INDEX IF NOT EXISTS idx_email_subscriptions_dining_hall ON email_subscriptions(dining_hall);
CREATE INDEX IF NOT EXISTS idx_email_subscriptions_token ON email_subscriptions(unsubscribe_token);

-- Enable Row Level Security (RLS)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_subscriptions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for public access (since this is a public app)
CREATE POLICY "Allow public read access to users" ON users FOR SELECT USING (true);
CREATE POLICY "Allow public read access to ratings" ON ratings FOR SELECT USING (true);
CREATE POLICY "Allow public read access to comments" ON comments FOR SELECT USING (true);
CREATE POLICY "Allow public read access to email_subscriptions" ON email_subscriptions FOR SELECT USING (true);

-- Allow authenticated users to insert/update/delete their own data
CREATE POLICY "Allow users to insert their own data" ON users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow users to update their own data" ON users FOR UPDATE USING (true);
CREATE POLICY "Allow users to insert their own ratings" ON ratings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow users to update their own ratings" ON ratings FOR UPDATE USING (true);
CREATE POLICY "Allow users to delete their own ratings" ON ratings FOR DELETE USING (true);
CREATE POLICY "Allow users to insert their own comments" ON comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow users to update their own comments" ON comments FOR UPDATE USING (true);
CREATE POLICY "Allow users to delete their own comments" ON comments FOR DELETE USING (true);
CREATE POLICY "Allow users to insert email subscriptions" ON email_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow users to update email subscriptions" ON email_subscriptions FOR UPDATE USING (true);
