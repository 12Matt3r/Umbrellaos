-- Migration: create_watchtower_table
-- Created at: 1770170293

-- WATCHTOWER TABLE: Market Monitoring Repository
CREATE TABLE IF NOT EXISTS watchtower (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alias_id UUID NOT NULL REFERENCES aliases(id) ON DELETE CASCADE,
    mention_url TEXT NOT NULL,
    source_domain VARCHAR(100),
    sentiment_score FLOAT CHECK (sentiment_score BETWEEN -1.0 AND 1.0),
    sentiment_label VARCHAR(20) CHECK (
        sentiment_label IN ('Positive', 'Neutral', 'Negative', 'Undetermined')
    ),
    detected_hex VARCHAR(7),
    hex_compliance_status VARCHAR(20) DEFAULT 'Unchecked' CHECK (
        hex_compliance_status IN ('Compliant', 'Non_Compliant', 'Unchecked', 'Partial')
    ),
    raw_scrape_data JSONB,
    discovered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_scraped TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    next_scrape_scheduled TIMESTAMP WITH TIME ZONE
);;