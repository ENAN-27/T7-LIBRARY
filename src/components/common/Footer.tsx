import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

export const Footer: React.FC = () => {
  const { settings } = useSettings();

  return (
    <footer className="bg-white dark:bg-[#070b14] border-t border-slate-200 dark:border-cyan-950/70 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              {(settings.logoUrl || '/t7-logo.png') ? (
                <img src={settings.logoUrl || '/t7-logo.png'} alt={settings.siteName} className="h-10 w-10 object-contain rounded-xl ring-1 ring-cyan-400/30" />
              ) : (
                <div
                  style={{ backgroundColor: settings.primaryColor }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                >
                  <BookOpen className="w-4 h-4" />
                </div>
              )}
              <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                {settings.siteName}
              </span>
            </Link>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {settings.footerText}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-900/50 text-xs font-semibold text-pink-700 dark:text-pink-300">
              <ShieldCheck className="w-4 h-4" />
              Verified bKash Digital Checkout
            </div>
          </div>

          {/* Store Links */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Bookstore
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/books" className="hover:text-brand-primary">All PDF E-Books</Link></li>
              <li><Link to="/books?sort=bestselling" className="hover:text-brand-primary">Bestselling Books</Link></li>
              <li><Link to="/books?sort=latest" className="hover:text-brand-primary">Recently Added</Link></li>
              <li><Link to="/library" className="hover:text-brand-primary">My Purchased Library</Link></li>
            </ul>
          </div>

          {/* Help & Legal */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Information
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/about" className="hover:text-brand-primary">About Us</Link></li>
              <li><Link to="/faq" className="hover:text-brand-primary">FAQ & Download Help</Link></li>
              <li><Link to="/contact" className="hover:text-brand-primary">Contact Support</Link></li>
              <li><Link to="/terms" className="hover:text-brand-primary">Terms & Conditions</Link></li>
              <li><Link to="/privacy" className="hover:text-brand-primary">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold text-sm uppercase tracking-wider text-slate-900 dark:text-white mb-4">
              Contact & Social
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-primary shrink-0" />
                <span>{settings.supportEmail}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-primary shrink-0" />
                <span>{settings.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-primary shrink-0" />
                <span>{settings.address}</span>
              </li>
            </ul>
            <div className="flex items-center gap-3 mt-4 text-xs font-semibold">
              {settings.facebookUrl && (
                <a href={settings.facebookUrl} target="_blank" rel="noreferrer" className="hover:text-brand-primary">
                  Facebook
                </a>
              )}
              {settings.youtubeUrl && (
                <a href={settings.youtubeUrl} target="_blank" rel="noreferrer" className="hover:text-brand-primary">
                  YouTube
                </a>
              )}
              {settings.telegramUrl && (
                <a href={settings.telegramUrl} target="_blank" rel="noreferrer" className="hover:text-brand-primary">
                  Telegram
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          <Link to="/admin/login" className="hover:text-slate-700 dark:hover:text-slate-300">
            Staff Portal
          </Link>
        </div>
      </div>
    </footer>
  );
};