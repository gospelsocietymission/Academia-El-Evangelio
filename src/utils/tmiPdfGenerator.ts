import { jsPDF } from 'jspdf';
import {
  TmiPhotoItem,
  TmiReportDraft,
  TmiTranslatablePayload,
} from '../types/tmiReport';
import { urlToCompressedJpeg } from './imageCompress';
import { drawExpenseReportSection } from './expensePdfSection';

export type ReportPdfLang = 'en' | 'es';

const PAGE_W = 612; // US Letter width in pt
const PAGE_H = 792; // US Letter height in pt
const MARGIN_X = 52;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 52;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 508 pt
const MAX_Y = PAGE_H - MARGIN_BOTTOM;

const LABELS = {
  en: {
    reportPrefix: 'MISSIONARY REPORT:',
    logTitle: 'LOG OF ACTIVITIES',
    prioritiesTitle: 'STRATEGIC PRIORITIES & PRAYER REQUESTS',
    upcomingTitle: 'Upcoming activities:',
    appendixTitle: 'ADDITIONAL PHOTOS',
    footerLeftPrefix: 'Missionary Report',
    preparedFor: 'Prepared for',
    pageOf: (cur: number, total: number) => `Page ${cur} of ${total}`,
    defaultSignOff: 'In Christ’s service,',
    filePrefix: 'TMI_Report',
    fileSuffix: 'EN',
  },
  es: {
    reportPrefix: 'INFORME MISIONERO:',
    logTitle: 'REGISTRO DE ACTIVIDADES',
    prioritiesTitle: 'PRIORIDADES ESTRATÉGICAS Y PETICIONES DE ORACIÓN',
    upcomingTitle: 'Próximas actividades:',
    appendixTitle: 'ANEXO FOTOGRÁFICO',
    footerLeftPrefix: 'Informe Misionero',
    preparedFor: 'Preparado para',
    pageOf: (cur: number, total: number) => `Página ${cur} de ${total}`,
    defaultSignOff: 'En el servicio de Cristo,',
    filePrefix: 'TMI_Reporte',
    fileSuffix: 'ES',
  },
};

function stripUnsupportedChars(text: string): string {
  // jsPDF standard Helvetica handles Latin-1; replace curly quotes/dashes and strip emojis cleanly
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    // Remove characters outside Latin-1 + standard whitespace/newline (e.g., emojis)
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function sanitizeFileSlug(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'Report';
}

function cropPhotoToAspect(
  photo: { dataUrl: string; width: number; height: number },
  targetRatio: number,
  maxOutWidth = 1100
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const natW = img.naturalWidth || photo.width || 800;
      const natH = img.naturalHeight || photo.height || 600;
      const natRatio = natW / natH;

      let sx = 0;
      let sy = 0;
      let sw = natW;
      let sh = natH;

      if (natRatio > targetRatio) {
        // Source is wider — crop sides
        sw = natH * targetRatio;
        sx = (natW - sw) / 2;
      } else {
        // Source is taller — crop slightly more from bottom to keep faces framed nicely
        sh = natW / targetRatio;
        sy = Math.max(0, (natH - sh) * 0.25);
      }

      const outW = Math.min(maxOutWidth, Math.max(200, Math.round(sw)));
      const outH = Math.max(100, Math.round(outW / targetRatio));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(photo.dataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(photo.dataUrl);
    img.src = photo.dataUrl;
  });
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

function getTextPayload(
  draft: TmiReportDraft,
  translated?: TmiTranslatablePayload | null
): TmiTranslatablePayload {
  if (translated) return translated;
  return {
    periodLabel: draft.periodLabel,
    salutation: draft.salutation,
    senderName: draft.senderName,
    recipientOrg: draft.recipientOrg,
    introText: draft.introText,
    signOff: draft.signOff,
    sections: draft.sections.map((s) => ({
      id: s.id,
      title: s.title,
      activities: s.activities.map((a) => ({
        id: a.id,
        dateLabel: a.dateLabel,
        location: a.location,
        heading: a.heading,
        body: a.body,
        asBullet: a.asBullet,
        photoCaptions: a.photos.map((p) => p.caption),
      })),
    })),
    priorities: draft.priorities.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
    })),
    upcomingActivities: draft.upcomingActivities.map((u) => ({
      id: u.id,
      monthLabel: u.monthLabel,
      description: u.description,
    })),
    appendixCaptions: draft.appendixPhotos.map((p) => ({
      id: p.id,
      caption: p.caption,
    })),
    expenses: (draft.expenses || []).map((e) => ({
      id: e.id,
      date: e.date,
      category: e.category,
      description: e.description,
    })),
    expenseNotes: draft.expenseNotes || '',
  };
}

