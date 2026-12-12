import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import ToastContainer from './components/Toast';
import LandingPage from './pages/LandingPage';
import RestaurantsPage from './pages/RestaurantsPage';
import ReservationsPage from './pages/ReservationsPage';
import MenuPage from './pages/MenuPage';
import AdminPage from './pages/AdminPage';
import AdminTablesPage from './pages/AdminTablesPage';
import AdminReservationsPage from './pages/AdminReservationsPage';
import AdminGuard from './components/AdminGuard';
import './App.css';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/restaurants" element={<RestaurantsPage />} />
              <Route path="/reservations" element={<ReservationsPage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/admin" element={<AdminGuard><AdminPage /></AdminGuard>} />
              <Route path="/admin/tables" element={<AdminGuard><AdminTablesPage /></AdminGuard>} />
              <Route path="/admin/reservations" element={<AdminGuard><AdminReservationsPage /></AdminGuard>} />
              {/* 404 fallback */}
              <Route path="*" element={
                <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem', minHeight: '100vh' }}>
                  <h1 style={{ fontSize: '4rem' }}>404</h1>
                  <p>Page not found.</p>
                  <a href="/" className="btn btn-primary">Go Home</a>
                </div>
              } />
            </Routes>
          </main>
          <ToastContainer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
