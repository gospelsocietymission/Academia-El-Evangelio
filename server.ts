import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

const PRIMARY_ADMIN_EMAIL = 'gospelsocietymission@gmail.com';
const EXTRA_ADMIN_EMAILS = (process.env.ADMIN_ALLOWED_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const ALLOWED_ADMIN_EMAILS = new Set([
  PRIMARY_ADMIN_EMAIL.toLowerCase(),
  ...EXTRA_ADMIN_EMAILS,
]);

let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
    projectId?: string;
  };
  firebaseProjectId = rawCfg.projectId || '';
} catch (err) {
  console.error('[auth] Unable to read firebase-applet-config.json:', err);
}

const adminApp =
  firebaseProjectId && firebaseProjectId !== 'remixed-project-id'
    ? getApps().length
      ? getApp()
      : initializeApp({ projectId: firebaseProjectId })
    : null;

app.use(express.json({ limit: '2mb' }));

interface TranslatableActivity {
  id: string;
  dateLabel: string;
  location: string;
  heading: string;
  body: string;
  asBullet: boolean;
  photoCaptions: string[];
}

interface TranslatableSection {
  id: string;
  title: string;
  activities: TranslatableActivity[];
}

interface TranslatablePriority {
  id: string;
  title: string;
  description: string;
}

interface TranslatableUpcoming {
  id: string;
  monthLabel: string;
  description: string;
}

interface TranslatableAppendixCaption {
  id: string;
  caption: string;
}

interface TranslatablePayload {
  periodLabel: string;
  salutation: string;
  senderName: string;
  recipientOrg: string;
  introText: string;
  signOff: string;
  sections: TranslatableSection[];
  priorities: TranslatablePriority[];
  upcomingActivities: TranslatableUpcoming[];
  appendixCaptions: TranslatableAppendixCaption[];
  expenses: Array<{ id: string; date: string; category: string; description: string }>;
  expenseNotes: string;
}

const MAX_STR = 12000;
const clampStr = (val: unknown, max = MAX_STR): string => {
  if (typeof val !== 'string') return '';
  return val.slice(0, max);
};