/**
 * Renders bold prefix + regular body paragraph with inline wrapping on jsPDF.
 */
function drawPrefixedParagraph(
  doc: jsPDF,
  prefix: string,
  body: string,
  x: number,
  startY: number,
  maxWidth: number,
  fontSize = 10.2,
  lineHeight = 14.5,
  ensureSpace: (needed: number) => void,
  getY: () => number,
  setY: (val: number) => void,
  bullet = false
): void {
  const cleanPrefix = stripUnsupportedChars(prefix);
  const cleanBody = stripUnsupportedChars(body);
  const paragraphs = cleanBody ? cleanBody.split(/\n+/) : [''];

  const bulletOffset = bullet ? 14 : 0;
  const textX = x + bulletOffset;
  const wrapW = maxWidth - bulletOffset;

  ensureSpace(lineHeight * 1.4);

  if (bullet) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize + 1);
    doc.setTextColor(17, 24, 39);
    doc.text('\u2022', x + 2, getY());
  }

  doc.setFontSize(fontSize);
  doc.setTextColor(31, 41, 55);

  const firstPara = paragraphs[0] || '';

  if (cleanPrefix) {
    doc.setFont('helvetica', 'bold');
    const prefixWithSpace = firstPara ? `${cleanPrefix} ` : cleanPrefix;
    const prefixWidth = doc.getTextWidth(prefixWithSpace);

    // If prefix itself is longer than one line, wrap prefix cleanly
    if (prefixWidth > wrapW * 0.78 || !firstPara) {
      const prefixLines = doc.splitTextToSize(cleanPrefix, wrapW) as string[];
      prefixLines.forEach((line) => {
        ensureSpace(lineHeight);
        doc.text(line, textX, getY());
        setY(getY() + lineHeight);
      });
      if (firstPara) {
        doc.setFont('helvetica', 'normal');
        const bodyLines = doc.splitTextToSize(firstPara, wrapW) as string[];
        bodyLines.forEach((line) => {
          ensureSpace(lineHeight);
          doc.text(line, textX, getY());
          setY(getY() + lineHeight);
        });
      }
    } else {
      // Draw bold prefix on first line + flow first words of body right after it
      doc.text(cleanPrefix, textX, getY());
      const words = firstPara.split(' ');
      let firstLineRest = '';
      let restStartIdx = words.length;

      doc.setFont('helvetica', 'normal');
      const availFirstLine = Math.max(20, wrapW - prefixWidth);
      for (let i = 0; i < words.length; i++) {
        const candidate = firstLineRest ? `${firstLineRest} ${words[i]}` : words[i];
        if (doc.getTextWidth(candidate) <= availFirstLine) {
          firstLineRest = candidate;
        } else {
          restStartIdx = i;
          break;
        }
      }

      if (firstLineRest) {
        doc.text(firstLineRest, textX + prefixWidth, getY());
      }
      setY(getY() + lineHeight);

      const remainder = words.slice(restStartIdx).join(' ');
      if (remainder) {
        const remLines = doc.splitTextToSize(remainder, wrapW) as string[];
        remLines.forEach((line) => {
          ensureSpace(lineHeight);
          doc.text(line, textX, getY());
          setY(getY() + lineHeight);
        });
      }
    }
  } else if (firstPara) {
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(firstPara, wrapW) as string[];
    lines.forEach((line) => {
      ensureSpace(lineHeight);
      doc.text(line, textX, getY());
      setY(getY() + lineHeight);
    });
  }

  // Remaining paragraphs
  for (let pIdx = 1; pIdx < paragraphs.length; pIdx++) {
    const pText = paragraphs[pIdx].trim();
    if (!pText) continue;
    setY(getY() + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(pText, wrapW) as string[];
    lines.forEach((line) => {
      ensureSpace(lineHeight);
      doc.text(line, textX, getY());
      setY(getY() + lineHeight);
    });
  }

  void startY;
}

