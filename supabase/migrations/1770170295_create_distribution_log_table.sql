-- Migration: create_distribution_log_table
-- Created at: 1770170295

-- DISTRIBUTION LOG TABLE: Audit Trail for Cross-Channel Publishing
CREATE TABLE IF NOT EXISTS distribution_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    generated_content_id UUID NOT NULL REFERENCES generated_content(id) ON DELETE CASCADE,
    channel VARCHAR(50) NOT NULL,
    channel_message_id VARCHAR(200),
    status VARCHAR(20) DEFAULT 'Pending' CHECK (
        status IN ('Pending', 'In_Progress', 'Success', 'Failed', 'Retry')
    ),
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    attempted_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);;