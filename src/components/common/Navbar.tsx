import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  User,
  BookOpen,
  Sun,
  Moon,
  Menu,
  X,
  Bell,
  ShieldCheck,
  Library,
  LogOut
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useTheme } from '../../contexts/ThemeContext';
import { markNotificationRead } from '../../services/orderService';

export const Navbar: React.FC<{ hideLegacyPromo?: boolean }> = ({ hideLegacyPromo }) => {
  const { settings, cms } = useSettings();
  const { currentUser, isAdmin, notifications, unreadNotifCount, logout } = useAuth();
  const { itemCount } = useCart();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/books?q=${encodeURIComponent(searchQuery.trim())}`);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#070b14]/90 backdrop-blur-xl border-b border-slate-200 dark:border-cyan-950/70 shadow-sm dark:shadow-[0_8px_30px_rgba(0,0,0,0.22)]">
      {/* Top Announcement Bar */}
      {!hideLegacyPromo && cms.promoBannerText && (
        <div
          style={{ backgroundColor: settings.primaryColor }}
          className="text-white text-xs font-medium py-1.5 px-4 text-center"
        >
          {cms.promoBannerText}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            {(settings.logoUrl || '/t7-logo.png') ? (
              <img
                src={settings.logoUrl || '/t7-logo.png'}
                alt={settings.siteName}
                className="h-10 w-10 object-contain rounded-xl ring-1 ring-cyan-400/30 shadow-[0_0_18px_rgba(0,217,255,0.16)]"
              />
            ) : (
              <div
                style={{ backgroundColor: settings.primaryColor }}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-extrabold shadow-sm"
              >
                <BookOpen className="w-5 h-5" />
              </div>
            )}
            <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {settings.siteName}
            </span>
          </Link>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books by title or author..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-900 border border-transparent focus:border-brand-primary focus:bg-white dark:focus:bg-slate-950 outline-none transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          {/* Desktop Nav Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/books"
              className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-brand-primary px-2 py-1"
            >
              Browse Books
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Panel
              </Link>
            )}

            {/* Theme Switcher */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-600" />
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Notifications
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-slate-400 hover:text-slate-600"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                    ) : (
                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (!n.read) markNotificationRead(currentUser.uid, n.id);
                            }}
                            className={`p-2.5 rounded-xl text-xs cursor-pointer transition-colors ${
                              n.read
                                ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-500'
                                : 'bg-teal-50 dark:bg-teal-950/40 text-slate-800 dark:text-slate-100 font-medium'
                            }`}
                          >
                            <div className="font-semibold mb-0.5">{n.title}</div>
                            <p className="opacity-90">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Cart */}
            <Link
              to="/cart"
              className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span
                  style={{ backgroundColor: settings.accentColor }}
                  className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full text-[11px] font-bold text-white flex items-center justify-center"
                >
                  {itemCount}
                </span>
              )}
            </Link>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/library"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Library className="w-4 h-4 text-brand-primary" />
                  My Library
                </Link>
                <Link
                  to="/profile"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Profile & Orders"
                >
                  <User className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-brand-primary"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  style={{ backgroundColor: settings.primaryColor }}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-white hover:opacity-90 shadow-sm"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <Link to="/cart" className="relative p-2">
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span
                  style={{ backgroundColor: settings.accentColor }}
                  className="absolute top-0 right-0 w-4 h-4 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                >
                  {itemCount}
                </span>
              )}
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 pt-3 pb-6 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books..."
              className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-100 dark:bg-slate-900 outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          <nav className="flex flex-col space-y-2 text-sm font-medium">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="py-2">
              Home
            </Link>
            <Link to="/books" onClick={() => setMobileMenuOpen(false)} className="py-2">
              All Books
            </Link>
            {currentUser ? (
              <>
                <Link to="/library" onClick={() => setMobileMenuOpen(false)} className="py-2 text-brand-primary font-semibold">
                  My Library (Downloads)
                </Link>
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="py-2">
                  My Orders & Profile
                </Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="py-2 text-amber-600 font-semibold">
                    Admin Dashboard
                  </Link>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="py-2 text-left text-rose-600 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center rounded-xl border border-slate-200 dark:border-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{ backgroundColor: settings.primaryColor }}
                  className="py-2.5 text-center rounded-xl text-white font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
            <button
              onClick={toggleTheme}
              className="pt-2 flex items-center gap-2 text-xs text-slate-500"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              Switch to {isDark ? 'Light' : 'Dark'} Mode
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
