import React, { useState, useEffect, Suspense, lazy } from 'react';
import { MessageCircle, FileText } from 'lucide-react';
import { Navbar, NavPage } from './components/Navbar';
import { ViewHome } from './views/ViewHome';
import { EnrollmentModal } from './components/EnrollmentModal';
import { ConferenceRegisterModal } from './components/ConferenceRegisterModal';
import { PastConferencesModal } from './components/PastConferencesModal';
import { DonationModal } from './components/DonationModal';
import { AlliedChurchesModal } from './components/AlliedChurchesModal';
import { Toast } from './components/Toast';
import { ConferenceEvent, EnrollmentSubmission } from './types';

const ViewProgramas = lazy(() => import('./views/ViewProgramas').then((m) => ({ default: m.ViewProgramas })));
const ViewQuienesSomos = lazy(() => import('./views/ViewQuienesSomos').then((m) => ({ default: m.ViewQuienesSomos })));
const ViewFacultad = lazy(() => import('./views/ViewFacultad').then((m) => ({ default: m.ViewFacultad })));
const ViewAliados = lazy(() => import('./views/ViewAliados').then((m) => ({ default: m.ViewAliados })));
const ViewAcuerdoEntendimiento = lazy(() => import('./views/ViewAcuerdoEntendimiento').then((m) => ({ default: m.ViewAcuerdoEntendimiento })));
const ViewProyectos = lazy(() => import('./views/ViewProyectos').then((m) => ({ default: m.ViewProyectos })));
const ViewMaestriasSrl = lazy(() => import('./views/ViewMaestriasSrl').then((m) => ({ default: m.ViewMaestriasSrl })));
const ViewReportesTmi = lazy(() => import('./views/ViewReportesTmi').then((m) => ({ default: m.ViewReportesTmi })));
const AdminAuthGate = lazy(() => import('./components/AdminAuthGate').then((m) => ({ default: m.AdminAuthGate })));

