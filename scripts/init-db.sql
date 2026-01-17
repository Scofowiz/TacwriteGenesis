-- TacWrite Database Initialization Script
-- This runs when the PostgreSQL container starts for the first time

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Create indexes for pgvector (HNSW for faster similarity search)
-- These will be applied to embedding columns when tables are created

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE tacwrite TO tacwrite;
