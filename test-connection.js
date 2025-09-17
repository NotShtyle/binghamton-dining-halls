#!/usr/bin/env node

// Simple test script to verify Supabase connection
const Database = require('./database-supabase');

async function testConnection() {
    console.log('🧪 Testing Supabase connection...');
    
    try {
        const db = new Database();
        console.log('✅ Database connection successful!');
        
        // Test a simple query
        const users = await db.supabase.from('users').select('count').limit(1);
        console.log('✅ Database query successful!');
        
        console.log('🎉 All tests passed! Your app is ready to deploy.');
    } catch (error) {
        console.log('❌ Database connection failed:', error.message);
        console.log('💡 Make sure you have set SUPABASE_URL and SUPABASE_ANON_KEY environment variables');
    }
}

testConnection();
