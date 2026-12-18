import { Navigate, Route, Routes } from 'react-router-dom'
import PublicLayout from './components/layout/PublicLayout'
import DashboardLayout from './components/layout/DashboardLayout'
import HomePage from './pages/public/HomePage'
import MedicineSearchPage from './pages/public/MedicineSearchPage'
import PharmacyDetailsPage from './pages/public/PharmacyDetailsPage'
import PharmacyDirectoryPage from './pages/public/PharmacyDirectoryPage'
import AuthPage from './pages/public/AuthPage'
import PatientDashboardPage from './pages/patient/PatientDashboardPage'
import PatientReservationsPage from './pages/patient/PatientReservationsPage'
import PatientProfilePage from './pages/patient/PatientProfilePage'
import PharmacyDashboardPage from './pages/pharmacy/PharmacyDashboardPage'
import InventoryPage from './pages/pharmacy/InventoryPage'
import PharmacyReservationsPage from './pages/pharmacy/PharmacyReservationsPage'
import PharmacySettingsPage from './pages/pharmacy/PharmacySettingsPage'
import AdminPages from './pages/admin/AdminPages'
import LegalPage from './pages/public/LegalPage'
import SavedMedicinesPage from './pages/public/SavedMedicinesPage'
import RequireAuth from './routes/RequireAuth'

function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/medicines" element={<MedicineSearchPage />} />
        <Route path="/medicines/:medicineId" element={<MedicineSearchPage />} />
        <Route path="/pharmacies" element={<PharmacyDirectoryPage />} />
        <Route path="/saved" element={<SavedMedicinesPage />} />
        <Route path="/pharmacies/:pharmacyId" element={<PharmacyDetailsPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register/patient" element={<AuthPage mode="patient" />} />
        <Route path="/register/pharmacy" element={<AuthPage mode="pharmacy" />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
        <Route path="/reset-password" element={<AuthPage mode="reset" />} />
        <Route path="/terms" element={<LegalPage />} />
        <Route path="/privacy" element={<LegalPage />} />
      </Route>
      <Route path="/patient" element={<RequireAuth role="patient"><DashboardLayout role="patient" /></RequireAuth>}>
        <Route index element={<PatientDashboardPage />} />
        <Route path="reservations" element={<PatientReservationsPage />} />
        <Route path="history" element={<PatientReservationsPage history />} />
        <Route path="profile" element={<PatientProfilePage />} />
        <Route path="notifications" element={<PatientReservationsPage notifications />} />
      </Route>
      <Route path="/pharmacy" element={<RequireAuth role="pharmacy"><DashboardLayout role="pharmacy" /></RequireAuth>}>
        <Route index element={<PharmacyDashboardPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="reservations" element={<PharmacyReservationsPage />} />
        <Route path="history" element={<PharmacyReservationsPage history />} />
        <Route path="profile" element={<PatientProfilePage pharmacy />} />
        <Route path="settings" element={<PharmacySettingsPage />} />
      </Route>
      <Route path="/admin" element={<RequireAuth role="admin"><DashboardLayout role="admin" /></RequireAuth>}>
        <Route index element={<AdminPages section="overview" />} />
        <Route path="patients" element={<AdminPages section="patients" />} />
        <Route path="pharmacies" element={<AdminPages section="pharmacies" />} />
        <Route path="medicines" element={<AdminPages section="medicines" />} />
        <Route path="reservations" element={<AdminPages section="reservations" />} />
        <Route path="reports" element={<AdminPages section="reports" />} />
        <Route path="settings" element={<AdminPages section="settings" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
