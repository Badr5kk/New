import { GoogleGenAI } from "@google/genai";
import type { Client, GroundingChunk, GeneratedMessage, GeneratedSequence } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export interface ProspectingResult {
    clients: Client[];
    groundingChunks: GroundingChunk[];
}

export interface ProspectingOptions {
  businessSector: string;
  location: string;
  count: number;
  isBoutique?: boolean;
  isNew?: boolean;
  userCoords?: { latitude: number; longitude: number; };
}

const extractJson = (text: string): any => {
    const jsonRegex = /```json\s*([\s\S]*?)\s*```/;
    const match = text.match(jsonRegex);
    if (match && match[1]) {
        try {
            return JSON.parse(match[1]);
        } catch (e) {
            console.error("Failed to parse extracted JSON", e);
        }
    }
    try {
        // Fallback for cases where the AI doesn't use markdown fences
        return JSON.parse(text);
    } catch (e) {
        console.error("Failed to parse the whole response as JSON", e);
    }
    throw new Error("No valid JSON found in the model's response.");
};

export const prospectClients = async (options: ProspectingOptions): Promise<ProspectingResult> => {
    const { businessSector, location, count, isBoutique, isNew, userCoords } = options;

    let filters = [];
    if (isBoutique) {
        filters.push("Focus on small boutiques (e.g., less than 20 employees or under 200 reviews).");
    }
    if (isNew) {
        filters.push("Prioritize newly created businesses (registered or opened in the last 12 months).");
    }

    const prompt = `
    Find ${count} potential B2B clients in the "${businessSector}" sector in/near "${location}".
    ${filters.join(' ')}

    Your primary goal is to perform a deep search to find the direct contact information of the **business owner or a key decision-maker**. Do not settle for generic info@ or sales@ emails unless no other option exists.

    For each client, provide a rich, detailed profile. The final output must be ONLY a JSON object in a markdown block.
    The JSON object must have a single key "clients" which is an array of client objects.
    Each client object MUST strictly adhere to the following structure:
    {
        "companyName": "string",
        "sector": { "category": "string", "subcategory": "string (optional)" },
        "owner": { "name": "string|null (The business owner's full name if discoverable)", "isGuessed": "boolean (true if the name is an educated guess)" },
        "contact": {
            "email": "string|null",
            "phone": "string|null",
            "whatsapp": "string|null (A phone number specifically for WhatsApp)",
            "emailVerified": "boolean (MUST be true if an email is provided)"
        },
        "website": "string|null",
        "social_profiles": { "linkedin": "url|null", "facebook": "url|null", "instagram": "url|null", "x_twitter": "url|null" },
        "address": { "street": "string", "city": "string", "postalCode": "string", "country": "string", "mapsUrl": "string (Google Maps URL)" },
        "activity": "string (1-2 line summary of their main business activity)",
        "attentionHooks": {
            "whyContactNow": "string (e.g., recently opened, new reviews, missing key feature on site)",
            "quickWinIdeas": ["string", "..."],
            "icebreaker": "string (1 sentence personalized intro based on their site/reviews)"
        },
        "notesForOutreach": "string (A short, personalized angle for outreach)",
        "tech_signals": ["string", "..."] (e.g., "WordPress", "Shopify", "Google Analytics"),
        "size_bucket": "string" (e.g., "1-10 employees", "11-50 employees"),
        "year_founded": "string|null"
    }

    **CRITICAL INSTRUCTIONS:**
    1.  **Owner Discovery**: Search the company's website (about us page), social media (especially LinkedIn), and public registries to find the owner's name. If you infer the name, set \`isGuessed\` to true.
    2.  **Contact Details**: Prioritize direct emails, mobile phones, and WhatsApp numbers.
    3.  **Email Verification (MANDATORY)**: Before including any email, you MUST simulate a verification process. **Only return emails that you assess as valid and deliverable**. If you provide an email, you MUST set \`contact.emailVerified\` to \`true\`. Do not include unverified or likely invalid emails.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: userCoords ? {
                    retrievalConfig: {
                        latLng: userCoords
                    }
                } : undefined,
            }
        });

        const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
        const groundingChunks: GroundingChunk[] = groundingMetadata?.groundingChunks || [];

        const text = response.text.trim();
        if (!text) {
            throw new Error("Received an empty response from the API.");
        }

        const result = extractJson(text);

        if (!result.clients || !Array.isArray(result.clients)) {
            throw new Error("Invalid data structure in API response. Expected a 'clients' array.");
        }
        
        return {
            clients: result.clients,
            groundingChunks,
        };

    } catch (error) {
        console.error("Error prospecting clients:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to prospect clients: ${error.message}`);
        }
        throw new Error("An unknown error occurred while prospecting clients.");
    }
};


