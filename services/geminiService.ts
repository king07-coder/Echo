import { GoogleGenAI, Type, Schema } from "@google/genai";
import { SceneData } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Schema definition for the structured output we want from the text model
const sceneSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A short, evocative title for the current scene." },
    narrative: { type: Type.STRING, description: "The main story text describing the situation, environment, and immediate events. Keep it under 150 words." },
    choices: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING, description: "The text of the choice displayed to the player." },
          type: { type: Type.STRING, enum: ['action', 'dialogue', 'combat'] }
        },
        required: ['id', 'text', 'type']
      }
    },
    visualPrompt: { type: Type.STRING, description: "A highly detailed visual description of the current scene for an image generator. Include lighting, style (sci-fi, cyberpunk), and key elements." },
    statUpdates: {
      type: Type.OBJECT,
      description: "Changes to player stats based on the LAST action. Only include non-zero changes.",
      properties: {
        health: { type: Type.INTEGER },
        sanity: { type: Type.INTEGER },
        credits: { type: Type.INTEGER }
      },
      nullable: true
    },
    gameOver: { type: Type.BOOLEAN, description: "True if the player has died or reached a definitive ending." }
  },
  required: ['title', 'narrative', 'choices', 'visualPrompt']
};

const SYSTEM_INSTRUCTION = `
You are the Game Master (AI) for "Echoes of the Void", a dark sci-fi text RPG. 
The player is a scavenger exploring the "Ouroboros", a derelict experimental starship reappearing after 50 years.
Your goal is to generate an immersive narrative, meaningful choices, and manage the game state invisibly.
The tone is atmospheric, tense, and mysterious (like Alien, Event Horizon, or System Shock).

Rules:
1. Keep narrative descriptions vivid but concise.
2. Offer 2-4 distinct choices per turn.
3. If the player takes damage or encounters horror, update 'statUpdates' (Health starts at 100, Sanity at 100).
4. If Health or Sanity drops to 0, set 'gameOver' to true and describe the demise.
5. Provide a 'visualPrompt' that describes the scene physically for an image generator.
`;

export const generateScene = async (
  history: string[], 
  lastChoice: string | null
): Promise<SceneData> => {
  const model = "gemini-2.5-flash";

  // Construct the prompt based on game state
  let prompt = "";
  if (!lastChoice) {
    prompt = "Start the game. The player just docked their shuttle at the airlock of the Ouroboros.";
  } else {
    prompt = `The player chose: "${lastChoice}". Continue the story. Previous context: ${history.slice(-3).join('\n')}`;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: sceneSchema,
        temperature: 0.7,
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as SceneData;
    } else {
      throw new Error("No text returned from Gemini");
    }
  } catch (error) {
    console.error("Gemini Text Gen Error:", error);
    // Fallback safe mode
    return {
      title: "System Error",
      narrative: "The neural link is unstable. Reconnecting...",
      choices: [{ id: "retry", text: "Re-establish connection", type: "action" }],
      visualPrompt: "Static noise screen, digital glitch",
      gameOver: false
    };
  }
};

export const generateImage = async (visualPrompt: string): Promise<string | null> => {
  const model = "gemini-2.5-flash-image";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [{ text: `Cinematic shot, sci-fi concept art, detailed, atmospheric, 8k resolution. ${visualPrompt}` }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    return null;
  }
};