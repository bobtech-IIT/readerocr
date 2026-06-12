// api/parse.js
// Vercel Serverless Function proxy for Sorigin Reader OCR v4.1 (Cerebras Edition).
// Securely handles the Cerebras API Key and structures prompts server-side.

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
    }

    try {
        const { cvText, selectedPosition, jobPositions } = req.body;

        if (!cvText) {
            return res.status(400).json({ error: "Missing cvText in request body." });
        }

        // Secure API Key Retrieval
        const apiKey = process.env.CEREBRAS_API_KEY || 'csk-4p8j53vwfmwhckpvdt5xep4h2jx4tt68fjncvj3nrmtkdvvn';
        const apiEndpoint = 'https://api.cerebras.ai/v1/chat/completions';
        const modelName = 'gpt-oss-120b';

        // Construct schema dynamically matching frontend selection
        const bestFitRoleDesc = selectedPosition === 'auto'
            ? `The best matching target job title selected strictly from this available campaign list: [${Object.keys(jobPositions || {}).join(', ')}]. If none of these match, determine the closest title.`
            : "A standardized job title that candidate is best fit for, based on skills/experience (e.g. Senior Software Engineer, Operations Manager)";

        const schemaJsonObj = {
            candidateName: "Name of the candidate",
            mobileNo: "Mobile number, return 'missing value' if not found",
            emailId: "Email address, return 'missing value' if not found",
            experience: "Work experience or total years, return 'missing value' if not found",
            qualification: "Higher education qualification, return 'missing value' if not found",
            specialisation: "Academic specialisation or stream, return 'missing value' if not found",
            certification: "Professional certificates separated by comma, return 'missing value' if not found",
            currentCompany: "Current employer company, return 'missing value' if not found",
            currentDesignation: "Current designation, return 'missing value' if not found",
            achievement: "Major achievements, return 'missing value' if not found",
            languagesKnown: "Languages candidate knows, return 'missing value' if not found",
            skills: "List of technical or core skills separated by comma, return 'missing value' if not found",
            dateOfBirth: "Date of birth, return 'missing value' if not found",
            linkedinProfileUrl: "Absolute LinkedIn Profile URL starting with https://. Pull it extremely accurately. Return 'missing value' if not found.",
            address: "Mailing address, return 'missing value' if not found",
            location: "City/state location, return 'missing value' if not found",
            maritalStatus: "Marital status, return 'missing value' if not found",
            bestFitRole: bestFitRoleDesc,
            matchScore: "An integer from 0 to 100 based on their competency score for this best fit role",
            roleExplanation: "A clean 1-sentence explanation summary of why they fit this role"
        };

        const promptText = `You are an expert HR data parsing assistant. Extract candidate profile details from the raw CV text.
You MUST map extracted details precisely to the following JSON structure. If any field is not found, fill it EXACTLY with "missing value".

${JSON.stringify(schemaJsonObj, null, 2)}

EXTRACTED LINKEDIN URL RULE: 
- Search contact details, footers, headers for the candidate's personal LinkedIn URL.
- It MUST be a valid absolute URL starting with "https://". If not present, return "missing value".

RAW CV TEXT TO ANALYZE:
=======================================
${cvText}
=======================================

Return ONLY the parsed JSON object matching the exact keys provided. Do not include markdown code block syntax (like \`\`\`json). Return raw valid stringified JSON only.`;

        const requestBody = {
            model: modelName,
            messages: [{ role: "user", content: promptText }],
            response_format: { type: "json_object" }
        };

        const response = await fetch(apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errText = await response.text();
            return res.status(response.status).json({
                error: `Cerebras API returned error: ${errText}`
            });
        }

        const data = await response.json();
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message || !data.choices[0].message.content) {
            return res.status(500).json({ error: "Invalid response structure from Cerebras API." });
        }

        let content = data.choices[0].message.content.trim();
        // Remove markdown formatting block if the model output has it
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (jsonMatch) content = jsonMatch[1].trim();

        const parsedContent = JSON.parse(content);
        return res.status(200).json(parsedContent);

    } catch (error) {
        console.error("Vercel Serverless Function Proxy Error:", error);
        return res.status(500).json({
            error: "Failed to parse CV contents securely.",
            details: error.message
        });
    }
}
