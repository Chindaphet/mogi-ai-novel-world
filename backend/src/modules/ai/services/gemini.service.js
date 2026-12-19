import { GoogleGenAI } from "@google/genai";
import { env } from "../../../config/env.js";
import { getCharacterPrompt } from "../characters/character.prompts.js";

const MAX_HISTORY_MESSAGES = 20;
const MAX_OUTPUT_TOKENS = 1024;

let geminiClient;

function getGeminiClient() {
    if (!env.GEMINI_API_KEY) {
        throw new Error("Gemini API key is not configured.");
    }

    if (!geminiClient) {
        geminiClient = new GoogleGenAI({
            apiKey: env.GEMINI_API_KEY,
        });
    }

    return geminiClient;
}

function normalizeHistory(history) {
    if (!Array.isArray(history)) {
        throw new Error("Conversation history must be an array.");
    }

    return history
        .slice(-MAX_HISTORY_MESSAGES)
        .map((message) => {
            if (
                message.sender !== "USER" &&
                message.sender !== "CHARACTER"
            ) {
                throw new Error("Invalid conversation message sender.");
            }

            if (typeof message.content !== "string") {
                throw new Error("Invalid conversation message content.");
            }

            return {
                role: message.sender === "USER" ? "user" : "model",
                parts: [{ text: message.content }],
            };
        });
}

export async function generateCharacterReply(
    characterId,
    history,
    userMessage
) {
    if (typeof userMessage !== "string" || !userMessage.trim()) {
        throw new Error("User message cannot be empty.");
    }

    const characterPrompt = getCharacterPrompt(characterId);
    const conversationHistory = normalizeHistory(history);

    conversationHistory.push({
        role: "user",
        parts: [{ text: userMessage.trim() }],
    });

    try {
        const ai = getGeminiClient();

        const response = await ai.models.generateContent({
            model: env.GEMINI_MODEL,
            contents: conversationHistory,
            config: {
                systemInstruction: characterPrompt,
                temperature: 0.8,
                maxOutputTokens: MAX_OUTPUT_TOKENS,
            },
        });

        const reply = response.text?.trim();

        if (!reply) {
            console.error(
                "Gemini returned an empty response.",
                JSON.stringify({
                    model: env.GEMINI_MODEL,
                    finishReasons: (response.candidates || []).map(
                        (candidate) => candidate.finishReason
                    ),
                })
            );

            throw new Error("Gemini returned an empty response.");
        }

        return reply;
    } catch (error) {
        console.error("Gemini generation failed:", {
            name: error.name || "UnknownError",
            status: error.status || error.code || "Unknown",
            message: String(error.message || "Unknown error").slice(0, 300),
        });

        throw error;
    }
}
