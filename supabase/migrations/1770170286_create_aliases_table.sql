-- Migration: create_aliases_table
-- Created at: 1770170286

-- ALIASES TABLE: Brand Identity Repository
CREATE TABLE IF NOT EXISTS aliases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    voice_tone TEXT NOT NULL,
    bio TEXT,
    font_family VARCHAR(150) DEFAULT 'Inter, system-ui, sans-serif',
    hex_palette JSONB NOT NULL DEFAULT '{}'::jsonb,
    api_keys BYTEA,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);;