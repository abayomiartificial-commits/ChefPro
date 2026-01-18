
import { GoogleGenAI, Type } from "@google/genai";
import { Recipe } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateRecipesAI = async (ingredients: string[], category?: string, diet?: string): Promise<Recipe[]> => {
  const prompt = `Actúa como un chef profesional de clase mundial. 
    Genera exactamente 3 recetas creativas y únicas utilizando algunos o todos los siguientes ingredientes: ${ingredients.join(", ")}.
    ${category ? `La categoría preferida es: ${category}.` : ""}
    ${diet ? `IMPORTANTE: El usuario sigue una dieta: ${diet}. Ajusta todas las recetas estrictamente a esta restricción.` : ""}
    Cada receta debe ser deliciosa, realista y fácil de seguir. 
    Incluye información nutricional aproximada.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            time: { type: Type.STRING },
            difficulty: { type: Type.STRING, enum: ["Fácil", "Media", "Difícil"] },
            calories: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredients: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING }
            },
            steps: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            },
            nutrients: {
              type: Type.OBJECT,
              properties: {
                protein: { type: Type.STRING },
                carbs: { type: Type.STRING },
                fat: { type: Type.STRING }
              }
            }
          },
          required: ["id", "title", "time", "difficulty", "calories", "description", "ingredients", "steps"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Error parsing AI response:", e);
    return [];
  }
};

export const generateShoppingListAI = async (recipe: Recipe, currentIngredients: string[]): Promise<string[]> => {
  const prompt = `Dada la receta "${recipe.title}" que requiere: ${recipe.ingredients.join(", ")}.
    El usuario ya tiene: ${currentIngredients.join(", ")}.
    Identifica EXCLUSIVAMENTE los ingredientes o especias que el usuario NO TIENE y necesita comprar.
    Devuelve la respuesta como una lista simple de strings.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return [];
  }
};

export const generateRecipeImage = async (recipeTitle: string): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: `A professional food photography shot of ${recipeTitle}, studio lighting, restaurant presentation.` }],
    },
    config: { imageConfig: { aspectRatio: "16:9" } }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  }
  return `https://picsum.photos/seed/${encodeURIComponent(recipeTitle)}/800/450`;
};
