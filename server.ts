import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import fs from "fs";

const PORT = 3000;
const app = express();
app.use(express.json());

// Initialize Gemini Client Lazily/Safely so it doesn't crash on boot if key is absent
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return ai;
}

// Memory database for reviews, syncing with disk for simple server-restart persistency, or Firestore if provisioned
const REVIEWS_FILE_PATH = path.join(process.cwd(), "reviews-db.json");
interface StoredReview {
  cafeId: string;
  id: string;
  userName: string;
  userAvatar: string;
  rating: number;
  comment: string;
  createdAt: string;
}

let persistedReviews: StoredReview[] = [];
if (fs.existsSync(REVIEWS_FILE_PATH)) {
  try {
    persistedReviews = JSON.parse(fs.readFileSync(REVIEWS_FILE_PATH, 'utf-8'));
  } catch (e) {
    console.error("Failed to load reviews from disk:", e);
  }
}

// ------------------- API ROUTES -------------------

// 1. Get Extra Persisted Reviews
app.get("/api/cafes/reviews", (req, res) => {
  res.json({ reviews: persistedReviews });
});

// 2. Post New Review
app.post("/api/cafes/reviews", (req, res) => {
  const { cafeId, userName, rating, comment, userAvatar } = req.body;
  if (!cafeId || !userName || !rating || !comment) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const newReview: StoredReview = {
    cafeId,
    id: `rev-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    userName,
    userAvatar: userAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
    rating: Number(rating),
    comment,
    createdAt: new Date().toISOString()
  };

  persistedReviews.push(newReview);
  try {
    fs.writeFileSync(REVIEWS_FILE_PATH, JSON.stringify(persistedReviews, null, 2));
  } catch (e) {
    console.error("Failed to save reviews to disk:", e);
  }

  res.status(201).json(newReview);
});

// 3. AI Cafe Recommendation Endpoint (Vibe matching & customized lookup)
app.post("/api/ai/recommend", async (req, res) => {
  const { query, cafes } = req.body;
  if (!query || !cafes) {
    return res.status(400).json({ error: "Missing query or cafe catalog" });
  }

  const client = getGeminiClient();
  if (!client) {
    // Fallback recommendation engine if API key is missing
    return res.json({
      fallback: true,
      text: `### ☕ Cozy Vibe Selection\n\n*Note: Add your Gemini API Key in **Settings > Secrets** to enable full conversational intelligence.*\n\nHere are the top matches based on local analytics:\n\n1. **The Velvet Drip** (Heights District) - Matches perfectly with jazz & Walnut wood slow-pour requests. (4.9 workspace rating)\n2. **Umber & Co. Roasters** (Industrial Quarter) - Perfect if you requested industrial ceilings & direct trade Ethiopian micro-lots.\n3. **Clay & Cup Atelier** - Choose this for an elegant stoneware coffee atmosphere.`
    });
  }

  try {
    const prompt = `You are an elite, poetic coffee sommelier and workspace reviewer for "CafeSpot".
The user has described their absolute ideal cafe visit with the query: "${query}"

Here is the current catalog of high-end cafes:
${JSON.stringify(cafes.map((c: any) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      features: c.features,
      workFriendly: c.workFriendly,
      openingHours: c.openingHours,
      workspaceMetrics: c.workspaceMetrics
    })), null, 2)}

Identify the single absolute best match and up to two secondary matches.
Explain why you selected them in a warm, relaxing, luxurious tone using beautiful formatting.
Ensure your response is in markdown. Outline why the features align with their query, and recommend a general drink type. Keep it under 240 words.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are CafeSpot Gemini AI, a refined, comforting coffee shop concierge who recommends stunning boutique cafes from the catalog.",
        temperature: 0.7,
      }
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error("Gemini Recommendations Error:", error);
    res.status(500).json({ error: error.message || "AI failed to generate recommendations" });
  }
});

// 4. AI Coffee Taste Match scoring
app.post("/api/ai/taste-match", async (req, res) => {
  const { tasteProfile, menuItems } = req.body;
  if (!tasteProfile || !menuItems) {
    return res.status(400).json({ error: "Missing taste profile or menu items" });
  }

  const client = getGeminiClient();
  if (!client) {
    // Elegant deterministic math fallback scores if key missing
    const scores = menuItems.map((item: any) => {
      let score = 75;
      if (tasteProfile.strength === 'bold' && item.category === 'coffee') score += 15;
      if (tasteProfile.roastPreference === 'light' && item.name.toLowerCase().includes('bourbon')) score += 18;
      if (tasteProfile.sweetness > 3 && item.name.toLowerCase().includes('caramel')) score += 20;
      if (tasteProfile.dairyPreference !== 'none' && item.name.toLowerCase().includes('latte')) score += 10;
      return {
        itemId: item.id,
        matchScore: Math.min(99, Math.max(55, score)),
        reason: `Perfect premium bean preparation matching your ${tasteProfile.strength} extraction selection.`
      };
    });
    return res.json({ matches: scores, isFallback: true });
  }

  try {
    const prompt = `Match the consumer's custom coffee taste profile to this menu list of gourmet beverages.
Taste Profile:
- Roast Preference: ${tasteProfile.roastPreference}
- Sweetness Desired (1-5 scale): ${tasteProfile.sweetness}
- Flavor Notes Appreciated: ${tasteProfile.flavorNotes.join(", ")}
- Dairy/Alternative Preference: ${tasteProfile.dairyPreference}
- Brew Strength Preference: ${tasteProfile.strength}

Menu items: ${JSON.stringify(menuItems.map((item: any) => ({ id: item.id, name: item.name, description: item.description, category: item.category })))}

Calculate a calculated integer match score (0 to 100) and create a one-sentence luxury pairing description of why this beverage matches (or doesn't match) their sensory criteria.
Your output must be returned strictly in JSON format matching this schema:
{
  "matches": [
    {
      "itemId": "string",
      "matchScore": number,
      "reason": "string"
    }
  ]
}`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["matches"],
          properties: {
            matches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["itemId", "matchScore", "reason"],
                properties: {
                  itemId: { type: Type.STRING },
                  matchScore: { type: Type.INTEGER },
                  reason: { type: Type.STRING }
                }
              }
            }
          }
        },
        temperature: 0.1,
      }
    });

    const output = JSON.parse(response.text || "{}");
    res.json(output);
  } catch (error: any) {
    console.error("Gemini Taste Match Error:", error);
    res.status(500).json({ error: error.message || "AI failed to match tastes" });
  }
});

// ------------------- FRAMEWORK MIDDLEWARES -------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: any, res: any) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CafeSpot server booted on http://localhost:${PORT}`);
  });
}

startServer();
