import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatusAndMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return { status: 403, message: 'Gemini API key error. Please verify your key in Settings > Secrets.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return { status: 429, message: 'AI request rate limit reached. Please wait a moment and try again.' };
  }
  return { status: 500, message: raw || 'Failed to process AI request.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'shambabooks-ai' });
  });

  // 1. SMS & Reverse-Invoice Parser AI
  app.post('/api/ai/parse-sms', async (req, res) => {
    try {
      const { smsText } = req.body as { smsText?: string; language?: string };
      if (!smsText || typeof smsText !== 'string' || smsText.trim().length < 8) {
        res.status(400).json({ error: 'Please paste an SMS notification to analyze.' });
        return;
      }

      const ai = getAiClient();
      const today = new Date().toISOString().slice(0, 10);

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Parse this Kenyan agricultural SMS (KRA eTIMS Buyer-Initiated / Reverse Invoice or Cooperative delivery / M-Pesa payout SMS) into structured fields. Today's date is ${today}.\n\nSMS TEXT:\n${smsText.trim()}`,
        config: {
          systemInstruction:
            'You are a Kenyan CPA-K and agricultural FinTech parser for rural smallholder farmers. Extract buyer/cooperative name, KRA PIN if present, commodity (e.g. Raw Milk, Green Tea Leaf, Coffee Cherry, Maize), quantity with units, unit price in KES, total gross amount in KES, eTIMS CUIN if present, and invoice date (YYYY-MM-DD, fallback to today if missing). Also generate two short, friendly, plain-language confirmation prompts (one in English, one in simple rural Kiswahili) telling the farmer what the buyer recorded and asking them to tap YES if weight and price match or NO to dispute before the 30-day eTIMS window closes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              buyerName: { type: Type.STRING },
              buyerPin: { type: Type.STRING },
              commodity: { type: Type.STRING },
              quantityText: { type: Type.STRING },
              unitPriceKes: { type: Type.NUMBER },
              grossAmountKes: { type: Type.NUMBER },
              cuin: { type: Type.STRING },
              invoiceDate: { type: Type.STRING },
              isReverseInvoice: { type: Type.BOOLEAN },
              farmerPromptEn: { type: Type.STRING },
              farmerPromptSw: { type: Type.STRING },
            },
            required: [
              'buyerName',
              'buyerPin',
              'commodity',
              'quantityText',
              'unitPriceKes',
              'grossAmountKes',
              'cuin',
              'invoiceDate',
              'isReverseInvoice',
              'farmerPromptEn',
              'farmerPromptSw',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Receipt OCR & eTIMS Validator AI
  app.post('/api/ai/scan-receipt', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body as {
        imageBase64?: string;
        mimeType?: string;
      };
      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Receipt image data is required.' });
        return;
      }

      const ai = getAiClient();
      const today = new Date().toISOString().slice(0, 10);

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: imageBase64,
              },
            },
            {
              text: `Examine this Kenyan farm input / agro-vet / hardware / fuel receipt carefully. Today's date fallback is ${today}. Extract exact printed or handwritten values. Check strictly whether an eTIMS Control Unit Invoice Number (CUIN / TIMS Invoice No, e.g. KRAMW...) and KRA PIN are actually visible on the receipt.`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a Kenyan CPA-K and eTIMS receipt auditor helping smallholder farmers protect their taxable profit. Never invent or hallucinate a KRA PIN or eTIMS CUIN if none is visibly printed on the receipt—return an empty string "" and set hasValidEtims to false. When hasValidEtims is false, write a friendly, protective warning in both English and plain Kiswahili explaining that KRA may reject this expense without an eTIMS CUIN, and advise asking the agro-vet for an eTIMS receipt next time so the farmer does not end up paying tax on gross sales. When hasValidEtims is true, confirm that this verified expense lowers their Net Taxable Profit.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              supplierName: { type: Type.STRING },
              supplierKraPin: { type: Type.STRING },
              cuin: { type: Type.STRING },
              hasValidEtims: { type: Type.BOOLEAN },
              receiptDate: { type: Type.STRING },
              category: {
                type: Type.STRING,
                description:
                  'One of: Agro-Vet & Inputs, Fertilizer & Seeds, Fuel & Transport, Hardware & Repairs, Other',
              },
              itemsSummary: { type: Type.STRING },
              totalAmountKes: { type: Type.NUMBER },
              complianceAdviceEn: { type: Type.STRING },
              complianceAdviceSw: { type: Type.STRING },
            },
            required: [
              'supplierName',
              'supplierKraPin',
              'cuin',
              'hasValidEtims',
              'receiptDate',
              'category',
              'itemsSummary',
              'totalAmountKes',
              'complianceAdviceEn',
              'complianceAdviceSw',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Informal Expense & Casual Labor Voice/Chat Logger
  app.post('/api/ai/parse-labor', async (req, res) => {
    try {
      const { message } = req.body as { message?: string };
      if (!message || typeof message !== 'string' || message.trim().length < 4) {
        res.status(400).json({ error: 'Please describe the casual farm labor payment.' });
        return;
      }

      const ai = getAiClient();
      const today = new Date().toISOString().slice(0, 10);

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Parse this farmer's Kiswahili, Sheng, or English note about paying casual farm workers (vibarua). Today's date is ${today}.\n\nNOTE:\n${message.trim()}`,
        config: {
          systemInstruction:
            'You are a Kenyan agricultural bookkeeper creating a KRA-audit-ready Casual Labor Muster Roll. Casual farm wages (vibarua) are exempt from eTIMS receipts as long as the farmer keeps a muster roll with worker names, National IDs, date, task, and M-Pesa/cash sign-off. Extract the task (bilingual clarity), worker count, total amount in KES, payment method ("M-Pesa" or "Cash"), work date (YYYY-MM-DD), and generate a worker entry for each worker (using any names mentioned, or labeled "Casual Worker 1 (Add Name)" if unnamed, splitting totalAmountKes accurately so the sum equals totalAmountKes). Leave nationalId empty "" so the farmer can fill in their National ID if needed.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              task: { type: Type.STRING },
              workerCount: { type: Type.INTEGER },
              totalAmountKes: { type: Type.NUMBER },
              paymentMethod: { type: Type.STRING },
              workDate: { type: Type.STRING },
              workers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fullName: { type: Type.STRING },
                    nationalId: { type: Type.STRING },
                    amountKes: { type: Type.NUMBER },
                  },
                  required: ['fullName', 'nationalId', 'amountKes'],
                },
              },
              summaryEn: { type: Type.STRING },
              summarySw: { type: Type.STRING },
            },
            required: [
              'task',
              'workerCount',
              'totalAmountKes',
              'paymentMethod',
              'workDate',
              'workers',
              'summaryEn',
              'summarySw',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Plain-Language Bilingual Tax & eTIMS Tutor
  app.post('/api/ai/tutor', async (req, res) => {
    try {
      const { question, language, farmContext, history } = req.body as {
        question?: string;
        language?: 'en' | 'sw';
        farmContext?: {
          farmerName?: string;
          grossSalesKes?: number;
          deductibleExpensesKes?: number;
          casualLaborKes?: number;
          netTaxableProfitKes?: number;
          taxFreeThresholdKes?: number;
          nonEtimsCount?: number;
          pendingInvoicesCount?: number;
        };
        history?: Array<{ role: 'user' | 'model'; text: string }>;
      };

      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'Question cannot be empty.' });
        return;
      }

      const ai = getAiClient();
      const ctx = farmContext ?? {};
      const preferredLang = language === 'sw' ? 'Kiswahili (warm, everyday Kenyan Kiswahili)' : 'plain Kenyan English (with familiar local terms like vibarua or daftari where helpful)';

      const systemInstruction = `You are Mshauri wa ShambaBooks — a warm, protective, trustworthy Kenyan CPA-K & agricultural tax tutor helping rural smallholder farmers understand KRA eTIMS without fear or accounting jargon.

FARMER LIVE LEDGER CONTEXT:
- Farmer: ${ctx.farmerName ?? 'Smallholder Farmer'}
- Gross Reverse-Invoiced Sales: KES ${Number(ctx.grossSalesKes ?? 0).toLocaleString()}
- Verified eTIMS Agro-Inputs: KES ${Number(ctx.deductibleExpensesKes ?? 0).toLocaleString()}
- Exempt Casual Labor (Muster Roll): KES ${Number(ctx.casualLaborKes ?? 0).toLocaleString()}
- Net Taxable Farm Profit: KES ${Number(ctx.netTaxableProfitKes ?? 0).toLocaleString()}
- Annual Individual Tax-Free Threshold: KES ${Number(ctx.taxFreeThresholdKes ?? 288000).toLocaleString()} (KES 24,000/month personal relief equivalent)
- Receipts Missing eTIMS CUIN: ${ctx.nonEtimsCount ?? 0}
- Pending Reverse Invoices (30-day window): ${ctx.pendingInvoicesCount ?? 0}

RULES:
1. Reply primarily in ${preferredLang}, unless the farmer writes in the other language or Sheng—match their language warmly and naturally.
2. Keep answers concise (3–6 short sentences or simple numbered steps), practical, and reassuring. Never talk like a tax collector; frame everything around protecting the farmer's hard-earned profit (faida) so they do not pay tax on gross sales.
3. Explain accurately:
   - Buyer-Initiated (Reverse) Invoicing means the dairy/tea factory/miller issues the eTIMS invoice on your behalf using your KRA PIN, and you have 30 days (via *222# or ShambaBooks) to confirm or dispute it.
   - Having a KRA PIN or registering on eTIMS does NOT mean KRA takes money from your M-Pesa or gross milk payout. You are only taxed on Net Profit (Sales minus Verified Expenses & Casual Labor).
   - If Net Taxable Profit is below KES 288,000 per year, tax payable is KES 0 — you only file an annual IT1 return between Jan 1 and June 30.
   - Casual farm labor (vibarua) does not need eTIMS receipts — a signed Casual Labor Muster Roll with worker name, ID, date, task, and M-Pesa/cash proof protects the deduction.`;

      const recentHistory = (history ?? []).slice(-6).map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      }));

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: [
          ...recentHistory,
          { role: 'user', parts: [{ text: question.trim() }] },
        ],
        config: {
          systemInstruction,
        },
      });

      res.json({ reply: (response.text ?? '').trim() });
    } catch (err) {
      const { status, message } = getErrorStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShambaBooks AI running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
