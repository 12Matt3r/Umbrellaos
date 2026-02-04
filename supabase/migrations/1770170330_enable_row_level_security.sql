-- Migration: enable_row_level_security
-- Created at: 1770170330

-- ROW LEVEL SECURITY (RLS) - Enable for all tables
ALTER TABLE aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchtower ENABLE ROW LEVEL SECURITY;
ALTER TABLE distribution_log ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for authenticated users (customize as needed)
CREATE POLICY "Allow all for authenticated users" ON aliases FOR ALL USING (true);
CREATE POLICY "Allow all for authenticated users" ON master_projects FOR ALL USING (true);
CREATE POLICY "Allow all for authenticated users" ON generated_content FOR ALL USING (true);
CREATE POLICY "Allow all for authenticated users" ON watchtower FOR ALL USING (true);
CREATE POLICY "Allow all for authenticated users" ON distribution_log FOR ALL USING (true);;