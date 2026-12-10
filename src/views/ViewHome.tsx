import React, { useState, useEffect } from 'react';
import {
  Globe,
  Building2,
  MapPin,
  MessageCircle,
  CheckCircle2,
  ArrowRight,
  BookMarked,
  Calendar,
  Mail,
  Heart,
  History,
  User,
  Clock,
  BookOpen,
  Share2,
  Check,
  PlayCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  INSTITUTION_INFO,
  PHYSICAL_BRANCHES,
  ACADEMIC_PROGRAMS,
  CONFERENCES_DATA,
  PAST_CONFERENCES_DATA,
  buildWhatsAppUrl,
} from '../data/academyData';
import { EnrollmentSubmission, ConferenceEvent } from '../types';
import { TierraBibliaCourseModal } from '../components/TierraBibliaCourseModal';
import { ConferenceCourseDetailModal, SpecialConferenceModalId } from '../components/ConferenceCourseDetailModal';
import { HistoriaBibliaRequestModal } from '../components/HistoriaBibliaRequestModal';
import iaFeCristianaBg from '../assets/images/ia_fe_cristiana_1794698078051.jpg';

interface ViewHomeProps {
  onNavigateToProgramas: () => void;
  onNavigateToQuienesSomos: () => void;
  onNavigateToFacultad: () => void;
  onNavigateToAliados: () => void;
  onNavigateToProyectos: () => void;
  onOpenDonation: () => void;
  onOpenEnrollment: () => void;
  onOpenPastConferences: () => void;
  onRegisterConference: (conf: ConferenceEvent) => void;
  onFormSubmit: (data: EnrollmentSubmission) => void;
}

