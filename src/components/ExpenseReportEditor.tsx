import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Plus,
  Receipt,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { ExpenseCurrency, ExpenseItem } from '../types/tmiReport';
import {
  compressReceiptImage,
  createUid,
  estimateDataUrlBytes,
  formatFileSize,
} from '../utils/imageCompress';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CURRENCIES,
  formatExpenseMoney,
  parseExpenseAmount,
} from '../utils/expensePdfSection';

interface ExpenseReportEditorProps {
  expenses: ExpenseItem[];
  currency: ExpenseCurrency;
  expenseNotes: string;
  onChangeExpenses: (next: ExpenseItem[]) => void;
  onChangeCurrency: (currency: ExpenseCurrency) => void;
  onChangeNotes: (notes: string) => void;
  onError?: (msg: string) => void;
  sponsorLabel: string;
}

export const ExpenseReportEditor: React.FC<ExpenseReportEditorProps> = ({
  expenses,
  currency,
  expenseNotes,
  onChangeExpenses,
  onChangeCurrency,
  onChangeNotes,
  onError,
  sponsorLabel,
}) => {
  const [grayscaleMode, setGrayscaleMode] = useState(true);
  const [busyId, setBusyId] = useState<string | 'batch' | null>(null);
  const [previewItem, setPreviewItem] = useState<ExpenseItem | null>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => {
    const totalAmount = expenses.reduce(
      (sum, item) => sum + parseExpenseAmount(item.amount),
      0
    );
    const withReceipts = expenses.filter((item) => Boolean(item.receiptPhoto)).length;
    const totalBytes = expenses.reduce(
      (sum, item) =>
        sum + (item.receiptPhoto ? estimateDataUrlBytes(item.receiptPhoto.dataUrl) : 0),
      0
    );
    const byCategory = new Map<string, number>();
    expenses.forEach((item) => {
      const amt = parseExpenseAmount(item.amount);
      if (amt <= 0) return;
      const key = item.category || 'Otros';
      byCategory.set(key, (byCategory.get(key) || 0) + amt);
    });
    return {
      totalAmount,
      count: expenses.length,
      withReceipts,
      totalBytes,
      categories: Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [expenses]);

  const addEmptyExpense = () => {
    const newItem: ExpenseItem = {
      id: createUid('exp'),
      date: '',
      category: EXPENSE_CATEGORIES[0],
      description: '',
      amount: '',
      receiptPhoto: null,
    };
    onChangeExpenses([...expenses, newItem]);
  };

  const updateExpense = (id: string, patch: Partial<ExpenseItem>) => {
    onChangeExpenses(
      expenses.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const moveExpense = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= expenses.length) return;
    const next = [...expenses];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeExpenses(next);
  };

  const removeExpense = (id: string) => {
    onChangeExpenses(expenses.filter((item) => item.id !== id));
  };

  const handleUploadReceipt = async (expenseId: string, file: File | undefined) => {
    if (!file) return;
    setBusyId(expenseId);
    try {
      const optimized = await compressReceiptImage(file, {
        maxDimension: 920,
        targetMaxBytes: 85 * 1024,
        grayscale: grayscaleMode,
      });
      updateExpense(expenseId, { receiptPhoto: optimized });
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'No se pudo optimizar el recibo.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBatchUploadReceipts = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusyId('batch');
    try {
      const created: ExpenseItem[] = [];
      for (const file of Array.from(files)) {
        const optimized = await compressReceiptImage(file, {
          maxDimension: 920,
          targetMaxBytes: 85 * 1024,
          grayscale: grayscaleMode,
        });
        created.push({
          id: createUid('exp'),
          date: '',
          category: EXPENSE_CATEGORIES[0],
          description: '',
          amount: '',
          receiptPhoto: optimized,
        });
      }
      onChangeExpenses([...expenses, ...created]);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'No se pudieron procesar los recibos.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Financial Summary Card */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-start gap-2.5">
            <Receipt className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Reporte Financiero y Gastos ({sponsorLabel})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cada gasto aparece en la tabla resumen y luego como lista ordenada con su fotografía de recibo al lado. Las fotos se comprimen automáticamente para mantener el PDF muy liviano.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Moneda
            </label>
            <select
              value={currency}
              onChange={(e) => onChangeCurrency(e.target.value as ExpenseCurrency)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              {EXPENSE_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-950 text-white p-3">
            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
              Total gastos
            </div>
            <div className="text-sm sm:text-base font-bold mt-0.5 tabular-nums truncate">
              {formatExpenseMoney(summary.totalAmount, currency)}
            </div>
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Conceptos
            </div>
            <div className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
              {summary.count}
            </div>
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Recibos
            </div>
            <div className="text-base font-bold text-emerald-700 mt-0.5 tabular-nums">
              {summary.withReceipts}/{summary.count}
            </div>
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Peso total
            </div>
            <div className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
              {summary.totalBytes > 0 ? formatFileSize(summary.totalBytes) : '0 KB'}
            </div>
          </div>
        </div>

        {/* Optimization Toggle & Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={grayscaleMode}
              onChange={(e) => setGrayscaleMode(e.target.checked)}
              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            <span>
              <strong>Modo recibo ligero</strong> (blanco y negro legible, ~40–80 KB por recibo)
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={batchInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void handleBatchUploadReceipts(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => batchInputRef.current?.click()}
              disabled={busyId !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {busyId === 'batch' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>Subir varios recibos</span>
            </button>
            <button
              type="button"
              onClick={addEmptyExpense}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar gasto</span>
            </button>
          </div>
        </div>

        {/* Category breakdown bar */}
        {summary.categories.length > 0 && (
          <div className="pt-3 border-t border-stone-200 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
            {summary.categories.map(([cat, amt]) => (
              <span key={cat} className="text-slate-600">
                <strong className="text-slate-800">{cat}:</strong>{' '}
                <span className="tabular-nums">{formatExpenseMoney(amt, currency)}</span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Expense List — Details on left, Receipt Photo side-by-side on right */}
      {expenses.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-stone-300 rounded-2xl p-8 text-center space-y-3">
          <Receipt className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">
              Aún no hay gastos registrados en este reporte
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Agrega un gasto manualmente o sube varias fotos de recibos de una vez para generar automáticamente la sección financiera ordenada en tu PDF.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={addEmptyExpense}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar primer gasto</span>
            </button>
            <button
              type="button"
              onClick={() => batchInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Subir fotos de recibos</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {expenses.map((item, idx) => {
            const photoBytes = item.receiptPhoto
              ? estimateDataUrlBytes(item.receiptPhoto.dataUrl)
              : 0;
            const isUploading = busyId === item.id;

            return (
              <div
                key={item.id}
                className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                  {/* Left: Expense Details */}
                  <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Gasto #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveExpense(idx, -1)}
                          disabled={idx === 0}
                          title="Subir"
                          className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveExpense(idx, 1)}
                          disabled={idx === expenses.length - 1}
                          title="Bajar"
                          className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExpense(item.id)}
                          title="Eliminar gasto"
                          className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600">
                          Fecha
                        </span>
                        <input
                          type="text"
                          value={item.date}
                          onChange={(e) => updateExpense(item.id, { date: e.target.value })}
                          placeholder="Ej. 14/09/2026"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-slate-600">
                          Monto ({currency})
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.amount}
                          onChange={(e) =>
                            updateExpense(item.id, { amount: e.target.value })
                          }
                          placeholder="0.00"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Categoría
                      </span>
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateExpense(item.id, { category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Concepto / Descripción
                      </span>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) =>
                          updateExpense(item.id, { description: e.target.value })
                        }
                        placeholder="Ej. Combustible viaje a conferencia en Estelí"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </label>
                  </div>

                  {/* Right: Side-by-side Receipt Photo */}
                  <div className="md:col-span-5 flex flex-col">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-slate-600">
                        Fotografía del recibo
                      </span>
                      {item.receiptPhoto && (
                        <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                          {formatFileSize(photoBytes)}
                        </span>
                      )}
                    </div>

                    {item.receiptPhoto ? (
                      <div className="flex-1 min-h-44 rounded-xl border border-slate-200 bg-stone-50 overflow-hidden flex flex-col">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="relative flex-1 min-h-36 bg-stone-100 flex items-center justify-center p-2 cursor-pointer group"
                          title="Ampliar recibo"
                        >
                          <img
                            src={item.receiptPhoto.dataUrl}
                            alt={item.description || `Recibo gasto ${idx + 1}`}
                            className="max-h-44 w-auto object-contain rounded shadow-xs"
                          />
                          <div className="absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                            <ZoomIn className="w-4 h-4" />
                            <span>Ver recibo</span>
                          </div>
                        </button>
                        <div className="px-2.5 py-1.5 border-t border-slate-200 bg-white flex items-center justify-between gap-2 text-[11px]">
                          <label className="font-semibold text-amber-800 hover:text-amber-950 cursor-pointer inline-flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            <span>Cambiar</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                void handleUploadReceipt(item.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => updateExpense(item.id, { receiptPhoto: null })}
                            className="font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex-1 min-h-44 border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 text-center text-slate-500 hover:text-amber-800 bg-stone-50 transition-colors cursor-pointer">
                        {isUploading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                            <span className="text-xs font-semibold">Optimizando recibo...</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-5 h-5" />
                            <span className="text-xs font-semibold">Subir foto del recibo</span>
                            <span className="text-[10px] text-slate-400">
                              Compresión ligera automática
                            </span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            void handleUploadReceipt(item.id, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={addEmptyExpense}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-500 bg-white text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar otro gasto</span>
          </button>
        </div>
      )}

      {/* Optional Financial Notes */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">
            Observaciones financieras (opcional)
          </span>
          <textarea
            rows={2}
            value={expenseNotes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Ej. Tipo de cambio aplicado, referencia de transferencia o aclaración de algún gasto..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </label>
      </div>

      {/* Receipt Lightbox Modal */}
      {previewItem && previewItem.receiptPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-slate-950 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {previewItem.description || 'Recibo de gasto'}
                </p>
                <p className="text-[11px] text-slate-300 tabular-nums">
                  {previewItem.date ? `${previewItem.date} · ` : ''}
                  {formatExpenseMoney(parseExpenseAmount(previewItem.amount), currency)} ·{' '}
                  {formatFileSize(estimateDataUrlBytes(previewItem.receiptPhoto.dataUrl))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-stone-100 overflow-auto flex items-center justify-center flex-1">
              <img
                src={previewItem.receiptPhoto.dataUrl}
                alt="Vista previa de recibo"
                className="max-h-[72vh] w-auto object-contain rounded shadow"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
