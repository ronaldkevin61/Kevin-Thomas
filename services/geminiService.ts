import { GoogleGenAI } from "@google/genai";
import { Transaction, Member, TransactionType } from '../types';
import { formatCurrency } from '../constants';

// Helper to clean potential Markdown formatting from JSON response
const cleanJsonResponse = (text: string | undefined): string => {
  if (!text) return "{}";
  // Remove ```json ... ``` or ``` ... ``` wrappers
  let cleaned = text.replace(/```json\n?|\n?```/g, '');
  cleaned = cleaned.replace(/```\n?|\n?```/g, '');
  return cleaned.trim();
};

const getErrorMessage = (error: any): string => {
    const msg = error.message || JSON.stringify(error);
    
    if (msg.includes("API_KEY_SERVICE_BLOCKED")) {
        return "Service Disabled: The 'Generative Language API' is not enabled in your Google Cloud Project. Please search for it in the Google Cloud Console and click 'Enable'.";
    }
    
    if (msg.includes("PERMISSION_DENIED") || msg.includes("403")) {
        return "Access Denied: Your API Key restricts access. Please check 'Application restrictions' in Google Cloud Console (set to None for localhost).";
    }
    
    return "AI Service Error: " + (error.message || "Unknown error");
};

export interface WholeChurchAiContext {
  groupsCount?: number;
  teamsCount?: number;
  eventsCount?: number;
  followUpsCount?: number;
  pendingFollowUpsCount?: number;
  prayerRequestsCount?: number;
  openPrayerRequestsCount?: number;
  appointmentsCount?: number;
  openTasksCount?: number;
  summaryNotes?: string;
}

export const generateFinancialAdvice = async (
  transactions: Transaction[],
  members: Member[],
  query: string,
  extraContext?: WholeChurchAiContext
): Promise<string> => {
  try {
    // @ts-ignore
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        return "Configuration Error: API_KEY is missing in environment variables.";
    }

    const ai = new GoogleGenAI({ apiKey });
    // Using Flash model for speed, cost efficiency, and higher rate limits
    const model = 'gemini-3.8-flash';
    
    const activeTransactions = transactions.filter(t => !t.isArchived);
    const activeMembers = members.filter(m => !m.isArchived);

    const income = activeTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = activeTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const recentTransactions = activeTransactions.slice(0, 15).map(t => 
      `${t.date}: ${t.type} - ${t.category} (${formatCurrency(t.amount)}) - ${t.description || t.payee || ''}`
    ).join('\n');

    const context = `
      Unified Church Context:
      - Active Members: ${activeMembers.length}
      - Small Groups: ${extraContext?.groupsCount ?? 0}
      - Ministry Teams: ${extraContext?.teamsCount ?? 0}
      - Scheduled Events: ${extraContext?.eventsCount ?? 0}
      - Connection Cards / Follow-Ups: ${extraContext?.followUpsCount ?? 0} (${extraContext?.pendingFollowUpsCount ?? 0} in progress)
      - Prayer Requests: ${extraContext?.prayerRequestsCount ?? 0} (${extraContext?.openPrayerRequestsCount ?? 0} active)
      - Pastoral Care Appointments: ${extraContext?.appointmentsCount ?? 0}
      - Open Ministry Tasks: ${extraContext?.openTasksCount ?? 0}
      ${extraContext?.summaryNotes ? `- Additional Highlights: ${extraContext.summaryNotes}` : ''}

      Financial Context:
      - Total Income: ${formatCurrency(income)}
      - Total Expenses: ${formatCurrency(expense)}
      - Net Balance: ${formatCurrency(income - expense)}
      
      Recent Transactions:
      ${recentTransactions}
      
      User Query: "${query}"
    `;

    const response = await ai.models.generateContent({
      model,
      contents: context,
      config: {
        systemInstruction: "You are an expert Whole-Church AI Advisor covering People & Growth, Pastoral Care & Follow-Ups, Events & Attendance, Teams & Tasks, and Finance & Stewardship. Provide clear, actionable, encouraging, and well-structured insights or drafts tailored for church leadership.",
      }
    });

    return response.text || "I apologize, I couldn't generate a response at this time.";
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return getErrorMessage(error);
  }
};

