# Umbrella OS - Multi-Alias Management Platform

> **"The Brain" that powers "The Apps"** - A central command system for managing multiple brand aliases with AI-powered content transformation.

---

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [What's Been Built](#whats-been-built)
- [Database Schema](#database-schema)
- [Edge Functions](#edge-functions)
- [API Reference](#api-reference)
- [Roadmap](#roadmap)
- [Setup Instructions](#setup-instructions)
- [Handoff Guide for Future Agents](#handoff-guide-for-future-agents)

---

## Overview

### The Problem
Managing 7+ distinct brand aliases manually creates massive administrative friction:
- Each alias has unique voice, tone, and audience
- Content must be adapted per-brand, not copy-pasted
- Distribution across platforms is time-consuming
- Brand monitoring requires constant vigilance

### The Solution
Umbrella OS acts as "The Brain" - a central dashboard that:
1. Stores neutral "master content" once
2. Transforms it into 7 different brand voices using AI
3. Generates platform-specific formats (Instagram, email, SEO, etc.)
4. Tracks all generated content in one place

### The 7 Aliases
| Alias | Voice/Tone | Target Audience |
|-------|------------|-----------------|
| **TechForward** | Innovation-focused, cutting-edge | Tech enthusiasts, early adopters |
| **Vida Living** | Warm, lifestyle-oriented | Wellness-focused consumers |
| **Peak Performance** | Athletic, motivational | Fitness enthusiasts, athletes |
| **GreenPath** | Eco-conscious, sustainable | Environmentally-aware consumers |
| **Maison Élite** | Luxury, refined, sophisticated | High-end market, affluent buyers |
| **VIBE CHECK** | Gen-Z slang, casual, trendy | Young adults, social media natives |
| **Umbrella HQ** | Professional, corporate | B2B clients, partners |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        UMBRELLA OS                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │   Frontend   │───▶│ Edge Function│───▶│   Supabase   │       │
│  │  (The Brain) │    │ Persona Filter│   │   Database   │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                    │               │
│         │                   ▼                    │               │
│         │           ┌──────────────┐             │               │
│         │           │  LLM APIs    │             │               │
│         │           │ Groq/Gemini  │             │               │
│         │           └──────────────┘             │               │
│         │                                        │               │
│         ▼                                        ▼               │
│  ┌──────────────────────────────────────────────────────┐       │
│  │                   7 Brand Aliases                     │       │
│  │  TechForward │ Vida │ Peak │ Green │ Maison │ VIBE │ HQ     │
│  └──────────────────────────────────────────────────────┘       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Tech Stack
- **Database:** Supabase (PostgreSQL)
- **Backend:** Supabase Edge Functions (Deno)
- **LLM Providers:** Groq (Llama 3.3 70B), Google Gemini 2.0 Flash
- **Frontend:** React (planned - Phase 2)
- **Automation:** Make.com/Zapier (planned - Phase 4)

---

## What's Been Built

### Completed Components (Phase 1) ✅

#### 1. Database Schema (11 migrations)
All tables created and operational:
- `aliases` - Store brand identity and voice settings
- `master_projects` - Neutral content repository
- `generated_content` - AI-transformed content per alias
- `watchtower` - Brand mention tracking (structure ready)
- `distribution_log` - Content publishing history

#### 2. Persona Filter Edge Function
**Location:** `supabase/functions/persona-filter/index.ts`
**URL:** `https://qppbscwuexfrpgecwfvh.supabase.co/functions/v1/persona-filter`

Features:
- **Single Mode:** Transform content for ONE specific alias
- **Batch Mode:** Transform content for ALL 7 aliases in parallel
- **Multi-Provider:** Switch between Groq and Gemini LLMs
- **5 Content Types:** Instagram, product descriptions, SEO metadata, email campaigns, social posts

#### 3. Sample Data
- 7 aliases pre-configured with unique voice/tone
- 1 sample project ("Spring Collection Launch")
- Generated content examples in database

---

## Database Schema

### Table: `aliases`
```sql
CREATE TABLE aliases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,           -- "TechForward"
    slug VARCHAR(50) UNIQUE NOT NULL,     -- "techforward"
    voice_tone TEXT NOT NULL,             -- Voice guidelines for AI
    bio TEXT,                             -- Brand description
    primary_color VARCHAR(7),             -- "#2563eb"
    logo_url TEXT,                        -- Brand logo
    is_active BOOLEAN DEFAULT true,       -- Enable/disable alias
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Sample Voice Tones:**
- TechForward: "Professional yet accessible. Use innovation-focused language..."
- VIBE CHECK: "no cap, very casual, uses current Gen-Z slang..."
- Maison Élite: "Sophisticated and refined. Speaks to discerning tastes..."

### Table: `master_projects`
```sql
CREATE TABLE master_projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,          -- "Spring Collection Launch"
    core_content TEXT NOT NULL,           -- Neutral content to transform
    project_type VARCHAR(50),             -- "campaign", "product", etc.
    status VARCHAR(20) DEFAULT 'draft',   -- draft/active/archived
    metadata JSONB DEFAULT '{}',          -- Flexible additional data
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Table: `generated_content`
```sql
CREATE TABLE generated_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES master_projects(id),
    alias_id UUID REFERENCES aliases(id),
    content_type VARCHAR(50) NOT NULL,    -- "instagram", "email", etc.
    final_copy JSONB NOT NULL,            -- Generated content JSON
    is_published BOOLEAN DEFAULT false,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Table: `watchtower` (Ready for Phase 3)
```sql
CREATE TABLE watchtower (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alias_id UUID REFERENCES aliases(id),
    source VARCHAR(100) NOT NULL,         -- "twitter", "reddit", etc.
    mention_url TEXT NOT NULL,
    snippet TEXT,
    sentiment VARCHAR(20),                -- "positive", "negative", "neutral"
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    is_reviewed BOOLEAN DEFAULT false
);
```

### Table: `distribution_log` (Ready for Phase 4)
```sql
CREATE TABLE distribution_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID REFERENCES generated_content(id),
    platform VARCHAR(50) NOT NULL,        -- "instagram", "twitter", etc.
    status VARCHAR(20) DEFAULT 'pending',
    external_id VARCHAR(255),             -- Platform's post ID
    scheduled_for TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### View: `content_overview`
```sql
-- Quick view joining projects, aliases, and content
CREATE VIEW content_overview AS
SELECT 
    gc.id,
    mp.title as project_title,
    a.name as alias_name,
    gc.content_type,
    gc.is_published,
    gc.created_at
FROM generated_content gc
JOIN master_projects mp ON gc.project_id = mp.id
JOIN aliases a ON gc.alias_id = a.id;
```

---

## Edge Functions

### Persona Filter

**Endpoint:** `POST https://qppbscwuexfrpgecwfvh.supabase.co/functions/v1/persona-filter`

#### Single Mode (specific alias)
```bash
curl -X POST \
  'https://qppbscwuexfrpgecwfvh.supabase.co/functions/v1/persona-filter' \
  -H 'Content-Type: application/json' \
  -d '{
    "project_id": "fad85144-5dc6-4335-9e00-bb66a02608dc",
    "alias_id": "aeb23fb2-f3db-455b-8c58-0fe8c88e4fca",
    "content_type": "instagram",
    "provider": "groq"
  }'
```

#### Batch Mode (ALL aliases - omit alias_id)
```bash
curl -X POST \
  'https://qppbscwuexfrpgecwfvh.supabase.co/functions/v1/persona-filter' \
  -H 'Content-Type: application/json' \
  -d '{
    "project_id": "fad85144-5dc6-4335-9e00-bb66a02608dc",
    "content_type": "instagram",
    "provider": "groq"
  }'
```

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `project_id` | UUID | **Yes** | Master project to transform |
| `alias_id` | UUID | No | Specific alias (omit for batch mode) |
| `content_type` | string | No | Default: "instagram" |
| `generate_all_types` | boolean | No | Generate all 5 content types |
| `provider` | string | No | "groq" (default) or "gemini" |

#### Content Types and Output Formats

| Type | Output JSON Structure |
|------|----------------------|
| `instagram` | `{caption, hashtags[], alt_text}` |
| `product_description` | `{headline, short_description, full_description, features[], bullets[]}` |
| `seo_metadata` | `{title_tag, meta_description, focus_keyword, keywords_secondary[]}` |
| `email_campaign` | `{subject_line, preheader, headline, body, cta_button, signature}` |
| `social_post` | `{post_text, hook, engagement_prompt, hashtags[]}` |

#### Batch Mode Response
```json
{
  "success": true,
  "mode": "batch",
  "project_id": "...",
  "project_title": "Spring Collection Launch",
  "provider": "groq",
  "summary": {
    "total_aliases": 7,
    "fully_successful": 6,
    "partial_success": 0,
    "failed": 1,
    "content_types_generated": ["instagram"]
  },
  "aliases": [
    {
      "alias_id": "...",
      "alias_name": "TechForward",
      "results": [
        {
          "content_type": "instagram",
          "status": "success",
          "id": "...",
          "content": {
            "caption": "Introducing our Spring 2026 collection! ...",
            "hashtags": ["#SpringVibes", "#SustainableFashion", ...],
            "alt_text": "..."
          }
        }
      ]
    },
    // ... 6 more aliases
  ]
}
```

---

## API Reference

### Supabase Connection Details
```
Project URL: https://qppbscwuexfrpgecwfvh.supabase.co
Project ID: qppbscwuexfrpgecwfvh
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcGJzY3d1ZXhmcnBnZWN3ZnZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTY1MjksImV4cCI6MjA4NTczMjUyOX0.UsIcyTuZxvM5LreT_eEM5FvP0LOrXARQw2tXDxE3b50
```

### REST API Examples

```bash
# Get all active aliases
curl 'https://qppbscwuexfrpgecwfvh.supabase.co/rest/v1/aliases?is_active=eq.true' \
  -H 'apikey: YOUR_ANON_KEY'

# Get all projects
curl 'https://qppbscwuexfrpgecwfvh.supabase.co/rest/v1/master_projects' \
  -H 'apikey: YOUR_ANON_KEY'

# Get content for specific alias
curl 'https://qppbscwuexfrpgecwfvh.supabase.co/rest/v1/generated_content?alias_id=eq.UUID' \
  -H 'apikey: YOUR_ANON_KEY'

# Get content overview (view)
curl 'https://qppbscwuexfrpgecwfvh.supabase.co/rest/v1/content_overview' \
  -H 'apikey: YOUR_ANON_KEY'
```

---

## Roadmap

### Phase 1: Core Infrastructure ✅ COMPLETE
- [x] Database schema (11 migrations)
- [x] Persona Filter Edge Function
- [x] Multi-provider LLM support (Groq + Gemini)
- [x] Batch generation mode
- [x] Sample data seeding
- [x] GitHub repository

---

### Phase 2: Frontend Dashboard 🔜 NEXT

**Priority:** HIGH  
**Estimated Time:** 1-2 weeks  
**Purpose:** Visual interface for "The Brain"

#### Required Features

1. **Dashboard Home**
   - Overview cards: total aliases, active projects, content generated today
   - Quick action buttons: "New Project", "Batch Generate", "View Content"
   - Activity feed showing recent generations

2. **Alias Management (`/aliases`)**
   - Grid/list view of all 7 aliases with visual cards
   - Edit modal: name, voice_tone, bio, primary_color, logo_url
   - Toggle active/inactive
   - Preview sample generated content

3. **Project Management (`/projects`)**
   - Create/edit master projects
   - Rich text editor for core_content
   - Status dropdown: draft/active/archived
   - One-click "Generate for All Aliases" button

4. **Content Viewer (`/content`)**
   - Filterable table: by alias, project, content_type, date
   - Preview panel showing formatted content
   - Platform mockups (Instagram frame, email template)
   - Copy-to-clipboard for each field
   - Publish status toggle

5. **Settings (`/settings`)**
   - API key management display
   - Default provider selection
   - Default content type preferences

#### Technical Specification

```
Framework: React 18 + Vite + TypeScript
Styling: Tailwind CSS
State: React Query (TanStack Query) for Supabase data
Auth: Supabase Auth (optional - can start without)

Project Structure:
/frontend
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── Layout.tsx
│   │   ├── dashboard/
│   │   │   ├── StatsCard.tsx
│   │   │   ├── QuickActions.tsx
│   │   │   └── ActivityFeed.tsx
│   │   ├── aliases/
│   │   │   ├── AliasCard.tsx
│   │   │   ├── AliasGrid.tsx
│   │   │   ├── AliasEditModal.tsx
│   │   │   └── VoicePreview.tsx
│   │   ├── projects/
│   │   │   ├── ProjectList.tsx
│   │   │   ├── ProjectEditor.tsx
│   │   │   └── GenerateButton.tsx
│   │   └── content/
│   │       ├── ContentTable.tsx
│   │       ├── ContentFilters.tsx
│   │       ├── ContentPreview.tsx
│   │       └── PlatformMockup.tsx
│   ├── hooks/
│   │   ├── useAliases.ts
│   │   ├── useProjects.ts
│   │   ├── useContent.ts
│   │   └── useGenerate.ts
│   ├── lib/
│   │   └── supabase.ts
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Aliases.tsx
│   │   ├── Projects.tsx
│   │   ├── Content.tsx
│   │   └── Settings.tsx
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── vite.config.ts
```

#### Key Code Snippets

**Supabase Client Setup:**
```typescript
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

export const supabase = createClient<Database>(
  'https://qppbscwuexfrpgecwfvh.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcGJzY3d1ZXhmcnBnZWN3ZnZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTY1MjksImV4cCI6MjA4NTczMjUyOX0.UsIcyTuZxvM5LreT_eEM5FvP0LOrXARQw2tXDxE3b50'
)
```

**Hook for Aliases:**
```typescript
// src/hooks/useAliases.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

export function useAliases() {
  return useQuery({
    queryKey: ['aliases'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('aliases')
        .select('*')
        .order('name')
      if (error) throw error
      return data
    }
  })
}

export function useUpdateAlias() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { error } = await supabase
        .from('aliases')
        .update(updates)
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries(['aliases'])
  })
}
```

**Generate Content Hook:**
```typescript
// src/hooks/useGenerate.ts
export function useGenerateContent() {
  return useMutation({
    mutationFn: async ({ 
      projectId, 
      aliasId, 
      contentType, 
      provider = 'groq' 
    }) => {
      const { data, error } = await supabase.functions.invoke('persona-filter', {
        body: {
          project_id: projectId,
          alias_id: aliasId,  // omit for batch
          content_type: contentType,
          provider
        }
      })
      if (error) throw error
      return data
    }
  })
}
```

---

### Phase 3: Watchtower Scraper

**Priority:** MEDIUM  
**Estimated Time:** 1 week  
**Purpose:** Monitor brand mentions across web/social

#### Architecture
```
External Scrapers → Webhook → Edge Function → Watchtower Table → Dashboard Alerts
```

#### Edge Function to Build: `watchtower-receiver`

```typescript
// supabase/functions/watchtower-receiver/index.ts

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      alias_slug,      // Which brand was mentioned (e.g., "techforward")
      source,          // "twitter", "reddit", "news", etc.
      mention_url,     // Link to the mention
      snippet,         // Text excerpt
      detected_at      // When found (ISO string)
    } = await req.json();

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Look up alias by slug
    const aliasRes = await fetch(
      `${SUPABASE_URL}/rest/v1/aliases?slug=eq.${alias_slug}&select=id`,
      {
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        }
      }
    );
    const aliasData = await aliasRes.json();
    
    if (!aliasData || aliasData.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Alias not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Basic sentiment analysis
    const sentiment = analyzeSentiment(snippet);

    // Save to watchtower table
    const insertRes = await fetch(
      `${SUPABASE_URL}/rest/v1/watchtower`,
      {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          alias_id: aliasData[0].id,
          source,
          mention_url,
          snippet,
          sentiment,
          detected_at: detected_at || new Date().toISOString()
        })
      }
    );

    const inserted = await insertRes.json();
    return new Response(
      JSON.stringify({ success: true, id: inserted[0]?.id }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Simple sentiment analysis (can be upgraded to LLM-based)
function analyzeSentiment(text: string): string {
  const positive = ['love', 'great', 'amazing', 'awesome', 'excellent', 'best', 'recommend'];
  const negative = ['hate', 'terrible', 'awful', 'worst', 'bad', 'horrible', 'scam'];
  
  const lower = text.toLowerCase();
  const posCount = positive.filter(word => lower.includes(word)).length;
  const negCount = negative.filter(word => lower.includes(word)).length;
  
  if (posCount > negCount) return 'positive';
  if (negCount > posCount) return 'negative';
  return 'neutral';
}
```

#### Webhook Payload Format
```json
{
  "alias_slug": "techforward",
  "source": "twitter",
  "mention_url": "https://twitter.com/user/status/123456789",
  "snippet": "Just discovered TechForward - their products are amazing!",
  "detected_at": "2026-02-04T12:00:00Z"
}
```

#### External Scraper Options
1. **Apify** - Pre-built actors for Twitter, Reddit, Google News
2. **Brand24** - Commercial brand monitoring API
3. **Mention.com** - Social listening platform
4. **Custom Python** - BeautifulSoup + scheduled Cloud Functions

---

### Phase 4: Multi-Channel Distribution

**Priority:** MEDIUM  
**Estimated Time:** 1 week  
**Purpose:** Automate content publishing

#### Make.com/Zapier Workflow Design

```
TRIGGER: New row in generated_content WHERE is_published = false

STEP 1: Fetch content + alias details from Supabase

STEP 2: Route by content_type:
  - instagram → Meta Graph API (requires Page Token)
  - twitter → Twitter API v2 (OAuth)
  - email → SendGrid or Mailchimp API
  - linkedin → LinkedIn Marketing API

STEP 3: Log to distribution_log table

STEP 4: Update is_published = true
```

#### Edge Function to Build: `distribute-content`

```typescript
// supabase/functions/distribute-content/index.ts

interface DistributionRequest {
  content_id: string;
  platforms: string[];  // ["instagram", "twitter", "email"]
}

Deno.serve(async (req) => {
  const { content_id, platforms } = await req.json();

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  // Platform API keys (set as secrets)
  const META_ACCESS_TOKEN = Deno.env.get('META_ACCESS_TOKEN');
  const TWITTER_BEARER_TOKEN = Deno.env.get('TWITTER_BEARER_TOKEN');
  const SENDGRID_API_KEY = Deno.env.get('SENDGRID_API_KEY');

  // Get content with alias info
  const contentRes = await fetch(
    `${SUPABASE_URL}/rest/v1/generated_content?id=eq.${content_id}&select=*,aliases(name,slug),master_projects(title)`,
    {
      headers: {
        'apikey': SUPABASE_SERVICE_ROLE_KEY!,
        'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      }
    }
  );
  const content = (await contentRes.json())[0];

  const results = [];

  for (const platform of platforms) {
    try {
      let externalId = null;

      // Platform-specific publishing logic
      switch (platform) {
        case 'instagram':
          externalId = await publishToInstagram(content, META_ACCESS_TOKEN);
          break;
        case 'twitter':
          externalId = await publishToTwitter(content, TWITTER_BEARER_TOKEN);
          break;
        case 'email':
          externalId = await sendEmail(content, SENDGRID_API_KEY);
          break;
      }

      // Log success
      await logDistribution(content_id, platform, 'published', externalId);
      results.push({ platform, status: 'success', external_id: externalId });

    } catch (error) {
      // Log failure
      await logDistribution(content_id, platform, 'failed', null, error.message);
      results.push({ platform, status: 'failed', error: error.message });
    }
  }

  // Update content as published if any succeeded
  if (results.some(r => r.status === 'success')) {
    await fetch(
      `${SUPABASE_URL}/rest/v1/generated_content?id=eq.${content_id}`,
      {
        method: 'PATCH',
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          is_published: true,
          published_at: new Date().toISOString()
        })
      }
    );
  }

  return new Response(JSON.stringify({ results }));
});
```

---

### Phase 5: Advanced Features (Future)

| Feature | Description | Complexity |
|---------|-------------|------------|
| AI Approval Workflow | LLM reviews content before publishing | Medium |
| Analytics Dashboard | Engagement tracking per alias | High |
| Content Calendar | Schedule generations in advance | Medium |
| Multi-Language | Translate content per region | Medium |
| A/B Testing | Test voice variations | High |

---

## Setup Instructions

### For New Development

1. **Clone Repository**
```bash
git clone https://github.com/12Matt3r/Umbrellaos.git
cd Umbrellaos
```

2. **Environment Variables** (already set in Supabase)
```bash
# Edge Function Secrets (Supabase Dashboard > Edge Functions > Secrets)
GROQ_API_KEY=gsk_...
GEMINI_API_KEY=AIza...
```

3. **Test API**
```bash
# Verify connection
curl 'https://qppbscwuexfrpgecwfvh.supabase.co/rest/v1/aliases' \
  -H 'apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcGJzY3d1ZXhmcnBnZWN3ZnZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTY1MjksImV4cCI6MjA4NTczMjUyOX0.UsIcyTuZxvM5LreT_eEM5FvP0LOrXARQw2tXDxE3b50'

# Test batch generation
curl -X POST \
  'https://qppbscwuexfrpgecwfvh.supabase.co/functions/v1/persona-filter' \
  -H 'Content-Type: application/json' \
  -d '{"project_id":"fad85144-5dc6-4335-9e00-bb66a02608dc","content_type":"instagram"}'
```

---

## Handoff Guide for Future Agents

### Critical Information

1. **Supabase Project:**
   - URL: `https://qppbscwuexfrpgecwfvh.supabase.co`
   - Project ID: `qppbscwuexfrpgecwfvh`
   - Anon Key: In README above
   - Service Role Key: Set as Edge Function secret

2. **Existing Project ID for Testing:**
   - `fad85144-5dc6-4335-9e00-bb66a02608dc` (Spring Collection Launch)

3. **Active Alias IDs:**
   - TechForward: `aeb23fb2-f3db-455b-8c58-0fe8c88e4fca`
   - Vida Living: `d8d0b612-e86b-4b60-a009-fb2ffef16f45`
   - Peak Performance: `a65c7da8-2287-4fdc-a9aa-d36551c28520`
   - GreenPath: `b56c2a72-d120-4330-8a17-578768150730`
   - Maison Élite: `29772b6e-9561-404d-a552-06089a23655b`
   - VIBE CHECK: `0710f51c-80f2-4698-9884-f6c8ca79a04c`
   - Umbrella HQ: `7b51eadd-19b3-4a79-a17f-80bdcef47e9f`

4. **LLM Providers:**
   - Groq: Default, fast (Llama 3.3 70B)
   - Gemini: Backup (may hit rate limits on free tier)

### Key Files

| File | Purpose |
|------|---------|
| `supabase/functions/persona-filter/index.ts` | Main AI transformation logic |
| `code/supabase-types.ts` | TypeScript types for all tables |
| `supabase/migrations/*.sql` | Database schema definitions |

### What to Build Next

**Immediate Priority: Phase 2 Frontend**
- React dashboard with Supabase integration
- See detailed spec in Roadmap section above
- Use provided hook code snippets

### Known Issues

1. **Occasional JSON Parse Errors:** Some LLM responses truncate, causing parse failures. The function continues and reports partial success.

2. **Gemini Rate Limits:** Free tier quota can be exceeded. Switch to Groq provider if this happens.

---

## File Structure

```
Umbrellaos/
├── README.md                              # This documentation
├── supabase/
│   ├── migrations/
│   │   ├── 001_enable_extensions.sql
│   │   ├── 002_create_aliases.sql
│   │   ├── 003_create_master_projects.sql
│   │   ├── 004_create_generated_content.sql
│   │   ├── 005_create_watchtower.sql
│   │   ├── 006_create_distribution_log.sql
│   │   ├── 007_create_indexes.sql
│   │   ├── 008_create_triggers.sql
│   │   ├── 009_create_view.sql
│   │   ├── 010_enable_rls.sql
│   │   └── 011_create_rls_policies.sql
│   └── functions/
│       └── persona-filter/
│           └── index.ts                   # Deployed Edge Function
├── code/
│   ├── edge-functions/
│   │   └── persona-filter.ts              # Reference copy
│   └── supabase-types.ts                  # Generated TypeScript types
└── frontend/                              # Phase 2 (to be created)
```

---

## License

Proprietary - Umbrella OS

---

## Repository

**GitHub:** https://github.com/12Matt3r/Umbrellaos

**Last Updated:** February 4, 2026
