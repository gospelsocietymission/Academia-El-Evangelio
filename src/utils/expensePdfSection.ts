import { jsPDF } from 'jspdf';
import {
  ExpenseCurrency,
  ExpenseItem,
  TranslatableExpense,
} from '../types/tmiReport';

export const EXPENSE_CURRENCIES: Array<{
  code: ExpenseCurrency;
  symbol: string;
  label: string;
}> = [
  { code: 'USD', symbol: '$', label: 'USD — Dólar ($)' },
  { code: 'NIO', symbol: 'C$', label: 'NIO — Córdoba (C$)' },
  { code: 'HNL', symbol: 'L', label: 'HNL — Lempira (L)' },
  { code: 'GTQ', symbol: 'Q', label: 'GTQ — Quetzal (Q)' },
  { code: 'MXN', symbol: '$', label: 'MXN — Peso mexicano ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR — Euro (€)' },
];

export const EXPENSE_CATEGORIES = [
  'Transporte / Combustible',
  'Hospedaje',
  'Alimentación',
  'Biblias y Literatura',
  'Materiales y Logística',
  'Comunicaciones / Internet',
  'Imprevistos / Varios',
  'Otros',
];

export function parseExpenseAmount(raw: string | number | undefined): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  if (!raw) return 0;
  // Normalize comma decimal or thousands separator gracefully
  const cleaned = raw.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    // e.g. "1.234,56" -> "1234.56"
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    // e.g. "1,234.56" -> "1234.56"
    normalized = cleaned.replace(/,/g, '');
  }
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function formatExpenseMoney(
  amount: number,
  currency: ExpenseCurrency
): string {
  const entry =
    EXPENSE_CURRENCIES.find((c) => c.code === currency) || EXPENSE_CURRENCIES[0];
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${entry.code} ${entry.symbol}${formatted}`;
}

export function hasAnyExpenseData(
  expenses: ExpenseItem[] | undefined,
  expenseNotes?: string
): boolean {
  if (expenseNotes && expenseNotes.trim()) return true;
  if (!expenses || expenses.length === 0) return false;
  return expenses.some(
    (e) =>
      e.description.trim() ||
      e.date.trim() ||
      parseExpenseAmount(e.amount) > 0 ||
      Boolean(e.receiptPhoto)
  );
}

function cleanPdfText(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\u20AC/g, 'EUR ') // Helvetica in jsPDF lacks Euro glyph in some encodings
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function formatPdfMoney(amount: number, currency: ExpenseCurrency): string {
  const raw = formatExpenseMoney(amount, currency);
  return currency === 'EUR' ? `EUR ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : raw;
}

function fitDimensions(
  natW: number,
  natH: number,
  maxW: number,
  maxH: number
): { w: number; h: number } {
  const safeW = natW > 0 ? natW : 3;
  const safeH = natH > 0 ? natH : 4;
  const ratio = Math.min(maxW / safeW, maxH / safeH);
  return { w: safeW * ratio, h: safeH * ratio };
}

const PDF_LABELS = {
  es: {
    sectionTitle: 'REPORTE FINANCIERO Y GASTOS',
    periodLabel: 'Período',
    totalLabel: 'TOTAL GASTOS',
    itemsLabel: 'Conceptos registrados',
    receiptsLabel: 'Recibos adjuntos',
    receiptsOf: (withRec: number, total: number) => `${withRec} de ${total}`,
    colNum: '#',
    colDate: 'Fecha',
    colCategory: 'Categoría',
    colDesc: 'Concepto / Descripción',
    colReceipt: 'Recibo',
    colAmount: 'Monto',
    yes: 'Sí',
    no: 'No',
    tableTotal: 'TOTAL GENERAL',
    notesTitle: 'Observaciones financieras:',
    detailTitle: 'COMPROBANTES Y RECIBOS DE GASTOS',
    dateKey: 'Fecha:',
    categoryKey: 'Categoría:',
    amountKey: 'Monto:',
    receiptAttached: 'Comprobante adjunto',
    receiptMissing: 'Sin fotografía de recibo',
    subtotalByCategory: 'Resumen por categoría',
  },
  en: {
    sectionTitle: 'FINANCIAL & EXPENSE REPORT',
    periodLabel: 'Period',
    totalLabel: 'TOTAL EXPENSES',
    itemsLabel: 'Recorded items',
    receiptsLabel: 'Receipts attached',
    receiptsOf: (withRec: number, total: number) => `${withRec} of ${total}`,
    colNum: '#',
    colDate: 'Date',
    colCategory: 'Category',
    colDesc: 'Description',
    colReceipt: 'Receipt',
    colAmount: 'Amount',
    yes: 'Yes',
    no: 'No',
    tableTotal: 'GRAND TOTAL',
    notesTitle: 'Financial notes:',
    detailTitle: 'EXPENSE RECEIPTS & SUPPORTING IMAGES',
    dateKey: 'Date:',
    categoryKey: 'Category:',
    amountKey: 'Amount:',
    receiptAttached: 'Receipt attached',
    receiptMissing: 'No receipt photo attached',
    subtotalByCategory: 'Summary by category',
  },
};