export const scanReceipt = async (base64Image: string, mimeType: string = 'image/jpeg'): Promise<{ amount: number; date: string; description: string; category: string } | null> => {
  try {
    // @ts-ignore
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });
    // Using Flash model for speed and cost efficiency
    const model = 'gemini-3.8-flash';
    
    const incomeCategories = ['Tithe', 'Offering', 'Loose Offering', 'Charity', 'Donation', 'Fundraising', 'Other'];
    const expenseCategories = ['Salary', 'Utilities', 'Maintenance', 'Charity/Mission', 'Events', 'Administration', 'Other'];

    const prompt = `
      Analyze this receipt image. 
      Extract the following details into a pure JSON object:
      1. amount (number)
      2. date (YYYY-MM-DD format)
      3. description (brief string)
      4. category (Choose best fit from: ${incomeCategories.join(', ')} OR ${expenseCategories.join(', ')})
      
      Return ONLY the JSON. No markdown formatting.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const cleanedText = cleanJsonResponse(response.text);
    if (cleanedText) {
      try {
        return JSON.parse(cleanedText);
      } catch (e) {
        console.error("Failed to parse AI response:", cleanedText);
        return null;
      }
    }
    return null;
  } catch (error: any) {
    console.error("Scan Receipt Error:", error);
    throw new Error(getErrorMessage(error));
  }
};

export const scanDepositSlip = async (
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<{
  amount: number;
  date: string;
  referenceNumber: string;
  description: string;
} | null> => {
  try {
    // @ts-ignore
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-3.8-flash';

    const prompt = `
      Analyze this bank deposit slip or cash counter receipt image.
      Extract the following details into a pure JSON object:
      1. amount (number - total cash/deposit amount)
      2. date (YYYY-MM-DD format - deposit date on the slip)
      3. referenceNumber (string - deposit slip number, UTR, journal number, or transaction reference if visible, else empty string)
      4. description (brief string, e.g. "Bank Cash Deposit" or bank branch/note if visible)

      Return ONLY the JSON. No markdown formatting.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const cleanedText = cleanJsonResponse(response.text);
    if (cleanedText) {
      try {
        return JSON.parse(cleanedText);
      } catch (e) {
        console.error("Failed to parse AI deposit slip response:", cleanedText);
        return null;
      }
    }
    return null;
  } catch (error: any) {
    console.error("Scan Deposit Slip Error:", error);
    throw new Error(getErrorMessage(error));
  }
};

export interface ScannedConnectionCardResult {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  ageGroup?: string;
  familyMembersCount?: number;
  invitedBy?: string;
  prayerCategories?: string[];
  prayerRequest?: string;
  notes?: string;
}

export const scanConnectionCard = async (
  base64Image: string,
  mimeType: string = 'image/jpeg'
): Promise<ScannedConnectionCardResult | null> => {
  try {
    // @ts-ignore
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-3.8-flash';

    const allowedPrayerCategories = [
      'Health & Healing',
      "Children's Future & Studies",
      'Family & Marriage',
      'Job & Career',
      'Financial Breakthrough',
      'Spiritual Growth',
      'Peace & Comfort',
      'Safe Travel',
      'Thanksgiving',
    ];

    const allowedAgeGroups = [
      'Under 18',
      '18–25 (Youth / College)',
      '26–40 (Young Adults)',
      '41–60',
      '60+ (Seniors)',
    ];

    const prompt = `
      Analyze this church visitor Connection Card image (handwritten or printed).
      Extract any visible guest details into a pure JSON object with the following keys:
      1. name (string - full name or family name)
      2. phone (string - mobile or WhatsApp number)
      3. email (string - email address if visible)
      4. address (string - street / house / locality address)
      5. city (string - city or town)
      6. ageGroup (string - best match from: ${allowedAgeGroups.join(', ')})
      7. familyMembersCount (number - count of family members visiting, default 1)
      8. invitedBy (string - name of person who invited them, if mentioned)
      9. prayerCategories (array of strings chosen from: ${allowedPrayerCategories.join(', ')})
      10. prayerRequest (string - specific prayer request written on the card)
      11. notes (string - any other notes or remarks)

      Return ONLY the JSON object. No markdown formatting.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const cleanedText = cleanJsonResponse(response.text);
    if (cleanedText) {
      try {
        return JSON.parse(cleanedText);
      } catch (e) {
        console.error("Failed to parse AI connection card response:", cleanedText);
        return null;
      }
    }
    return null;
  } catch (error: any) {
    console.error("Scan Connection Card Error:", error);
    throw new Error(getErrorMessage(error));
  }
};

export const verifyAiServiceReadiness = (): {
  ready: boolean;
  model: string;
  detail: string;
} => {
  try {
    // @ts-ignore
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      return {
        ready: false,
        model: 'gemini-3.8-flash',
        detail: 'API_KEY environment variable is not configured; AI features will gracefully fallback.',
      };
    }
    return {
      ready: true,
      model: 'gemini-3.8-flash',
      detail: 'Gemini SDK initialized with gemini-3.8-flash for Financial Advisor, Receipt/Deposit OCR & Connection Card Scanner.',
    };
  } catch (e: any) {
    return {
      ready: false,
      model: 'gemini-3.8-flash',
      detail: e?.message || 'Unable to inspect AI environment readiness.',
    };
  }
};