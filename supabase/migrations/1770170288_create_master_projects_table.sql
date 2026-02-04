-- Migration: create_master_projects_table
-- Created at: 1770170288

-- MASTER PROJECTS TABLE: The Brain
CREATE TABLE IF NOT EXISTS master_projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL,
    core_content TEXT NOT NULL,
    source_url TEXT,
    status VARCHAR(20) DEFAULT 'Draft' CHECK (
        status IN ('Draft', 'Queued', 'Processing', 'Live', 'Failed', 'Archived')
    ),
    scheduled_at TIMESTAMP WITH TIME ZONE,
    author_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);;