async function drawPhotoBlock(
  doc: jsPDF,
  photos: TmiPhotoItem[],
  captions: string[],
  y: number,
  ensureSpace: (needed: number) => void,
  getY: () => number,
  setY: (val: number) => void
): Promise<void> {
  if (!photos.length) return;
  const gap = 8;

  const drawSingleRow = async (
    rowPhotos: TmiPhotoItem[],
    rowCaptions: string[],
    maxRowH: number
  ) => {
    const count = rowPhotos.length;
    if (count === 1) {
      const p = rowPhotos[0];
      const dims = fitDimensions(p.width, p.height, CONTENT_W, maxRowH);
      const capText = stripUnsupportedChars(rowCaptions[0] || '');
      const capLines = capText
        ? (doc.splitTextToSize(capText, CONTENT_W - 20) as string[])
        : [];
      const capH = capLines.length ? capLines.length * 11 + 6 : 0;
      ensureSpace(dims.h + capH + 10);

      const x = MARGIN_X + (CONTENT_W - dims.w) / 2;
      doc.addImage(p.dataUrl, 'JPEG', x, getY(), dims.w, dims.h, undefined, 'FAST');
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.rect(x, getY(), dims.w, dims.h);
      setY(getY() + dims.h + 4);

      if (capLines.length) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.4);
        doc.setTextColor(75, 85, 99);
        capLines.forEach((cl) => {
          doc.text(cl, PAGE_W / 2, getY() + 7, { align: 'center' });
          setY(getY() + 11);
        });
        setY(getY() + 4);
      }
      return;
    }

    // Multiple photos in one equal-height row using clean center-cropping (zero distortion)
    const cellW = (CONTENT_W - gap * (count - 1)) / count;
    const targetRatio = Math.max(0.85, Math.min(1.65, cellW / maxRowH));
    const cellH = Math.min(maxRowH, cellW / targetRatio);

    const anyCaption = rowCaptions.some((c) => stripUnsupportedChars(c).length > 0);
    const captionReserve = anyCaption ? 18 : 0;
    ensureSpace(cellH + captionReserve + 10);

    const rowStartY = getY();
    for (let i = 0; i < count; i++) {
      const p = rowPhotos[i];
      const cellX = MARGIN_X + i * (cellW + gap);
      const cropped = await cropPhotoToAspect(p, cellW / cellH, 820);
      doc.addImage(cropped, 'JPEG', cellX, rowStartY, cellW, cellH, undefined, 'FAST');
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.rect(cellX, rowStartY, cellW, cellH);

      const capText = stripUnsupportedChars(rowCaptions[i] || '');
      if (capText) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.8);
        doc.setTextColor(75, 85, 99);
        const capLines = doc.splitTextToSize(capText, cellW - 4) as string[];
        if (capLines[0]) {
          doc.text(capLines[0], cellX + cellW / 2, rowStartY + cellH + 10, {
            align: 'center',
          });
        }
      }
    }

    setY(rowStartY + cellH + (anyCaption ? 18 : 6));
  };

  setY(y);

  if (photos.length === 1) {
    await drawSingleRow(photos, captions, 235);
  } else if (photos.length === 2) {
    await drawSingleRow(photos, captions, 190);
  } else if (photos.length === 3) {
    // Top wide photo + bottom 2 side-by-side (echoes page 4 of sample PDF)
    await drawSingleRow([photos[0]], [captions[0] || ''], 180);
    setY(getY() + 2);
    await drawSingleRow(photos.slice(1, 3), captions.slice(1, 3), 165);
  } else {
    // Pairs in crisp 2-column grid
    for (let i = 0; i < photos.length; i += 2) {
      const slice = photos.slice(i, i + 2);
      const capSlice = captions.slice(i, i + 2);
      await drawSingleRow(slice, capSlice, 170);
      if (i + 2 < photos.length) {
        setY(getY() + 2);
      }
    }
  }
}

