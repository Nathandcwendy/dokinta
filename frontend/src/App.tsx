/**
 * Root React Router configuration wiring Public, Patient, Doctor, and Admin routes (ADR-017).
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminAppointmentsPage } from './features/admin-portal/AdminAppointmentsPage';
import { AdminDashboardPage } from './features/admin-portal/AdminDashboardPage';
import { AdminDoctorsPage } from './features/admin-portal/AdminDoctorsPage';
import { AdminSpecialtiesPage } from './features/admin-portal/AdminSpecialtiesPage';
import { AdminUsersPage } from './features/admin-portal/AdminUsersPage';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { DoctorAppointmentsPage } from './features/doctor-portal/DoctorAppointmentsPage';
import { DoctorDashboardPage } from './features/doctor-portal/DoctorDashboardPage';
import { DoctorProfilePage } from './features/doctor-portal/DoctorProfilePage';
import { DoctorServicesPage } from './features/doctor-portal/DoctorServicesPage';
import { DoctorSlotsPage } from './features/doctor-portal/DoctorSlotsPage';
import { DoctorDetailPage } from './features/doctors/DoctorDetailPage';
import { DoctorsDirectoryPage } from './features/doctors/DoctorsDirectoryPage';
import { LandingPage } from './features/home/LandingPage';
import { PatientAppointmentsPage } from './features/patient-portal/PatientAppointmentsPage';
import { PatientProfilePage } from './features/patient-portal/PatientProfilePage';
import { ServicesDirectoryPage } from './features/services/ServicesDirectoryPage';
import { DashboardLayout } from './layouts/DashboardLayout';
import { PublicLayout } from './layouts/PublicLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/doctors" element={<DoctorsDirectoryPage />} />
                <Route path="/doctors/:id" element={<DoctorDetailPage />} />
                <Route path="/services" element={<ServicesDirectoryPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Patient Portal */}
              <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />
                  <Route path="/patient/profile" element={<PatientProfilePage />} />
                </Route>
              </Route>

              {/* Doctor Portal */}
              <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
                  <Route path="/doctor/profile" element={<DoctorProfilePage />} />
                  <Route path="/doctor/services" element={<DoctorServicesPage />} />
                  <Route path="/doctor/slots" element={<DoctorSlotsPage />} />
                  <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
                </Route>
              </Route>

              {/* Admin Portal */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                  <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
                  <Route path="/admin/specialties" element={<AdminSpecialtiesPage />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                  <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
