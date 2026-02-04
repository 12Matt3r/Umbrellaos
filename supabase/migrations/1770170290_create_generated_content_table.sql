-- Migration: create_generated_content_table
-- Created at: 1770170290

-- GENERATED CONTENT TABLE: The Transformation Layer
CREATE TABLE IF NOT EXISTS generated_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES master_projects(id) ON DELETE CASCADE,
    alias_id UUID NOT NULL REFERENCES aliases(id) ON DELETE CASCADE,
    content_type VARCHAR(50) NOT NULL CHECK (
        content_type IN ('instagram', 'product_description', 'seo_metadata', 
                        'email_campaign', 'social_post', 'press_release')
    ),
    final_copy JSONB NOT NULL,
    is_published BOOLEAN DEFAULT FALSE,
    published_url TEXT,
    published_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID,
    approval_status VARCHAR(20) DEFAULT 'Pending' CHECK (
        approval_status IN ('Pending', 'Approved', 'Rejected', 'Needs_Review')
    ),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);;