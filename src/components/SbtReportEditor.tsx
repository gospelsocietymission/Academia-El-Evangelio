import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Upload,
  FileDown,
  Languages,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  ListChecks,
  Calendar,
  BookOpen,
  FileText,
  Sparkles,
  RotateCcw,
  Eye,
  X,
  FileSignature,
  Receipt,
} from 'lucide-react';
import {
  SbtActivityItem,
  SbtReportDraft,
  SbtTranslatablePayload,
  TmiPhotoItem,
} from '../types/tmiReport';
import { compressImageFile, createUid } from '../utils/imageCompress';
import { generateSbtReportPdf } from '../utils/sbtPdfGenerator';
import { formatExpenseMoney, parseExpenseAmount } from '../utils/expensePdfSection';
import { ExpenseReportEditor } from './ExpenseReportEditor';
import { auth } from '../lib/firebase';

interface SbtReportEditorProps {
  onShowToast?: (msg: string) => void;
}

type SbtTab = 'portada' | 'actividades' | 'proximos' | 'oracion' | 'gastos' | 'anexo';

const SBT_DRAFT_KEY = 'sponsor_report_draft_sbt_v1';
const SBT_TRANSLATION_KEY = 'sponsor_report_translation_sbt_v1';

function createEmptySbtDraft(): SbtReportDraft {
  return {
    reportTitle: 'REPORTE DE ACTIVIDADES SBT +',
    periodSubtitle: '',
    periodLabel: '',
    preparedBy: 'Isaías Martínez',
    preparedRole: 'Pastor Misionero',
    coverPhoto: null,
    coverCaption: '',
    introText:
      'Durante este mes, se realizaron esfuerzos de capacitación y difusión de la Palabra de Dios y de los recursos de la Sociedad Bíblica Trinitaria (SBT).',
    activities: [
      {
        id: createUid('sact'),
        dateLabel: '',
        title: '',
        body: '',
        bullets: [{ id: createUid('bul'), label: '', text: '' }],
        photos: [],
      },
    ],
    specialContextTitle: '',
    specialContextBody: '',
    upcomingSectionTitle: 'Próximos Eventos y Proyecciones',
    upcomingEvents: [
      {
        id: createUid('supc'),
        dateLabel: '',
        location: '',
        activity: '',
        speaker: '',
        donation: '',
        reach: '',
        materials: '',
      },
    ],
    prayerSectionTitle: 'Peticiones de Oración y Necesidades del Ministerio',
    prayerItems: [{ id: createUid('spr'), title: '', description: '' }],
    closingStatement:
      'Seguimos firmes en el compromiso de proclamar la sana doctrina, la suficiencia de las Escrituras y la fidelidad al Texto Recibido, aprovechando cada puerta abierta para edificar a la iglesia en la región.',
    signOff: 'Atentamente,',
    expenses: [],
    expenseCurrency: 'USD',
    expenseNotes: '',
    letterPhotos: [],
    galleryPhotos: [],
    galleryLayout: '2-per-page',
    updatedAt: new Date().toISOString(),
  };
}