function sanitizePayload(raw: unknown): TranslatablePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const sectionsRaw = Array.isArray(r.sections) ? r.sections.slice(0, 40) : [];
  const prioritiesRaw = Array.isArray(r.priorities) ? r.priorities.slice(0, 40) : [];
  const upcomingRaw = Array.isArray(r.upcomingActivities) ? r.upcomingActivities.slice(0, 40) : [];
  const appendixRaw = Array.isArray(r.appendixCaptions) ? r.appendixCaptions.slice(0, 80) : [];

  return {
    periodLabel: clampStr(r.periodLabel, 120),
    salutation: clampStr(r.salutation, 200),
    senderName: clampStr(r.senderName, 160),
    recipientOrg: clampStr(r.recipientOrg, 200),
    introText: clampStr(r.introText, 5000),
    signOff: clampStr(r.signOff, 300),
    sections: sectionsRaw.map((sec, sIdx) => {
      const s = (sec && typeof sec === 'object' ? sec : {}) as Record<string, unknown>;
      const actsRaw = Array.isArray(s.activities) ? s.activities.slice(0, 60) : [];
      return {
        id: clampStr(s.id, 80) || `sec-${sIdx}`,
        title: clampStr(s.title, 300),
        activities: actsRaw.map((act, aIdx) => {
          const a = (act && typeof act === 'object' ? act : {}) as Record<string, unknown>;
          const caps = Array.isArray(a.photoCaptions) ? a.photoCaptions.slice(0, 20) : [];
          return {
            id: clampStr(a.id, 80) || `act-${sIdx}-${aIdx}`,
            dateLabel: clampStr(a.dateLabel, 160),
            location: clampStr(a.location, 200),
            heading: clampStr(a.heading, 240),
            body: clampStr(a.body, 8000),
            asBullet: Boolean(a.asBullet),
            photoCaptions: caps.map((c) => clampStr(c, 500)),
          };
        }),
      };
    }),
    priorities: prioritiesRaw.map((p, idx) => {
      const item = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `prio-${idx}`,
        title: clampStr(item.title, 240),
        description: clampStr(item.description, 2000),
      };
    }),
    upcomingActivities: upcomingRaw.map((u, idx) => {
      const item = (u && typeof u === 'object' ? u : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `upc-${idx}`,
        monthLabel: clampStr(item.monthLabel, 160),
        description: clampStr(item.description, 2000),
      };
    }),
    appendixCaptions: appendixRaw.map((c, idx) => {
      const item = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `app-${idx}`,
        caption: clampStr(item.caption, 500),
      };
    }),
    expenses: (Array.isArray(r.expenses) ? r.expenses.slice(0, 80) : []).map((ex, idx) => {
      const item = (ex && typeof ex === 'object' ? ex : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `exp-${idx}`,
        date: clampStr(item.date, 80),
        category: clampStr(item.category, 120),
        description: clampStr(item.description, 400),
      };
    }),
    expenseNotes: clampStr(r.expenseNotes, 2000),
  };
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    periodLabel: { type: 'string' },
    salutation: { type: 'string' },
    senderName: { type: 'string' },
    recipientOrg: { type: 'string' },
    introText: { type: 'string' },
    signOff: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          activities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                dateLabel: { type: 'string' },
                location: { type: 'string' },
                heading: { type: 'string' },
                body: { type: 'string' },
                asBullet: { type: 'boolean' },
                photoCaptions: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: ['id', 'dateLabel', 'location', 'heading', 'body', 'asBullet', 'photoCaptions'],
            },
          },
        },
        required: ['id', 'title', 'activities'],
      },
    },
    priorities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['id', 'title', 'description'],
      },
    },
    upcomingActivities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          monthLabel: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['id', 'monthLabel', 'description'],
      },
    },
    appendixCaptions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          caption: { type: 'string' },
        },
        required: ['id', 'caption'],
      },
    },
    expenses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          date: { type: 'string' },
          category: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['id', 'date', 'category', 'description'],
      },
    },
    expenseNotes: { type: 'string' },
  },
  required: [
    'periodLabel',
    'salutation',
    'senderName',
    'recipientOrg',
    'introText',
    'signOff',
    'sections',
    'priorities',
    'upcomingActivities',
    'appendixCaptions',
    'expenses',
    'expenseNotes',
  ],
};

const SYSTEM_INSTRUCTION = `You are a native American English editor and missionary communications translator.
Your task is to translate a Spanish missionary report written by Missionary Isaías Martínez for the Board of Directors of Teaching Mission International (TMI) — specifically Chuck Lokey and the TMI Board — into natural, idiomatic, polished **native American English**.

Style and accuracy rules:
1. Sound like a fluent, educated American English writer addressing a U.S. Christian ministry board: clear, warm, reverent, dignified, and professional. Avoid literal "Spanglish" calques.
2. Preserve EVERY exact ID field ("id"), boolean ("asBullet"), array length, and structure verbatim. Do not add, remove, or reorder items.
3. Preserve all personal names, city/country names, Scripture book/chapter/verse references (using standard American English Bible abbreviations/names like "Matthew 16:18", "Romans 8:31-39", "John 1:1", "Psalm 19:7-11").
4. Format dates in natural American English (e.g., "August 2", "July 31 and August 1", "October 2, 2026", "August 2026").
5. Use natural U.S. ministry terminology (e.g., "pastoral training", "church planting", "Reformed theology", "Westminster Shorter Catechism", "Bible exposition", "Scripture distribution", "prayer requests", "Board of Directors", "Missionary Isaías Martínez").
6. When translating Spanish church names, keep the Spanish name with an optional crisp English meaning in parentheses if helpful, e.g., Gracia sin Fin (Endless Grace) Reformed Church.
7. Keep empty strings empty. Do NOT invent new facts, greetings, or organizations.
8. CRITICAL: Do NOT insert "Academia Bíblica El Evangelio", "academiabiblica.net", or any academy/website name anywhere unless that exact phrase already appears in the user's input text.
9. Preserve paragraph breaks (newlines) inside "body" and "introText". Remove emojis if present so the report stays executive and print-ready.`;

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function verifyAdminRequest(req: Request, res: Response): Promise<boolean> {
  if (!adminApp) {
    res.status(503).json({
      error: 'La verificación de autenticación no está disponible en este servidor.',
    });
    return false;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Acceso no autorizado. Inicia sesión en Administración para continuar.',
    });
    return false;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    if (!decoded.email_verified || !ALLOWED_ADMIN_EMAILS.has(email)) {
      res.status(403).json({
        error: 'Tu cuenta no tiene permisos para usar el servicio interno de traducción.',
      });
      return false;
    }
    return true;
  } catch {
    res.status(401).json({
      error: 'Tu sesión expiró o no es válida. Vuelve a iniciar sesión en Administración.',
    });
    return false;
  }
}

