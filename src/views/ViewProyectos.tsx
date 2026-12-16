import React, { useState } from 'react';
import {
  HeartHandshake,
  MapPin,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  Compass,
  FileText,
  Download,
  Smartphone,
  WifiOff,
  ExternalLink,
  BookOpen,
  Search,
  SlidersHorizontal,
  Copy,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { MISSIONARY_PROJECTS, buildWhatsAppUrl } from '../data/academyData';
import { MissionaryReportsModal } from '../components/MissionaryReportsModal';

const SBT_APP_LOGO =
  'https://raw.githubusercontent.com/gospelsocietymission/Academia-El-Evangelio/main/fotoscomun/Santa-Biblia-Reina-Valera-SBT.jpg';
const SBT_MANUAL_PDF =
  '/assets/aistudio/Manual_de_Uso_APP_Reina_Valera_SBT__Maquetacio_n_Limpia__29aad490.pdf';

export const ViewProyectos: React.FC = () => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [manualTab, setManualTab] = useState<'instalar' | 'funciones'>('instalar');
  const [showFullGuide, setShowFullGuide] = useState(true);

  const showSbtProject = selectedFilter === 'all' || selectedFilter === 'biblia-sbt';

  const filteredProjects =
    selectedFilter === 'biblia-sbt'
      ? []
      : selectedFilter === 'all'
        ? MISSIONARY_PROJECTS
        : MISSIONARY_PROJECTS.filter((p) =>
            p.country.toLowerCase().includes(selectedFilter.toLowerCase())
          );

  const totalProjectsCount = MISSIONARY_PROJECTS.length + 1;

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen py-10 lg:py-16 w-full max-w-full overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Page Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest text-amber-400 uppercase">
            <span className="w-6 h-[1px] bg-amber-400"></span>
            <HeartHandshake className="w-4 h-4 text-amber-400" />
            <span>Misiones, Divulgación Bíblica y Servicio</span>
            <span className="w-6 h-[1px] bg-amber-400"></span>
          </div>
          
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight">
            Proyectos y Oportunidades
          </h1>
          
          <p className="text-amber-300 font-serif font-semibold text-base sm:text-lg border-y border-amber-500/25 py-2.5 max-w-xl mx-auto">
            "Invitamos a Misioneros a sumarse a estos proyectos"
          </p>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            La fe cristiana se manifiesta en amor práctico, servicio abnegado y divulgación fiel de las Escrituras. Conoce nuestros campos misioneros en Centroamérica y nuestra colaboración en la difusión bíblica digital.
          </p>

          {/* Prominent Reportes Misioneros Button */}
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => setIsReportsModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-lg transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Reportes misioneros (PDF)</span>
            </button>
          </div>

          {/* Filter Buttons */}
          <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={() => setSelectedFilter('all')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Todos los Proyectos ({totalProjectsCount})
            </button>
            <button
              onClick={() => setSelectedFilter('Nicaragua')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === 'Nicaragua'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Nicaragua (El Crucero)
            </button>
            <button
              onClick={() => setSelectedFilter('Guatemala')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === 'Guatemala'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Guatemala (Tacaná)
            </button>
            <button
              onClick={() => setSelectedFilter('Honduras')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === 'Honduras'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Honduras (San Lorenzo)
            </button>
            <button
              onClick={() => setSelectedFilter('biblia-sbt')}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                selectedFilter === 'biblia-sbt'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              App Biblia RV-SBT
            </button>
          </div>
        </div>

        {/* 1. REGIONAL MISSIONARY FIELD PROJECTS (Balanced 3-column layout when showing all) */}
        {filteredProjects.length > 0 && (
          <section className="space-y-6">
            {selectedFilter === 'all' && (
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-800/80 pb-4">
                <div>
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest block">
                    Campos Misioneros en Centroamérica
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                    Oportunidades de Servicio Presencial
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  3 bases activas en Nicaragua, Guatemala y Honduras
                </span>
              </div>
            )}

            <div
              className={
                filteredProjects.length === 1
                  ? 'max-w-xl mx-auto'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7'
              }
            >
              {filteredProjects.map((project) => (
                <div
                  key={project.id}
                  className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 transition-all duration-300 overflow-hidden shadow-xl flex flex-col justify-between group"
                >
                  <div>
                    {project.image && (
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={project.image}
                          alt={project.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
                        
                        <div className="absolute top-3 left-3 bg-slate-950/85 backdrop-blur-md border border-amber-500/30 px-3 py-1 rounded-md text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>{project.location}, {project.country}</span>
                        </div>

                        <div className="absolute bottom-3 left-4 right-4">
                          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest block">
                            {project.category}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-5 sm:p-6 space-y-4">
                      <h3 className="font-serif text-xl font-bold text-white group-hover:text-amber-300 transition-colors leading-snug">
                        {project.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {project.description}
                      </p>

                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 space-y-1">
                        <div className="flex items-center gap-1.5 text-amber-400 font-bold uppercase tracking-wider text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Convocatoria Misionera</span>
                        </div>
                        <p className="leading-relaxed text-slate-200">
                          {project.missionaryCall}
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Áreas donde puedes colaborar:
                        </span>
                        <ul className="space-y-1.5 text-xs text-slate-300">
                          {project.needs.map((need, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{need}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 pt-0">
                    <a
                      href={buildWhatsAppUrl(`Hola, soy misionero/voluntario y deseo sumarme al proyecto "${project.title}" en ${project.location}, ${project.country}. ¿Cómo puedo coordinar mi participación?`)}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 fill-white shrink-0" />
                      <span>Sumarme por WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2. FEATURED DIGITAL OUTREACH: App Santa Biblia Reina Valera SBT */}
        {showSbtProject && (
          <section className="space-y-6">
            {selectedFilter === 'all' && (
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-800/80 pb-4">
                <div>
                  <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-widest block">
                    Proyecto de Divulgación Bíblica · Sociedad Bíblica Trinitaria
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                    Acceso Gratuito a las Escrituras Sin Conexión
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Recurso móvil para iglesias, estudiantes y zonas rurales
                </span>
              </div>
            )}

            <article className="rounded-2xl bg-slate-900 border border-amber-500/35 overflow-hidden shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left Column: Logo, Offline Highlight & Links */}
                <div className="lg:col-span-5 bg-[#FBF9F5] text-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-amber-500/20">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-amber-800">
                      <span>Sociedad Bíblica Trinitaria</span>
                      <span>App Móvil & Web</span>
                    </div>

                    <div className="rounded-xl bg-white p-4 border border-slate-200 shadow-sm flex items-center justify-center">
                      <img
                        src={SBT_APP_LOGO}
                        alt="Santa Biblia Reina Valera SBT — Sociedad Bíblica Trinitaria"
                        className="w-full max-w-[290px] h-auto object-contain rounded-lg"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    </div>

                    {/* Offline Highlight Box */}
                    <div className="p-4 rounded-xl bg-slate-900 text-slate-100 space-y-2 border border-amber-500/40">
                      <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
                        <WifiOff className="w-4 h-4 shrink-0" />
                        <span>Navegación sin conexión a Internet</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        Una vez instalada en tu teléfono o tableta y descargada la versión <strong>Reina-Valera SBT</strong>, esta Biblia puede ser navegada en todos sus libros y capítulos <strong>incluso sin conexión a Internet desde cualquier dispositivo móvil</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Primary Manual & App Action Buttons */}
                  <div className="space-y-2.5 pt-2">
                    <a
                      href={SBT_MANUAL_PDF}
                      download="Manual_de_Uso_APP_Reina_Valera_SBT.pdf"
                      className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Descargar Manual de Uso (PDF)</span>
                    </a>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={SBT_MANUAL_PDF}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span>Abrir Manual PDF</span>
                      </a>
                      <a
                        href="https://www.reinavalera.online/app/"
                        target="_blank"
                        rel="noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Smartphone className="w-3.5 h-3.5 shrink-0" />
                        <span>Instalar Web-App</span>
                        <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right Column: Project Overview + Interactive Installation Manual */}
                <div className="lg:col-span-7 p-6 sm:p-8 space-y-6 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-amber-400 uppercase tracking-widest">
                        Colaboración en Promoción y Divulgación Bíblica
                      </span>
                      <a
                        href="https://www.reinavalera.online/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-4"
                      >
                        <span>reinavalera.online</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white leading-tight">
                      APP Santa Biblia Reina Valera SBT
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Como parte de nuestra colaboración ministerial con la{' '}
                      <strong className="text-white">Sociedad Bíblica Trinitaria</strong>, impulsamos activamente la promoción y divulgación de la aplicación oficial{' '}
                      <strong className="text-amber-300">Santa Biblia Reina Valera SBT</strong> entre pastores, estudiantes bíblicos e iglesias locales de Centroamérica. Al ser una aplicación web instalable (Web-App) ligera y gratuita, permite que cualquier creyente lleve la Palabra de Dios en su bolsillo y la consulte{' '}
                      <strong className="text-white">sin necesidad de conexión a Internet</strong> en comunidades rurales o zonas sin cobertura.
                    </p>

                    {/* Interactive Installation & User Manual */}
                    <div className="rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                          <BookOpen className="w-4 h-4 text-amber-400" />
                          <span>Manual de Instalación y Uso</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setManualTab('instalar');
                                setShowFullGuide(true);
                              }}
                              className={`px-3 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                manualTab === 'instalar'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              Cómo instalar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setManualTab('funciones');
                                setShowFullGuide(true);
                              }}
                              className={`px-3 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                manualTab === 'funciones'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'text-slate-300 hover:text-white'
                              }`}
                            >
                              Funciones
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setShowFullGuide((v) => !v)}
                            aria-label={showFullGuide ? 'Ocultar manual' : 'Mostrar manual'}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            {showFullGuide ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {showFullGuide && (
                        <div className="p-4 sm:p-5 space-y-4">
                          {manualTab === 'instalar' ? (
                            <div className="space-y-3.5 text-xs sm:text-sm text-slate-300">
                              <div className="flex items-start gap-3">
                                <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  1
                                </span>
                                <div>
                                  <p className="font-semibold text-white">
                                    Ingresa a la guía oficial de instalación en tu móvil
                                  </p>
                                  <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                                    Abre el navegador de tu teléfono (Chrome en Android o Safari en iPhone) y entra a{' '}
                                    <a
                                      href="https://www.reinavalera.online/app/"
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium"
                                    >
                                      reinavalera.online/app/
                                    </a>{' '}
                                    donde encontrarás imágenes y un video explicativo paso a paso. Para leer directo en línea también puedes entrar a{' '}
                                    <a
                                      href="https://www.reinavalera.online/"
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium"
                                    >
                                      reinavalera.online
                                    </a>
                                    .
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-start gap-3">
                                <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  2
                                </span>
                                <div>
                                  <p className="font-semibold text-white">
                                    Agrega la Web-App a tu pantalla de inicio
                                  </p>
                                  <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                                    En el menú de tu navegador selecciona <strong>«Instalar aplicación»</strong> o <strong>«Agregar a pantalla de inicio»</strong> para crear el acceso directo en el escritorio de tu dispositivo móvil.
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-start gap-3">
                                <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  3
                                </span>
                                <div>
                                  <p className="font-semibold text-white">
                                    Descarga la Reina-Valera SBT para leer sin conexión
                                  </p>
                                  <p className="text-xs text-slate-300 leading-relaxed mt-0.5">
                                    Dentro de la app, toca el <strong>ícono con forma de Biblia</strong> en la parte superior (junto a la lupa) y descarga <strong>Español — Reina-Valera SBT (66 libros)</strong>. Una vez descargada, podrás navegar por todos sus libros y capítulos aun sin Internet.
                                  </p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
                              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>Navegar libros y capítulos</span>
                                </div>
                                <p className="leading-relaxed">
                                  Toca el nombre del libro en la parte central superior para desplegar la lista completa de libros y elegir el capítulo al instante.
                                </p>
                              </div>

                              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                  <Search className="w-3.5 h-3.5" />
                                  <span>Búsqueda por palabra</span>
                                </div>
                                <p className="leading-relaxed">
                                  Toca el ícono de lupa superior (requiere Internet) para buscar palabras clave, ver sugerencias y consultar coincidencias por libro.
                                </p>
                              </div>

                              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                  <SlidersHorizontal className="w-3.5 h-3.5" />
                                  <span>Ajustes, Mapas y Marcadores</span>
                                </div>
                                <p className="leading-relaxed">
                                  Desde el botón «sándwich» (☰) personaliza tema, fuente y columnas; al registrarte gratis desbloqueas mapas bíblicos y marcadores.
                                </p>
                              </div>

                              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Función «Copiar» versículos</span>
                                </div>
                                <p className="leading-relaxed">
                                  Mantén presionado un versículo y toca copiar para llevar el texto bíblico con su cita incluida listo para pegar en mensajes o notas.
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Callout for outreach collaboration */}
                  <div className="pt-2 space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-slate-200 flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        <strong className="text-amber-300">¿Cómo colaborar en la divulgación?</strong> Comparte el enlace y el manual PDF con los miembros de tu congregación, enseña a tus hermanos a descargar la Biblia RV-SBT sin conexión y ayúdanos a difundir esta herramienta fiel de las Escrituras.
                      </p>
                    </div>

                    <a
                      href={buildWhatsAppUrl(
                        'Hola, deseo colaborar en la promoción y divulgación de la APP Santa Biblia Reina Valera SBT en mi iglesia o comunidad.'
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-lg transition-all"
                    >
                      <MessageCircle className="w-4 h-4 fill-white" />
                      <span>Sumarme a la Divulgación por WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* Bottom Banner */}
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-amber-500/30 text-center space-y-4">
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-white">
            ¿Deseas Servir como Misionero o Voluntario?
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Recibimos a maestros bíblicos, médicos, consejeros y siervos dispuestos a servir en comunidades rurales. Escríbenos directamente y buscaremos juntos el proyecto adecuado.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setIsReportsModalOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/40 font-bold text-xs uppercase tracking-wider shadow cursor-pointer transition-colors"
            >
              <FileText className="w-4 h-4" />
              <span>Ver Reportes Misioneros</span>
            </button>
            <a
              href={buildWhatsAppUrl("Hola, siento el llamado de Dios para sumarme como misionero en Centroamérica con la Academia Bíblica El Evangelio. Quisiera conversar sobre las oportunidades de servicio.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider shadow"
            >
              <Compass className="w-4 h-4" />
              <span>Contactar a Coordinación Misionera (+505 8934-1763)</span>
            </a>
          </div>
        </div>

      </div>

      {/* Missionary Reports Modal */}
      <MissionaryReportsModal
        isOpen={isReportsModalOpen}
        onClose={() => setIsReportsModalOpen(false)}
      />
    </div>
  );
};
