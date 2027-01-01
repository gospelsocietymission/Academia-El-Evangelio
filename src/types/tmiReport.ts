export type SponsorId = 'tmi' | 'sbt';

export type ExpenseCurrency = 'USD' | 'NIO' | 'HNL' | 'GTQ' | 'MXN' | 'EUR';

export interface ExpenseItem {
  id: string;
  date: string; // e.g., "14/09/2026" or "14 sep 2026"
  category: string; // e.g., "Transporte / Combustible"
  description: string; // e.g., "Combustible viaje a Estelí"
  amount: string; // Stored as numeric string (e.g., "45.50") for exact editing
  receiptPhoto: TmiPhotoItem | null; // Lightweight compressed receipt JPEG
}

export interface TranslatableExpense {
  id: string;
  date: string;
  category: string;
  description: string;
}

export interface TmiPhotoItem {
  id: string;
  dataUrl: string; // Compressed JPEG base64 data URL (safe for jsPDF)
  width: number;
  height: number;
  caption: string;
  fileName?: string;
}

export interface TmiActivityItem {
  id: string;
  dateLabel: string; // e.g., "31 de julio y 1 de agosto"
  location: string; // e.g., "Condega, Nicaragua"
  heading: string; // Optional short subtitle / emphasis
  body: string; // Narrative or bullet description in Spanish
  asBullet: boolean;
  photos: TmiPhotoItem[];
}

export interface TmiReportSection {
  id: string;
  title: string; // e.g., "Misión Teológica en Nicaragua y Honduras"
  activities: TmiActivityItem[];
}

export interface TmiPriorityItem {
  id: string;
  title: string; // e.g., "Necesidad de un vehículo misionero 4x4"
  description: string;
}

export interface TmiUpcomingItem {
  id: string;
  monthLabel: string; // e.g., "Septiembre en Nicaragua"
  description: string;
}

export interface TmiReportDraft {
  sponsor: SponsorId;
  periodLabel: string; // e.g., "Agosto 2026"
  salutation: string; // e.g., "Estimados Chuck Lokey y Junta Directiva de TMI:"
  senderName: string; // e.g., "Misionero Isaías Martínez"
  recipientOrg: string; // e.g., "Teaching Mission International (TMI)"
  introText: string;
  signOff: string;
  bannerPhoto: TmiPhotoItem | null;
  sideCoverPhoto: TmiPhotoItem | null;
  portraitPhoto: TmiPhotoItem | null;
  useDefaultPortrait: boolean;
  sections: TmiReportSection[];
  priorities: TmiPriorityItem[];
  upcomingActivities: TmiUpcomingItem[];
  expenses: ExpenseItem[];
  expenseCurrency: ExpenseCurrency;
  expenseNotes: string;
  appendixPhotos: TmiPhotoItem[];
  appendixLayout: '1-per-page' | '2-per-page';
  updatedAt: string;
}

export interface TmiTranslatableActivity {
  id: string;
  dateLabel: string;
  location: string;
  heading: string;
  body: string;
  asBullet: boolean;
  photoCaptions: string[];
}

export interface TmiTranslatableSection {
  id: string;
  title: string;
  activities: TmiTranslatableActivity[];
}

export interface TmiTranslatablePriority {
  id: string;
  title: string;
  description: string;
}

export interface TmiTranslatableUpcoming {
  id: string;
  monthLabel: string;
  description: string;
}

export interface TmiTranslatableAppendixCaption {
  id: string;
  caption: string;
}

export interface TmiTranslatablePayload {
  periodLabel: string;
  salutation: string;
  senderName: string;
  recipientOrg: string;
  introText: string;
  signOff: string;
  sections: TmiTranslatableSection[];
  priorities: TmiTranslatablePriority[];
  upcomingActivities: TmiTranslatableUpcoming[];
  appendixCaptions: TmiTranslatableAppendixCaption[];
  expenses?: TranslatableExpense[];
  expenseNotes?: string;
}

// ============================================================
// SOCIEDAD BÍBLICA TRINITARIA (SBT / TBS) REPORT INTERFACES
// ============================================================

export interface SbtBulletItem {
  id: string;
  label: string; // e.g., "Inducción Digital"
  text: string;
}

export interface SbtActivityItem {
  id: string;
  dateLabel: string; // e.g., "14 de Septiembre"
  title: string; // e.g., "Capacitación y Navegación Web (Modalidad Online)"
  body: string; // Optional intro paragraph
  bullets: SbtBulletItem[];
  photos: TmiPhotoItem[];
}

export interface SbtUpcomingEvent {
  id: string;
  dateLabel: string; // e.g., "02 de Octubre"
  location: string; // e.g., "Estelí, Nicaragua"
  activity: string;
  speaker: string;
  donation: string;
  reach: string;
  materials: string;
}

export interface SbtPrayerItem {
  id: string;
  title: string; // e.g., "Vehículo de Transporte Misionero (4x4)"
  description: string;
}

export interface SbtReportDraft {
  reportTitle: string; // e.g., "REPORTE DE ACTIVIDADES SBT +"
  periodSubtitle: string; // e.g., "septiembre de 2026"
  periodLabel: string; // e.g., "Septiembre 2026"
  preparedBy: string; // e.g., "Isaías Martínez"
  preparedRole: string; // e.g., "Pastor Misionero"
  coverPhoto: TmiPhotoItem | null;
  coverCaption: string; // e.g., "Laguna de Apoyo, Masaya, Nicaragua"
  introText: string; // Multiple paragraphs separated by blank lines
  activities: SbtActivityItem[];
  specialContextTitle: string; // e.g., "Contexto especial de Nicaragua"
  specialContextBody: string;
  upcomingSectionTitle: string; // e.g., "Próximos Eventos y Proyecciones (Octubre 2026)"
  upcomingEvents: SbtUpcomingEvent[];
  prayerSectionTitle: string; // e.g., "Peticiones de Oración y Necesidades del Ministerio"
  prayerItems: SbtPrayerItem[];
  closingStatement: string;
  signOff: string; // e.g., "Atentamente,"
  expenses: ExpenseItem[];
  expenseCurrency: ExpenseCurrency;
  expenseNotes: string;
  letterPhotos: TmiPhotoItem[]; // Full-page supporting letters/receipts
  galleryPhotos: TmiPhotoItem[]; // Photo gallery pages
  galleryLayout: '1-per-page' | '2-per-page';
  updatedAt: string;
}

export interface SbtTranslatablePayload {
  reportTitle: string;
  periodSubtitle: string;
  periodLabel: string;
  preparedBy: string;
  preparedRole: string;
  coverCaption: string;
  introText: string;
  activities: Array<{
    id: string;
    dateLabel: string;
    title: string;
    body: string;
    bullets: Array<{ id: string; label: string; text: string }>;
    photoCaptions: string[];
  }>;
  specialContextTitle: string;
  specialContextBody: string;
  upcomingSectionTitle: string;
  upcomingEvents: Array<{
    id: string;
    dateLabel: string;
    location: string;
    activity: string;
    speaker: string;
    donation: string;
    reach: string;
    materials: string;
  }>;
  prayerSectionTitle: string;
  prayerItems: Array<{ id: string; title: string; description: string }>;
  closingStatement: string;
  signOff: string;
  letterCaptions: Array<{ id: string; caption: string }>;
  galleryCaptions: Array<{ id: string; caption: string }>;
  expenses?: TranslatableExpense[];
  expenseNotes?: string;
}
