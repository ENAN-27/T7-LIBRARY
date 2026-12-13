import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './contexts/ThemeContext';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AdminRoute } from './components/common/AdminRoute';
import { AdminLayout } from './components/admin/AdminLayout';
import { FloatingSupport } from './components/common/HomepageSections';
import { fetchHomepageContent } from './services/homepageService';
import { emptyHomepage, type HomepageContent } from './types/homepage';

// Storefront Pages
import { HomePage } from './pages/storefront/HomePage';
import { CatalogPage } from './pages/storefront/CatalogPage';
import { BookDetailsPage } from './pages/storefront/BookDetailsPage';
import { CartPage } from './pages/storefront/CartPage';
import { CheckoutPage } from './pages/storefront/CheckoutPage';
import { OrderConfirmationPage } from './pages/storefront/OrderConfirmationPage';
import { MyLibraryPage } from './pages/storefront/MyLibraryPage';
import { ProfilePage } from './pages/storefront/ProfilePage';
import { AuthPage } from './pages/storefront/AuthPage';
import { InfoPage } from './pages/storefront/InfoPage';

// Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminBooksPage } from './pages/admin/AdminBooksPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminCmsPage } from './pages/admin/AdminCmsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminHomepagePage } from './pages/admin/AdminHomepagePage';

const StorefrontLayout: React.FC = () => {
  const { settings } = useSettings();
  const isHome = useLocation().pathname === '/';
  const [homepage, setHomepage] = useState<HomepageContent>(emptyHomepage);

  useEffect(() => {
    if (settings.maintenanceMode) return;
    let controller: AbortController | undefined;
    const refresh = () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetchHomepageContent(signal).then((content) => { if (!signal.aborted) setHomepage(content); }).catch(() => {});
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { window.removeEventListener('focus', refresh); controller?.abort(); };
  }, [isHome, settings.maintenanceMode]);

  if (settings.maintenanceMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="text-3xl font-extrabold">{settings.siteName} is Under Maintenance</h1>
        <p className="text-sm text-slate-500 max-w-md">
          We are upgrading our digital shelves. Please check back shortly!
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar hideLegacyPromo={isHome && homepage.announcement.configured} />
      <main className="flex-1">
        <Outlet context={homepage} />
      </main>
      <Footer />
      <FloatingSupport support={homepage.support} />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <BrowserRouter>
              <Toaster position="top-right" />
              <Routes>
                {/* Public & Customer Storefront Routes */}
                <Route element={<StorefrontLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/books" element={<CatalogPage />} />
                  <Route path="/book/:bookId" element={<BookDetailsPage />} />
                  <Route path="/books/:bookId" element={<BookDetailsPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/login" element={<AuthPage initialMode="login" />} />
                  <Route path="/register" element={<AuthPage initialMode="register" />} />
                  <Route path="/about" element={<InfoPage page="about" />} />
                  <Route path="/contact" element={<InfoPage page="contact" />} />
                  <Route path="/faq" element={<InfoPage page="faq" />} />
                  <Route path="/terms" element={<InfoPage page="terms" />} />
                  <Route path="/privacy" element={<InfoPage page="privacy" />} />

                  {/* Authenticated Customer Routes */}
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/order-confirmation/:orderId"
                    element={
                      <ProtectedRoute>
                        <OrderConfirmationPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/library"
                    element={
                      <ProtectedRoute>
                        <MyLibraryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                {/* Separate Admin Portal Routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="books" element={<AdminBooksPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="cms" element={<AdminCmsPage />} />
                  <Route path="homepage" element={<Navigate to="/admin/homepage/announcement" replace />} />
                  <Route path="homepage/:section" element={<AdminHomepagePage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
};

export default App;
