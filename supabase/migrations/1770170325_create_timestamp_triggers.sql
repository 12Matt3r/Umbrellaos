-- Migration: create_timestamp_triggers
-- Created at: 1770170325

-- Apply automatic timestamp updates
DROP TRIGGER IF EXISTS update_aliases_timestamp ON aliases;
CREATE TRIGGER update_aliases_timestamp BEFORE UPDATE ON aliases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_projects_timestamp ON master_projects;
CREATE TRIGGER update_projects_timestamp BEFORE UPDATE ON master_projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_generated_timestamp ON generated_content;
CREATE TRIGGER update_generated_timestamp BEFORE UPDATE ON generated_content
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();;