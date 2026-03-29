const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-20250514";

const baseHeaders = {
  "Content-Type": "application/json",
  "anthropic-version": "2023-06-01",
  "anthropic-dangerous-direct-browser-access": "true",
};

export async function scoreResume(apiKey, resumeText, jobDescription) {
  const prompt = `You are an expert ATS (Applicant Tracking System) analyzer. Analyze this resume against the job description and return ONLY a JSON object.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY this JSON structure with no other text:
{
  "ats_score": <number 0-100>,
  "match_tier": <"Excellent" | "Good" | "Fair" | "Poor">,
  "top_missing_keywords": [<array of 5-8 important missing keywords/phrases as strings>]
}`;

  const response = await fetch(CLAUDE_API_URL, {
    method: "POST",
    headers: { ...baseHeaders, "x-api-key": apiKey },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${response.status}`);
  }

  const data = await response.json();
  const text = data.content.map((b) => b.text || "").join("");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

export async function optimizeResume(apiKey, resumeText, jobDescription) {
  const prompt = `You are an expert resume optimizer and career coach. Analyze this resume against the job description and return ONLY a JSON object with specific improvements.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return ONLY this JSON structure with no other text:
{
  "match_score": <number 0-100>,
  "top_3_changes": [<exactly 3 specific, actionable improvement suggestions as strings>],
  "keywords_to_add": [<array of 6-10 high-impact keywords/phrases from JD missing in resume>],
  "rewritten_summary": "<a powerful 3-4 sentence professional summary tailored to this specific job>",
  "rewritten_headline": "<a compelling one-line professional headline for this role>",
  "ats_breakdown": {
    "skills_match": <number 0-100>,
    "experience_match": <number 0-100>,
    "title_match": <number 0-100>
  }
}`;

  const response = await fetch(CLAUDE_API_URL, {
    method: "POST",
    headers: { ...baseHeaders, "x-api-key": apiKey },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1500,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${response.status}`);
  }

  const data = await response.json();
  const text = data.content.map((b) => b.text || "").join("");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}
