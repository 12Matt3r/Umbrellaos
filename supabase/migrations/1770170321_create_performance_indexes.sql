-- Migration: create_performance_indexes
-- Created at: 1770170321

-- PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_aliases_slug ON aliases(slug) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_projects_status ON master_projects(status) WHERE status IN ('Queued', 'Processing');
CREATE INDEX IF NOT EXISTS idx_generated_project ON generated_content(project_id);
CREATE INDEX IF NOT EXISTS idx_generated_alias ON generated_content(alias_id);
CREATE INDEX IF NOT EXISTS idx_generated_type ON generated_content(content_type);
CREATE INDEX IF NOT EXISTS idx_watchtower_alias ON watchtower(alias_id);
CREATE INDEX IF NOT EXISTS idx_watchtower_sentiment ON watchtower(sentiment_score);
CREATE INDEX IF NOT EXISTS idx_watchtower_compliance ON watchtower(hex_compliance_status) WHERE hex_compliance_status IN ('Non_Compliant', 'Partial');
CREATE INDEX IF NOT EXISTS idx_distribution_status ON distribution_log(status) WHERE status IN ('Pending', 'In_Progress', 'Retry');;