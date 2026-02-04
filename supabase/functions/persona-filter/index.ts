/**
 * Umbrella OS - Persona Filter Edge Function (Multi-Provider + Batch)
 * Transforms neutral content into alias-specific creative
 * Supports: Groq (fast) and Gemini (Google AI)
 * 
 * BATCH MODE: When alias_id is null/undefined, generates for ALL active aliases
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

// LLM Provider implementations
async function callGroq(systemPrompt: string, userPrompt: string, apiKey: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 2000,
    })
  });

  if (!response.ok) {
    throw new Error(`Groq API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callGemini(systemPrompt: string, userPrompt: string, apiKey: string): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${systemPrompt}\n\n${userPrompt}` }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// Helper: Process single alias content generation
async function processSingleAlias(
  project: { id: string; title: string; core_content: string },
  alias: { id: string; name: string; voice_tone: string; bio: string },
  contentTypes: string[],
  selectedProvider: string,
  apiKeys: { groq?: string; gemini?: string },
  supabaseConfig: { url: string; serviceKey: string }
): Promise<{ alias_id: string; alias_name: string; results: any[] }> {
  const results = [];
  
  for (const type of contentTypes) {
    const spec = CONTENT_SPECS[type];
    if (!spec) continue;

    // Construct prompts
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

    const userPrompt = `Generate ${type} content for this project:

PROJECT TITLE: ${project.title}

CORE CONTENT TO ADAPT:
${project.core_content}

Remember: Return ONLY the JSON object, no other text.`;

    try {
      // Call selected LLM provider
      let generatedText: string;
      
      if (selectedProvider === 'gemini') {
        generatedText = await callGemini(systemPrompt, userPrompt, apiKeys.gemini!);
      } else {
        generatedText = await callGroq(systemPrompt, userPrompt, apiKeys.groq!);
      }

      // Parse JSON response
      let finalCopy;
      try {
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
          provider: selectedProvider,
          error: 'Failed to parse AI response as JSON',
          raw_response: generatedText.substring(0, 500)
        });
        continue;
      }

      // Save to database
      const insertResponse = await fetch(
        `${supabaseConfig.url}/rest/v1/generated_content`,
        {
          method: 'POST',
          headers: {
            'apikey': supabaseConfig.serviceKey,
            'Authorization': `Bearer ${supabaseConfig.serviceKey}`,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({
            project_id: project.id,
            alias_id: alias.id,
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
          provider: selectedProvider,
          id: insertedData[0]?.id,
          content: finalCopy
        });
      } else {
        results.push({ 
          content_type: type, 
          status: 'error', 
          provider: selectedProvider,
          error: 'Failed to save to database' 
        });
      }
    } catch (llmError) {
      results.push({ 
        content_type: type, 
        status: 'error', 
        provider: selectedProvider,
        error: (llmError as Error).message 
      });
    }
  }

  return {
    alias_id: alias.id,
    alias_name: alias.name,
    results
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { 
      project_id, 
      alias_id,  // Now optional - if null, batch mode activates
      content_type, 
      generate_all_types,
      provider = 'groq'
    } = await req.json();

    // Validate project_id is always required
    if (!project_id) {
      return new Response(
        JSON.stringify({ error: { code: 'INVALID_INPUT', message: 'project_id is required' } }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentTypes = generate_all_types 
      ? Object.keys(CONTENT_SPECS) 
      : [content_type || 'instagram'];

    // Get environment variables
    const GROQ_API_KEY = Deno.env.get('GROQ_API_KEY');
    const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Validate provider API key
    const selectedProvider = provider.toLowerCase();
    if (selectedProvider === 'groq' && !GROQ_API_KEY) {
      return new Response(
        JSON.stringify({ error: { code: 'CONFIG_ERROR', message: 'GROQ_API_KEY not configured' } }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (selectedProvider === 'gemini' && !GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ error: { code: 'CONFIG_ERROR', message: 'GEMINI_API_KEY not configured' } }),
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

    // Config objects for helper function
    const apiKeys = { groq: GROQ_API_KEY, gemini: GEMINI_API_KEY };
    const supabaseConfig = { url: SUPABASE_URL!, serviceKey: SUPABASE_SERVICE_ROLE_KEY! };

    // ========================================
    // BATCH MODE: No alias_id provided
    // ========================================
    if (!alias_id) {
      // Fetch ALL active aliases
      const allAliasesResponse = await fetch(
        `${SUPABASE_URL}/rest/v1/aliases?is_active=eq.true&select=id,name,voice_tone,bio`,
        {
          headers: {
            'apikey': SUPABASE_SERVICE_ROLE_KEY!,
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          }
        }
      );
      const allAliases = await allAliasesResponse.json();

      if (!allAliases || allAliases.length === 0) {
        return new Response(
          JSON.stringify({ error: { code: 'NO_ALIASES', message: 'No active aliases found' } }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Process all aliases in parallel
      const batchPromises = allAliases.map((alias: any) =>
        processSingleAlias(project, alias, contentTypes, selectedProvider, apiKeys, supabaseConfig)
      );

      const batchResults = await Promise.all(batchPromises);

      // Calculate summary stats
      const totalAliases = batchResults.length;
      const successCount = batchResults.filter(r => 
        r.results.every(result => result.status === 'success')
      ).length;
      const partialCount = batchResults.filter(r => 
        r.results.some(result => result.status === 'success') && 
        r.results.some(result => result.status === 'error')
      ).length;

      return new Response(
        JSON.stringify({
          success: true,
          mode: 'batch',
          project_id,
          project_title: project.title,
          provider: selectedProvider,
          summary: {
            total_aliases: totalAliases,
            fully_successful: successCount,
            partial_success: partialCount,
            failed: totalAliases - successCount - partialCount,
            content_types_generated: contentTypes
          },
          aliases: batchResults
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ========================================
    // SINGLE MODE: Specific alias_id provided
    // ========================================
    
    // Fetch single alias data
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

    // Process single alias
    const singleResult = await processSingleAlias(
      project, alias, contentTypes, selectedProvider, apiKeys, supabaseConfig
    );

    return new Response(
      JSON.stringify({ 
        success: true, 
        mode: 'single',
        project_id,
        alias_id,
        alias_name: alias.name,
        provider: selectedProvider,
        results: singleResult.results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: { 
          code: 'FUNCTION_ERROR', 
          message: (error as Error).message 
        } 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
