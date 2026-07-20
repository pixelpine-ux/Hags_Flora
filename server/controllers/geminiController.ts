import { Response } from "express";
import { Type } from "@google/genai";
import { getGemini, getUserDB } from "../services/databaseService.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function assist(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { prompt, type } = req.body;
    if (!prompt) {
      res.status(400).json({ error: "Prompt is required" });
      return;
    }

    const ai = getGemini();
    const db = await getUserDB(req.userEmail!);

    if (type === "quotation") {
      const productListStr = db.products.map(p => `- [SKU: ${p.sku}] ${p.name} (Unit price: ${p.price} ETB, Category: ${p.category})`).join("\n");
      const clientListStr = db.clients.map(c => `- [ID: ${c.id}] ${c.companyName} (${c.contactPerson})`).join("\n");

      const systemInstruction = `You are the lead sales assistant at Hags Flora Hotel Amenities and Supplies PLC.
Your goal is to parse unstructured text (such as customer emails, order requests, or verbal notes) and generate a clean, highly structured JSON draft for a sales quotation.

Here is the current registered client list of hotels:
${clientListStr}

Here is the catalog of products we offer:
${productListStr}

If a customer mentions a hotel or procurement contact, search the client list and return the correct 'clientId' and 'clientName'. If not found, guess or leave empty.
For the requested products, analyze the description and map them to the best matching registered product SKU.
If the customer asks for a product that doesn't map to our catalog, include it anyway with a new SKU starting with HF-NEW-XXX and a estimated reasonable price, but mark it clearly in notes.
VAT (tax) rate is 15% (standard in Ethiopia).

You MUST return ONLY a JSON response matching the following schema.
No markdown wrappers like \`\`\`json outside of standard JSON output, do not include any explanatory conversational text.

Schema:
{
  "clientName": "Name of client hotel or company parsed",
  "clientId": "clientId from the client list if matching, otherwise leave empty or use closest",
  "notes": "Any relevant customer terms, special shipping requests, or explanations of item matching",
  "items": [
    {
      "productId": "prod-x (or empty if new)",
      "productName": "Registered name of product",
      "sku": "Registered SKU",
      "quantity": 100, (parsed integer)
      "unitPrice": 123 (matching unit price or estimated)
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clientName: { type: Type.STRING },
              clientId: { type: Type.STRING },
              notes: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    productId: { type: Type.STRING },
                    productName: { type: Type.STRING },
                    sku: { type: Type.STRING },
                    quantity: { type: Type.INTEGER },
                    unitPrice: { type: Type.NUMBER }
                  },
                  required: ["productName", "sku", "quantity", "unitPrice"]
                }
              }
            },
            required: ["clientName", "items", "notes"]
          }
        }
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      res.json(parsed);

    } else if (type === "description") {
      const systemInstruction = `You are a professional copywriter for premium hospitality products. 
Create an elegant, appealing, and professional commercial description (80-120 words) for a hotel amenity product based on its name and key features. Highlight the quality, guest comfort, and suitability for high-end boutique hotels or 5-star properties.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { systemInstruction }
      });

      res.json({ description: response.text?.trim() });
    } else {
      res.status(400).json({ error: "Invalid type specified" });
    }

  } catch (error: any) {
    console.error("Gemini assistant error:", error);
    res.status(500).json({ 
      error: error.message || "Failed to call Gemini AI Assistant",
      help: "Ensure GEMINI_API_KEY is configured in your Settings secrets." 
    });
  }
}
