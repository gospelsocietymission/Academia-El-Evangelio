import { jsPDF } from 'jspdf';
import {
  SbtReportDraft,
  SbtTranslatablePayload,
  TmiPhotoItem,
} from '../types/tmiReport';
import { drawExpenseReportSection } from './expensePdfSection';

export type SbtPdfLang = 'es' | 'en';

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 56;
const MARGIN_TOP = 54;
const MARGIN_BOTTOM = 54;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 500 pt
const MAX_Y = PAGE_H - MARGIN_BOTTOM;

const LABELS = {
  es: {
    topLead: 'Reporte de ',
    periodKey: 'Período: ',
    preparedByKey: 'Elaborado por: ',
    activityKey: 'Actividad:',
    speakerKey: 'Expositor:',
    donationKey: 'Donación:',
    reachKey: 'Alcance:',
    materialsKey: 'Materiales:',
    lettersTitle: 'DOCUMENTOS Y CARTAS DE RESPALDO',
    galleryTitle: 'REGISTRO FOTOGRÁFICO',
    footerLeft: (name: string) =>
      `Reporte SBT — ${name}  |  Sociedad Bíblica Trinitaria (SBT)`,
    pageOf: (cur: number, total: number) => `Página ${cur} de ${total}`,
    filePrefix: 'SBT_Reporte',
    fileSuffix: 'ES',
  },
  en: {
    topLead: 'Report for ',
    periodKey: 'Period: ',
    preparedByKey: 'Prepared by: ',
    activityKey: 'Activity:',
    speakerKey: 'Speaker:',
    donationKey: 'Donation:',
    reachKey: 'Reach:',
    materialsKey: 'Materials:',
    lettersTitle: 'SUPPORTING LETTERS & DOCUMENTS',
    galleryTitle: 'PHOTOGRAPHIC RECORD',
    footerLeft: (name: string) =>
      `TBS Report — ${name}  |  Trinitarian Bible Society (TBS)`,
    pageOf: (cur: number, total: number) => `Page ${cur} of ${total}`,
    filePrefix: 'TBS_Report',
    fileSuffix: 'EN',
  },
};

function cleanText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function slugify(str: string): string {
  return (
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'Reporte'
  );
}

function fitDimensions(
  natW: number,
  natH: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const safeW = natW > 0 ? natW : 4;
  const safeH = natH > 0 ? natH : 3;
  const ratio = Math.min(maxW / safeW, maxH / safeH);
  return { w: safeW * ratio, h: safeH * ratio };
}

function getPayload(
  draft: SbtReportDraft,
  translated?: SbtTranslatablePayload | null
): SbtTranslatablePayload {
  if (translated) return translated;
  return {
    reportTitle: draft.reportTitle,
    periodSubtitle: draft.periodSubtitle,
    periodLabel: draft.periodLabel,
    preparedBy: draft.preparedBy,
    preparedRole: draft.preparedRole,
    coverCaption: draft.coverCaption,
    introText: draft.introText,
    activities: draft.activities.map((a) => ({
      id: a.id,
      dateLabel: a.dateLabel,
      title: a.title,
      body: a.body,
      bullets: a.bullets.map((b) => ({ id: b.id, label: b.label, text: b.text })),
      photoCaptions: a.photos.map((p) => p.caption),
    })),
    specialContextTitle: draft.specialContextTitle,
    specialContextBody: draft.specialContextBody,
    upcomingSectionTitle: draft.upcomingSectionTitle,
    upcomingEvents: draft.upcomingEvents.map((u) => ({
      id: u.id,
      dateLabel: u.dateLabel,
      location: u.location,
      activity: u.activity,
      speaker: u.speaker,
      donation: u.donation,
      reach: u.reach,
      materials: u.materials,
    })),
    prayerSectionTitle: draft.prayerSectionTitle,
    prayerItems: draft.prayerItems.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
    })),
    closingStatement: draft.closingStatement,
    signOff: draft.signOff,
    letterCaptions: draft.letterPhotos.map((p) => ({ id: p.id, caption: p.caption })),
    galleryCaptions: draft.galleryPhotos.map((p) => ({ id: p.id, caption: p.caption })),
    expenses: (draft.expenses || []).map((e) => ({
      id: e.id,
      date: e.date,
      category: e.category,
      description: e.description,
    })),
    expenseNotes: draft.expenseNotes || '',
  };
}