export async function generateTmiReportPdf(
  draft: TmiReportDraft,
  lang: ReportPdfLang,
  translatedPayload?: TmiTranslatablePayload | null
): Promise<string> {
  const L = LABELS[lang];
  const content = getTextPayload(draft, lang === 'en' ? translatedPayload : null);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  // Resolve portrait JPEG (either uploaded or default /images/general/isaias.webp)
  let portraitData: { dataUrl: string; width: number; height: number } | null = null;
  if (draft.portraitPhoto) {
    portraitData = {
      dataUrl: draft.portraitPhoto.dataUrl,
      width: draft.portraitPhoto.width,
      height: draft.portraitPhoto.height,
    };
  } else if (draft.useDefaultPortrait) {
    try {
      portraitData = await urlToCompressedJpeg('/images/general/isaias.webp', {
        maxWidth: 460,
        maxHeight: 580,
        quality: 0.85,
      });
    } catch {
      portraitData = null;
    }
  }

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
  // PAGE 1 — COVER / INTRO (Matches sample PDF page 1 layout)
  // ==========================================================
  const periodClean = stripUnsupportedChars(content.periodLabel || 'AUGUST 2026').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${L.reportPrefix} ${periodClean}`, MARGIN_X, 68);

  // Subtle navy accent line directly beneath title
  doc.setDrawColor(30, 58, 95);
  doc.setLineWidth(1.5);
  doc.line(MARGIN_X, 76, PAGE_W - MARGIN_X, 76);

  let coverY = 88;

  // Top wide cover hero banner photo
  if (draft.bannerPhoto) {
    const bannerH = 166;
    const croppedBanner = await cropPhotoToAspect(
      draft.bannerPhoto,
      CONTENT_W / bannerH,
      1200
    );
    doc.addImage(croppedBanner, 'JPEG', MARGIN_X, coverY, CONTENT_W, bannerH, undefined, 'FAST');
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.rect(MARGIN_X, coverY, CONTENT_W, bannerH);
    coverY += bannerH + 14;
  } else {
    coverY += 8;
  }

  // Two-column intro layout: left vertical feature photo + right salutation, portrait, & wrapped intro
  const salutationText = stripUnsupportedChars(
    content.salutation ||
      (lang === 'en'
        ? 'Dear Chuck Lokey and TMI Board:'
        : 'Estimados Chuck Lokey y Junta Directiva de TMI:')
  );
  const introClean = stripUnsupportedChars(content.introText || '');

  if (draft.sideCoverPhoto) {
    const leftW = 322;
    const colGap = 16;
    const rightX = MARGIN_X + leftW + colGap;
    const rightW = CONTENT_W - leftW - colGap; // 170 pt
    const leftH = 296;

    const croppedLeft = await cropPhotoToAspect(draft.sideCoverPhoto, leftW / leftH, 920);
    doc.addImage(croppedLeft, 'JPEG', MARGIN_X, coverY, leftW, leftH, undefined, 'FAST');
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.rect(MARGIN_X, coverY, leftW, leftH);

    // Right column header: salutation
    let rY = coverY + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    const salLines = doc.splitTextToSize(salutationText, rightW) as string[];
    salLines.forEach((line) => {
      doc.text(line, rightX, rY);
      rY += 14;
    });
    rY += 4;

    // Portrait inside right column
    if (portraitData) {
      const pW = Math.min(118, rightW);
      const pH = 142;
      const croppedPortrait = await cropPhotoToAspect(portraitData, pW / pH, 520);
      doc.addImage(croppedPortrait, 'JPEG', rightX, rY, pW, pH, undefined, 'FAST');
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.rect(rightX, rY, pW, pH);
      rY += pH + 12;
    }

    // Wrap intro text in remaining right column height, then continue full-width below left photo
    const bottomLeftY = coverY + leftH;
    const introLineH = 14.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(31, 41, 55);

    const words = introClean.replace(/\n+/g, ' ').split(/\s+/).filter(Boolean);
    let wordIdx = 0;

    while (wordIdx < words.length && rY <= bottomLeftY) {
      let line = '';
      while (wordIdx < words.length) {
        const candidate = line ? `${line} ${words[wordIdx]}` : words[wordIdx];
        if (doc.getTextWidth(candidate) <= rightW) {
          line = candidate;
          wordIdx++;
        } else {
          break;
        }
      }
      if (!line) {
        line = words[wordIdx++];
      }
      doc.text(line, rightX, rY);
      rY += introLineH;
    }

    let belowY = Math.max(bottomLeftY + 18, rY + 4);
    const remainingText = words.slice(wordIdx).join(' ');
    if (remainingText) {
      const fullLines = doc.splitTextToSize(remainingText, CONTENT_W) as string[];
      fullLines.forEach((line) => {
        if (belowY > MAX_Y) {
          doc.addPage();
          belowY = MARGIN_TOP;
        }
        doc.text(line, MARGIN_X, belowY);
        belowY += introLineH;
      });
    }

    y = belowY + 16;
  } else {
    // Clean layout when no left cover photo was uploaded
    let rY = coverY + 6;
    const textColW = portraitData ? CONTENT_W - 144 : CONTENT_W;
    if (portraitData) {
      const pW = 122;
      const pH = 148;
      const croppedPortrait = await cropPhotoToAspect(portraitData, pW / pH, 520);
      doc.addImage(
        croppedPortrait,
        'JPEG',
        MARGIN_X + CONTENT_W - pW,
        rY,
        pW,
        pH,
        undefined,
        'FAST'
      );
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.rect(MARGIN_X + CONTENT_W - pW, rY, pW, pH);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    const salLines = doc.splitTextToSize(salutationText, textColW) as string[];
    salLines.forEach((line) => {
      doc.text(line, MARGIN_X, rY + 10);
      rY += 16;
    });
    rY += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.8);
    doc.setTextColor(31, 41, 55);
    const introParagraphs = introClean.split(/\n+/).filter(Boolean);
    introParagraphs.forEach((p, idx) => {
      const lines = doc.splitTextToSize(p, idx === 0 && portraitData ? textColW : CONTENT_W) as string[];
      lines.forEach((line) => {
        if (rY > MAX_Y) {
          doc.addPage();
          rY = MARGIN_TOP;
        }
        doc.text(line, MARGIN_X, rY + 10);
        rY += 15.5;
      });
      rY += 6;
    });

    y = Math.max(rY + 12, portraitData ? coverY + 178 : rY + 12);
  }

  // Sign-off block on Cover Page
  const signOffText = stripUnsupportedChars(content.signOff || L.defaultSignOff);
  const senderText = stripUnsupportedChars(
    content.senderName ||
      (lang === 'en' ? 'Missionary Isaías Martínez' : 'Misionero Isaías Martínez')
  );
  const recipientOrgText = stripUnsupportedChars(
    content.recipientOrg || 'Teaching Mission International (TMI)'
  );

  if (y + 52 <= MAX_Y) {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.7);
    doc.line(MARGIN_X, y, MARGIN_X + 160, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(signOffText, MARGIN_X, y);
    y += 15;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.8);
    doc.setTextColor(15, 23, 42);
    doc.text(senderText, MARGIN_X, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`${L.preparedFor}: ${recipientOrgText}`, MARGIN_X, y);
  }

  // ==========================================================
  // PAGE 2+ — LOG OF ACTIVITIES
  // ==========================================================
  const activeSections = draft.sections.filter((sec) => {
    const tSec = content.sections.find((cs) => cs.id === sec.id);
    const hasTitle = Boolean((tSec?.title || sec.title).trim());
    const hasActs = sec.activities.length > 0;
    return hasTitle || hasActs;
  });

  if (activeSections.length > 0) {
    doc.addPage();
    y = MARGIN_TOP + 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(15, 23, 42);
    doc.text(L.logTitle, MARGIN_X, y);
    doc.setDrawColor(30, 58, 95);
    doc.setLineWidth(1.2);
    doc.line(MARGIN_X, y + 6, MARGIN_X + 175, y + 6);
    y += 28;

    for (const sec of activeSections) {
      const tSec = content.sections.find((cs) => cs.id === sec.id);
      const secTitle = stripUnsupportedChars(tSec?.title ?? sec.title);

      if (secTitle) {
        ensureSpace(95);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11.8);
        doc.setTextColor(17, 24, 39);
        const titleLines = doc.splitTextToSize(secTitle, CONTENT_W - 20) as string[];
        titleLines.forEach((line) => {
          doc.text(line, PAGE_W / 2, y, { align: 'center' });
          y += 15;
        });
        y += 8;
      }

      for (const act of sec.activities) {
        const tAct = tSec?.activities.find((ca) => ca.id === act.id);
        const dateLabel = stripUnsupportedChars(tAct?.dateLabel ?? act.dateLabel);
        const location = stripUnsupportedChars(tAct?.location ?? act.location);
        const heading = stripUnsupportedChars(tAct?.heading ?? act.heading);
        const body = tAct?.body ?? act.body;
        const asBullet = act.asBullet;
        const captions =
          tAct?.photoCaptions && tAct.photoCaptions.length === act.photos.length
            ? tAct.photoCaptions
            : act.photos.map((p) => p.caption);

        // Optional photos first (matches sample PDF visual rhythm)
        if (act.photos.length > 0) {
          await drawPhotoBlock(doc, act.photos, captions, y, ensureSpace, getY, setY);
          y += 6;
        }

        // Optional bold sub-heading
        if (heading) {
          ensureSpace(24);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(30, 58, 95);
          const hLines = doc.splitTextToSize(heading, CONTENT_W) as string[];
          hLines.forEach((line) => {
            doc.text(line, MARGIN_X, y);
            y += 14;
          });
          y += 2;
        }

        // Date / Location prefix + narrative or bullet
        let prefix = '';
        if (dateLabel && location) {
          prefix = `${dateLabel} (${location}):`;
        } else if (dateLabel) {
          prefix = `${dateLabel}:`;
        } else if (location) {
          prefix = `${location}:`;
        }

        if (prefix || body.trim()) {
          drawPrefixedParagraph(
            doc,
            prefix,
            body,
            MARGIN_X,
            y,
            CONTENT_W,
            10.2,
            14.5,
            ensureSpace,
            getY,
            setY,
            asBullet
          );
          y += asBullet ? 6 : 12;
        }
      }

      y += 10;
    }
  }

  // ==========================================================
  // STRATEGIC PRIORITIES, PRAYER REQUESTS & UPCOMING ACTIVITIES
  // ==========================================================
  const activePriorities = content.priorities.filter(
    (p) => p.title.trim() || p.description.trim()
  );
  const activeUpcoming = content.upcomingActivities.filter(
    (u) => u.monthLabel.trim() || u.description.trim()
  );

  if (activePriorities.length > 0 || activeUpcoming.length > 0) {
    doc.addPage();
    y = MARGIN_TOP + 8;

    if (activePriorities.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.2);
      doc.setTextColor(15, 23, 42);
      doc.text(L.prioritiesTitle, MARGIN_X, y);
      doc.setDrawColor(30, 58, 95);
      doc.setLineWidth(1.2);
      doc.line(MARGIN_X, y + 6, MARGIN_X + 260, y + 6);
      y += 28;

      activePriorities.forEach((item, idx) => {
        const prefix = item.title.trim()
          ? `${idx + 1}. ${stripUnsupportedChars(item.title)}:`
          : `${idx + 1}.`;
        drawPrefixedParagraph(
          doc,
          prefix,
          item.description,
          MARGIN_X + 6,
          y,
          CONTENT_W - 6,
          10.4,
          14.8,
          ensureSpace,
          getY,
          setY,
          false
        );
        y += 8;
      });

      y += 16;
    }

    if (activeUpcoming.length > 0) {
      ensureSpace(64);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(L.upcomingTitle, MARGIN_X, y);
      y += 20;

      activeUpcoming.forEach((item) => {
        const prefix = item.monthLabel.trim()
          ? `${stripUnsupportedChars(item.monthLabel)}:`
          : '';
        drawPrefixedParagraph(
          doc,
          prefix,
          item.description,
          MARGIN_X,
          y,
          CONTENT_W,
          10.4,
          14.8,
          ensureSpace,
          getY,
          setY,
          false
        );
        y += 10;
      });
    }
  }

  // ==========================================================
  // FINANCIAL & EXPENSE REPORT (Summary Table + Receipts)
  // ==========================================================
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

  // ==========================================================
  // ADDITIONAL PHOTOS APPENDIX (Matches sample PDF pp. 22–35)
  // ==========================================================
  if (draft.appendixPhotos.length > 0) {
    const perPage = draft.appendixLayout === '2-per-page' ? 2 : 1;

    for (let i = 0; i < draft.appendixPhotos.length; i += perPage) {
      doc.addPage();
      let apY = MARGIN_TOP + 6;

      if (i === 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(L.appendixTitle, MARGIN_X, apY);
        doc.setDrawColor(30, 58, 95);
        doc.setLineWidth(1);
        doc.line(MARGIN_X, apY + 6, MARGIN_X + 145, apY + 6);
        apY += 24;
      }

      const slice = draft.appendixPhotos.slice(i, i + perPage);
      const availH = MAX_Y - apY - 8;
      const slotGap = 24;
      const slotH = perPage === 2 ? (availH - slotGap) / 2 : availH;

      slice.forEach((photo, idx) => {
        const capEntry = content.appendixCaptions.find((c) => c.id === photo.id);
        const capText = stripUnsupportedChars(capEntry?.caption ?? photo.caption);
        const capReserve = capText ? 26 : 0;
        const maxImgH = Math.max(120, slotH - capReserve);
        const dims = fitDimensions(photo.width, photo.height, CONTENT_W, maxImgH);

        const imgX = MARGIN_X + (CONTENT_W - dims.w) / 2;
        const imgY = apY + idx * (slotH + slotGap);

        doc.addImage(photo.dataUrl, 'JPEG', imgX, imgY, dims.w, dims.h, undefined, 'FAST');
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.5);
        doc.rect(imgX, imgY, dims.w, dims.h);

        if (capText) {
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(9.2);
          doc.setTextColor(71, 85, 105);
          const capLines = doc.splitTextToSize(capText, CONTENT_W - 20) as string[];
          let cy = imgY + dims.h + 13;
          capLines.slice(0, 2).forEach((line) => {
            doc.text(line, PAGE_W / 2, cy, { align: 'center' });
            cy += 12;
          });
        }
      });
    }
  }

  // ==========================================================
  // CLEAN FOOTER ON EVERY PAGE (ZERO ACADEMIA BÍBLICA BRANDING)
  // ==========================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.6);
    doc.line(MARGIN_X, PAGE_H - 36, PAGE_W - MARGIN_X, PAGE_H - 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${L.footerLeftPrefix} — ${senderText}  |  ${L.preparedFor} ${recipientOrgText}`,
      MARGIN_X,
      PAGE_H - 24
    );
    doc.text(L.pageOf(p, totalPages), PAGE_W - MARGIN_X, PAGE_H - 24, {
      align: 'right',
    });
  }

  const slug = sanitizeFileSlug(content.periodLabel || draft.periodLabel || 'Report');
  const fileName = `${L.filePrefix}_${slug}_${L.fileSuffix}.pdf`;
  doc.save(fileName);
  return fileName;
}
