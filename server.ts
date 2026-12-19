import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = 'gemini-3.8-flash';
const MAX_PROMPT_LENGTH = 24000;
const MAX_IMAGE_BASE64_LENGTH = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

const cleanJsonResponse = (text: string | undefined): string => {
  if (!text) return '{}';
  let cleaned = text.replace(/```json\n?|\n?```/g, '');
  cleaned = cleaned.replace(/```\n?|\n?```/g, '');
  return cleaned.trim();
};

const getAiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

const getSafeErrorMessage = (error: unknown): string => {
  const msg = error instanceof Error ? error.message : String(error || 'Unknown error');
  if (msg.includes('API_KEY_SERVICE_BLOCKED')) {
    return "Service Disabled: The 'Generative Language API' is not enabled in your Google Cloud Project.";
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return 'Access Denied: Check API key restrictions in Google Cloud Console.';
  }
  return 'AI Service Error: Unable to complete request right now.';
};

const requireFirebaseAuth = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();

  if (!idToken) {
    res.status(401).json({ error: 'Sign in is required to use AI features.' });
    return;
  }

  const firebaseWebApiKey = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();

  if (!firebaseWebApiKey) {
    res.status(503).json({ error: 'Authentication verification is not configured on the server.' });
    return;
  }

  try {
    const verifyRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );

    if (!verifyRes.ok) {
      res.status(401).json({ error: 'Invalid or expired sign-in session.' });
      return;
    }

    const verifyData = (await verifyRes.json()) as { users?: Array<{ localId?: string }> };
    if (!verifyData?.users?.[0]?.localId) {
      res.status(401).json({ error: 'Unable to verify user account.' });
      return;
    }

    next();
  } catch {
    res.status(503).json({ error: 'Authentication service is temporarily unavailable.' });
  }
};

const validateImagePayload = (body: unknown): { base64Image: string; mimeType: string } | null => {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  const base64Image = typeof record.base64Image === 'string' ? record.base64Image.trim() : '';
  const rawMime = typeof record.mimeType === 'string' ? record.mimeType.trim().toLowerCase() : 'image/jpeg';
  const mimeType = ALLOWED_MIME_TYPES.has(rawMime) ? rawMime : 'image/jpeg';

  if (!base64Image || base64Image.length > MAX_IMAGE_BASE64_LENGTH) {
    return null;
  }
  return { base64Image, mimeType };
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

app.get('/api/ai/status', (_req: Request, res: Response) => {
  const ready = Boolean(process.env.API_KEY?.trim());
  res.json({
    ready,
    model: GEMINI_MODEL,
  });
});

app.post('/api/ai/advice', requireFirebaseAuth, async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({ error: 'AI service is not configured on the server.' });
    return;
  }

  const context = typeof req.body?.context === 'string' ? req.body.context.trim() : '';
  if (!context || context.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({ error: 'Invalid or oversized query context.' });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: context,
      config: {
        systemInstruction:
          'You are an expert Whole-Church AI Advisor covering People & Growth, Pastoral Care & Follow-Ups, Events & Attendance, Teams & Tasks, and Finance & Stewardship. Provide clear, actionable, encouraging, and well-structured insights or drafts tailored for church leadership.',
      },
    });
    res.json({
      text: response.text || "I apologize, I couldn't generate a response at this time.",
    });
  } catch (error) {
    res.status(502).json({ error: getSafeErrorMessage(error) });
  }
});

app.post('/api/ai/scan-receipt', requireFirebaseAuth, async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({ error: 'AI service is not configured on the server.' });
    return;
  }

  const payload = validateImagePayload(req.body);
  if (!payload) {
    res.status(400).json({ error: 'Invalid or missing receipt image payload.' });
    return;
  }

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

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: payload.mimeType, data: payload.base64Image } },
          { text: prompt },
        ],
      },
      config: { responseMimeType: 'application/json' },
    });

    const cleanedText = cleanJsonResponse(response.text);
    res.json({ data: cleanedText ? JSON.parse(cleanedText) : null });
  } catch (error) {
    res.status(502).json({ error: getSafeErrorMessage(error) });
  }
});

app.post('/api/ai/scan-deposit-slip', requireFirebaseAuth, async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({ error: 'AI service is not configured on the server.' });
    return;
  }

  const payload = validateImagePayload(req.body);
  if (!payload) {
    res.status(400).json({ error: 'Invalid or missing deposit slip image payload.' });
    return;
  }

  const prompt = `
    Analyze this bank deposit slip or cash counter receipt image.
    Extract the following details into a pure JSON object:
    1. amount (number - total cash/deposit amount)
    2. date (YYYY-MM-DD format - deposit date on the slip)
    3. referenceNumber (string - deposit slip number, UTR, journal number, or transaction reference if visible, else empty string)
    4. description (brief string, e.g. "Bank Cash Deposit" or bank branch/note if visible)

    Return ONLY the JSON. No markdown formatting.
  `;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: payload.mimeType, data: payload.base64Image } },
          { text: prompt },
        ],
      },
      config: { responseMimeType: 'application/json' },
    });

    const cleanedText = cleanJsonResponse(response.text);
    res.json({ data: cleanedText ? JSON.parse(cleanedText) : null });
  } catch (error) {
    res.status(502).json({ error: getSafeErrorMessage(error) });
  }
});

app.post('/api/ai/scan-connection-card', requireFirebaseAuth, async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({ error: 'AI service is not configured on the server.' });
    return;
  }

  const payload = validateImagePayload(req.body);
  if (!payload) {
    res.status(400).json({ error: 'Invalid or missing connection card image payload.' });
    return;
  }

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

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: payload.mimeType, data: payload.base64Image } },
          { text: prompt },
        ],
      },
      config: { responseMimeType: 'application/json' },
    });

    const cleanedText = cleanJsonResponse(response.text);
    res.json({ data: cleanedText ? JSON.parse(cleanedText) : null });
  } catch (error) {
    res.status(502).json({ error: getSafeErrorMessage(error) });
  }
});

const start = async () => {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
};

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