app.post('/api/translate-tmi', async (req: Request, res: Response) => {
  const authorized = await verifyAdminRequest(req, res);
  if (!authorized) return;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: 'No se encontró GEMINI_API_KEY en el servidor. Configura la clave en Settings > Secrets para activar la traducción al inglés nativo.',
    });
    return;
  }

  const payload = sanitizePayload(req.body?.payload);
  if (!payload) {
    res.status(400).json({ error: 'Formato de datos inválido para traducir.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: `Translate every human-readable field of the following JSON missionary report from Spanish into fluent, natural native American English. Return strictly valid JSON matching the exact schema and preserving all "id" values, "asBullet" booleans, and array lengths.\n\n${JSON.stringify(payload)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'El servicio de traducción no devolvió contenido. Intenta nuevamente.' });
      return;
    }

    const parsed = JSON.parse(jsonStr) as TranslatablePayload;
    res.json({ translated: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error desconocido al traducir.';
    const statusMatch = message.match(/\b(400|403|404|429|500|502|503)\b/);
    const statusCode = statusMatch ? Number(statusMatch[1]) : 502;

    let userMessage = 'No se pudo completar la traducción al inglés. Intenta nuevamente en unos segundos.';
    if (statusCode === 400 || statusCode === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      userMessage = 'La clave GEMINI_API_KEY no es válida o no tiene permisos. Verifica la configuración en Settings > Secrets.';
    } else if (statusCode === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      userMessage = 'Se alcanzó el límite temporal de traducciones. Espera unos momentos e intenta de nuevo.';
    }

    console.error('[translate-tmi] Error:', message);
    res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 502).json({ error: userMessage });
  }
});

// ============================================================
// SBT (Sociedad Bíblica Trinitaria / Trinitarian Bible Society)
// ============================================================

