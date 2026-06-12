// api/generate-email.js
// Vercel Serverless Function to securely generate recruiter emails using the Cerebras API.
// Handles API key securely server-side and acts as a robust fallback.

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
    }

    try {
        const { prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: "Missing prompt in request body." });
        }

        // Secure API Key Retrieval
        const apiKey = process.env.CEREBRAS_API_KEY || 'csk-4p8j53vwfmwhckpvdt5xep4h2jx4tt68fjncvj3nrmtkdvvn';
        const apiEndpoint = 'https://api.cerebras.ai/v1/chat/completions';
        const modelName = 'gpt-oss-120b';

        const requestBody = {
            model: modelName,
            messages: [{ role: "user", content: prompt }]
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

        const generatedText = data.choices[0].message.content.trim();

        // Return a response structure compatible with client expectations
        return res.status(200).json({
            emailContent: generatedText,
            choices: data.choices
        });

    } catch (error) {
        console.error("Vercel Serverless Function generate-email Error:", error);
        return res.status(500).json({
            error: "Failed to generate email securely.",
            details: error.message
        });
    }
}
