import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navigation } from './components/Navigation';
import { LandingPage } from './pages/LandingPage';
import { PatientDashboard } from './pages/PatientDashboard';
import { PatientConsultationWizard } from './pages/PatientConsultationWizard';
import { DoctorDashboard } from './pages/DoctorDashboard';
import { DoctorTriagePage } from './pages/DoctorTriagePage';
import { SendOfferPage } from './pages/SendOfferPage';
import { ChatPage } from './pages/ChatPage';
import { AdminPage } from './pages/AdminPage';
import ClinicSearchPage from './pages/ClinicSearchPage';
import ClinicDetailPage from './pages/ClinicDetailPage';
import DoctorProfileEditPage from './pages/DoctorProfileEditPage';
import PatientReviewsPage from './pages/PatientReviewsPage';

type PageType =
  | 'landing'
  | 'patient-dashboard'
  | 'new-consultation'
  | 'patient-offers'
  | 'patient-reviews'
  | 'doctor-dashboard'
  | 'doctor-triage'
  | 'doctor-offers'
  | 'doctor-matches'
  | 'doctor-appointments'
  | 'doctor-profile-edit'
  | 'send-offer'
  | 'chat'
  | 'admin-dashboard'
  | 'admin-verifications'
  | 'clinic-search'
  | 'clinic-detail';

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<PageType>('clinic-search');
  const [pageData, setPageData] = useState<any>(null);

  useEffect(() => {
    if (!loading && profile) {
      switch (profile.role) {
        case 'PATIENT':
          setCurrentPage('patient-dashboard');
          break;
        case 'DOCTOR':
          setCurrentPage('doctor-dashboard');
          break;
        case 'ADMIN':
          setCurrentPage('admin-verifications');
          break;
      }
    } else if (!loading && !user) {
      setCurrentPage('clinic-search');
    }
  }, [user, profile, loading]);

  const handleNavigate = (page: string, data?: any) => {
    setCurrentPage(page as PageType);
    setPageData(data);
    window.scrollTo(0, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation currentPage={currentPage} onNavigate={handleNavigate} />

        {currentPage === 'clinic-search' && (
          <ClinicSearchPage
            onClinicClick={(clinicId) =>
              handleNavigate('clinic-detail', { clinicId })
            }
          />
        )}

        {currentPage === 'clinic-detail' && pageData?.clinicId && (
          <ClinicDetailPage
            clinicId={pageData.clinicId}
            onBack={() => handleNavigate('clinic-search')}
          />
        )}

        {currentPage === 'landing' && (
          <LandingPage onNavigate={handleNavigate} />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation currentPage={currentPage} onNavigate={handleNavigate} />

      {currentPage === 'clinic-search' && (
        <ClinicSearchPage
          onClinicClick={(clinicId) =>
            handleNavigate('clinic-detail', { clinicId })
          }
        />
      )}

      {currentPage === 'clinic-detail' && pageData?.clinicId && (
        <ClinicDetailPage
          clinicId={pageData.clinicId}
          onBack={() => handleNavigate('clinic-search')}
        />
      )}

      {currentPage === 'patient-dashboard' && (
        <PatientDashboard onNavigate={handleNavigate} />
      )}

      {currentPage === 'new-consultation' && (
        <PatientConsultationWizard onNavigate={handleNavigate} />
      )}

      {currentPage === 'patient-reviews' && <PatientReviewsPage />}

      {currentPage === 'doctor-dashboard' && (
        <DoctorDashboard onNavigate={handleNavigate} />
      )}

      {currentPage === 'doctor-triage' && (
        <DoctorTriagePage onNavigate={handleNavigate} />
      )}

      {currentPage === 'doctor-profile-edit' && <DoctorProfileEditPage />}

      {currentPage === 'send-offer' && pageData?.requestId && (
        <SendOfferPage requestId={pageData.requestId} onNavigate={handleNavigate} />
      )}

      {(currentPage === 'doctor-matches' || currentPage === 'patient-offers') && (
        <ChatPage matchId={pageData?.matchId} onNavigate={handleNavigate} />
      )}

      {currentPage === 'chat' && (
        <ChatPage matchId={pageData?.matchId} onNavigate={handleNavigate} />
      )}

      {currentPage === 'admin-verifications' && (
        <AdminPage onNavigate={handleNavigate} />
      )}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