function sanitizeSbtPayload(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const actsRaw = Array.isArray(r.activities) ? r.activities.slice(0, 40) : [];
  const upcomingRaw = Array.isArray(r.upcomingEvents) ? r.upcomingEvents.slice(0, 40) : [];
  const prayersRaw = Array.isArray(r.prayerItems) ? r.prayerItems.slice(0, 40) : [];
  const lettersRaw = Array.isArray(r.letterCaptions) ? r.letterCaptions.slice(0, 20) : [];
  const galleryRaw = Array.isArray(r.galleryCaptions) ? r.galleryCaptions.slice(0, 80) : [];

  return {
    reportTitle: clampStr(r.reportTitle, 200),
    periodSubtitle: clampStr(r.periodSubtitle, 120),
    periodLabel: clampStr(r.periodLabel, 120),
    preparedBy: clampStr(r.preparedBy, 160),
    preparedRole: clampStr(r.preparedRole, 120),
    coverCaption: clampStr(r.coverCaption, 300),
    introText: clampStr(r.introText, 5000),
    activities: actsRaw.map((act, idx) => {
      const a = (act && typeof act === 'object' ? act : {}) as Record<string, unknown>;
      const bulletsRaw = Array.isArray(a.bullets) ? a.bullets.slice(0, 30) : [];
      const capsRaw = Array.isArray(a.photoCaptions) ? a.photoCaptions.slice(0, 20) : [];
      return {
        id: clampStr(a.id, 80) || `sact-${idx}`,
        dateLabel: clampStr(a.dateLabel, 120),
        title: clampStr(a.title, 260),
        body: clampStr(a.body, 5000),
        bullets: bulletsRaw.map((b, bIdx) => {
          const item = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
          return {
            id: clampStr(item.id, 80) || `bul-${idx}-${bIdx}`,
            label: clampStr(item.label, 160),
            text: clampStr(item.text, 2500),
          };
        }),
        photoCaptions: capsRaw.map((c) => clampStr(c, 500)),
      };
    }),
    specialContextTitle: clampStr(r.specialContextTitle, 240),
    specialContextBody: clampStr(r.specialContextBody, 5000),
    upcomingSectionTitle: clampStr(r.upcomingSectionTitle, 240),
    upcomingEvents: upcomingRaw.map((u, idx) => {
      const item = (u && typeof u === 'object' ? u : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `supc-${idx}`,
        dateLabel: clampStr(item.dateLabel, 120),
        location: clampStr(item.location, 200),
        activity: clampStr(item.activity, 1500),
        speaker: clampStr(item.speaker, 300),
        donation: clampStr(item.donation, 1000),
        reach: clampStr(item.reach, 600),
        materials: clampStr(item.materials, 800),
      };
    }),
    prayerSectionTitle: clampStr(r.prayerSectionTitle, 240),
    prayerItems: prayersRaw.map((p, idx) => {
      const item = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `spr-${idx}`,
        title: clampStr(item.title, 240),
        description: clampStr(item.description, 2000),
      };
    }),
    closingStatement: clampStr(r.closingStatement, 2000),
    signOff: clampStr(r.signOff, 160),
    letterCaptions: lettersRaw.map((l, idx) => {
      const item = (l && typeof l === 'object' ? l : {}) as Record<string, unknown>;
      return { id: clampStr(item.id, 80) || `let-${idx}`, caption: clampStr(item.caption, 500) };
    }),
    galleryCaptions: galleryRaw.map((g, idx) => {
      const item = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
      return { id: clampStr(item.id, 80) || `gal-${idx}`, caption: clampStr(item.caption, 500) };
    }),
    expenses: (Array.isArray(r.expenses) ? r.expenses.slice(0, 80) : []).map((ex, idx) => {
      const item = (ex && typeof ex === 'object' ? ex : {}) as Record<string, unknown>;
      return {
        id: clampStr(item.id, 80) || `exp-${idx}`,
        date: clampStr(item.date, 80),
        category: clampStr(item.category, 120),
        description: clampStr(item.description, 400),
      };
    }),
    expenseNotes: clampStr(r.expenseNotes, 2000),
  };
}

const SBT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reportTitle: { type: 'string' },
    periodSubtitle: { type: 'string' },
    periodLabel: { type: 'string' },
    preparedBy: { type: 'string' },
    preparedRole: { type: 'string' },
    coverCaption: { type: 'string' },
    introText: { type: 'string' },
    activities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          dateLabel: { type: 'string' },
          title: { type: 'string' },
          body: { type: 'string' },
          bullets: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                text: { type: 'string' },
              },
              required: ['id', 'label', 'text'],
            },
          },
          photoCaptions: { type: 'array', items: { type: 'string' } },
        },
        required: ['id', 'dateLabel', 'title', 'body', 'bullets', 'photoCaptions'],
      },
    },
    specialContextTitle: { type: 'string' },
    specialContextBody: { type: 'string' },
    upcomingSectionTitle: { type: 'string' },
    upcomingEvents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          dateLabel: { type: 'string' },
          location: { type: 'string' },
          activity: { type: 'string' },
          speaker: { type: 'string' },
          donation: { type: 'string' },
          reach: { type: 'string' },
          materials: { type: 'string' },
        },
        required: ['id', 'dateLabel', 'location', 'activity', 'speaker', 'donation', 'reach', 'materials'],
      },
    },
    prayerSectionTitle: { type: 'string' },
    prayerItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['id', 'title', 'description'],
      },
    },
    closingStatement: { type: 'string' },
    signOff: { type: 'string' },
    letterCaptions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, caption: { type: 'string' } },
        required: ['id', 'caption'],
      },
    },
    galleryCaptions: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, caption: { type: 'string' } },
        required: ['id', 'caption'],
      },
    },
    expenses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          date: { type: 'string' },
          category: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['id', 'date', 'category', 'description'],
      },
    },
    expenseNotes: { type: 'string' },
  },
  required: [
    'reportTitle',
    'periodSubtitle',
    'periodLabel',
    'preparedBy',
    'preparedRole',
    'coverCaption',
    'introText',
    'activities',
    'specialContextTitle',
    'specialContextBody',
    'upcomingSectionTitle',
    'upcomingEvents',
    'prayerSectionTitle',
    'prayerItems',
    'closingStatement',
    'signOff',
    'letterCaptions',
    'galleryCaptions',
    'expenses',
    'expenseNotes',
  ],
};