export interface ExpensePdfOptions {
  doc: jsPDF;
  lang: 'es' | 'en';
  periodLabel: string;
  expenses: ExpenseItem[];
  currency: ExpenseCurrency;
  expenseNotes?: string;
  translatedExpenses?: TranslatableExpense[];
  translatedNotes?: string;
  marginX: number;
  marginTop: number;
  marginBottom: number;
  pageW: number;
  pageH: number;
}

/**
 * Renders a structured, audit-friendly financial report inside jsPDF:
 * 1) Summary KPI bar + clean accounting table + optional category breakdown & notes
 * 2) Ordered side-by-side detail cards: expense info on the left, full uncropped receipt photo on the right
 */
export function drawExpenseReportSection(opts: ExpensePdfOptions): void {
  const {
    doc,
    lang,
    periodLabel,
    expenses,
    currency,
    expenseNotes,
    translatedExpenses,
    translatedNotes,
    marginX,
    marginTop,
    marginBottom,
    pageW,
    pageH,
  } = opts;

  const activeExpenses = expenses.filter(
    (e) =>
      e.description.trim() ||
      e.date.trim() ||
      parseExpenseAmount(e.amount) > 0 ||
      Boolean(e.receiptPhoto)
  );
  const notesText = cleanPdfText(
    lang === 'en' && translatedNotes !== undefined
      ? translatedNotes
      : expenseNotes || ''
  );

  if (activeExpenses.length === 0 && !notesText) return;

  const L = PDF_LABELS[lang];
  const contentW = pageW - marginX * 2;
  const maxY = pageH - marginBottom;
  const tMap = new Map(
    (lang === 'en' && translatedExpenses ? translatedExpenses : []).map((t) => [
      t.id,
      t,
    ])
  );

  const enriched = activeExpenses.map((e, idx) => {
    const t = tMap.get(e.id);
    return {
      index: idx + 1,
      id: e.id,
      date: cleanPdfText(t?.date ?? e.date) || '-',
      category: cleanPdfText(t?.category ?? e.category) || '-',
      description: cleanPdfText(t?.description ?? e.description) || '-',
      amount: parseExpenseAmount(e.amount),
      receiptPhoto: e.receiptPhoto,
    };
  });

  const totalAmount = enriched.reduce((sum, item) => sum + item.amount, 0);
  const withReceiptCount = enriched.filter((item) => Boolean(item.receiptPhoto)).length;

  // ==========================================================
  // PAGE A — FINANCIAL SUMMARY & ACCOUNTING TABLE
  // ==========================================================
  doc.addPage();
  let y = marginTop + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(L.sectionTitle, marginX, y);
  doc.setDrawColor(30, 58, 95);
  doc.setLineWidth(1.3);
  doc.line(marginX, y + 6, marginX + 215, y + 6);
  y += 22;

  // Compact KPI summary strip
  const boxH = 44;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.6);
  doc.roundedRect(marginX, y, contentW, boxH, 3, 3, 'FD');

  const thirdW = contentW / 3;
  // Total
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(L.totalLabel, marginX + 12, y + 15);
  doc.setFontSize(12.2);
  doc.setTextColor(15, 23, 42);
  doc.text(formatPdfMoney(totalAmount, currency), marginX + 12, y + 32);

  // Divider 1
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX + thirdW, y + 8, marginX + thirdW, y + boxH - 8);

  // Items count
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(L.itemsLabel.toUpperCase(), marginX + thirdW + 12, y + 15);
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(String(enriched.length), marginX + thirdW + 12, y + 32);

  // Divider 2
  doc.line(marginX + thirdW * 2, y + 8, marginX + thirdW * 2, y + boxH - 8);

  // Receipts attached
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(L.receiptsLabel.toUpperCase(), marginX + thirdW * 2 + 12, y + 15);
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    L.receiptsOf(withReceiptCount, enriched.length),
    marginX + thirdW * 2 + 12,
    y + 32
  );

  if (periodLabel.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `${L.periodLabel}: ${cleanPdfText(periodLabel)}`,
      marginX + contentW,
      y - 12,
      { align: 'right' }
    );
  }

  y += boxH + 16;

  // Accounting Table
  if (enriched.length > 0) {
    const colWidths = {
      num: 22,
      date: 64,
      cat: 102,
      desc: contentW - (22 + 64 + 102 + 42 + 86),
      rec: 42,
      amt: 86,
    };

    const drawTableHeader = (curY: number): number => {
      doc.setFillColor(15, 23, 42);
      doc.rect(marginX, curY, contentW, 20, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(255, 255, 255);

      let cx = marginX;
      doc.text(L.colNum, cx + 6, curY + 13);
      cx += colWidths.num;
      doc.text(L.colDate, cx + 4, curY + 13);
      cx += colWidths.date;
      doc.text(L.colCategory, cx + 4, curY + 13);
      cx += colWidths.cat;
      doc.text(L.colDesc, cx + 4, curY + 13);
      cx += colWidths.desc;
      doc.text(L.colReceipt, cx + colWidths.rec / 2, curY + 13, {
        align: 'center',
      });
      cx += colWidths.rec;
      doc.text(L.colAmount, marginX + contentW - 6, curY + 13, {
        align: 'right',
      });
      return curY + 20;
    };

    y = drawTableHeader(y);

    enriched.forEach((item, idx) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      const descLines = doc.splitTextToSize(
        item.description,
        colWidths.desc - 8
      ) as string[];
      const catLines = doc.splitTextToSize(
        item.category,
        colWidths.cat - 8
      ) as string[];
      const maxLines = Math.max(1, descLines.length, catLines.length);
      const rowH = Math.max(19, maxLines * 10.5 + 8);

      if (y + rowH > maxY - 26) {
        doc.addPage();
        y = marginTop;
        y = drawTableHeader(y);
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(marginX, y + rowH, marginX + contentW, y + rowH);

      doc.setTextColor(51, 65, 85);
      let cx = marginX;
      doc.text(String(item.index), cx + 6, y + 12.5);
      cx += colWidths.num;
      doc.text(item.date.slice(0, 14), cx + 4, y + 12.5);
      cx += colWidths.date;
      catLines.forEach((ln, li) => {
        doc.text(ln, cx + 4, y + 12.5 + li * 10.5);
      });
      cx += colWidths.cat;
      doc.setTextColor(15, 23, 42);
      descLines.forEach((ln, li) => {
        doc.text(ln, cx + 4, y + 12.5 + li * 10.5);
      });
      cx += colWidths.desc;
      doc.setTextColor(
        item.receiptPhoto ? 22 : 148,
        item.receiptPhoto ? 101 : 163,
        item.receiptPhoto ? 52 : 184
      );
      doc.setFont('helvetica', item.receiptPhoto ? 'bold' : 'normal');
      doc.text(
        item.receiptPhoto ? L.yes : L.no,
        cx + colWidths.rec / 2,
        y + 12.5,
        { align: 'center' }
      );
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(
        formatPdfMoney(item.amount, currency),
        marginX + contentW - 6,
        y + 12.5,
        { align: 'right' }
      );

      y += rowH;
    });

    // Grand total row
    if (y + 24 > maxY) {
      doc.addPage();
      y = marginTop;
    }
    doc.setFillColor(241, 245, 249);
    doc.rect(marginX, y, contentW, 23, 'F');
    doc.setDrawColor(30, 58, 95);
    doc.setLineWidth(0.9);
    doc.line(marginX, y, marginX + contentW, y);
    doc.line(marginX, y + 23, marginX + contentW, y + 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(L.tableTotal, marginX + contentW - colWidths.amt - 10, y + 15, {
      align: 'right',
    });
    doc.text(
      formatPdfMoney(totalAmount, currency),
      marginX + contentW - 6,
      y + 15,
      { align: 'right' }
    );
    y += 34;

    // Compact Category Breakdown if > 1 category
    const catTotals = new Map<string, number>();
    enriched.forEach((item) => {
      catTotals.set(
        item.category,
        (catTotals.get(item.category) || 0) + item.amount
      );
    });
    if (catTotals.size > 1) {
      const catEntries = Array.from(catTotals.entries()).sort(
        (a, b) => b[1] - a[1]
      );
      const neededH = 18 + catEntries.length * 13 + 8;
      if (y + neededH > maxY) {
        doc.addPage();
        y = marginTop;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 58, 95);
      doc.text(L.subtotalByCategory.toUpperCase(), marginX, y);
      y += 6;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.line(marginX, y, marginX + 260, y);
      y += 12;

      doc.setFontSize(8.2);
      catEntries.forEach(([cat, sum]) => {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        doc.text(cat, marginX + 4, y);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text(formatPdfMoney(sum, currency), marginX + 260, y, {
          align: 'right',
        });
        y += 13;
      });
      y += 8;
    }
  }

  // Optional financial notes
  if (notesText) {
    const nLines = doc.splitTextToSize(notesText, contentW - 16) as string[];
    const boxNoteH = nLines.length * 12 + 24;
    if (y + boxNoteH > maxY) {
      doc.addPage();
      y = marginTop;
    }
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.roundedRect(marginX, y, contentW, boxNoteH, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 95);
    doc.text(L.notesTitle, marginX + 8, y + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    nLines.forEach((ln, idx) => {
      doc.text(ln, marginX + 8, y + 25 + idx * 12);
    });
    y += boxNoteH + 14;
  }

  // ==========================================================
  // PAGE B+ — ORDERED EXPENSE LIST WITH RECEIPT PHOTO SIDE-BY-SIDE
  // (3 structured side-by-side cards per US Letter page)
  // ==========================================================
  if (enriched.length === 0) return;

  const cardGap = 14;
  const headerReserve = 26;
  const availH = maxY - marginTop - headerReserve;
  // Target 3 balanced cards per page (~200pt tall each on US Letter)
  const cardH = Math.min(212, Math.floor((availH - cardGap * 2) / 3));

  const drawCardsPageHeader = (): number => {
    doc.addPage();
    let py = marginTop + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(15, 23, 42);
    doc.text(L.detailTitle, marginX, py);
    doc.setDrawColor(30, 58, 95);
    doc.setLineWidth(1);
    doc.line(marginX, py + 5, marginX + 215, py + 5);
    return py + 20;
  };

  let curY = drawCardsPageHeader();
  let cardsOnPage = 0;

  enriched.forEach((item) => {
    if (cardsOnPage >= 3 || curY + cardH > maxY) {
      curY = drawCardsPageHeader();
      cardsOnPage = 0;
    }

    // Card frame
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.6);
    doc.roundedRect(marginX, curY, contentW, cardH, 4, 4, 'FD');

    // Subtle left accent bar
    doc.setFillColor(30, 58, 95);
    doc.rect(marginX, curY, 4, cardH, 'F');

    const pad = 12;
    const rightColW = 196;
    const leftColX = marginX + pad + 2;
    const leftColW = contentW - rightColW - pad * 3 - 4;
    const dividerX = marginX + contentW - rightColW - pad * 1.5;

    // Vertical divider between expense details and receipt photo
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(dividerX, curY + 10, dividerX, curY + cardH - 10);

    // LEFT COLUMN — Ordered expense details
    let ly = curY + 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(`#${item.index}`, leftColX, ly);

    // Amount pill / prominent display aligned right of left column
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(formatPdfMoney(item.amount, currency), dividerX - 10, ly + 2, {
      align: 'right',
    });

    ly += 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.2);
    doc.setTextColor(15, 23, 42);
    const descLines = doc.splitTextToSize(item.description, leftColW) as string[];
    descLines.slice(0, 4).forEach((ln) => {
      doc.text(ln, leftColX, ly);
      ly += 13;
    });

    ly += 6;
    doc.setFontSize(8.4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(L.dateKey, leftColX, ly);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    doc.text(item.date, leftColX + 46, ly);

    ly += 13;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(L.categoryKey, leftColX, ly);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    const catWrap = doc.splitTextToSize(
      item.category,
      leftColW - 50
    ) as string[];
    catWrap.slice(0, 2).forEach((ln, idx) => {
      doc.text(ln, leftColX + 46, ly + idx * 11);
    });

    // Bottom status note inside left column
    doc.setFont('helvetica', item.receiptPhoto ? 'bold' : 'italic');
    doc.setFontSize(7.6);
    if (item.receiptPhoto) {
      doc.setTextColor(22, 101, 52);
      doc.text(L.receiptAttached, leftColX, curY + cardH - 14);
    } else {
      doc.setTextColor(148, 163, 184);
      doc.text(L.receiptMissing, leftColX, curY + cardH - 14);
    }

    // RIGHT COLUMN — Full uncropped receipt image fitted proportionally
    const photoBoxX = dividerX + pad * 0.75;
    const photoBoxY = curY + 10;
    const photoBoxW = rightColW;
    const photoBoxH = cardH - 20;

    if (item.receiptPhoto) {
      const dims = fitDimensions(
        item.receiptPhoto.width,
        item.receiptPhoto.height,
        photoBoxW,
        photoBoxH
      );
      const px = photoBoxX + (photoBoxW - dims.w) / 2;
      const py = photoBoxY + (photoBoxH - dims.h) / 2;
      doc.addImage(
        item.receiptPhoto.dataUrl,
        'JPEG',
        px,
        py,
        dims.w,
        dims.h,
        undefined,
        'FAST'
      );
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.rect(px, py, dims.w, dims.h);
    } else {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.5);
      doc.roundedRect(photoBoxX, photoBoxY, photoBoxW, photoBoxH, 2, 2, 'FD');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        L.receiptMissing,
        photoBoxX + photoBoxW / 2,
        photoBoxY + photoBoxH / 2 + 2,
        { align: 'center' }
      );
    }

    curY += cardH + cardGap;
    cardsOnPage += 1;
  });
}
