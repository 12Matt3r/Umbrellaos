-- Migration: create_content_overview_view
-- Created at: 1770170327

-- VIEW: Unified Content Overview
CREATE OR REPLACE VIEW content_overview AS
SELECT 
    mp.id AS project_id,
    mp.title AS project_title,
    mp.status AS project_status,
    mp.created_at AS created_at,
    a.id AS alias_id,
    a.name AS alias_name,
    a.slug AS alias_slug,
    gc.id AS content_id,
    gc.content_type,
    gc.is_published,
    gc.approval_status
FROM master_projects mp
LEFT JOIN generated_content gc ON mp.id = gc.project_id
LEFT JOIN aliases a ON gc.alias_id = a.id
ORDER BY mp.created_at DESC, a.name ASC;;