const SBT_SYSTEM_INSTRUCTION = `You are a fluent native English editor translating a Spanish ministry activity report addressed to Sociedad Bíblica Trinitaria (SBT) — Trinitarian Bible Society (TBS) — prepared by Pastor Missionary Isaías Martínez.

Style and accuracy rules:
1. Write crisp, respectful, dignified, idiomatic native English appropriate for Trinitarian Bible Society leadership.
2. Preserve EVERY exact "id" field and array length verbatim. Do not add, remove, or reorder items.
3. Use standard TBS terminology: "Trinitarian Bible Society (TBS)", "Received Text (Textus Receptus)", "Reina-Valera TBS", "Sola Scriptura", "Bible distribution", "Bible Day celebration", "letter of appreciation", "Pastor Missionary".
4. Preserve all personal names, city/country names, and exact dates formatted naturally in English (e.g., "September 14", "October 2").
5. Keep empty strings empty. Do NOT invent new facts, organizations, or websites.
6. CRITICAL: Do NOT insert "Academia Bíblica El Evangelio", "academiabiblica.net", or any unrelated website/academy name unless already present in the input.
7. Preserve paragraph breaks (newlines) inside "introText", "body", and "specialContextBody". Remove emojis if present.`;

app.post('/api/translate-sbt', async (req: Request, res: Response) => {
  const authorized = await verifyAdminRequest(req, res);
  if (!authorized) return;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: 'No se encontró GEMINI_API_KEY en el servidor. Configura la clave en Settings > Secrets para activar la traducción al inglés.',
    });
    return;
  }

  const payload = sanitizeSbtPayload(req.body?.payload);
  if (!payload) {
    res.status(400).json({ error: 'Formato de datos inválido para traducir el reporte SBT.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SBT_SYSTEM_INSTRUCTION,
      input: `Translate every human-readable field of the following JSON SBT activity report from Spanish into fluent, natural native English for Trinitarian Bible Society (TBS). Return strictly valid JSON matching the exact schema and preserving all "id" values and array lengths.\n\n${JSON.stringify(payload)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SBT_RESPONSE_SCHEMA,
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      res.status(502).json({ error: 'El servicio de traducción no devolvió contenido. Intenta nuevamente.' });
      return;
    }

    res.json({ translated: JSON.parse(jsonStr) });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Error desconocido al traducir.';
    const statusMatch = message.match(/\b(400|403|404|429|500|502|503)\b/);
    const statusCode = statusMatch ? Number(statusMatch[1]) : 502;
    let userMessage = 'No se pudo completar la traducción al inglés. Intenta nuevamente en unos segundos.';
    if (statusCode === 400 || statusCode === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      userMessage = 'La clave GEMINI_API_KEY no es válida o no tiene permisos. Verifica la configuración en Settings > Secrets.';
    } else if (statusCode === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      userMessage = 'Se alcanzó el límite temporal de traducciones. Espera unos momentos e intenta de nuevo.';
    }
    console.error('[translate-sbt] Error:', message);
    res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 502).json({ error: userMessage });
  }
});

async function startServer() {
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