function createSampleSbtDraft(): SbtReportDraft {
  return {
    reportTitle: 'REPORTE DE ACTIVIDADES SBT +',
    periodSubtitle: 'septiembre de 2026',
    periodLabel: 'Septiembre 2026',
    preparedBy: 'Isaías Martínez',
    preparedRole: 'Pastor Misionero',
    coverPhoto: null,
    coverCaption: 'Laguna de Apoyo, Masaya, Nicaragua',
    introText:
      'Durante el mes de septiembre de 2026, se realizaron esfuerzos de capacitación digital y la difusión masiva de la Palabra de Dios y de los recursos de la Sociedad Bíblica Trinitaria (SBT).\n\nDestacó la realización de un taller virtual de inducción web y la participación en la celebración del Día de la Biblia en Nicaragua con un alcance de más de 500 personas.\n\nAsimismo, se logró caminar con sabiduría estratégica las complejas restricciones locales para la distribución de literatura bíblica en el país, reafirmando la importancia del respaldo institucional y legal con el que cuenta SBT.',
    activities: [
      {
        id: createUid('sact'),
        dateLabel: '14 de Septiembre',
        title: 'Capacitación y Navegación Web (Modalidad Online)',
        body: '',
        bullets: [
          {
            id: createUid('bul'),
            label: 'Inducción Digital',
            text: 'Se realizó una capacitación virtual enfocada en explorar el sitio web oficial de SBT y sus recursos disponibles para descarga.',
          },
          {
            id: createUid('bul'),
            label: 'Uso de la Biblia Online RV-SBT',
            text: 'Se enseñó paso a paso la instalación y uso de la Biblia digital en teléfonos celulares.',
          },
          {
            id: createUid('bul'),
            label: 'Impacto y Testimonio',
            text: 'Los asistentes dieron gloria a Dios al recibir este recurso sagrado de forma gratuita.',
          },
        ],
        photos: [],
      },
      {
        id: createUid('sact'),
        dateLabel: '20 de Septiembre',
        title: 'Celebración del Día de la Biblia (Masaya, Nicaragua)',
        body: '',
        bullets: [
          {
            id: createUid('bul'),
            label: 'Alcance',
            text: 'Evento masivo al aire libre con la participación de más de 500 personas reunidas.',
          },
          {
            id: createUid('bul'),
            label: 'Apoyo',
            text: 'SBT respaldó la actividad mediante la entrega de Biblias y artículos sobre "¿Cómo nos llegaron las Sagradas Escrituras?".',
          },
        ],
        photos: [],
      },
    ],
    specialContextTitle: 'Contexto especial de Nicaragua',
    specialContextBody:
      'Debido a restricciones locales para el transporte y entrega de literatura bíblica en eventos públicos, los hermanos locales distribuyeron las Biblias por separado y con anticipación al evento (respaldado mediante carta explicativa de agradecimiento adjunta).',
    upcomingSectionTitle: 'Próximos Eventos y Proyecciones (Octubre 2026)',
    upcomingEvents: [
      {
        id: createUid('supc'),
        dateLabel: '02 de Octubre',
        location: 'Estelí, Nicaragua',
        activity:
          'Conferencia de exposición bíblica orientada a iglesias de los departamentos de Estelí y Madriz.',
        speaker: 'Pr. Misionero Isaías Martínez.',
        donation:
          'SBT entregará 100 Biblias y 100 artículos de "¿Cómo nos llegaron las Sagradas Escrituras?".',
        reach: '',
        materials: '',
      },
      {
        id: createUid('supc'),
        dateLabel: '17 de Octubre',
        location: 'Chinandega, Nicaragua',
        activity:
          'Conferencia sobre Sola Scriptura, orientación sobre el uso del sitio web de SBT e inducción para la app móvil.',
        speaker: '',
        donation: '',
        reach: 'Convocatoria de más de 60 pastores.',
        materials: 'Entrega de artículos de "¿Cómo nos llegaron las Sagradas Escrituras?".',
      },
    ],
    prayerSectionTitle: 'Peticiones de Oración y Necesidades del Ministerio',
    prayerItems: [
      {
        id: createUid('spr'),
        title: 'Vehículo de Transporte Misionero (4x4)',
        description:
          'Continuamos en oración por la provisión de un vehículo 4x4 propio para recorrer zonas montañosas de difícil acceso en la región.',
      },
      {
        id: createUid('spr'),
        title: 'Cobertura en las Próximas Conferencias',
        description:
          'Acompáñennos en oración por gracia, dirección y respaldo de Dios en las jornadas de formación pastoral programadas.',
      },
    ],
    closingStatement:
      'Seguimos firmes en el compromiso de proclamar la sana doctrina, la suficiencia de las Escrituras y la fidelidad al Texto Recibido, aprovechando cada puerta abierta y permiso institucional para edificar a la iglesia en la región.',
    signOff: 'Atentamente,',
    expenses: [],
    expenseCurrency: 'USD',
    expenseNotes: '',
    letterPhotos: [],
    galleryPhotos: [],
    galleryLayout: '2-per-page',
    updatedAt: new Date().toISOString(),
  };
}

