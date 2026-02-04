# Umbrella OS - Multi-Alias Management Platform

A centralized dashboard ("The Brain") that manages multiple distinct brand aliases ("The Apps"). One action in the Brain ripples across all aliases - achieving "Administrative Friction Reduction."

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     THE BRAIN (Central Hub)                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │   Aliases   │  │  Projects   │  │ Watchtower  │          │
│  │  (7 brands) │  │  (content)  │  │ (monitoring)│          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    PERSONA FILTER ENGINE                     │
│         Groq (fast) │ Gemini (Google AI) providers          │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      THE APPS (Outputs)                      │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐    │
│  │  Tech  │ │Lifestyle│ │ Sport  │ │  Eco   │ │ Luxury │    │
│  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘    │
│  ┌────────┐ ┌────────┐                                      │
│  │ Youth  │ │  Main  │                                      │
│  └────────┘ └────────┘                                      │
└─────────────────────────────────────────────────────────────┘
```

## Features

- **7 Brand Aliases** with distinct voice tones and visual identities
- **AI-Powered Content Transformation** using Groq or Gemini
- **Multi-Channel Output**: Instagram, Product Descriptions, SEO, Email, Social
- **Cross-Subdomain Cart Persistence** for unified commerce
- **Brand Monitoring** via Watchtower system

## Tech Stack

- **Database**: Supabase (PostgreSQL)
- **Edge Functions**: Deno (Supabase Edge Functions)
- **LLM Providers**: Groq, Google Gemini
- **Frontend**: JavaScript with CSS Variable Morphing

## Database Schema

| Table | Purpose |
|-------|---------|
| `aliases` | Brand identity repository (voice, colors, fonts) |
| `master_projects` | Neutral content source ("The Brain") |
| `generated_content` | AI-transformed content per alias |
| `watchtower` | Brand mention monitoring |
| `distribution_log` | Publishing audit trail |

## API Endpoints

### Persona Filter
```bash
POST /functions/v1/persona-filter
Content-Type: application/json

{
  "project_id": "uuid",
  "alias_id": "uuid",
  "content_type": "instagram|product_description|seo_metadata|email_campaign|social_post",
  "provider": "groq|gemini",
  "generate_all_types": false
}
```

## Brand Aliases

| Slug | Brand | Voice |
|------|-------|-------|
| `tech` | TechForward | Professional, innovative, data-driven |
| `lifestyle` | Vida Living | Warm, aspirational, inclusive |
| `sport` | Peak Performance | Energetic, motivational, competitive |
| `eco` | GreenPath | Thoughtful, educational, hopeful |
| `luxury` | Maison Élite | Sophisticated, exclusive, refined |
| `youth` | VIBE CHECK | Trendy, playful, authentic |
| `main` | Umbrella HQ | Balanced, professional, adaptable |

## Environment Variables

```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GROQ_API_KEY=your_groq_key
GEMINI_API_KEY=your_gemini_key
```

## Setup

1. Create a Supabase project
2. Run the SQL migrations in `supabase/` directory
3. Deploy edge functions
4. Configure environment variables
5. Test with sample data

## License

MIT