function drawInlineBoldPrefix(
  doc: jsPDF,
  prefix: string,
  body: string,
  x: number,
  wrapW: number,
  fontSize: number,
  lineHeight: number,
  ensureSpace: (needed: number) => void,
  getY: () => number,
  setY: (val: number) => void,
  bulletMarker?: 'circle' | 'dot'
): void {
  const cPrefix = cleanText(prefix);
  const cBody = cleanText(body);
  const indent = bulletMarker ? 18 : 0;
  const textX = x + indent;
  const availW = wrapW - indent;

  ensureSpace(lineHeight * 1.4);

  if (bulletMarker === 'circle') {
    doc.setDrawColor(51, 65, 85);
    doc.setLineWidth(0.8);
    doc.circle(x + 7, getY() - 3.2, 2.2, 'S');
  } else if (bulletMarker === 'dot') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.setTextColor(17, 24, 39);
    doc.text('\u2022', x + 5, getY());
  }

  doc.setFontSize(fontSize);
  doc.setTextColor(24, 24, 27);

  if (!cPrefix && !cBody) return;

  if (!cPrefix) {
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(cBody, availW) as string[];
    lines.forEach((ln) => {
      ensureSpace(lineHeight);
      doc.text(ln, textX, getY());
      setY(getY() + lineHeight);
    });
    return;
  }

  doc.setFont('helvetica', 'bold');
  const pWithSpace = cBody ? `${cPrefix} ` : cPrefix;
  const pWidth = doc.getTextWidth(pWithSpace);

  if (pWidth > availW * 0.72 || !cBody) {
    const pLines = doc.splitTextToSize(cPrefix, availW) as string[];
    pLines.forEach((ln) => {
      ensureSpace(lineHeight);
      doc.text(ln, textX, getY());
      setY(getY() + lineHeight);
    });
    if (cBody) {
      doc.setFont('helvetica', 'normal');
      const bLines = doc.splitTextToSize(cBody, availW) as string[];
      bLines.forEach((ln) => {
        ensureSpace(lineHeight);
        doc.text(ln, textX, getY());
        setY(getY() + lineHeight);
      });
    }
    return;
  }

  doc.text(cPrefix, textX, getY());
  doc.setFont('helvetica', 'normal');

  const words = cBody.split(/\s+/).filter(Boolean);
  let firstLineRest = '';
  let nextIdx = words.length;
  const maxFirst = Math.max(20, availW - pWidth);

  for (let i = 0; i < words.length; i++) {
    const cand = firstLineRest ? `${firstLineRest} ${words[i]}` : words[i];
    if (doc.getTextWidth(cand) <= maxFirst) {
      firstLineRest = cand;
    } else {
      nextIdx = i;
      break;
    }
  }

  if (firstLineRest) {
    doc.text(firstLineRest, textX + pWidth, getY());
  }
  setY(getY() + lineHeight);

  const rest = words.slice(nextIdx).join(' ');
  if (rest) {
    const remLines = doc.splitTextToSize(rest, availW) as string[];
    remLines.forEach((ln) => {
      ensureSpace(lineHeight);
      doc.text(ln, textX, getY());
      setY(getY() + lineHeight);
    });
  }
}

function drawPhotoPages(
  doc: jsPDF,
  photos: TmiPhotoItem[],
  captionMap: Map<string, string>,
  heading: string,
  perPage: 1 | 2
): void {
  if (!photos.length) return;

  for (let i = 0; i < photos.length; i += perPage) {
    doc.addPage();
    let y = MARGIN_TOP;

    if (i === 0 && heading) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(heading, MARGIN_X, y + 6);
      doc.setDrawColor(30, 58, 95);
      doc.setLineWidth(1);
      doc.line(MARGIN_X, y + 12, MARGIN_X + 185, y + 12);
      y += 28;
    }

    const slice = photos.slice(i, i + perPage);
    const availH = MAX_Y - y - 4;
    const gap = 22;
    const slotH = perPage === 2 ? (availH - gap) / 2 : availH;

    slice.forEach((photo, idx) => {
      const capText = cleanText(captionMap.get(photo.id) ?? photo.caption);
      const capReserve = capText ? 26 : 0;
      const maxImgH = Math.max(120, slotH - capReserve);
      const dims = fitDimensions(photo.width, photo.height, CONTENT_W, maxImgH);

      const imgX = MARGIN_X + (CONTENT_W - dims.w) / 2;
      const imgY = y + idx * (slotH + gap);

      doc.addImage(photo.dataUrl, 'JPEG', imgX, imgY, dims.w, dims.h, undefined, 'FAST');
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.rect(imgX, imgY, dims.w, dims.h);

      if (capText) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const capLines = doc.splitTextToSize(capText, CONTENT_W - 20) as string[];
        let cy = imgY + dims.h + 13;
        capLines.slice(0, 2).forEach((ln) => {
          doc.text(ln, PAGE_W / 2, cy, { align: 'center' });
          cy += 11.5;
        });
      }
    });
  }
}