export const ViewHome: React.FC<ViewHomeProps> = ({
  onNavigateToProgramas,
  onNavigateToQuienesSomos,
  onNavigateToFacultad,
  onNavigateToAliados,
  onNavigateToProyectos,
  onOpenDonation,
  onOpenPastConferences,
  onRegisterConference,
  onFormSubmit,
}) => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    country: 'Nicaragua',
    city: '',
    programId: ACADEMIC_PROGRAMS[0].id,
    churchName: '',
    notes: '',
  });

  const [isSuccess, setIsSuccess] = useState(false);
  const [confFilter, setConfFilter] = useState<'Enero 2027' | 'Febrero 2027' | 'Marzo 2027' | 'all'>('Enero 2027');
  const [showHistoricalPast, setShowHistoricalPast] = useState(false);
  const [isTierraBibliaOpen, setIsTierraBibliaOpen] = useState(() => window.location.hash === '#tierra-de-la-biblia');
  const [specialModalId, setSpecialModalId] = useState<SpecialConferenceModalId>(() => {
    if (window.location.hash === '#ia-sabiduria-eterna') return 'conf-ia-sabiduria-eterna';
    if (window.location.hash === '#principios-liderazgo-ministerial') return 'conf-managua-feb-2027';
    return null;
  });
  const [isHistoriaBibliaOpen, setIsHistoriaBibliaOpen] = useState(false);
  const [sharedWestminsterCopied, setSharedWestminsterCopied] = useState(false);
  const [sharedIaCopied, setSharedIaCopied] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#tierra-de-la-biblia') {
        setIsTierraBibliaOpen(true);
      } else if (window.location.hash === '#ia-sabiduria-eterna') {
        setSpecialModalId('conf-ia-sabiduria-eterna');
      } else if (window.location.hash === '#principios-liderazgo-ministerial') {
        setSpecialModalId('conf-managua-feb-2027');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleShareWestminster = async () => {
    const shareUrl = 'https://academiabiblica.net/#catecismo-westminster';
    const shareText = `📖 Curso Virtual Asincrónico: Catecismo Menor de Westminster — Pastor Isaías Martínez\nDisponible Siempre · Videos Grabados Asincrónico · Libro PDF Gratis ($0)\nMás información aquí: ${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Catecismo Menor de Westminster — Academia Bíblica El Evangelio',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setSharedWestminsterCopied(true);
    setTimeout(() => setSharedWestminsterCopied(false), 2500);
  };

  const handleShareIaConference = async () => {
    const shareUrl = 'https://academiabiblica.net/#ia-sabiduria-eterna';
    const shareText = `✨ GRAN CONFERENCIA: La Inteligencia artificial — ¿Cómo usar la tecnología para la gloria de Dios?\nMaestro: Pastor Isaías Martínez · Nicaragua y El Salvador · De 8:00 a 10:00 (2 horas)\n🎁 Incluye Certificado de participación y cada participante recibirá una App de inteligencia artificial para su negocio o ministerio (valorado en $1,250 dólares).\nVer detalles e inscribirse aquí: ${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Gran Conferencia: La Inteligencia artificial — Academia Bíblica El Evangelio',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setSharedIaCopied(true);
    setTimeout(() => setSharedIaCopied(false), 2500);
  };

  const upcomingConferences = CONFERENCES_DATA.filter((conf) => conf.status !== 'Realizada');
  const realizedConferences = CONFERENCES_DATA.filter((conf) => conf.status === 'Realizada');

  const filteredConferences = upcomingConferences.filter((conf) => {
    if (confFilter === 'all') return true;
    const [monthWord, yearWord] = confFilter.toLowerCase().split(' ');
    return conf.date.toLowerCase().includes(monthWord) && (!yearWord || conf.date.includes(yearWord));
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.phone) return;

    const programObj = ACADEMIC_PROGRAMS.find((p) => p.id === formData.programId);
    const programName = programObj ? programObj.title : formData.programId;

    const waMessage =
`*Consulta de Inscripción - Academia Bíblica El Evangelio*
👤 *Nombre:* ${formData.fullName}
📱 *Teléfono:* ${formData.phone}
${formData.email ? `📧 *Correo:* ${formData.email}\n` : ''}📍 *Ubicación:* ${formData.city ? `${formData.city}, ` : ''}${formData.country}
📖 *Programa de Interés:* ${programName}
⛪ *Iglesia / Ministerio:* ${formData.churchName || 'No especificado'}
${formData.notes ? `💬 *Consulta:* ${formData.notes}\n` : ''}
_Enviado desde academiabiblica.net_`;

    window.open(buildWhatsAppUrl(waMessage), '_blank', 'noopener,noreferrer');
    onFormSubmit(formData);
    setIsSuccess(true);
    setTimeout(() => setIsSuccess(false), 4500);
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen w-full max-w-full overflow-x-hidden">

      {/* 1. HERO SECTION (Sobrio, sin exceso de botones ni micro-etiquetas) */}
      <section className="relative overflow-hidden py-14 lg:py-24 border-b border-slate-800/80 bg-slate-950 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-widest text-amber-400 uppercase">
                <span>{INSTITUTION_INFO.name}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400 font-normal">Centroamérica</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight text-balance">
                Formación Bíblica y Ministerial al Alcance de Todos
              </h1>

              <p className="text-sm sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
                Llevando enseñanza bíblica sólida y contextualizada a las zonas más remotas de Centroamérica.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-1 text-xs sm:text-sm text-slate-300">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>10% Teoría en video · 90% Práctica mensual</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Estudio por correspondencia con folletos</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>6 Sedes Físicas Oficiales en Centroamérica</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Acreditación nacional e internacional</span>
                </div>
              </div>

              {/* Solo 2 acciones claras y jerárquicas */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  onClick={onNavigateToProgramas}
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Ver Programas Académicos</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={onOpenDonation}
                  className="px-5 py-3 rounded-xl border border-slate-700 hover:border-amber-400/60 text-slate-200 hover:text-amber-300 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Heart className="w-3.5 h-3.5 text-amber-400" />
                  <span>Apoyar al Ministerio</span>
                </button>
              </div>

              {/* Scripture Anchor */}
              <div className="pt-5 border-t border-slate-800/80 flex items-start gap-3 max-w-xl">
                <BookMarked className="w-4 h-4 text-amber-400/80 shrink-0 mt-1" />
                <div className="text-xs sm:text-sm text-slate-400 italic leading-relaxed">
                  <span>"{INSTITUTION_INFO.biblicalVerse.text}"</span>
                  <span className="block not-italic font-semibold text-amber-400 mt-1">
                    — {INSTITUTION_INFO.biblicalVerse.reference}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Fotografía editorial de Centroamérica sin micro-tarjetas recargadas */}
            <div className="lg:col-span-5 flex justify-center w-full">
              <div className="w-full max-w-md rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/70 shadow-2xl">
                <div className="relative aspect-[4/3] bg-slate-950">
                  <img
                    src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80"
                    alt="Centroamérica y sus paisajes montañosos"
                    className="w-full h-full object-cover"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                  <div className="absolute bottom-4 inset-x-5 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-amber-400 block">
                      Presencia Regional
                    </span>
                    <span className="font-serif font-bold text-white block text-lg">
                      5 Países · 6 Sedes Oficiales
                    </span>
                  </div>
                </div>
                <div className="px-5 py-3.5 text-xs text-slate-300 border-t border-slate-800/80 leading-relaxed">
                  Ahuachapán · Chinandega · Tipitapa · Tacaná · San Lorenzo · Cartago
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 2. NUESTRAS SEDES OFICIALES FÍSICAS (Superficie clara y tarjetas limpias sobre fotografía) */}
      <section className="py-16 lg:py-24 border-b border-stone-200 bg-[#FBF9F5] text-stone-900 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="max-w-2xl mx-auto text-center mb-12 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-800 uppercase">
              <Building2 className="w-4 h-4 text-amber-700" />
              <span>Sedes Presenciales</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900 text-balance">
              Nuestras Sedes Oficiales Físicas
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              Centros de estudio y encuentro mensual en comunidades rurales y urbanas de Centroamérica.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PHYSICAL_BRANCHES.map((branch) => (
              <div
                key={branch.id}
                className="rounded-2xl overflow-hidden border border-stone-200 bg-white hover:border-amber-600/50 transition-colors flex flex-col justify-between group"
              >
                {/* Fotografía limpia con únicamente País y Ciudad */}
                <div className="relative aspect-[16/10] bg-stone-900 overflow-hidden">
                  <img
                    src={branch.ruralImage}
                    alt={`Zona rural de ${branch.fullLocation}`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute bottom-3.5 inset-x-4">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-amber-300 block">
                      {branch.country}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-white leading-snug">
                      {branch.city}
                    </h3>
                  </div>
                </div>

                {/* Pie limpio fuera de la foto */}
                <div className="p-4 sm:p-5 flex items-center justify-between gap-3 border-t border-stone-100">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-stone-700 truncate">
                      {branch.type}
                    </p>
                    <p className="text-[11px] text-stone-500 truncate mt-0.5">
                      {branch.fullLocation}
                    </p>
                  </div>
                  <a
                    href={buildWhatsAppUrl(`Hola, deseo consultar sobre los horarios y actividades en la sede física de ${branch.fullLocation}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-bold text-amber-800 hover:text-amber-600 inline-flex items-center gap-1 whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
                  >
                    <span>Consultar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <p className="text-xs sm:text-sm text-stone-600">
              <strong className="text-stone-900">¿Deseas habilitar una sede en tu congregación?</strong> Coordinamos con pastores locales para abrir nuevas sedes en áreas rurales.
            </p>
            <a
              href={buildWhatsAppUrl("Hola, soy pastor y me interesa solicitar la apertura de una sede de la Academia Bíblica El Evangelio en mi congregación.")}
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Solicitar Sede</span>
            </a>
          </div>

        </div>
      </section>

      {/* 3. LA URGENCIA DE NUESTRA MISIÓN (Respiro editorial en tono piedra cálido) */}
      <section className="py-16 lg:py-24 border-b border-stone-200 bg-[#F3EFE8] text-stone-900 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-stone-300/80 shadow-lg bg-stone-200">
                <img
                  src="https://raw.githubusercontent.com/gospelsocietymission/Academia-El-Evangelio/main/fotoscomun/pastoresmontana.jpeg"
                  alt="Pastores de zonas montañosas y comunidades rurales"
                  className="w-full h-auto max-h-[420px] object-cover block"
                  loading="lazy"
                />
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-800 uppercase">
                <Heart className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Llamado al Campo</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-stone-900 leading-tight text-balance">
                La urgencia de nuestra misión
              </h2>
              <p className="text-sm sm:text-base text-stone-700 leading-relaxed max-w-prose">
                Por más de dos décadas, hemos visto pastores de zonas montañosas y comunidades rurales servir fielmente sin haber tenido jamás la oportunidad de asistir a un seminario formal. La Academia Bíblica El Evangelio nació para responder a ese clamor: llevar la mejor teología con sencillez, profundidad y calidez al corazón de cada comunidad.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsHistoriaBibliaOpen(true)}
                  className="inline-flex items-center gap-3 px-6 py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider shadow transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Solicita Gratis: La historia de la Biblia en Español</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRÓXIMAS CONFERENCIAS (Fondo blanco limpio, 1 mes por defecto y tarjetas depuradas) */}
      <section className="py-16 lg:py-24 border-b border-stone-200 bg-white text-stone-900 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-800 uppercase">
                <Calendar className="w-4 h-4 text-amber-700" />
                <span>Agenda Ministerial 2027</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900">
                Próximas Conferencias
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Calendario oficial por mes en Nicaragua, El Salvador, Honduras, Costa Rica y Guatemala.
              </p>
            </div>

            <button
              type="button"
              onClick={() => document.getElementById('conferencias-pasadas-realizadas')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-amber-700 transition-colors cursor-pointer self-start md:self-auto underline-offset-4 hover:underline"
            >
              <History className="w-4 h-4 text-amber-700" />
              <span>Ver Conferencias Realizadas</span>
            </button>
          </div>

          {/* Gran Conferencia Destacada: Inteligencia artificial (único ancla visual oscuro de la sección) */}
          <div id="ia-sabiduria-eterna" className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-xl text-slate-100">
            <img
              src={iaFeCristianaBg}
              alt="Inteligencia artificial, sabiduría eterna y fe cristiana"
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/90 to-slate-950/80" />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 flex justify-center">
                <div className="w-full max-w-[260px] aspect-[4/3.6] rounded-xl overflow-hidden border border-amber-400/50 shadow-xl bg-slate-950">
                  <img
                    src="https://raw.githubusercontent.com/gospelsocietymission/Academia-El-Evangelio/main/fotoscomun/iacristiano.jpeg"
                    alt="Inteligencia artificial, sabiduría eterna y fe cristiana"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <p className="text-xs text-amber-300 font-medium tracking-wide">
                  Abierto a todo público · Cupo máx. 30 personas · Fechas pendientes
                </p>

                <h3 className="font-serif space-y-1">
                  <span className="block text-xl sm:text-3xl font-bold text-amber-300 leading-tight">
                    Gran Conferencia: La Inteligencia artificial
                  </span>
                  <span className="block text-base sm:text-xl font-medium text-white">
                    ¿Cómo usar la tecnología para la gloria de Dios?
                  </span>
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                  Aprenderemos que toda capacidad humana proviene de la gracia común de Dios; el cristiano puede abrazar la inteligencia artificial con gratitud, sabiduría y propósito evangelístico.
                </p>

                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-300">
                  <span><strong className="text-white">Maestro:</strong> Pastor Isaías Martínez</span>
                  <span><strong className="text-white">Lugar:</strong> Nicaragua y El Salvador</span>
                  <span><strong className="text-white">Duración:</strong> 2 horas (8:00 a 10:00)</span>
                  <span><strong className="text-white">Beneficio:</strong> Certificado + App IA ($1,250)</span>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setSpecialModalId('conf-ia-sabiduria-eterna')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Detalles e Inscripción</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareIaConference}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    {sharedIaCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Enlace copiado</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Pestañas de Mes (inicia en Enero 2027 para no saturar con todos los meses a la vez) */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1.5 bg-stone-100 rounded-xl border border-stone-200">
            <button
              onClick={() => setConfFilter('Enero 2027')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                confFilter === 'Enero 2027'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Enero 2027
            </button>
            <button
              onClick={() => setConfFilter('Febrero 2027')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                confFilter === 'Febrero 2027'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Febrero 2027
            </button>
            <button
              onClick={() => setConfFilter('Marzo 2027')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                confFilter === 'Marzo 2027'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Marzo 2027
            </button>
            <button
              onClick={() => setConfFilter('all')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                confFilter === 'all'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Todos ({upcomingConferences.length})
            </button>
          </div>

          {/* Listado limpio de conferencias del mes seleccionado */}
          <div className="space-y-10">
            {(() => {
              const monthSections: { label: string; items: ConferenceEvent[] }[] = [];
              if (confFilter === 'all') {
                const eneroItems = filteredConferences.filter((c) => c.date.toLowerCase().includes('enero'));
                const febreroItems = filteredConferences.filter((c) => c.date.toLowerCase().includes('febrero'));
                const marzoItems = filteredConferences.filter((c) => c.date.toLowerCase().includes('marzo'));
                if (eneroItems.length) monthSections.push({ label: 'Enero 2027', items: eneroItems });
                if (febreroItems.length) monthSections.push({ label: 'Febrero 2027', items: febreroItems });
                if (marzoItems.length) monthSections.push({ label: 'Marzo 2027', items: marzoItems });
              } else {
                monthSections.push({ label: confFilter, items: filteredConferences });
              }

              return monthSections.map((section) => {
                const total = section.items.length;
                const gridClasses =
                  total === 4 || total === 2
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                    : total === 1
                      ? 'grid grid-cols-1 max-w-xl gap-6'
                      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

                return (
                  <div key={section.label} className="space-y-5">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                      <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900">
                        {section.label}
                      </h3>
                      <span className="text-xs font-medium text-stone-500">
                        {section.items.length} {section.items.length === 1 ? 'Evento' : 'Eventos'}
                      </span>
                    </div>

                    <div className={gridClasses}>
                      {section.items.map((conf) => (
                        <div
                          key={conf.id}
                          className="p-6 rounded-2xl bg-[#FBF9F5] border border-stone-200 hover:border-amber-600/40 flex flex-col justify-between space-y-5 transition-colors"
                        >
                          <div className="space-y-3">
                            {/* Metadatos limpios sin cápsulas */}
                            <div className="text-xs font-medium text-stone-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="text-amber-800 font-semibold">{conf.date}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-stone-700">{conf.country}</span>
                              {conf.status && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-rose-700 font-semibold">{conf.status}</span>
                                </>
                              )}
                            </div>

                            <h4 className="font-serif font-bold text-stone-900 text-lg leading-snug">
                              {conf.title}
                            </h4>

                            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-3">
                              {conf.description}
                            </p>

                            <div className="pt-3 border-t border-stone-200/80 space-y-1.5 text-xs text-stone-600">
                              <div className="flex items-start gap-2">
                                <User className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                <span className="text-stone-800 font-medium">{conf.speakers}</span>
                              </div>
                              <div className="flex items-start gap-2">
                                <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                <span>{conf.location}</span>
                              </div>
                              <div className="flex items-start gap-2">
                                <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                <span>{conf.time}</span>
                              </div>
                            </div>
                          </div>

                          {/* 1 sola acción principal por tarjeta (con enlace discreto de detalles en Costa Rica) */}
                          {conf.id === 'conf-ahuachapan-enero-2027' ? (
                            <button
                              onClick={() => setIsTierraBibliaOpen(true)}
                              className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>Ver Contenido del Curso</span>
                            </button>
                          ) : conf.id === 'conf-cartago-escrituras-feb-2027' ? (
                            <div className="space-y-2.5 text-center">
                              <a
                                href={`https://wa.me/50688566935?text=${encodeURIComponent('Hola, deseo inscribirme en "¿Cómo nos Llegaron las Sagradas Escrituras en Español?" (14 de Enero, 2027 en Cartago, Costa Rica) con el Pastor Isaías Martínez.')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>WhatsApp (+506 8856 6935)</span>
                              </a>
                              <button
                                onClick={() => setSpecialModalId(conf.id as SpecialConferenceModalId)}
                                className="text-xs font-semibold text-stone-700 hover:text-amber-700 underline-offset-4 hover:underline cursor-pointer inline-flex items-center gap-1"
                              >
                                <span>Ver contenido del curso</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          ) : conf.id === 'conf-cartago-israel-feb-2027' ? (
                            <div className="space-y-2.5 text-center">
                              <a
                                href={`https://wa.me/50688566935?text=${encodeURIComponent('Hola, deseo inscribirme en el curso "La Tierra de Israel — Costa Rica" (23 de Enero al 2 de Febrero, 2027 en Cartago, Costa Rica) con el Dr. Joe Fitzpatrick.')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>WhatsApp (+506 8856 6935)</span>
                              </a>
                              <button
                                onClick={() => setSpecialModalId(conf.id as SpecialConferenceModalId)}
                                className="text-xs font-semibold text-stone-700 hover:text-amber-700 underline-offset-4 hover:underline cursor-pointer inline-flex items-center gap-1"
                              >
                                <span>Ver contenido del curso</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          ) : conf.id === 'conf-managua-feb-2027' ? (
                            <button
                              onClick={() => setSpecialModalId('conf-managua-feb-2027')}
                              className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>Ver Contenido de la Conferencia</span>
                            </button>
                          ) : (
                            conf.id !== 'conf-nicaragua-reynaldo-enero-2027' &&
                            conf.id !== 'conf-tacana-guatemala-feb-2027' && (
                              <button
                                onClick={() => onRegisterConference(conf)}
                                className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Inscribirme por WhatsApp</span>
                              </button>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
          </div>

        </div>
      </section>

      {/* 5. CONFERENCIAS PASADAS Y REALIZADAS (4 tarjetas recientes visibles + trayectoria 2004-2025 colapsable) */}
      <section id="conferencias-pasadas-realizadas" className="py-16 lg:py-24 border-b border-stone-200 bg-[#F8F5EF] text-stone-900 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-800 uppercase">
                <History className="w-4 h-4 text-amber-700" />
                <span>Memoria Ministerial · 2004 – 2026</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-stone-900">
                Conferencias Pasadas y Realizadas
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Registro de jornadas bíblicas y seminarios ya realizados en Centroamérica.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenPastConferences}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700 hover:text-amber-700 transition-colors cursor-pointer self-start md:self-auto underline-offset-4 hover:underline"
            >
              <span>Abrir Archivo Completo (2004 - Presente)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {realizedConferences.map((conf) => (
              <div
                key={conf.id}
                className="p-6 rounded-2xl bg-white border border-stone-200 hover:border-amber-600/40 flex flex-col justify-between space-y-5 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-stone-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-amber-800 font-semibold">{conf.date}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-700">{conf.country}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-semibold">{conf.status}</span>
                  </div>

                  <h3 className="font-serif font-bold text-stone-900 text-lg leading-snug">
                    {conf.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    {conf.description}
                  </p>

                  <div className="pt-2 border-t border-stone-100 text-xs text-stone-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-medium text-stone-800">{conf.speakers}</span>
                    <span aria-hidden="true">·</span>
                    <span>{conf.location}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSpecialModalId(conf.id as SpecialConferenceModalId)}
                  className="w-full py-2.5 px-4 rounded-xl border border-stone-300 hover:border-amber-600 text-stone-800 hover:text-amber-800 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Ver Contenido del Curso</span>
                </button>
              </div>
            ))}
          </div>

          {/* Trayectoria histórica colapsable para no saturar */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowHistoricalPast((prev) => !prev)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-stone-300 hover:border-amber-600 text-stone-800 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-amber-700" />
              <span>
                {showHistoricalPast
                  ? 'Ocultar trayectoria histórica (2004 – 2025)'
                  : `Ver trayectoria histórica (2004 – 2025 · ${PAST_CONFERENCES_DATA.length} hitos)`}
              </span>
              {showHistoricalPast ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showHistoricalPast && (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {PAST_CONFERENCES_DATA.map((conf, idx) => (
                  <div
                    key={conf.id}
                    className={`p-5 rounded-xl bg-white border border-stone-200 space-y-1.5 ${
                      idx === PAST_CONFERENCES_DATA.length - 1 ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="text-xs font-medium text-stone-500 flex flex-wrap items-center gap-2">
                      <span className="font-bold text-amber-800">Año {conf.year}</span>
                      <span aria-hidden="true">·</span>
                      <span>{conf.location}</span>
                    </div>
                    <h4 className="font-serif font-bold text-stone-900 text-base">
                      {conf.title}
                    </h4>
                    <p className="text-xs text-stone-600 italic">
                      Tema: {conf.theme}
                    </p>
                    <p className="text-xs text-stone-500 pt-1">
                      Expositores: {conf.speaker}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. ENSEÑANZAS EN VIDEO ASINCRÓNICO (AL FINAL DE LA PÁGINA DE PRESENTACIÓN) */}
      <section id="ensenanzas-video-asincronico" className="py-16 lg:py-24 border-b border-slate-800 bg-slate-900 text-slate-100 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-400 uppercase">
              <PlayCircle className="w-4 h-4 text-amber-400" />
              <span>Estudio Virtual Permanente</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-white">
              Enseñanzas en Video Asincrónico
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Programas de enseñanza grabados y disponibles en todo momento para estudiar a tu propio ritmo desde cualquier lugar.
            </p>
          </div>

          {/* Curso Permanente Destacado: Catecismo Menor de Westminster */}
          <div id="catecismo-westminster" className="relative rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl">
            <img
              src="https://raw.githubusercontent.com/gospelsocietymission/Academia-El-Evangelio/main/fotoscomun/paisaje.jpeg"
              alt="Paisaje de campo - Catecismo Menor de Westminster"
              className="absolute inset-0 w-full h-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/90 to-slate-950/85" />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-4 flex flex-col items-center text-center">
                <div className="w-full max-w-[260px] aspect-[4/4.2] rounded-xl overflow-hidden border border-amber-400/50 shadow-xl bg-slate-950">
                  <img
                    src="https://raw.githubusercontent.com/gospelsocietymission/Academia-El-Evangelio/main/fotoscomun/isaiasdandoclases.jpeg"
                    alt="Pastor Isaías Martínez impartiendo el Catecismo Menor de Westminster"
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                </div>
                <div className="mt-3">
                  <h4 className="font-serif text-base font-bold text-white">
                    Pastor Isaías Martínez
                  </h4>
                  <span className="text-xs text-amber-300 block">
                    Disponible Siempre · Curso Asincrónico
                  </span>
                </div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <p className="text-xs font-medium text-amber-300 tracking-wide">
                  Disponible Siempre · Virtual · Videos Grabados Asincrónico
                </p>

                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white leading-tight">
                  Catecismo Menor de Westminster
                </h3>

                <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                  Estudiar el Catecismo Menor de Westminster de 1647 de la Asamblea de Westminster, te ofrece un resumen claro, sistemático y bíblico de la doctrina cristiana. A través de sus 107 preguntas y respuestas, lo aprenderemos de forma dinámica y práctica.
                </p>

                <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-300">
                  <span><strong className="text-white">Maestro:</strong> Pastor Isaías Martínez</span>
                  <span><strong className="text-white">Lugar:</strong> Virtual videos grabados Asincrónico</span>
                  <span><strong className="text-white">Fecha:</strong> Disponible Siempre</span>
                  <span><strong className="text-white">Costo del curso:</strong> Confirmar en la inscripción</span>
                  <span className="sm:col-span-2">
                    <strong className="text-white">Costo de Material:</strong> • Libro PDF Gratis: <strong className="text-emerald-300">$0</strong> (resúmenes de lo aprendido)
                  </span>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <a
                    href={buildWhatsAppUrl("Hola, deseo inscribirme en el curso virtual asincrónico 'Catecismo Menor de Westminster' y confirmar el costo de inscripción con el Pastor Isaías Martínez.")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Inscribirme al Curso</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleShareWestminster}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    {sharedWestminsterCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">Contenido copiado</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Compartir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FORMULARIO DE CONTACTO DIRECTO A WHATSAPP Y FOOTER */}
      <footer className="pt-16 pb-12 bg-slate-950 text-slate-100 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800/80">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-semibold text-amber-400 uppercase tracking-widest block">
                Atención Pastoral Directa
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                Comunícate con Nosotros
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Respondemos tus consultas de forma directa a través de nuestro WhatsApp pastoral oficial.
              </p>

              <a
                href={buildWhatsAppUrl(INSTITUTION_INFO.whatsappText)}
                target="_blank"
                rel="noreferrer"
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 flex items-center gap-3 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-700/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-emerald-400 text-[11px] font-semibold uppercase block">
                    WhatsApp Pastoral Directo
                  </span>
                  <span className="text-white font-bold text-base">
                    {INSTITUTION_INFO.phone}
                  </span>
                </div>
              </a>

              <div className="pt-2 space-y-2 text-xs text-slate-400">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={`mailto:${INSTITUTION_INFO.email}`} className="text-slate-300 hover:text-amber-300 break-all">
                    {INSTITUTION_INFO.email}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-amber-400 shrink-0" />
                  <a href={INSTITUTION_INFO.officialUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline">
                    {INSTITUTION_INFO.domain}
                  </a>
                </div>
              </div>

              <button
                onClick={onOpenDonation}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer pt-1 underline-offset-4 hover:underline"
              >
                <Heart className="w-3.5 h-3.5 text-amber-400" />
                <span>Apoyar al Ministerio con una Donación</span>
              </button>
            </div>

            <div className="lg:col-span-7 bg-slate-900/70 p-6 sm:p-8 rounded-2xl border border-slate-800">
              <h4 className="font-serif text-lg font-bold text-white mb-1">
                Formulario de Consulta e Inscripción
              </h4>
              <p className="text-xs text-slate-400 mb-5">
                Envía tus datos y se abrirá automáticamente en WhatsApp al <strong>{INSTITUTION_INFO.phone}</strong>.
              </p>

              {isSuccess ? (
                <div className="py-8 text-center space-y-2 bg-slate-950 p-6 rounded-xl border border-emerald-500/30">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-white">¡Abriendo WhatsApp!</p>
                  <p className="text-xs text-slate-300">Gracias por tu consulta a la Academia Bíblica El Evangelio.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Nombre Completo *</label>
                      <input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="Tu nombre completo"
                        className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Teléfono / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+505 / +503 7000-0000"
                        className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">País</label>
                      <select
                        value={formData.country}
                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                        className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      >
                        <option value="Nicaragua">Nicaragua</option>
                        <option value="El Salvador">El Salvador</option>
                        <option value="Guatemala">Guatemala</option>
                        <option value="Honduras">Honduras</option>
                        <option value="Costa Rica">Costa Rica</option>
                        <option value="Otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">Programa</label>
                      <select
                        value={formData.programId}
                        onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                        className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                      >
                        {ACADEMIC_PROGRAMS.map((p) => (
                          <option key={p.id} value={p.id}>{p.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Consulta o Mensaje</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Escribe tu consulta..."
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow cursor-pointer transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar a WhatsApp ({INSTITUTION_INFO.phone})</span>
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} Academia Bíblica El Evangelio. Derechos reservados de la institución.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-5 text-xs">
              <button onClick={onNavigateToProgramas} className="hover:text-slate-300 cursor-pointer">Programas</button>
              <button onClick={onNavigateToQuienesSomos} className="hover:text-slate-300 cursor-pointer">Quiénes Somos</button>
              <button onClick={onNavigateToFacultad} className="hover:text-slate-300 cursor-pointer">Facultad Invitada</button>
              <button onClick={onNavigateToAliados} className="hover:text-slate-300 cursor-pointer">Aliados</button>
              <button onClick={onNavigateToProyectos} className="hover:text-slate-300 cursor-pointer">Proyectos</button>
              <button onClick={onOpenDonation} className="text-amber-400 hover:text-amber-300 cursor-pointer">Donar</button>
            </div>
          </div>

        </div>
      </footer>

      <TierraBibliaCourseModal
        isOpen={isTierraBibliaOpen}
        onClose={() => setIsTierraBibliaOpen(false)}
      />

      <ConferenceCourseDetailModal
        modalId={specialModalId}
        onClose={() => {
          setSpecialModalId(null);
          if (
            window.location.hash === '#principios-liderazgo-ministerial' ||
            window.location.hash === '#ia-sabiduria-eterna'
          ) {
            window.history.replaceState(null, '', '#inicio');
          }
        }}
      />

      <HistoriaBibliaRequestModal
        isOpen={isHistoriaBibliaOpen}
        onClose={() => setIsHistoriaBibliaOpen(false)}
      />

    </div>
  );
};
