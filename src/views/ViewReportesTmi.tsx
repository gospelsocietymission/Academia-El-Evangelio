import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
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
  RotateCcw,
  Sparkles,
  Eye,
  X,
  User,
  LogOut,
  Receipt,
} from 'lucide-react';
import {
  SponsorId,
  TmiActivityItem,
  TmiPhotoItem,
  TmiReportDraft,
  TmiReportSection,
  TmiTranslatablePayload,
} from '../types/tmiReport';
import { compressImageFile, createUid } from '../utils/imageCompress';
import { generateTmiReportPdf } from '../utils/tmiPdfGenerator';
import { formatExpenseMoney, parseExpenseAmount } from '../utils/expensePdfSection';
import { auth } from '../lib/firebase';
import { SbtReportEditor } from '../components/SbtReportEditor';
import { ExpenseReportEditor } from '../components/ExpenseReportEditor';

interface ViewReportesTmiProps {
  onBack: () => void;
  onShowToast?: (msg: string) => void;
  adminEmail?: string;
  onSignOut?: () => void;
}

type EditorTab = 'portada' | 'actividades' | 'prioridades' | 'proximas' | 'gastos' | 'anexo';

const DRAFT_STORAGE_KEY = 'sponsor_report_draft_tmi_v1';
const TRANSLATION_STORAGE_KEY = 'sponsor_report_translation_tmi_v1';

function createEmptyDraft(): TmiReportDraft {
  return {
    sponsor: 'tmi',
    periodLabel: '',
    salutation: 'Estimados Chuck Lokey y Junta Directiva de TMI:',
    senderName: 'Misionero Isaías Martínez',
    recipientOrg: 'Teaching Mission International (TMI)',
    introText:
      'Les comparto el informe de actividades correspondiente a este período. Ha sido un tiempo de intenso trabajo itinerante y fortalecimiento de la iglesia local mediante capacitación teológica sólida, exposición bíblica y provisión de las Escrituras.',
    signOff: 'En el servicio de Cristo,',
    bannerPhoto: null,
    sideCoverPhoto: null,
    portraitPhoto: null,
    useDefaultPortrait: true,
    sections: [
      {
        id: createUid('sec'),
        title: '',
        activities: [
          {
            id: createUid('act'),
            dateLabel: '',
            location: '',
            heading: '',
            body: '',
            asBullet: false,
            photos: [],
          },
        ],
      },
    ],
    priorities: [
      {
        id: createUid('prio'),
        title: '',
        description: '',
      },
    ],
    upcomingActivities: [
      {
        id: createUid('upc'),
        monthLabel: '',
        description: '',
      },
    ],
    expenses: [],
    expenseCurrency: 'USD',
    expenseNotes: '',
    appendixPhotos: [],
    appendixLayout: '1-per-page',
    updatedAt: new Date().toISOString(),
  };
}

function createSampleGuideDraft(): TmiReportDraft {
  return {
    sponsor: 'tmi',
    periodLabel: 'Agosto 2026',
    salutation: 'Estimados Chuck Lokey y Junta Directiva de TMI:',
    senderName: 'Misionero Isaías Martínez',
    recipientOrg: 'Teaching Mission International (TMI)',
    introText:
      'Les comparto el informe de actividades correspondiente a agosto de 2026. Ha sido un período de intenso trabajo itinerante y discernimiento ministerial en Nicaragua, Honduras, Guatemala, El Salvador y México. Permanecemos firmes en nuestro compromiso de fortalecer la iglesia local mediante capacitación teológica sólida, exposición bíblica y provisión de las Escrituras.',
    signOff: 'Respetuosamente en Cristo,',
    bannerPhoto: null,
    sideCoverPhoto: null,
    portraitPhoto: null,
    useDefaultPortrait: true,
    sections: [
      {
        id: createUid('sec'),
        title: 'Misión Teológica en Nicaragua y Honduras',
        activities: [
          {
            id: createUid('act'),
            dateLabel: '31 de julio y 1 de agosto',
            location: 'Condega, Nicaragua',
            heading: '',
            body: 'Concluimos el módulo de capacitación pastoral sobre Plantación de Iglesias, formando a los estudiantes en el uso de metodologías estrictamente bíblicas.',
            asBullet: true,
            photos: [],
          },
          {
            id: createUid('act'),
            dateLabel: '2 de agosto',
            location: 'Chinandega, Nicaragua',
            heading: '',
            body: 'Desarrollamos con éxito la segunda clase sobre el Canon Bíblico, profundizando en la inspiración, autoridad e integridad de las Sagradas Escrituras.',
            asBullet: true,
            photos: [],
          },
          {
            id: createUid('act'),
            dateLabel: '9 de agosto',
            location: 'Tegucigalpa, Honduras',
            heading: '',
            body: 'Tuve el privilegio de predicar en el aniversario de la Iglesia Reformada Gracia sin Fin. Desarrollé una exposición bíblica basada en Mateo 16:18, enfatizando la promesa de Cristo de edificar Su Iglesia.',
            asBullet: false,
            photos: [],
          },
        ],
      },
      {
        id: createUid('sec'),
        title: 'Ahuachapán, El Salvador',
        activities: [
          {
            id: createUid('act'),
            dateLabel: '16 de agosto',
            location: 'Ahuachapán, El Salvador - Mañana',
            heading: '',
            body: 'Visité la iglesia local para predicar la Palabra durante el servicio dominical. Después compartimos comunión y escuchamos los testimonios del avance de la obra de Dios.',
            asBullet: false,
            photos: [],
          },
        ],
      },
    ],
    priorities: [
      {
        id: createUid('prio'),
        title: 'Necesidad de un vehículo misionero 4x4',
        description:
          'Los viajes por montaña en Guatemala confirmaron la urgencia de contar con un vehículo 4x4 confiable capaz de transitar rutas difíciles con cargas de Biblias y literatura.',
      },
      {
        id: createUid('prio'),
        title: 'Desarrollo de infraestructura',
        description:
          'Iniciar la planificación, diseño arquitectónico y recaudación para construir aulas y alojamiento en el terreno donado.',
      },
    ],
    upcomingActivities: [
      {
        id: createUid('upc'),
        monthLabel: 'Septiembre en Nicaragua',
        description:
          'Entregaremos 500 Biblias y 500 ejemplares del libro "¿Cómo nos llegaron las Sagradas Escrituras?" en el evento del Día de la Biblia.',
      },
      {
        id: createUid('upc'),
        monthLabel: 'Noviembre en Tegucigalpa, Honduras',
        description:
          'Inicio formal de enseñanza en la Iglesia Bautista Reformada Gracia sin Fin.',
      },
    ],
    expenses: [],
    expenseCurrency: 'USD',
    expenseNotes: '',
    appendixPhotos: [],
    appendixLayout: '1-per-page',
    updatedAt: new Date().toISOString(),
  };
}