export async function generateSbtReportPdf(
  draft: SbtReportDraft,
  lang: SbtPdfLang,
  translatedPayload?: SbtTranslatablePayload | null
): Promise<string> {
  const L = LABELS[lang];
  const content = getPayload(draft, lang === 'en' ? translatedPayload : null);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  let y = MARGIN_TOP;
  const getY = () => y;
  const setY = (val: number) => {
    y = val;
  };
  const ensureSpace = (needed: number) => {
    if (y + needed > MAX_Y) {
      doc.addPage();
      y = MARGIN_TOP;
    }
  };

  // ==========================================================
  // PAGE 1 — COVER (Matches SBT sample PDF page 1 layout)
  // ==========================================================
  const subtitle = cleanText(content.periodSubtitle || content.periodLabel || 'septiembre de 2026');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(31, 41, 55);
  const leadW = doc.getTextWidth(L.topLead);
  doc.text(L.topLead, MARGIN_X, y + 6);
  doc.setFont('helvetica', 'bold');
  doc.text(`${subtitle}.`, MARGIN_X + leadW, y + 6);
  y += 28;

  const titleClean = cleanText(
    content.reportTitle ||
      (lang === 'en' ? 'SBT ACTIVITY REPORT +' : 'REPORTE DE ACTIVIDADES SBT +')
  ).toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(21);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(titleClean, CONTENT_W) as string[];
  titleLines.forEach((ln) => {
    doc.text(ln, MARGIN_X, y);
    y += 24;
  });

  y += 2;
  doc.setFontSize(10.8);
  const periodVal = cleanText(content.periodLabel || subtitle);
  doc.setFont('helvetica', 'bold');
  doc.text(L.periodKey, MARGIN_X, y);
  doc.setFont('helvetica', 'normal');
  doc.text(periodVal, MARGIN_X + doc.getTextWidth(L.periodKey), y);
  y += 15;

  const preparedVal = cleanText(content.preparedBy || 'Isaías Martínez');
  doc.setFont('helvetica', 'bold');
  doc.text(L.preparedByKey, MARGIN_X, y);
  doc.setFont('helvetica', 'normal');
  doc.text(preparedVal, MARGIN_X + doc.getTextWidth(L.preparedByKey), y);
  y += 22;

  // Wide hero cover photo + bold caption directly underneath
  if (draft.coverPhoto) {
    const dims = fitDimensions(
      draft.coverPhoto.width,
      draft.coverPhoto.height,
      CONTENT_W,
      320
    );
    const imgX = MARGIN_X + (CONTENT_W - dims.w) / 2;
    doc.addImage(draft.coverPhoto.dataUrl, 'JPEG', imgX, y, dims.w, dims.h, undefined, 'FAST');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.rect(imgX, y, dims.w, dims.h);
    y += dims.h + 15;

    const coverCap = cleanText(content.coverCaption);
    if (coverCap) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(17, 24, 39);
      doc.text(coverCap, MARGIN_X, y);
      y += 24;
    } else {
      y += 12;
    }
  } else {
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.8);
    doc.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
    y += 20;
  }

  // Opening intro paragraphs
  const introParagraphs = cleanText(content.introText)
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.8);
  doc.setTextColor(24, 24, 27);
  introParagraphs.forEach((para) => {
    const lines = doc.splitTextToSize(para, CONTENT_W) as string[];
    lines.forEach((ln) => {
      ensureSpace(15);
      doc.text(ln, MARGIN_X, y);
      y += 15;
    });
    y += 9;
  });

  // ==========================================================
  // PAGE 2+ — ACTIVITIES, CONTEXT, UPCOMING, PRAYER & CLOSING
  // ==========================================================
  const activeActivities = draft.activities.filter((act) => {
    const tAct = content.activities.find((a) => a.id === act.id);
    return (
      (tAct?.dateLabel || act.dateLabel).trim() ||
      (tAct?.title || act.title).trim() ||
      (tAct?.body || act.body).trim() ||
      act.bullets.length > 0 ||
      act.photos.length > 0
    );
  });

  const hasContext = Boolean(cleanText(content.specialContextBody));
  const activeUpcoming = content.upcomingEvents.filter(
    (u) =>
      u.dateLabel.trim() ||
      u.location.trim() ||
      u.activity.trim() ||
      u.donation.trim() ||
      u.materials.trim()
  );
  const activePrayers = content.prayerItems.filter(
    (p) => p.title.trim() || p.description.trim()
  );

  if (
    activeActivities.length > 0 ||
    hasContext ||
    activeUpcoming.length > 0 ||
    activePrayers.length > 0 ||
    cleanText(content.closingStatement)
  ) {
    doc.addPage();
    y = MARGIN_TOP + 4;

    // Activities
    activeActivities.forEach((act) => {
      const tAct = content.activities.find((a) => a.id === act.id);
      const dateStr = cleanText(tAct?.dateLabel ?? act.dateLabel);
      const titleStr = cleanText(tAct?.title ?? act.title);
      const headingLine =
        dateStr && titleStr
          ? `${dateStr} | ${titleStr}:`
          : dateStr
          ? `${dateStr}:`
          : titleStr
          ? `${titleStr}:`
          : '';

      if (headingLine) {
        ensureSpace(34);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.8);
        doc.setTextColor(15, 23, 42);
        const hLines = doc.splitTextToSize(headingLine, CONTENT_W) as string[];
        hLines.forEach((ln) => {
          doc.text(ln, MARGIN_X, y);
          y += 14.5;
        });
        y += 4;
      }

      const bodyStr = cleanText(tAct?.body ?? act.body);
      if (bodyStr) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.4);
        doc.setTextColor(24, 24, 27);
        bodyStr
          .split(/\n+/)
          .filter(Boolean)
          .forEach((p) => {
            const lines = doc.splitTextToSize(p, CONTENT_W) as string[];
            lines.forEach((ln) => {
              ensureSpace(14.5);
              doc.text(ln, MARGIN_X, y);
              y += 14.5;
            });
            y += 5;
          });
      }

      const bullets = tAct?.bullets ?? act.bullets;
      bullets.forEach((b) => {
        if (!b.label.trim() && !b.text.trim()) return;
        drawInlineBoldPrefix(
          doc,
          b.label.trim() ? `${b.label.trim()}:` : '',
          b.text,
          MARGIN_X + 18,
          CONTENT_W - 18,
          10.2,
          14.2,
          ensureSpace,
          getY,
          setY,
          'circle'
        );
        y += 2;
      });

      if (act.photos.length > 0) {
        y += 6;
        const caps =
          tAct?.photoCaptions && tAct.photoCaptions.length === act.photos.length
            ? tAct.photoCaptions
            : act.photos.map((p) => p.caption);

        act.photos.forEach((photo, pIdx) => {
          const dims = fitDimensions(photo.width, photo.height, CONTENT_W, 240);
          const cap = cleanText(caps[pIdx] || '');
          const capH = cap ? 18 : 0;
          ensureSpace(dims.h + capH + 10);
          const px = MARGIN_X + (CONTENT_W - dims.w) / 2;
          doc.addImage(photo.dataUrl, 'JPEG', px, y, dims.w, dims.h, undefined, 'FAST');
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.5);
          doc.rect(px, y, dims.w, dims.h);
          y += dims.h + 4;
          if (cap) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(8.5);
            doc.setTextColor(71, 85, 105);
            doc.text(cap, PAGE_W / 2, y + 8, { align: 'center' });
            y += 16;
          }
        });
      }

      y += 12;
    });

    // Special Context Paragraph
    if (hasContext) {
      y += 4;
      const ctxTitle = cleanText(content.specialContextTitle);
      drawInlineBoldPrefix(
        doc,
        ctxTitle ? `${ctxTitle}:` : '',
        content.specialContextBody,
        MARGIN_X,
        CONTENT_W,
        10.2,
        14.2,
        ensureSpace,
        getY,
        setY
      );
      y += 18;
    }

    // Upcoming Events
    if (activeUpcoming.length > 0) {
      ensureSpace(64);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(
        cleanText(
          content.upcomingSectionTitle ||
            (lang === 'en'
              ? 'Upcoming Events and Projections'
              : 'Próximos Eventos y Proyecciones')
        ),
        MARGIN_X,
        y
      );
      y += 20;

      activeUpcoming.forEach((ev) => {
        const header =
          ev.dateLabel.trim() && ev.location.trim()
            ? `${cleanText(ev.dateLabel)} | ${cleanText(ev.location)}:`
            : cleanText(ev.dateLabel || ev.location);

        if (header) {
          ensureSpace(44);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.8);
          doc.setTextColor(15, 23, 42);
          doc.text(header, MARGIN_X, y);
          y += 17;
        }

        const fields: Array<[string, string]> = [
          [L.activityKey, ev.activity],
          [L.speakerKey, ev.speaker],
          [L.donationKey, ev.donation],
          [L.reachKey, ev.reach],
          [L.materialsKey, ev.materials],
        ];
        fields.forEach(([key, val]) => {
          if (!val.trim()) return;
          drawInlineBoldPrefix(
            doc,
            key,
            val,
            MARGIN_X,
            CONTENT_W,
            10.2,
            14.2,
            ensureSpace,
            getY,
            setY
          );
          y += 2;
        });

        y += 10;
      });
    }

    // Prayer Requests & Ministry Needs
    if (activePrayers.length > 0) {
      y += 6;
      ensureSpace(60);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(
        cleanText(
          content.prayerSectionTitle ||
            (lang === 'en'
              ? 'Prayer Requests and Ministry Needs'
              : 'Peticiones de Oración y Necesidades del Ministerio')
        ),
        MARGIN_X,
        y
      );
      y += 22;

      activePrayers.forEach((item, idx) => {
        const prefix = item.title.trim()
          ? `${idx + 1}. ${cleanText(item.title)}:`
          : `${idx + 1}.`;
        drawInlineBoldPrefix(
          doc,
          prefix,
          item.description,
          MARGIN_X + 12,
          CONTENT_W - 12,
          10.2,
          14.5,
          ensureSpace,
          getY,
          setY
        );
        y += 6;
      });
    }

    // Closing statement & signature
    const closingStr = cleanText(content.closingStatement);
    if (closingStr) {
      y += 10;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.4);
      doc.setTextColor(24, 24, 27);
      const cLines = doc.splitTextToSize(closingStr, CONTENT_W) as string[];
      cLines.forEach((ln) => {
        ensureSpace(14.5);
        doc.text(ln, MARGIN_X, y);
        y += 14.5;
      });
    }

    y += 18;
    ensureSpace(52);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.2);
    doc.setTextColor(24, 24, 27);
    doc.text(
      cleanText(content.signOff || (lang === 'en' ? 'Sincerely,' : 'Atentamente,')),
      MARGIN_X,
      y
    );
    y += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.8);
    doc.text(preparedVal, MARGIN_X, y);
    y += 13.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      cleanText(
        content.preparedRole || (lang === 'en' ? 'Pastor Missionary' : 'Pastor Misionero')
      ),
      MARGIN_X,
      y
    );
  }

  // Financial & Expense Report (Summary Table + Side-by-side Receipts)
  drawExpenseReportSection({
    doc,
    lang,
    periodLabel: content.periodLabel || draft.periodLabel || '',
    expenses: draft.expenses || [],
    currency: draft.expenseCurrency || 'USD',
    expenseNotes: draft.expenseNotes || '',
    translatedExpenses: lang === 'en' ? content.expenses : undefined,
    translatedNotes: lang === 'en' ? content.expenseNotes : undefined,
    marginX: MARGIN_X,
    marginTop: MARGIN_TOP,
    marginBottom: MARGIN_BOTTOM,
    pageW: PAGE_W,
    pageH: PAGE_H,
  });

  // Supporting Letters / Documents (full-page each)
  const letterCapMap = new Map(content.letterCaptions.map((c) => [c.id, c.caption]));
  drawPhotoPages(doc, draft.letterPhotos, letterCapMap, L.lettersTitle, 1);

  // Gallery Photos (1 or 2 per page)
  const galleryCapMap = new Map(content.galleryCaptions.map((c) => [c.id, c.caption]));
  drawPhotoPages(
    doc,
    draft.galleryPhotos,
    galleryCapMap,
    L.galleryTitle,
    draft.galleryLayout === '2-per-page' ? 2 : 1
  );

  // Clean Footer on every page (ZERO Academia Bíblica branding)
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, PAGE_H - 36, PAGE_W - MARGIN_X, PAGE_H - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(L.footerLeft(preparedVal), MARGIN_X, PAGE_H - 24);
    doc.text(L.pageOf(p, totalPages), PAGE_W - MARGIN_X, PAGE_H - 24, {
      align: 'right',
    });
  }

  const slug = slugify(content.periodLabel || draft.periodLabel || 'SBT');
  const fileName = `${L.filePrefix}_${slug}_${L.fileSuffix}.pdf`;
  doc.save(fileName);
  return fileName;
}
