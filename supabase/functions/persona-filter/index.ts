/**
 * Umbrella OS - Persona Filter Edge Function
 * Transforms neutral content into alias-specific creative using Groq API
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

// Content type specifications
const CONTENT_SPECS: Record<string, { instruction: string; format: string }> = {
  instagram: {
    instruction: `Generate an Instagram-ready caption with emojis, line breaks for readability, and strategic hashtag placement. Maximum 2200 characters. Include a clear call-to-action.`,
    format: `{"caption": "string", "hashtags": ["array of 5-10 hashtags"], "alt_text": "accessibility description"}`
  },
  product_description: {
    instruction: `Create a compelling product description highlighting benefits and addressing pain points. Structure for e-commerce display.`,
    format: `{"headline": "string", "short_description": "2-3 sentences", "full_description": "detailed copy", "features": ["bullet points"], "bullets": ["purchase decision points"]}`
  },
  seo_metadata: {
    instruction: `Generate SEO-optimized metadata. Follow best practices for character limits.`,
    format: `{"title_tag": "50-60 chars", "meta_description": "150-160 chars", "focus_keyword": "string", "keywords_secondary": ["array"], "schema_type": "Schema.org type"}`
  },
  email_campaign: {
    instruction: `Create email marketing copy with compelling subject line, preheader, and body optimized for engagement.`,
    format: `{"subject_line": "40 chars max", "preheader": "60-100 chars", "headline": "string", "body": "email content", "cta_button": "button text", "signature": "sign-off"}`
  },
  social_post: {
    instruction: `Generate platform-agnostic social media copy optimized for engagement with hooks and action triggers.`,
    format: `{"post_text": "main content", "hook": "attention grabber", "engagement_prompt": "question or CTA", "hashtags": ["relevant tags"]}`
  }
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { project_id, alias_id, content_type, generate_all_types } = await req.json();

    // Validate inputs
    if (!project_id || !alias_id) {
      return new Response(
        JSON.stringify({ error: { code: 'INVALID_INPUT', message: 'project_id and alias_id are required' } }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentTypes = generate_all_types 
      ? Object.keys(CONTENT_SPECS) 
      : [content_type || 'instagram'];

    // Get environment variables
    const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ error: { code: 'CONFIG_ERROR', message: 'GROQ_API_KEY not configured' } }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch project data
    const projectResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/master_projects?id=eq.${project_id}&select=id,title,core_content`,
      {
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        }
      }
    );
    const projectData = await projectResponse.json();
    
    if (!projectData || projectData.length === 0) {
      return new Response(
        JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Project not found' } }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const project = projectData[0];

    // Fetch alias data
    const aliasResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/aliases?id=eq.${alias_id}&select=id,name,voice_tone,bio`,
      {
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        }
      }
    );
    const aliasData = await aliasResponse.json();
    
    if (!aliasData || aliasData.length === 0) {
      return new Response(
        JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Alias not found' } }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const alias = aliasData[0];

    // Process each content type
    const results = [];
    
    for (const type of contentTypes) {
      const spec = CONTENT_SPECS[type];
      if (!spec) continue;

      // Construct system prompt
      const systemPrompt = `You are the official AI copywriter for ${alias.name}.

BRAND IDENTITY:
${alias.bio || 'A distinctive brand with unique voice.'}

VOICE & TONE:
${alias.voice_tone}

CONTENT REQUIREMENTS:
${spec.instruction}

CRITICAL: Return ONLY valid JSON matching this exact structure:
${spec.format}

Do not include any text before or after the JSON. Do not use markdown code blocks.`;

      // Call Groq API
      const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemPrompt },
            { 
              role: 'user', 
              content: `Generate ${type} content for this project:

PROJECT TITLE: ${project.title}

CORE CONTENT TO ADAPT:
${project.core_content}

Remember: Return ONLY the JSON object, no other text.`
            }
          ],
          temperature: 0.7,
          max_tokens: 2000,
        })
      });

      if (!groqResponse.ok) {
        const errorText = await groqResponse.text();
        results.push({ 
          content_type: type, 
          status: 'error', 
          error: `Groq API error: ${groqResponse.status}` 
        });
        continue;
      }

      const groqData = await groqResponse.json();
      const generatedText = groqData.choices?.[0]?.message?.content || '';

      // Parse JSON response
      let finalCopy;
      try {
        // Try to extract JSON from response
        const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          finalCopy = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('No JSON found in response');
        }
      } catch (parseError) {
        results.push({ 
          content_type: type, 
          status: 'error', 
          error: 'Failed to parse AI response as JSON',
          raw_response: generatedText.substring(0, 500)
        });
        continue;
      }

      // Save to database
      const insertResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/generated_content`,
        {
          method: 'POST',
          headers: {
            'apikey': SUPABASE_SERVICE_ROLE_KEY!,
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({
            project_id: project_id,
            alias_id: alias_id,
            content_type: type,
            final_copy: finalCopy,
            is_published: false
          })
        }
      );

      if (insertResponse.ok) {
        const insertedData = await insertResponse.json();
        results.push({ 
          content_type: type, 
          status: 'success', 
          id: insertedData[0]?.id,
          content: finalCopy
        });
      } else {
        results.push({ 
          content_type: type, 
          status: 'error', 
          error: 'Failed to save to database' 
        });
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        project_id,
        alias_id,
        alias_name: alias.name,
        results 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'FUNCTION_ERROR', 
          message: error.message 
        } 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
