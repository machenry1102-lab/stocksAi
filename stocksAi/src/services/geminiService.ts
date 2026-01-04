
import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, ChatMessage } from "../types";

// Fix for "process is not defined" error during build/linting
declare const process: {
  env: {
    API_KEY: string;
  };
};

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const extractTransactionsFromImage = async (base64Image: string): Promise<Partial<Transaction>[]> => {
  const ai = getAI();
  const prompt = `Extract stock realized P/L data. Output JSON array of objects with keys: stockName, quantity, price, buyAmount, sellAmount, date (Sell Date YYYY-MM-DD), buyDate (Purchase Date YYYY-MM-DD, optional).`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [{ text: prompt }, { inlineData: { mimeType: 'image/png', data: base64Image.split(',')[1] || base64Image } }],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            stockName: { type: Type.STRING },
            quantity: { type: Type.NUMBER },
            price: { type: Type.NUMBER },
            buyAmount: { type: Type.NUMBER },
            sellAmount: { type: Type.NUMBER },
            date: { type: Type.STRING, description: "The date the stock was sold" },
            buyDate: { type: Type.STRING, description: "The date the stock was bought, if available" },
          },
          required: ["stockName", "buyAmount", "sellAmount"]
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
};

export const chatWithAdvisor = async (history: ChatMessage[], portfolioData: Transaction[], userMessage: string, lang: string) => {
  const ai = getAI();
  
  // Create a summary of current performance for the AI context
  const totalProfit = portfolioData.reduce((s, t) => s + t.profit, 0);
  const winCount = portfolioData.filter(t => t.profit > 0).length;
  const winRate = portfolioData.length > 0 ? (winCount / portfolioData.length) * 100 : 0;
  
  const systemInstruction = `
    You are a professional investment advisor. 
    Analyze the user's trading data and answer questions.
    
    Data Summary: 
    Total Trades: ${portfolioData.length}
    Total Realized Profit/Loss: ${totalProfit}
    Win Rate: ${winRate.toFixed(2)}%
    Detailed Trades: ${JSON.stringify(portfolioData.slice(0, 50))}
    
    Language: ${lang === 'zh' ? 'Traditional Chinese' : 'English'}.
    
    Your goal is to help the user understand their investing patterns (e.g., stopping losses too late, selling winners too early).
    Focus strictly on the provided data. Do not attempt to search for real-time market news.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      ...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: userMessage }] }
    ],
    config: {
      systemInstruction,
    }
  });

  return response.text;
};