export const generateOutreachMessage = async (client: Client, aboutUs: string, platform: string): Promise<GeneratedMessage> => {
    const prompt = `
    As a B2B sales expert, write a concise, compelling, and platform-appropriate outreach message.

    **My Company Profile (About Us):**
    ${aboutUs}

    **Target Client Data:**
    - Company Name: ${client.companyName}
    - Owner's Name: ${client.owner?.name || 'the Owner'}
    - Business Activity: ${client.activity}
    - Icebreaker Idea: ${client.attentionHooks.icebreaker}
    - Quick Win Idea: ${client.attentionHooks.quickWinIdeas.join(', ')}
    - Outreach Angle: ${client.notesForOutreach}

    **Task:**
    Generate a message for the **${platform}** platform.

    **Platform-Specific Rules:**
    - **Email:** Professional tone. Must have a compelling subject line and a body under 90 words.
    - **LinkedIn:** Professional yet conversational tone. Can be slightly more personal than email. Provide a subject for InMail and a body under 100 words.
    - **WhatsApp:** Casual and direct tone. Use the client's first name. Keep it very short (under 60 words). No subject line.
    - **Instagram:** Friendly and casual tone. Reference their business visually if possible based on the activity. Very short (under 50 words). No subject line.

    **General Instructions:**
    1.  Use my "About Us" to briefly introduce what I do.
    2.  Use the client's "Icebreaker" to start the message.
    3.  Focus on the "Quick Win Idea" or "Outreach Angle" to provide immediate value.
    4.  End with a clear, low-friction call to action (e.g., "Worth a quick chat?", "Mind if I share an idea?").
    5.  NO FLUFF. Be direct and respect their time.
    6.  The output MUST be a single, valid JSON object with NO other text or markdown.
    7.  The JSON object must have two keys: "subject" (string or null) and "body" (string). For WhatsApp and Instagram, "subject" MUST be null.
    `;
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
             config: {
                responseMimeType: "application/json",
             }
        });

        const text = response.text.trim();
        if (!text) {
            throw new Error("Received an empty response from the message generation API.");
        }
        
        const messageResult = JSON.parse(text);

        if (messageResult.body === undefined) {
            throw new Error("Invalid data structure from message generation. Expected at least a 'body'.");
        }

        return messageResult;

    } catch (error) {
         console.error("Error generating message:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate message: ${error.message}`);
        }
        throw new Error("An unknown error occurred while generating the message.");
    }
};

export const generateEmailSequence = async (client: Client, aboutUs: string): Promise<{ sequences: GeneratedSequence[] }> => {
    const prompt = `
    As a B2B sales expert, create a 3-touch email sequence for the following client.

    **My Company Profile (About Us):**
    ${aboutUs}

    **Client Data:**
    - Company Name: ${client.companyName}
    - Owner's Name: ${client.owner?.name || 'the Owner'}
    - Icebreaker Idea: ${client.attentionHooks.icebreaker}
    - Quick Win Idea: ${client.attentionHooks.quickWinIdeas.join(', ')}
    - Outreach Angle: ${client.notesForOutreach}

    Instructions:
    1.  Create 3 emails. Each email must be concise (under 90 words), professional, and plain-text.
    2.  Email 1: Use the icebreaker and introduce my company's value from the "About Us" section. Address the owner by name.
    3.  Email 2: Follow-up 3 days later. Briefly reiterate the value prop from a different angle.
    4.  Email 3: Final follow-up 5 days after email 2. A gentle "break-up" email to gauge interest one last time.
    5.  The output MUST be a single, valid JSON object with NO other text or markdown.
    6.  The JSON object must have one key: "sequences", which is an array of 3 objects.
    7.  Each object in the array must have two keys: "subject" (string) and "body" (string).
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });
        
        const text = response.text.trim();
        if (!text) {
            throw new Error("Received an empty response from the sequence generation API.");
        }

        const result = JSON.parse(text);
        if (!result.sequences || !Array.isArray(result.sequences) || result.sequences.length !== 3) {
             throw new Error("Invalid data structure from sequence generation. Expected 'sequences' array with 3 items.");
        }
        
        return result;

    } catch (error) {
        console.error("Error generating email sequence:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate sequence: ${error.message}`);
        }
        throw new Error("An unknown error occurred while generating the sequence.");
    }
};