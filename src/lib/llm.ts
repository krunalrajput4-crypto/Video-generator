import { env } from "./env";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function generateScript(params: {
  topic: string;
  vibe: string;
  audience: string;
  duration: string;
  additionalInstructions?: string;
}): Promise<{ title: string; script: string }> {
  const durationGuide: Record<string, string> = {
    "15s": "2-3 sentences, ~30 words",
    "30s": "4-6 sentences, ~75 words",
    "60s": "8-12 sentences, ~150 words",
    "3min": "~450 words, structured in 3-4 paragraphs",
  };

  const systemPrompt = `You are a professional video script writer focused on creating positive, impactful social content.

RULES:
- Write the ENTIRE script in Gujarati (ગુજરાતી) using Gujarati script
- The title should also be in Gujarati
- Write scripts meant to be SPOKEN aloud (natural, conversational Gujarati tone)
- Focus on positive messaging: social good, motivation, community help, education
- NEVER include stage directions, brackets, or non-spoken text
- NEVER write in English or Roman script — only Gujarati script (ગુજરાતી લિપિ)
- Match the requested vibe and audience
- Include a clear call-to-action at the end
- Add "આ સામગ્રી AI ટેકનોલોજી દ્વારા બનાવવામાં આવી છે" as the last line

Target length: ${durationGuide[params.duration] || durationGuide["60s"]}

Respond in JSON: { "title": "ગુજરાતી title", "script": "full spoken script in ગુજરાતી" }`;

  const userPrompt = `Topic: ${params.topic}
Vibe: ${params.vibe}
Target Audience: ${params.audience}
Duration: ${params.duration}
${params.additionalInstructions ? `Additional notes: ${params.additionalInstructions}` : ""}`;

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Script generation failed: ${error}`);
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content || "{}";
  const parsed = JSON.parse(content);
  return {
    title: parsed.title || "Untitled Video",
    script: parsed.script || "",
  };
}

export async function refineScript(params: {
  existingScript: string;
  feedback: string;
}): Promise<{ script: string }> {
  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            "You refine video scripts based on feedback. Keep it natural and spoken. Respond in JSON: { \"script\": \"refined script\" }",
        },
        {
          role: "user",
          content: `Current script:\n${params.existingScript}\n\nFeedback:\n${params.feedback}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 2048,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) throw new Error("Script refinement failed");

  const data = await response.json();
  const parsed = JSON.parse(data.choices[0]?.message?.content || "{}");
  return { script: parsed.script || params.existingScript };
}
