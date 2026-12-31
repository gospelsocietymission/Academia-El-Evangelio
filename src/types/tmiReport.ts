export type SponsorId = 'tmi';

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
}