function extractTranslatablePayload(draft: TmiReportDraft): TmiTranslatablePayload {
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

export const ViewReportesTmi: React.FC<ViewReportesTmiProps> = ({
  onBack,
  onShowToast,
  adminEmail,
  onSignOut,
}) => {
  const [activeSponsor, setActiveSponsor] = useState<SponsorId>(() => {
    try {
      const saved = localStorage.getItem('sponsor_report_active_tab_v1');
      if (saved === 'sbt' || saved === 'tmi') return saved;
    } catch {
      // ignore
    }
    return 'tmi';
  });

  const handleChangeSponsor = (next: SponsorId) => {
    setActiveSponsor(next);
    try {
      localStorage.setItem('sponsor_report_active_tab_v1', next);
    } catch {
      // ignore
    }
  };

  const [draft, setDraft] = useState<TmiReportDraft>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<TmiReportDraft>;
        return { ...createEmptyDraft(), ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return createEmptyDraft();
  });

  const [translated, setTranslated] = useState<TmiTranslatablePayload | null>(() => {
    try {
      const saved = localStorage.getItem(TRANSLATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          fingerprint: string;
          payload: TmiTranslatablePayload;
        };
        return parsed.payload ?? null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [translatedFingerprint, setTranslatedFingerprint] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(TRANSLATION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { fingerprint?: string };
        return parsed.fingerprint || '';
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [activeTab, setActiveTab] = useState<EditorTab>('portada');
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<'en' | 'es' | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const bannerInputRef = useRef<HTMLInputElement>(null);
  const sideCoverInputRef = useRef<HTMLInputElement>(null);
  const portraitInputRef = useRef<HTMLInputElement>(null);
  const appendixInputRef = useRef<HTMLInputElement>(null);

  const currentPayload = useMemo(() => extractTranslatablePayload(draft), [draft]);
  const currentFingerprint = useMemo(
    () => JSON.stringify(currentPayload),
    [currentPayload]
  );
  const isTranslationFresh =
    Boolean(translated) && translatedFingerprint === currentFingerprint;

  // Autosave draft (with graceful text-only fallback if images exceed localStorage quota)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const payload = JSON.stringify({
          ...draft,
          updatedAt: new Date().toISOString(),
        });
        localStorage.setItem(DRAFT_STORAGE_KEY, payload);
        setSaveWarning(null);
        setLastSavedAt(
          new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
        );
      } catch {
        try {
          const textOnly: TmiReportDraft = {
            ...draft,
            bannerPhoto: null,
            sideCoverPhoto: null,
            portraitPhoto: null,
            sections: draft.sections.map((s) => ({
              ...s,
              activities: s.activities.map((a) => ({ ...a, photos: [] })),
            })),
            expenses: (draft.expenses || []).map((e) => ({ ...e, receiptPhoto: null })),
            appendixPhotos: [],
            updatedAt: new Date().toISOString(),
          };
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(textOnly));
          setSaveWarning(
            'Tus textos están guardados, pero las fotografías superaron la memoria local del navegador. Descarga el PDF antes de cerrar.'
          );
        } catch {
          setSaveWarning(
            'No se pudo guardar el borrador automáticamente en este navegador. Descarga tu PDF antes de cerrar.'
          );
        }
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [draft]);

  // Persist English translation separately
  useEffect(() => {
    if (!translated) return;
    try {
      localStorage.setItem(
        TRANSLATION_STORAGE_KEY,
        JSON.stringify({ fingerprint: translatedFingerprint, payload: translated })
      );
    } catch {
      // ignore quota
    }
  }, [translated, translatedFingerprint]);

  const stats = useMemo(() => {
    const activityCount = draft.sections.reduce((acc, s) => acc + s.activities.length, 0);
    const activityPhotos = draft.sections.reduce(
      (acc, s) => acc + s.activities.reduce((a2, act) => a2 + act.photos.length, 0),
      0
    );
    const coverPhotos =
      (draft.bannerPhoto ? 1 : 0) +
      (draft.sideCoverPhoto ? 1 : 0) +
      (draft.portraitPhoto || draft.useDefaultPortrait ? 1 : 0);
    const expensesList = draft.expenses || [];
    const expenseReceipts = expensesList.filter((e) => Boolean(e.receiptPhoto)).length;
    const expenseTotal = expensesList.reduce(
      (sum, e) => sum + parseExpenseAmount(e.amount),
      0
    );
    return {
      sections: draft.sections.length,
      activities: activityCount,
      photos: coverPhotos + activityPhotos + expenseReceipts + draft.appendixPhotos.length,
      priorities: draft.priorities.filter((p) => p.title.trim() || p.description.trim()).length,
      upcoming: draft.upcomingActivities.filter(
        (u) => u.monthLabel.trim() || u.description.trim()
      ).length,
      appendix: draft.appendixPhotos.length,
      expenses: expensesList.length,
      expenseTotal,
    };
  }, [draft]);

  const handleUploadSingle = async (
    file: File | undefined,
    field: 'bannerPhoto' | 'sideCoverPhoto' | 'portraitPhoto',
    maxWidth: number,
    maxHeight: number
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const compressed = await compressImageFile(file, {
        maxWidth,
        maxHeight,
        quality: 0.82,
      });
      setDraft((prev) => ({
        ...prev,
        [field]: compressed,
        ...(field === 'portraitPhoto' ? { useDefaultPortrait: false } : {}),
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUploadActivityPhotos = async (
    sectionId: string,
    activityId: string,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const compressedList: TmiPhotoItem[] = [];
      for (const file of Array.from(files)) {
        const compressed = await compressImageFile(file, {
          maxWidth: 1000,
          maxHeight: 1000,
          quality: 0.78,
        });
        compressedList.push(compressed);
      }
      setDraft((prev) => ({
        ...prev,
        sections: prev.sections.map((s) =>
          s.id !== sectionId
            ? s
            : {
                ...s,
                activities: s.activities.map((a) =>
                  a.id !== activityId
                    ? a
                    : { ...a, photos: [...a.photos, ...compressedList] }
                ),
              }
        ),
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron procesar las fotos.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleUploadAppendixPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    setIsCompressing(true);
    try {
      const compressedList: TmiPhotoItem[] = [];
      for (const file of Array.from(files)) {
        const compressed = await compressImageFile(file, {
          maxWidth: 1100,
          maxHeight: 1100,
          quality: 0.78,
        });
        compressedList.push(compressed);
      }
      setDraft((prev) => ({
        ...prev,
        appendixPhotos: [...prev.appendixPhotos, ...compressedList],
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron procesar las fotos.');
    } finally {
      setIsCompressing(false);
    }
  };

  const translateToEnglish = async (): Promise<TmiTranslatablePayload | null> => {
    setErrorMsg(null);
    setIsTranslating(true);
    try {
      const payload = extractTranslatablePayload(draft);
      const fingerprint = JSON.stringify(payload);

      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Tu sesión no está activa. Inicia sesión nuevamente en Administración.');
      }
      const idToken = await currentUser.getIdToken();

      const response = await fetch('/api/translate-tmi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ payload }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        translated?: TmiTranslatablePayload;
        error?: string;
      };

      if (!response.ok || !data.translated) {
        throw new Error(
          data.error ||
            'No se pudo traducir el reporte en este momento. Verifica la conexión e intenta de nuevo.'
        );
      }

      setTranslated(data.translated);
      setTranslatedFingerprint(fingerprint);
      onShowToast?.('Reporte traducido al inglés nativo americano. Puedes revisarlo antes de descargar.');
      return data.translated;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al traducir el reporte al inglés.';
      setErrorMsg(msg);
      return null;
    } finally {
      setIsTranslating(false);
    }
  };

  const handleDownloadPdf = async (lang: 'en' | 'es') => {
    setErrorMsg(null);
    if (!draft.periodLabel.trim()) {
      setErrorMsg('Escribe el mes y año del reporte en la pestaña "Portada y Saludo" antes de descargar.');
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
        const fileName = await generateTmiReportPdf(draft, 'en', enPayload);
        onShowToast?.(`PDF descargado en inglés nativo: ${fileName}`);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo generar el PDF en inglés.'
        );
      } finally {
        setIsGeneratingPdf(null);
      }
      return;
    }

    setIsGeneratingPdf('es');
    try {
      const fileName = await generateTmiReportPdf(draft, 'es', null);
      onShowToast?.(`PDF descargado en español: ${fileName}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo generar el PDF en español.'
      );
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  const updateSection = (sectionId: string, patch: Partial<TmiReportSection>) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
    }));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= prev.sections.length) return prev;
      const arr = [...prev.sections];
      const [moved] = arr.splice(index, 1);
      arr.splice(nextIdx, 0, moved);
      return { ...prev, sections: arr };
    });
  };

  const addSection = () => {
    setDraft((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: createUid('sec'),
          title: '',
          activities: [
            {
              id: createUid('act'),
              dateLabel: '',
              location: '',
              heading: '',
              body: '',
              asBullet: false,
              photos: [],
            },
          ],
        },
      ],
    }));
  };

  const removeSection = (sectionId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections:
        prev.sections.length > 1
          ? prev.sections.filter((s) => s.id !== sectionId)
          : prev.sections,
    }));
  };

  const addActivity = (sectionId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              activities: [
                ...s.activities,
                {
                  id: createUid('act'),
                  dateLabel: '',
                  location: '',
                  heading: '',
                  body: '',
                  asBullet: false,
                  photos: [],
                },
              ],
            }
      ),
    }));
  };

  const updateActivity = (
    sectionId: string,
    activityId: string,
    patch: Partial<TmiActivityItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              activities: s.activities.map((a) =>
                a.id === activityId ? { ...a, ...patch } : a
              ),
            }
      ),
    }));
  };

  const moveActivity = (sectionId: string, index: number, direction: -1 | 1) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => {
        if (s.id !== sectionId) return s;
        const nextIdx = index + direction;
        if (nextIdx < 0 || nextIdx >= s.activities.length) return s;
        const arr = [...s.activities];
        const [moved] = arr.splice(index, 1);
        arr.splice(nextIdx, 0, moved);
        return { ...s, activities: arr };
      }),
    }));
  };

  const removeActivity = (sectionId: string, activityId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              activities: s.activities.filter((a) => a.id !== activityId),
            }
      ),
    }));
  };

  const removeActivityPhoto = (sectionId: string, activityId: string, photoId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              activities: s.activities.map((a) =>
                a.id !== activityId
                  ? a
                  : { ...a, photos: a.photos.filter((p) => p.id !== photoId) }
              ),
            }
      ),
    }));
  };

  const updateActivityPhotoCaption = (
    sectionId: string,
    activityId: string,
    photoId: string,
    caption: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id !== sectionId
          ? s
          : {
              ...s,
              activities: s.activities.map((a) =>
                a.id !== activityId
                  ? a
                  : {
                      ...a,
                      photos: a.photos.map((p) =>
                        p.id === photoId ? { ...p, caption } : p
                      ),
                    }
              ),
            }
      ),
    }));
  };

  const handleLoadSample = () => {
    setDraft(createSampleGuideDraft());
    setTranslated(null);
    setTranslatedFingerprint('');
    localStorage.removeItem(TRANSLATION_STORAGE_KEY);
    setActiveTab('portada');
    onShowToast?.('Se cargó la plantilla guía de ejemplo. Ahora puedes subir tus fotos y editar los textos.');
  };

  const handleResetDraft = () => {
    const empty = createEmptyDraft();
    setDraft(empty);
    setTranslated(null);
    setTranslatedFingerprint('');
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    localStorage.removeItem(TRANSLATION_STORAGE_KEY);
    setConfirmClear(false);
    setActiveTab('portada');
    onShowToast?.('Nuevo reporte iniciado en blanco.');
  };

  const tabs: { id: EditorTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'portada', label: 'Portada y Saludo', icon: <FileText className="w-4 h-4" /> },
    {
      id: 'actividades',
      label: 'Actividades',
      icon: <BookOpen className="w-4 h-4" />,
      count: stats.activities,
    },
    {
      id: 'prioridades',
      label: 'Prioridades y Oración',
      icon: <ListChecks className="w-4 h-4" />,
      count: stats.priorities,
    },
    {
      id: 'proximas',
      label: 'Próximas Actividades',
      icon: <Calendar className="w-4 h-4" />,
      count: stats.upcoming,
    },
    {
      id: 'gastos',
      label: 'Gastos',
      icon: <Receipt className="w-4 h-4" />,
      count: stats.expenses,
    },
    {
      id: 'anexo',
      label: 'Anexo de Fotos',
      icon: <ImageIcon className="w-4 h-4" />,
      count: stats.appendix,
    },
  ];

  return (
    <div className="min-h-screen bg-stone-100 text-slate-900 flex flex-col">
      {/* Top Internal Workspace Header */}
      <header className="sticky top-0 z-30 bg-slate-950 border-b border-slate-800 text-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Volver</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-sm sm:text-base font-bold text-white truncate">
                  Sistema Interno de Reportes
                </h1>
                <span className="hidden md:inline-block px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-semibold uppercase tracking-wider shrink-0">
                  {activeSponsor === 'sbt' ? 'SBT' : 'TMI'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {activeSponsor === 'sbt'
                  ? 'Pastor Misionero Isaías Martínez · Destinatario: Sociedad Bíblica Trinitaria'
                  : 'Misionero Isaías Martínez · Destinatario: Teaching Mission International'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeSponsor === 'tmi' && lastSavedAt && (
              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-emerald-400 mr-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Guardado {lastSavedAt}</span>
              </span>
            )}
            {activeSponsor === 'tmi' && (
              <>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-200 border border-slate-700 transition-colors cursor-pointer"
                  title="Cargar plantilla guía basada en el formato mensual"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Plantilla guía</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-red-950/60 text-xs font-medium text-slate-300 hover:text-red-200 border border-slate-700 hover:border-red-800 transition-colors cursor-pointer"
                  title="Iniciar reporte en blanco"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Nuevo</span>
                </button>
              </>
            )}
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
                title={adminEmail ? `Cerrar sesión (${adminEmail})` : 'Cerrar sesión'}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        {/* Sponsor Selector Bar (Prepared for future sponsors) */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-stone-200 rounded-xl px-4 py-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
              Patrocinador:
            </span>
            <select
              value={activeSponsor}
              onChange={(e) => handleChangeSponsor(e.target.value as SponsorId)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 font-semibold text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="tmi">Teaching Mission International (TMI)</option>
              <option value="sbt">Sociedad Bíblica Trinitaria (SBT)</option>
            </select>
            <span className="text-[11px] text-slate-500">
              {activeSponsor === 'sbt'
                ? '(Cada borrador se guarda por separado · PDF emitido a nombre de Isaías Martínez)'
                : '(PDF sin ninguna mención institucional externa; solo de parte de Misionero Isaías Martínez)'}
            </span>
          </div>
          {activeSponsor === 'tmi' && isCompressing && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Optimizando fotos...</span>
            </div>
          )}
        </div>

        {activeSponsor === 'sbt' ? (
          <SbtReportEditor onShowToast={onShowToast} />
        ) : (
        <>

        {/* Alerts */}
        {errorMsg && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {saveWarning && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{saveWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Tabbed Editor */}
          <div className="lg:col-span-8 space-y-5">
            {/* Section Tabs */}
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

            {/* TAB 1: PORTADA Y SALUDO */}
            {activeTab === 'portada' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6">
                <div className="border-b border-stone-200 pb-3">
                  <h2 className="font-serif text-lg font-bold text-slate-900">
                    Portada y Carta de Presentación
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configura la primera página exactamente con la estructura de tu informe mensual para la Junta Directiva de TMI.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Mes y año del reporte *
                    </span>
                    <input
                      type="text"
                      value={draft.periodLabel}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, periodLabel: e.target.value }))
                      }
                      placeholder="Ej. Septiembre 2026"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Organización destinataria
                    </span>
                    <input
                      type="text"
                      value={draft.recipientOrg}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, recipientOrg: e.target.value }))
                      }
                      placeholder="Teaching Mission International (TMI)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Saludo en portada
                    </span>
                    <input
                      type="text"
                      value={draft.salutation}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, salutation: e.target.value }))
                      }
                      placeholder="Estimados Chuck Lokey y Junta Directiva de TMI:"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Remitente (firma)
                    </span>
                    <input
                      type="text"
                      value={draft.senderName}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, senderName: e.target.value }))
                      }
                      placeholder="Misionero Isaías Martínez"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      Frase de despedida
                    </span>
                    <input
                      type="text"
                      value={draft.signOff}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, signOff: e.target.value }))
                      }
                      placeholder="En el servicio de Cristo,"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </label>
                </div>

                {/* Cover Banner Photo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Foto panorámica superior de portada (horizontal)
                    </span>
                    {draft.bannerPhoto && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, bannerPhoto: null }))}
                        className="text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadSingle(e.target.files?.[0], 'bannerPhoto', 1200, 700);
                      e.target.value = '';
                    }}
                  />
                  {draft.bannerPhoto ? (
                    <div
                      onClick={() => bannerInputRef.current?.click()}
                      className="relative rounded-xl overflow-hidden border border-slate-300 cursor-pointer group h-36 bg-slate-100"
                    >
                      <img
                        src={draft.bannerPhoto.dataUrl}
                        alt="Foto panorámica de portada"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold">
                        Cambiar imagen
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => bannerInputRef.current?.click()}
                      className="w-full border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-5 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-amber-700 transition-colors cursor-pointer bg-stone-50"
                    >
                      <Upload className="w-5 h-5" />
                      <span className="text-xs font-semibold">
                        Subir foto horizontal superior de portada
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Ej. paisaje de montañas o foto principal del viaje
                      </span>
                    </button>
                  )}
                </div>

                {/* Two-column cover photos: Left vertical + Portrait */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Foto lateral izquierda de portada
                      </span>
                      {draft.sideCoverPhoto && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, sideCoverPhoto: null }))
                          }
                          className="text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                    <input
                      ref={sideCoverInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadSingle(e.target.files?.[0], 'sideCoverPhoto', 1000, 1000);
                        e.target.value = '';
                      }}
                    />
                    {draft.sideCoverPhoto ? (
                      <div
                        onClick={() => sideCoverInputRef.current?.click()}
                        className="relative rounded-xl overflow-hidden border border-slate-300 cursor-pointer group h-44 bg-slate-100"
                      >
                        <img
                          src={draft.sideCoverPhoto.dataUrl}
                          alt="Foto lateral de portada"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold">
                          Cambiar imagen
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sideCoverInputRef.current?.click()}
                        className="w-full h-44 border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-4 flex flex-col items-center justify-center gap-1.5 text-slate-500 hover:text-amber-700 transition-colors cursor-pointer bg-stone-50 text-center"
                      >
                        <Upload className="w-5 h-5" />
                        <span className="text-xs font-semibold">
                          Subir foto vertical / principal
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Foto retrato del misionero
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.useDefaultPortrait && !draft.portraitPhoto}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              useDefaultPortrait: e.target.checked,
                              portraitPhoto: e.target.checked ? null : prev.portraitPhoto,
                            }))
                          }
                          className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                        />
                        <span>Usar foto actual</span>
                      </label>
                    </div>
                    <input
                      ref={portraitInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleUploadSingle(e.target.files?.[0], 'portraitPhoto', 600, 750);
                        e.target.value = '';
                      }}
                    />
                    <div
                      onClick={() => portraitInputRef.current?.click()}
                      className="relative rounded-xl overflow-hidden border border-slate-300 cursor-pointer group h-44 bg-slate-100 flex items-center justify-center"
                    >
                      {draft.portraitPhoto ? (
                        <img
                          src={draft.portraitPhoto.dataUrl}
                          alt="Retrato personalizado"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : draft.useDefaultPortrait ? (
                        <img
                          src="/images/general/isaias.webp"
                          alt="Misionero Isaías Martínez"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-400">
                          <User className="w-8 h-8" />
                          <span className="text-xs">Sin retrato (clic para subir)</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold">
                        Subir otra foto retrato
                      </div>
                    </div>
                  </div>
                </div>

                {/* Opening Intro Text */}
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Párrafo introductorio (en español)
                  </span>
                  <textarea
                    rows={5}
                    value={draft.introText}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, introText: e.target.value }))
                    }
                    placeholder="Escribe en español el resumen inicial dirigido a Chuck Lokey y la Junta Directiva de TMI..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </label>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab('actividades')}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Continuar a Actividades →
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: REGISTRO DE ACTIVIDADES */}
            {activeTab === 'actividades' && (
              <div className="space-y-5">
                {draft.sections.map((section, sIdx) => (
                  <div
                    key={section.id}
                    className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 pb-3 border-b border-stone-200">
                      <div className="flex-1 space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                          Sección regional #{sIdx + 1}
                        </span>
                        <input
                          type="text"
                          value={section.title}
                          onChange={(e) =>
                            updateSection(section.id, { title: e.target.value })
                          }
                          placeholder="Ej. Misión Teológica en Nicaragua y Honduras"
                          className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-semibold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => moveSection(sIdx, -1)}
                          disabled={sIdx === 0}
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Subir sección"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(sIdx, 1)}
                          disabled={sIdx === draft.sections.length - 1}
                          className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Bajar sección"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        {draft.sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSection(section.id)}
                            className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Eliminar sección"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Activities inside section */}
                    <div className="space-y-4">
                      {section.activities.map((act, aIdx) => (
                        <div
                          key={act.id}
                          className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-700">
                              Actividad {aIdx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveActivity(section.id, aIdx, -1)}
                                disabled={aIdx === 0}
                                className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                title="Mover arriba"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveActivity(section.id, aIdx, 1)}
                                disabled={aIdx === section.activities.length - 1}
                                className="p-1.5 rounded border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                title="Mover abajo"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeActivity(section.id, act.id)}
                                className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Eliminar actividad"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={act.dateLabel}
                              onChange={(e) =>
                                updateActivity(section.id, act.id, {
                                  dateLabel: e.target.value,
                                })
                              }
                              placeholder="Fecha (ej. 9 de agosto)"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <input
                              type="text"
                              value={act.location}
                              onChange={(e) =>
                                updateActivity(section.id, act.id, {
                                  location: e.target.value,
                                })
                              }
                              placeholder="Lugar (ej. Tegucigalpa, Honduras)"
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                          </div>

                          <input
                            type="text"
                            value={act.heading}
                            onChange={(e) =>
                              updateActivity(section.id, act.id, {
                                heading: e.target.value,
                              })
                            }
                            placeholder="Subtítulo opcional (ej. Celebración del Día de la Biblia)"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />

                          <textarea
                            rows={3}
                            value={act.body}
                            onChange={(e) =>
                              updateActivity(section.id, act.id, { body: e.target.value })
                            }
                            placeholder="Explicación en español de lo realizado, predicación, capacitación o entrega de Biblias..."
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={act.asBullet}
                                onChange={(e) =>
                                  updateActivity(section.id, act.id, {
                                    asBullet: e.target.checked,
                                  })
                                }
                                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                              />
                              <span>Mostrar con viñeta (•) en el PDF</span>
                            </label>

                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Subir foto(s)</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => {
                                  handleUploadActivityPhotos(
                                    section.id,
                                    act.id,
                                    e.target.files
                                  );
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          {/* Uploaded activity photos grid */}
                          {act.photos.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                              {act.photos.map((photo) => (
                                <div
                                  key={photo.id}
                                  className="rounded-lg border border-slate-200 bg-white overflow-hidden"
                                >
                                  <div className="relative h-32 bg-slate-100">
                                    <img
                                      src={photo.dataUrl}
                                      alt={photo.caption || 'Foto de actividad'}
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        removeActivityPhoto(section.id, act.id, photo.id)
                                      }
                                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer"
                                      title="Eliminar foto"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <input
                                    type="text"
                                    value={photo.caption}
                                    onChange={(e) =>
                                      updateActivityPhotoCaption(
                                        section.id,
                                        act.id,
                                        photo.id,
                                        e.target.value
                                      )
                                    }
                                    placeholder="Pie de foto opcional..."
                                    className="w-full px-2.5 py-1.5 text-xs border-t border-slate-200 focus:outline-none focus:bg-amber-50/40"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addActivity(section.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 hover:border-amber-500 text-xs font-semibold text-slate-700 hover:text-amber-800 bg-stone-50 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Agregar actividad en esta sección</span>
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addSection}
                  className="w-full py-3 rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-500 bg-white text-slate-700 hover:text-slate-900 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar nueva sección regional / tema</span>
                </button>
              </div>
            )}

            {/* TAB 3: PRIORIDADES Y ORACIÓN */}
            {activeTab === 'prioridades' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="border-b border-stone-200 pb-3">
                  <h2 className="font-serif text-lg font-bold text-slate-900">
                    Prioridades Estratégicas y Peticiones de Oración
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Aparecerán como lista numerada en su sección dedicada del informe para la Junta Directiva de TMI.
                  </p>
                </div>

                <div className="space-y-3">
                  {draft.priorities.map((prio, idx) => (
                    <div
                      key={prio.id}
                      className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Prioridad #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              priorities: prev.priorities.filter((p) => p.id !== prio.id),
                            }))
                          }
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                          title="Eliminar prioridad"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={prio.title}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            priorities: prev.priorities.map((p) =>
                              p.id === prio.id ? { ...p, title: e.target.value } : p
                            ),
                          }))
                        }
                        placeholder="Título corto (ej. Necesidad de vehículo misionero 4x4)"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <textarea
                        rows={2}
                        value={prio.description}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            priorities: prev.priorities.map((p) =>
                              p.id === prio.id
                                ? { ...p, description: e.target.value }
                                : p
                            ),
                          }))
                        }
                        placeholder="Explica la necesidad o petición de oración en español..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      priorities: [
                        ...prev.priorities,
                        { id: createUid('prio'), title: '', description: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar prioridad o petición</span>
                </button>
              </div>
            )}

            {/* TAB 4: PRÓXIMAS ACTIVIDADES */}
            {activeTab === 'proximas' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="border-b border-stone-200 pb-3">
                  <h2 className="font-serif text-lg font-bold text-slate-900">
                    Próximas Actividades
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Detalla mes a mes las conferencias, entregas de Biblias y viajes programados.
                  </p>
                </div>

                <div className="space-y-3">
                  {draft.upcomingActivities.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Actividad futura #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              upcomingActivities: prev.upcomingActivities.filter(
                                (u) => u.id !== item.id
                              ),
                            }))
                          }
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.monthLabel}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            upcomingActivities: prev.upcomingActivities.map((u) =>
                              u.id === item.id ? { ...u, monthLabel: e.target.value } : u
                            ),
                          }))
                        }
                        placeholder="Mes / lugar (ej. Septiembre en Nicaragua)"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            upcomingActivities: prev.upcomingActivities.map((u) =>
                              u.id === item.id ? { ...u, description: e.target.value } : u
                            ),
                          }))
                        }
                        placeholder="Descripción breve en español..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      upcomingActivities: [
                        ...prev.upcomingActivities,
                        { id: createUid('upc'), monthLabel: '', description: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Agregar próxima actividad</span>
                </button>
              </div>
            )}

            {/* TAB 5: GASTOS Y RECIBOS */}
            {activeTab === 'gastos' && (
              <ExpenseReportEditor
                sponsorLabel="TMI"
                expenses={draft.expenses || []}
                currency={draft.expenseCurrency || 'USD'}
                expenseNotes={draft.expenseNotes || ''}
                onChangeExpenses={(next) =>
                  setDraft((prev) => ({ ...prev, expenses: next }))
                }
                onChangeCurrency={(expenseCurrency) =>
                  setDraft((prev) => ({ ...prev, expenseCurrency }))
                }
                onChangeNotes={(expenseNotes) =>
                  setDraft((prev) => ({ ...prev, expenseNotes }))
                }
                onError={(msg) => setErrorMsg(msg)}
              />
            )}

            {/* TAB 6: ANEXO DE FOTOS */}
            {activeTab === 'anexo' && (
              <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 pb-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-900">
                      Anexo Fotográfico Adicional
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sube fotos extras de campo para incluirlas al final del PDF (como las páginas de galería de tu reporte).
                    </p>
                  </div>
                  <select
                    value={draft.appendixLayout}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        appendixLayout: e.target.value as '1-per-page' | '2-per-page',
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="1-per-page">1 foto grande por página</option>
                    <option value="2-per-page">2 fotos por página</option>
                  </select>
                </div>

                <input
                  ref={appendixInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleUploadAppendixPhotos(e.target.files);
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={() => appendixInputRef.current?.click()}
                  className="w-full border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl p-6 flex flex-col items-center justify-center gap-2 text-slate-600 hover:text-amber-700 bg-stone-50 transition-colors cursor-pointer"
                >
                  <Upload className="w-6 h-6" />
                  <span className="text-sm font-semibold">
                    Seleccionar una o varias fotografías adicionales
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Se optimizan automáticamente para que el PDF sea ligero y nítido
                  </span>
                </button>

                {draft.appendixPhotos.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {draft.appendixPhotos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                      >
                        <div className="relative h-44 bg-slate-100">
                          <img
                            src={photo.dataUrl}
                            alt={photo.caption || `Foto anexo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                appendixPhotos: prev.appendixPhotos.filter(
                                  (p) => p.id !== photo.id
                                ),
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
                            setDraft((prev) => ({
                              ...prev,
                              appendixPhotos: prev.appendixPhotos.map((p) =>
                                p.id === photo.id ? { ...p, caption: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="Pie de foto opcional en español..."
                          className="w-full px-3 py-2 text-xs border-t border-slate-200 focus:outline-none focus:bg-amber-50/40"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Sticky Export & Translation Panel */}
          <aside className="lg:col-span-4 lg:sticky lg:top-22 space-y-4">
            <div className="bg-slate-950 text-slate-100 rounded-2xl p-5 border border-slate-800 shadow-lg space-y-5">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                  Exportación PDF · TMI
                </span>
                <h3 className="font-serif text-lg font-bold text-white mt-0.5">
                  Listo para Junta Directiva
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Escribe y sube tus fotos en español. Al exportar en inglés se traduce automáticamente a <strong className="text-slate-200">inglés nativo americano</strong> sin menciones externas.
                </p>
              </div>

              {/* Compact Summary Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                  <div className="text-lg font-bold text-white">{stats.activities}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide">
                    Actividades
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                  <div className="text-lg font-bold text-amber-400">{stats.photos}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide">
                    Fotos
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 py-2.5 px-1">
                  <div className="text-lg font-bold text-white">{stats.expenses}</div>
                  <div className="text-[10px] text-slate-400 uppercase tracking-wide">
                    Gastos
                  </div>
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

              {/* Translation Status */}
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Languages className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="truncate text-slate-200">
                    {isTranslationFresh
                      ? 'Traducción EN al día'
                      : translated
                      ? 'Cambios pendientes de retraducir'
                      : 'Sin traducir aún'}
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

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={translateToEnglish}
                  disabled={isTranslating || isGeneratingPdf !== null}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isTranslating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Traduciendo al inglés nativo...</span>
                    </>
                  ) : (
                    <>
                      <Languages className="w-4 h-4 text-amber-400" />
                      <span>
                        {translated
                          ? 'Volver a traducir al Inglés (EE.UU.)'
                          : 'Traducir y revisar en Inglés (EE.UU.)'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf('en')}
                  disabled={isTranslating || isGeneratingPdf !== null}
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
                >
                  {isGeneratingPdf === 'en' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generando PDF en Inglés...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4" />
                      <span>Descargar PDF en Inglés (TMI)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPdf('es')}
                  disabled={isTranslating || isGeneratingPdf !== null}
                  className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-slate-900 disabled:opacity-60 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {isGeneratingPdf === 'es' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generando PDF en Español...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4" />
                      <span>Descargar PDF en Español</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
        </>
        )}
      </div>

      {/* Confirm Clear Modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              ¿Iniciar un nuevo reporte?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Se limpiarán todos los campos y fotografías del borrador actual. Si ya terminaste este mes, asegúrate de haber descargado tu PDF primero.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleResetDraft}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
              >
                Sí, limpiar todo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Editable English Translation Review Modal */}
      {showReviewModal && translated && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-base font-bold">
                  Revisión de Inglés Nativo Americano (TMI)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Puedes ajustar cualquier palabra o frase antes de generar el PDF final.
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

            <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Period</span>
                  <input
                    type="text"
                    value={translated.periodLabel}
                    onChange={(e) =>
                      setTranslated((prev) =>
                        prev ? { ...prev, periodLabel: e.target.value } : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Salutation</span>
                  <input
                    type="text"
                    value={translated.salutation}
                    onChange={(e) =>
                      setTranslated((prev) =>
                        prev ? { ...prev, salutation: e.target.value } : prev
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">
                  Opening Summary
                </span>
                <textarea
                  rows={4}
                  value={translated.introText}
                  onChange={(e) =>
                    setTranslated((prev) =>
                      prev ? { ...prev, introText: e.target.value } : prev
                    )
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm leading-relaxed"
                />
              </label>

              {translated.sections.map((sec, sIdx) => (
                <div
                  key={sec.id}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
                >
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) =>
                      setTranslated((prev) => {
                        if (!prev) return prev;
                        const sections = prev.sections.map((s, idx) =>
                          idx === sIdx ? { ...s, title: e.target.value } : s
                        );
                        return { ...prev, sections };
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-sm"
                  />
                  {sec.activities.map((act, aIdx) => (
                    <div key={act.id} className="space-y-1.5 pl-2 border-l-2 border-amber-400">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={act.dateLabel}
                          onChange={(e) =>
                            setTranslated((prev) => {
                              if (!prev) return prev;
                              const sections = prev.sections.map((s, i) =>
                                i !== sIdx
                                  ? s
                                  : {
                                      ...s,
                                      activities: s.activities.map((a, j) =>
                                        j === aIdx ? { ...a, dateLabel: e.target.value } : a
                                      ),
                                    }
                              );
                              return { ...prev, sections };
                            })
                          }
                          className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={act.location}
                          onChange={(e) =>
                            setTranslated((prev) => {
                              if (!prev) return prev;
                              const sections = prev.sections.map((s, i) =>
                                i !== sIdx
                                  ? s
                                  : {
                                      ...s,
                                      activities: s.activities.map((a, j) =>
                                        j === aIdx ? { ...a, location: e.target.value } : a
                                      ),
                                    }
                              );
                              return { ...prev, sections };
                            })
                          }
                          className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={act.body}
                        onChange={(e) =>
                          setTranslated((prev) => {
                            if (!prev) return prev;
                            const sections = prev.sections.map((s, i) =>
                              i !== sIdx
                                ? s
                                : {
                                    ...s,
                                    activities: s.activities.map((a, j) =>
                                      j === aIdx ? { ...a, body: e.target.value } : a
                                    ),
                                  }
                            );
                            return { ...prev, sections };
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs leading-relaxed"
                      />
                    </div>
                  ))}
                </div>
              ))}

              {translated.priorities.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Strategic Priorities & Prayer Requests
                  </h4>
                  {translated.priorities.map((p, idx) => (
                    <div key={p.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={p.title}
                        onChange={(e) =>
                          setTranslated((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              priorities: prev.priorities.map((item, j) =>
                                j === idx ? { ...item, title: e.target.value } : item
                              ),
                            };
                          })
                        }
                        className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
                      />
                      <input
                        type="text"
                        value={p.description}
                        onChange={(e) =>
                          setTranslated((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              priorities: prev.priorities.map((item, j) =>
                                j === idx
                                  ? { ...item, description: e.target.value }
                                  : item
                              ),
                            };
                          })
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              {translated.upcomingActivities.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Upcoming Activities
                  </h4>
                  {translated.upcomingActivities.map((u, idx) => (
                    <div key={u.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={u.monthLabel}
                        onChange={(e) =>
                          setTranslated((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              upcomingActivities: prev.upcomingActivities.map((item, j) =>
                                j === idx ? { ...item, monthLabel: e.target.value } : item
                              ),
                            };
                          })
                        }
                        className="px-2.5 py-1.5 rounded border border-slate-300 text-xs font-medium"
                      />
                      <input
                        type="text"
                        value={u.description}
                        onChange={(e) =>
                          setTranslated((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              upcomingActivities: prev.upcomingActivities.map((item, j) =>
                                j === idx
                                  ? { ...item, description: e.target.value }
                                  : item
                              ),
                            };
                          })
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-stone-200 bg-stone-50 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer"
              >
                Guardar cambios y cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowReviewModal(false);
                  handleDownloadPdf('en');
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                <span>Descargar PDF en Inglés</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