export default function App() {
  const [currentPage, setCurrentPage] = useState<NavPage>('inicio');
  const [isInternalReportOpen, setIsInternalReportOpen] = useState(false);
  const [isEnrollmentOpen, setIsEnrollmentOpen] = useState(false);
  const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);
  const [isAlliedChurchesOpen, setIsAlliedChurchesOpen] = useState(false);
  const [isPastConferencesOpen, setIsPastConferencesOpen] = useState(false);
  const [selectedConference, setSelectedConference] = useState<ConferenceEvent | null>(null);
  const [isConferenceModalOpen, setIsConferenceModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync with URL hash if present
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'administracion' || hash === 'reportes-tmi') {
        setIsInternalReportOpen(true);
        return;
      }
      setIsInternalReportOpen(false);
      if (
        hash === 'inicio' ||
        hash === 'programas' ||
        hash === 'quienes-somos' ||
        hash === 'facultad' ||
        hash === 'aliados' ||
        hash === 'acuerdo' ||
        hash === 'proyectos' ||
        hash === 'maestrias-srl'
      ) {
        setCurrentPage(hash as NavPage);
      } else if (hash === 'maestria-srl') {
        setCurrentPage('maestrias-srl');
      } else if (
        hash === 'ia-sabiduria-eterna' ||
        hash === 'tierra-de-la-biblia'
      ) {
        setCurrentPage('inicio');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  const handleSelectPage = (page: NavPage) => {
    setIsInternalReportOpen(false);
    setCurrentPage(page);
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInternalReports = () => {
    setIsInternalReportOpen(true);
    window.location.hash = 'administracion';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnrollmentSubmitted = (data: EnrollmentSubmission) => {
    setToastMessage(`¡Gracias ${data.fullName}! Tu solicitud para la Academia Bíblica El Evangelio ha sido enviada directamente a nuestro WhatsApp oficial.`);
  };

  const handleRegisterConference = (conference: ConferenceEvent) => {
    setSelectedConference(conference);
    setIsConferenceModalOpen(true);
  };

  if (isInternalReportOpen) {
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden font-sans">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-950 text-amber-300 text-sm font-medium">
              Cargando acceso privado...
            </div>
          }
        >
          <AdminAuthGate onBack={() => handleSelectPage('inicio')}>
            {({ user, onSignOut }) => (
              <ViewReportesTmi
                onBack={() => handleSelectPage('inicio')}
                onShowToast={(msg) => setToastMessage(msg)}
                adminEmail={user.email || undefined}
                onSignOut={onSignOut}
              />
            )}
          </AdminAuthGate>
        </Suspense>
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      
      {/* Barra de Navegación Superior */}
      <Navbar
        currentPage={currentPage}
        onSelectPage={handleSelectPage}
        onOpenEnrollment={() => setIsEnrollmentOpen(true)}
        onOpenDonation={() => setIsDonationModalOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1 w-full max-w-full overflow-x-hidden">
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex items-center justify-center bg-slate-950 text-amber-300 text-sm font-medium">
              Cargando...
            </div>
          }
        >
          {currentPage === 'inicio' && (
            <ViewHome
              onNavigateToProgramas={() => handleSelectPage('programas')}
              onNavigateToQuienesSomos={() => handleSelectPage('quienes-somos')}
              onNavigateToFacultad={() => handleSelectPage('facultad')}
              onNavigateToAliados={() => handleSelectPage('aliados')}
              onNavigateToProyectos={() => handleSelectPage('proyectos')}
              onOpenDonation={() => setIsDonationModalOpen(true)}
              onOpenEnrollment={() => setIsEnrollmentOpen(true)}
              onOpenPastConferences={() => setIsPastConferencesOpen(true)}
              onRegisterConference={handleRegisterConference}
              onOpenInternalReports={handleOpenInternalReports}
            />
          )}

          {currentPage === 'programas' && (
            <ViewProgramas
              onOpenEnrollment={() => setIsEnrollmentOpen(true)}
              onEnrollmentSubmitted={handleEnrollmentSubmitted}
              onNavigateToMaestriasSrl={() => handleSelectPage('maestrias-srl')}
            />
          )}

          {currentPage === 'quienes-somos' && (
            <ViewQuienesSomos
              onNavigateToProgramas={() => handleSelectPage('programas')}
              onNavigateToProyectos={() => handleSelectPage('proyectos')}
              onOpenEnrollment={() => setIsEnrollmentOpen(true)}
            />
          )}

          {currentPage === 'facultad' && (
            <ViewFacultad
              onNavigateToProgramas={() => handleSelectPage('programas')}
              onOpenEnrollment={() => setIsEnrollmentOpen(true)}
            />
          )}

          {currentPage === 'aliados' && (
            <ViewAliados
              onOpenAlliedChurchesModal={() => setIsAlliedChurchesOpen(true)}
            />
          )}

          {currentPage === 'acuerdo' && (
            <ViewAcuerdoEntendimiento
              onShowToast={(msg) => setToastMessage(msg)}
            />
          )}

          {currentPage === 'proyectos' && (
            <ViewProyectos />
          )}

          {currentPage === 'maestrias-srl' && (
            <ViewMaestriasSrl
              onBackToProgramas={() => handleSelectPage('programas')}
            />
          )}
        </Suspense>
      </main>

      {currentPage !== 'inicio' && (
        <footer className="bg-slate-950 border-t border-slate-800/80 py-6 px-4 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>
              © {new Date().getFullYear()} Academia Bíblica El Evangelio. Derechos reservados de la institución.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
              <button
                type="button"
                onClick={handleOpenInternalReports}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-300 transition-colors cursor-pointer"
                title="Sistema interno de reportes para patrocinadores"
              >
                <FileText className="w-3 h-3" />
                <span>Administración</span>
              </button>
              <p>
                Este sitio web es desarrollado por{' '}
                <a
                  href="https://wa.me/50370963727?text=Hola%20worldwebconnect%2C%20me%20comunico%20desde%20el%20sitio%20web%20de%20Academia%20B%C3%ADblica%20El%20Evangelio."
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors"
                >
                  <span>worldwebconnect</span>
                  <MessageCircle className="w-3 h-3 inline" />
                </a>
              </p>
            </div>
          </div>
        </footer>
      )}

      {/* Global Modals */}
      <EnrollmentModal
        isOpen={isEnrollmentOpen}
        onClose={() => setIsEnrollmentOpen(false)}
        onSubmit={handleEnrollmentSubmitted}
      />

      <DonationModal
        isOpen={isDonationModalOpen}
        onClose={() => setIsDonationModalOpen(false)}
      />

      <AlliedChurchesModal
        isOpen={isAlliedChurchesOpen}
        onClose={() => setIsAlliedChurchesOpen(false)}
      />

      <PastConferencesModal
        isOpen={isPastConferencesOpen}
        onClose={() => setIsPastConferencesOpen(false)}
      />

      <ConferenceRegisterModal
        conference={selectedConference}
        isOpen={isConferenceModalOpen}
        onClose={() => setIsConferenceModalOpen(false)}
        onSuccessToast={(msg) => setToastMessage(msg)}
      />

      <Toast
        message={toastMessage}
        onClose={() => setToastMessage(null)}
      />

    </div>
  );
}
