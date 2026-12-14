import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | null = null;

export function gemini() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

/** Drafting, edits, photo descriptions and transcription. Same model as hhcourses. */
export const geminiModel = () => process.env.GEMINI_MODEL || "gemini-2.5-pro";