function extractSbtPayload(draft: SbtReportDraft): SbtTranslatablePayload {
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

export const SbtReportEditor: React.FC<SbtReportEditorProps> = ({ onShowToast }) => {
  const [draft, setDraft] = useState<SbtReportDraft>(() => {
    try {
      const saved = localStorage.getItem(SBT_DRAFT_KEY);
      if (saved) {
        return { ...createEmptySbtDraft(), ...(JSON.parse(saved) as Partial<SbtReportDraft>) };
      }
    } catch {
      // ignore
    }
    return createEmptySbtDraft();
  });

  const [translated, setTranslated] = useState<SbtTranslatablePayload | null>(() => {
    try {
      const saved = localStorage.getItem(SBT_TRANSLATION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { payload?: SbtTranslatablePayload };
        return parsed.payload ?? null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [translatedFingerprint, setTranslatedFingerprint] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(SBT_TRANSLATION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { fingerprint?: string };
        return parsed.fingerprint || '';
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [activeTab, setActiveTab] = useState<SbtTab>('portada');
  const [isCompressing, setIsCompressing] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<'es' | 'en' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const letterInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const currentPayload = useMemo(() => extractSbtPayload(draft), [draft]);
  const currentFingerprint = useMemo(() => JSON.stringify(currentPayload), [currentPayload]);
  const isTranslationFresh =
    Boolean(translated) && translatedFingerprint === currentFingerprint;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          SBT_DRAFT_KEY,
          JSON.stringify({ ...draft, updatedAt: new Date().toISOString() })
        );
        setSaveWarning(null);
      } catch {
        try {
          const textOnly: SbtReportDraft = {
            ...draft,
            coverPhoto: null,
            activities: draft.activities.map((a) => ({ ...a, photos: [] })),
            expenses: (draft.expenses || []).map((e) => ({ ...e, receiptPhoto: null })),
            letterPhotos: [],
            galleryPhotos: [],
            updatedAt: new Date().toISOString(),
          };
          localStorage.setItem(SBT_DRAFT_KEY, JSON.stringify(textOnly));
          setSaveWarning(
            'Tus textos están guardados, pero las fotografías superaron la memoria local del navegador. Descarga el PDF antes de cerrar.'
          );
        } catch {
          setSaveWarning('No se pudo guardar el borrador automáticamente.');
        }
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [draft]);

  useEffect(() => {
    if (!translated) return;
    try {
      localStorage.setItem(
        SBT_TRANSLATION_KEY,
        JSON.stringify({ fingerprint: translatedFingerprint, payload: translated })
      );
    } catch {
      // ignore
    }
  }, [translated, translatedFingerprint]);

  const stats = useMemo(() => {
    const actPhotos = draft.activities.reduce((sum, a) => sum + a.photos.length, 0);
    const expensesList = draft.expenses || [];
    const expenseReceipts = expensesList.filter((e) => Boolean(e.receiptPhoto)).length;
    const expenseTotal = expensesList.reduce(
      (sum, e) => sum + parseExpenseAmount(e.amount),
      0
    );
    return {
      activities: draft.activities.length,
      upcoming: draft.upcomingEvents.filter(
        (u) => u.dateLabel.trim() || u.location.trim() || u.activity.trim()
      ).length,
      prayers: draft.prayerItems.filter((p) => p.title.trim() || p.description.trim()).length,
      photos:
        (draft.coverPhoto ? 1 : 0) +
        actPhotos +
        expenseReceipts +
        draft.letterPhotos.length +
        draft.galleryPhotos.length,
      letters: draft.letterPhotos.length,
      gallery: draft.galleryPhotos.length,
      expenses: expensesList.length,
      expenseTotal,
    };
  }, [draft]);

  const handleUploadCover = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1200,
        maxHeight: 900,
        quality: 0.82,
      });
      setDraft((prev) => ({ ...prev, coverPhoto: compressed }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUploadBatch = async (
    files: FileList | null,
    target: 'letterPhotos' | 'galleryPhotos',
    maxDim: number
  ) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const list: TmiPhotoItem[] = [];
      for (const file of Array.from(files)) {
        list.push(
          await compressImageFile(file, {
            maxWidth: maxDim,
            maxHeight: maxDim,
            quality: 0.8,
          })
        );
      }
      setDraft((prev) => ({ ...prev, [target]: [...prev[target], ...list] }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron procesar las fotos.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUploadActivityPhotos = async (activityId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const list: TmiPhotoItem[] = [];
      for (const file of Array.from(files)) {
        list.push(
          await compressImageFile(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.78 })
        );
      }
      setDraft((prev) => ({
        ...prev,
        activities: prev.activities.map((a) =>
          a.id === activityId ? { ...a, photos: [...a.photos, ...list] } : a
        ),
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron procesar las fotos.');
    } finally {
      setIsCompressing(false);
    }
  };

  const translateToEnglish = async (): Promise<SbtTranslatablePayload | null> => {
    setErrorMsg(null);
    setIsTranslating(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Tu sesión no está activa. Inicia sesión nuevamente.');
      }
      const idToken = await currentUser.getIdToken();
      const payload = extractSbtPayload(draft);
      const fingerprint = JSON.stringify(payload);

      const response = await fetch('/api/translate-sbt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ payload }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        translated?: SbtTranslatablePayload;
        error?: string;
      };

      if (!response.ok || !data.translated) {
        throw new Error(data.error || 'No se pudo traducir el reporte SBT.');
      }

      setTranslated(data.translated);
      setTranslatedFingerprint(fingerprint);
      onShowToast?.('Reporte SBT traducido al inglés. Puedes revisarlo antes de descargar.');
      return data.translated;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al traducir el reporte SBT.');
      return null;
    } finally {
      setIsTranslating(false);
    }
  };

  const handleDownload = async (lang: 'es' | 'en') => {
    setErrorMsg(null);
    if (!draft.periodLabel.trim()) {
      setErrorMsg('Escribe el período del reporte (ej. Septiembre 2026) en "Portada".');
      setActiveTab('portada');
      return;
    }

    if (lang === 'en') {
      let enPayload = translated;
      if (!isTranslationFresh || !enPayload) {
        enPayload = await translateToEnglish();
        if (!enPayload) return;
      }
      setIsGeneratingPdf('en');
      try {
        const fileName = await generateSbtReportPdf(draft, 'en', enPayload);
        onShowToast?.(`PDF SBT/TBS descargado en inglés: ${fileName}`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'No se pudo generar el PDF.');
      } finally {
        setIsGeneratingPdf(null);
      }
      return;
    }

    setIsGeneratingPdf('es');
    try {
      const fileName = await generateSbtReportPdf(draft, 'es', null);
      onShowToast?.(`PDF SBT descargado en español: ${fileName}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo generar el PDF.');
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  const updateActivity = (id: string, patch: Partial<SbtActivityItem>) => {
    setDraft((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const moveActivity = (idx: number, dir: -1 | 1) => {
    setDraft((prev) => {
      const next = idx + dir;
      if (next < 0 || next >= prev.activities.length) return prev;
      const arr = [...prev.activities];
      const [item] = arr.splice(idx, 1);
      arr.splice(next, 0, item);
      return { ...prev, activities: arr };
    });
  };

  const tabs: Array<{ id: SbtTab; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'portada', label: 'Portada', icon: <FileText className="w-4 h-4" /> },
    {
      id: 'actividades',
      label: 'Actividades y Contexto',
      icon: <BookOpen className="w-4 h-4" />,
      count: stats.activities,
    },
    {
      id: 'proximos',
      label: 'Próximos Eventos',
      icon: <Calendar className="w-4 h-4" />,
      count: stats.upcoming,
    },
    {
      id: 'oracion',
      label: 'Oración y Cierre',
      icon: <ListChecks className="w-4 h-4" />,
      count: stats.prayers,
    },
    {
      id: 'gastos',
      label: 'Gastos',
      icon: <Receipt className="w-4 h-4" />,
      count: stats.expenses,
    },
    {
      id: 'anexo',
      label: 'Cartas y Fotos',
      icon: <ImageIcon className="w-4 h-4" />,
      count: stats.letters + stats.gallery,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Quick SBT Actions Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-2.5 text-xs">
        <span className="text-amber-950 font-medium">
          Formato oficial <strong>Sociedad Bíblica Trinitaria (SBT)</strong> · Portada, actividades con viñetas, contexto especial, próximos eventos, cartas y galería fotográfica.
        </span>
        <div className="flex items-center gap-2">
          {isCompressing && (
            <span className="inline-flex items-center gap-1 text-amber-800 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Optimizando...</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setDraft(createSampleSbtDraft());
              setTranslated(null);
              setTranslatedFingerprint('');
              localStorage.removeItem(SBT_TRANSLATION_KEY);
              setActiveTab('portada');
              onShowToast?.('Se cargó la plantilla guía de SBT (Septiembre 2026).');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Plantilla guía SBT</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 border border-stone-300 hover:border-red-300 text-slate-600 hover:text-red-700 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nuevo SBT</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4 text-red-500" />
          </button>
        </div>
      )}

      {saveWarning && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{saveWarning}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Editor */}
        <div className="lg:col-span-8 space-y-5">
          <nav className="flex flex-wrap gap-2 bg-white border border-stone-200 rounded-xl p-2 shadow-xs">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-stone-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        active ? 'bg-amber-400 text-slate-950' : 'bg-stone-200 text-slate-700'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* TAB 1: PORTADA */}
          {activeTab === 'portada' && (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="border-b border-stone-200 pb-3">
                <h2 className="font-serif text-lg font-bold text-slate-900">
                  Portada del Reporte SBT
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reproduce la estructura limpia del reporte mensual para Sociedad Bíblica Trinitaria.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">Título principal</span>
                  <input
                    type="text"
                    value={draft.reportTitle}
                    onChange={(e) => setDraft((p) => ({ ...p, reportTitle: e.target.value }))}
                    placeholder="REPORTE DE ACTIVIDADES SBT +"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Período (etiqueta corta) *
                  </span>
                  <input
                    type="text"
                    value={draft.periodLabel}
                    onChange={(e) => setDraft((p) => ({ ...p, periodLabel: e.target.value }))}
                    placeholder="Ej. Septiembre 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Línea superior ("Reporte de ...")
                  </span>
                  <input
                    type="text"
                    value={draft.periodSubtitle}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, periodSubtitle: e.target.value }))
                    }
                    placeholder="Ej. septiembre de 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Elaborado por</span>
                  <input
                    type="text"
                    value={draft.preparedBy}
                    onChange={(e) => setDraft((p) => ({ ...p, preparedBy: e.target.value }))}
                    placeholder="Isaías Martínez"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Cargo en firma</span>
                  <input
                    type="text"
                    value={draft.preparedRole}
                    onChange={(e) => setDraft((p) => ({ ...p, preparedRole: e.target.value }))}
                    placeholder="Pastor Misionero"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Fotografía principal de portada
                  </span>
                  {draft.coverPhoto && (
                    <button
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, coverPhoto: null }))}
                      className="text-[11px] font-semibold text-red-600 cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadCover(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {draft.coverPhoto ? (
                  <div
                    onClick={() => coverInputRef.current?.click()}
                    className="relative rounded-xl overflow-hidden border border-slate-300 cursor-pointer group h-52 bg-slate-100"
                  >
                    <img
                      src={draft.coverPhoto.dataUrl}
                      alt="Portada SBT"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold">
                      Cambiar imagen
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-6 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-amber-700 bg-stone-50 cursor-pointer"
                  >
                    <Upload className="w-5 h-5" />
                    <span className="text-xs font-semibold">Subir foto principal de portada</span>
                  </button>
                )}
                <input
                  type="text"
                  value={draft.coverCaption}
                  onChange={(e) => setDraft((p) => ({ ...p, coverCaption: e.target.value }))}
                  placeholder="Pie de foto en negrita (ej. Laguna de Apoyo, Masaya, Nicaragua)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Resumen introductorio (puedes separar párrafos con Enter)
                </span>
                <textarea
                  rows={5}
                  value={draft.introText}
                  onChange={(e) => setDraft((p) => ({ ...p, introText: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>
            </div>
          )}

          {/* TAB 2: ACTIVIDADES Y CONTEXTO */}
          {activeTab === 'actividades' && (
            <div className="space-y-4">
              {draft.activities.map((act, idx) => (
                <div
                  key={act.id}
                  className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                      Actividad #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveActivity(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveActivity(idx, 1)}
                        disabled={idx === draft.activities.length - 1}
                        className="p-1.5 rounded border border-slate-200 text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {draft.activities.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((p) => ({
                              ...p,
                              activities: p.activities.filter((a) => a.id !== act.id),
                            }))
                          }
                          className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={act.dateLabel}
                      onChange={(e) => updateActivity(act.id, { dateLabel: e.target.value })}
                      placeholder="Fecha (ej. 14 de Septiembre)"
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <input
                      type="text"
                      value={act.title}
                      onChange={(e) => updateActivity(act.id, { title: e.target.value })}
                      placeholder="Título (ej. Capacitación y Navegación Web)"
                      className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <textarea
                    rows={2}
                    value={act.body}
                    onChange={(e) => updateActivity(act.id, { body: e.target.value })}
                    placeholder="Párrafo introductorio opcional..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />

                  {/* Bullets */}
                  <div className="space-y-2 pl-2 border-l-2 border-amber-400">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                      Puntos clave (viñetas)
                    </span>
                    {act.bullets.map((b) => (
                      <div key={b.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                        <input
                          type="text"
                          value={b.label}
                          onChange={(e) =>
                            updateActivity(act.id, {
                              bullets: act.bullets.map((item) =>
                                item.id === b.id ? { ...item, label: e.target.value } : item
                              ),
                            })
                          }
                          placeholder="Etiqueta (ej. Alcance)"
                          className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                        />
                        <div className="sm:col-span-8 flex gap-1.5">
                          <input
                            type="text"
                            value={b.text}
                            onChange={(e) =>
                              updateActivity(act.id, {
                                bullets: act.bullets.map((item) =>
                                  item.id === b.id ? { ...item, text: e.target.value } : item
                                ),
                              })
                            }
                            placeholder="Descripción del punto..."
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActivity(act.id, {
                                bullets: act.bullets.filter((item) => item.id !== b.id),
                              })
                            }
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateActivity(act.id, {
                          bullets: [
                            ...act.bullets,
                            { id: createUid('bul'), label: '', text: '' },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-amber-800 hover:text-amber-950 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar viñeta</span>
                    </button>
                  </div>

                  {/* Optional activity photos */}
                  <div className="flex items-center justify-end">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Adjuntar foto(s)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          void handleUploadActivityPhotos(act.id, e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {act.photos.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {act.photos.map((photo) => (
                        <div key={photo.id} className="rounded-lg border border-slate-200 overflow-hidden bg-white">
                          <div className="relative h-28 bg-slate-100">
                            <img src={photo.dataUrl} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                updateActivity(act.id, {
                                  photos: act.photos.filter((p) => p.id !== photo.id),
                                })
                              }
                              className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={photo.caption}
                            onChange={(e) =>
                              updateActivity(act.id, {
                                photos: act.photos.map((p) =>
                                  p.id === photo.id ? { ...p, caption: e.target.value } : p
                                ),
                              })
                            }
                            placeholder="Pie de foto opcional..."
                            className="w-full px-2.5 py-1.5 text-xs border-t border-slate-200"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    activities: [
                      ...p.activities,
                      {
                        id: createUid('sact'),
                        dateLabel: '',
                        title: '',
                        body: '',
                        bullets: [{ id: createUid('bul'), label: '', text: '' }],
                        photos: [],
                      },
                    ],
                  }))
                }
                className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 hover:border-slate-500 bg-white text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar otra actividad</span>
              </button>

              {/* Special Context Box */}
              <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-3">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900">
                    Contexto especial del país (opcional)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Úsalo para explicar restricciones locales, permisos legales o entregas anticipadas.
                  </p>
                </div>
                <input
                  type="text"
                  value={draft.specialContextTitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, specialContextTitle: e.target.value }))
                  }
                  placeholder="Ej. Contexto especial de Nicaragua"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <textarea
                  rows={4}
                  value={draft.specialContextBody}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, specialContextBody: e.target.value }))
                  }
                  placeholder="Describe el contexto especial..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          {/* TAB 3: PRÓXIMOS EVENTOS */}
          {activeTab === 'proximos' && (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <label className="block space-y-1.5 border-b border-stone-200 pb-4">
                <span className="text-xs font-semibold text-slate-700">
                  Título de la sección
                </span>
                <input
                  type="text"
                  value={draft.upcomingSectionTitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, upcomingSectionTitle: e.target.value }))
                  }
                  placeholder="Próximos Eventos y Proyecciones (Octubre 2026)"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              {draft.upcomingEvents.map((ev, idx) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Evento #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.filter((u) => u.id !== ev.id),
                        }))
                      }
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={ev.dateLabel}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, dateLabel: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Fecha (ej. 02 de Octubre)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      value={ev.location}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, location: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Lugar (ej. Estelí, Nicaragua)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={ev.activity}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        upcomingEvents: p.upcomingEvents.map((u) =>
                          u.id === ev.id ? { ...u, activity: e.target.value } : u
                        ),
                      }))
                    }
                    placeholder="Actividad..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={ev.speaker}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, speaker: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Expositor (opcional)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={ev.reach}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, reach: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Alcance (ej. más de 60 pastores)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={ev.donation}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, donation: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Donación SBT (opcional)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={ev.materials}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          upcomingEvents: p.upcomingEvents.map((u) =>
                            u.id === ev.id ? { ...u, materials: e.target.value } : u
                          ),
                        }))
                      }
                      placeholder="Materiales (opcional)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    upcomingEvents: [
                      ...p.upcomingEvents,
                      {
                        id: createUid('supc'),
                        dateLabel: '',
                        location: '',
                        activity: '',
                        speaker: '',
                        donation: '',
                        reach: '',
                        materials: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar evento futuro</span>
              </button>
            </div>
          )}

          {/* TAB 4: ORACIÓN Y CIERRE */}
          {activeTab === 'oracion' && (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <label className="block space-y-1.5 border-b border-stone-200 pb-4">
                <span className="text-xs font-semibold text-slate-700">Título de la sección</span>
                <input
                  type="text"
                  value={draft.prayerSectionTitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, prayerSectionTitle: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-bold"
                />
              </label>

              {draft.prayerItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Petición #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          prayerItems: p.prayerItems.filter((pr) => pr.id !== item.id),
                        }))
                      }
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        prayerItems: p.prayerItems.map((pr) =>
                          pr.id === item.id ? { ...pr, title: e.target.value } : pr
                        ),
                      }))
                    }
                    placeholder="Título (ej. Vehículo de Transporte Misionero 4x4)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium"
                  />
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        prayerItems: p.prayerItems.map((pr) =>
                          pr.id === item.id ? { ...pr, description: e.target.value } : pr
                        ),
                      }))
                    }
                    placeholder="Detalle de la petición..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    prayerItems: [
                      ...p.prayerItems,
                      { id: createUid('spr'), title: '', description: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar petición</span>
              </button>

              <div className="pt-4 border-t border-stone-200 space-y-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Párrafo de cierre</span>
                  <textarea
                    rows={3}
                    value={draft.closingStatement}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, closingStatement: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">Despedida</span>
                  <input
                    type="text"
                    value={draft.signOff}
                    onChange={(e) => setDraft((p) => ({ ...p, signOff: e.target.value }))}
                    placeholder="Atentamente,"
                    className="w-full max-w-xs px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: GASTOS Y RECIBOS */}
          {activeTab === 'gastos' && (
            <ExpenseReportEditor
              sponsorLabel="SBT"
              expenses={draft.expenses || []}
              currency={draft.expenseCurrency || 'USD'}
              expenseNotes={draft.expenseNotes || ''}
              onChangeExpenses={(next) => setDraft((p) => ({ ...p, expenses: next }))}
              onChangeCurrency={(expenseCurrency) =>
                setDraft((p) => ({ ...p, expenseCurrency }))
              }
              onChangeNotes={(expenseNotes) =>
                setDraft((p) => ({ ...p, expenseNotes }))
              }
              onError={(msg) => setErrorMsg(msg)}
            />
          )}

          {/* TAB 6: CARTAS Y FOTOS */}
          {activeTab === 'anexo' && (
            <div className="space-y-5">
              {/* Supporting Letters */}
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-start gap-2.5 border-b border-stone-200 pb-3">
                  <FileSignature className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-900">
                      Cartas de Agradecimiento / Documentos
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sube fotos escaneadas de cartas firmadas o constancias; cada una ocupará una página completa en el PDF.
                    </p>
                  </div>
                </div>
                <input
                  ref={letterInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadBatch(e.target.files, 'letterPhotos', 1200);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => letterInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-5 flex flex-col items-center justify-center gap-1.5 text-slate-600 hover:text-amber-700 bg-stone-50 cursor-pointer"
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-xs font-semibold">Subir carta(s) o documento(s) de respaldo</span>
                </button>
                {draft.letterPhotos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {draft.letterPhotos.map((photo, idx) => (
                      <div key={photo.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <div className="relative h-44 bg-slate-100">
                          <img src={photo.dataUrl} alt="" className="w-full h-full object-contain" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-bold">
                            Doc #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                letterPhotos: p.letterPhotos.filter((l) => l.id !== photo.id),
                              }))
                            }
                            className="absolute top-2 right-2 p-1 rounded-full bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              letterPhotos: p.letterPhotos.map((l) =>
                                l.id === photo.id ? { ...l, caption: e.target.value } : l
                              ),
                            }))
                          }
                          placeholder="Descripción opcional (ej. Carta C.N.P.E.N. Masaya)"
                          className="w-full px-3 py-2 text-xs border-t border-slate-200"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Gallery Photos */}
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-900">
                      Registro Fotográfico
                    </h2>
                    <p className="text-xs text-slate-500">
                      Fotos de entrega de Biblias, predicaciones y congregaciones.
                    </p>
                  </div>
                  <select
                    value={draft.galleryLayout}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        galleryLayout: e.target.value as '1-per-page' | '2-per-page',
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold"
                  >
                    <option value="2-per-page">2 fotos por página</option>
                    <option value="1-per-page">1 foto grande por página</option>
                  </select>
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadBatch(e.target.files, 'galleryPhotos', 1050);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-5 flex flex-col items-center justify-center gap-1.5 text-slate-600 hover:text-amber-700 bg-stone-50 cursor-pointer"
                >
                  <Upload className="w-5 h-5" />
                  <span className="text-xs font-semibold">Subir varias fotografías de campo</span>
                </button>
                {draft.galleryPhotos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {draft.galleryPhotos.map((photo, idx) => (
                      <div key={photo.id} className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                        <div className="relative h-36 bg-slate-100">
                          <img src={photo.dataUrl} alt="" className="w-full h-full object-cover" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => ({
                                ...p,
                                galleryPhotos: p.galleryPhotos.filter((g) => g.id !== photo.id),
                              }))
                            }
                            className="absolute top-2 right-2 p-1 rounded-full bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              galleryPhotos: p.galleryPhotos.map((g) =>
                                g.id === photo.id ? { ...g, caption: e.target.value } : g
                              ),
                            }))
                          }
                          placeholder="Pie de foto opcional..."
                          className="w-full px-3 py-2 text-xs border-t border-slate-200"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Export Panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-22 space-y-4">
          <div className="bg-slate-950 text-slate-100 rounded-2xl p-5 border border-slate-800 shadow-lg space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Exportación PDF · SBT
              </span>
              <h3 className="font-serif text-lg font-bold text-white mt-0.5">
                Sociedad Bíblica Trinitaria
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Descarga tu informe listo en <strong className="text-slate-200">español</strong> o tradúcelo al <strong className="text-slate-200">inglés (TBS)</strong>, emitido únicamente a nombre de Isaías Martínez.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                <div className="text-lg font-bold text-white">{stats.activities}</div>
                <div className="text-[10px] text-slate-400 uppercase">Actividades</div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                <div className="text-lg font-bold text-amber-400">{stats.photos}</div>
                <div className="text-[10px] text-slate-400 uppercase">Fotos</div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                <div className="text-lg font-bold text-white">{stats.expenses}</div>
                <div className="text-[10px] text-slate-400 uppercase">Gastos</div>
              </div>
            </div>

            {stats.expenses > 0 && (
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">Total gastos:</span>
                <span className="font-bold text-amber-300 tabular-nums">
                  {formatExpenseMoney(stats.expenseTotal, draft.expenseCurrency || 'USD')}
                </span>
              </div>
            )}

            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Languages className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate text-slate-200">
                  {isTranslationFresh
                    ? 'Traducción EN al día'
                    : translated
                    ? 'Cambios sin retraducir'
                    : 'Inglés opcional disponible'}
                </span>
              </div>
              {translated && (
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer shrink-0"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Revisar</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => void handleDownload('es')}
                disabled={isTranslating || isGeneratingPdf !== null}
                className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                {isGeneratingPdf === 'es' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generando PDF SBT...</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4" />
                    <span>Descargar PDF en Español (SBT)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void translateToEnglish()}
                disabled={isTranslating || isGeneratingPdf !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isTranslating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>Traduciendo a inglés (TBS)...</span>
                  </>
                ) : (
                  <>
                    <Languages className="w-4 h-4 text-amber-400" />
                    <span>
                      {translated ? 'Volver a traducir (TBS)' : 'Traducir y revisar en Inglés (TBS)'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleDownload('en')}
                disabled={isTranslating || isGeneratingPdf !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-slate-900 disabled:opacity-60 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isGeneratingPdf === 'en' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generando PDF TBS...</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4" />
                    <span>Descargar PDF en Inglés (TBS)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirm Clear Modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              ¿Iniciar un nuevo reporte SBT?
            </h3>
            <p className="text-sm text-slate-600">
              Se limpiará el borrador SBT actual (tu borrador de TMI no se verá afectado).
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(createEmptySbtDraft());
                  setTranslated(null);
                  setTranslatedFingerprint('');
                  localStorage.removeItem(SBT_DRAFT_KEY);
                  localStorage.removeItem(SBT_TRANSLATION_KEY);
                  setConfirmClear(false);
                  setActiveTab('portada');
                  onShowToast?.('Nuevo reporte SBT iniciado en blanco.');
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
              >
                Sí, limpiar SBT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editable English Translation Modal */}
      {showReviewModal && translated && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base font-bold">
                  Revisión de Traducción al Inglés (TBS)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ajusta cualquier frase antes de descargar el PDF en inglés.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Title</span>
                  <input
                    type="text"
                    value={translated.reportTitle}
                    onChange={(e) =>
                      setTranslated((p) => (p ? { ...p, reportTitle: e.target.value } : p))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Period</span>
                  <input
                    type="text"
                    value={translated.periodLabel}
                    onChange={(e) =>
                      setTranslated((p) => (p ? { ...p, periodLabel: e.target.value } : p))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Intro Summary</span>
                <textarea
                  rows={4}
                  value={translated.introText}
                  onChange={(e) =>
                    setTranslated((p) => (p ? { ...p, introText: e.target.value } : p))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </label>
              {translated.specialContextBody && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {translated.specialContextTitle || 'Special Context'}
                  </span>
                  <textarea
                    rows={3}
                    value={translated.specialContextBody}
                    onChange={(e) =>
                      setTranslated((p) =>
                        p ? { ...p, specialContextBody: e.target.value } : p
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
              )}
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Closing Statement</span>
                <textarea
                  rows={2}
                  value={translated.closingStatement}
                  onChange={(e) =>
                    setTranslated((p) =>
                      p ? { ...p, closingStatement: e.target.value } : p
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </label>
            </div>
            <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReviewModal(false);
                  void handleDownload('en');
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>Descargar PDF (TBS)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
