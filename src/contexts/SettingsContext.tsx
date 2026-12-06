import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { SiteCmsContent, SiteSettings } from '../types';

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'T7 Library',
  tagline: 'Bangladesh’s Premier Digital PDF Bookstore',
  logoUrl: '/t7-logo.png',
  faviconUrl: '',
  primaryColor: '#087bff',
  secondaryColor: '#00d9ff',
  accentColor: '#00d9ff',
  currencySymbol: '৳',
  currencyCode: 'BDT',
  bkashMode: 'MANUAL',
  bkashNumber: '01700000000',
  bkashAccountType: 'Personal',
  bkashInstructions:
    '1. Open your bKash App or dial *247#.\n2. Select "Send Money" and enter our bKash number.\n3. Enter the exact payable amount.\n4. Copy the Transaction ID (TrxID) and submit it below.',
  promoCode: '',
  promoDiscountPercent: 0,
  maxDownloadsPerBook: 10,
  maintenanceMode: false,
  seoTitle: 'T7 Library — Buy & Download Digital PDF Books in Bangladesh',
  seoDescription:
    'Instant PDF delivery for Academic, BCS, Admission, Job Preparation, Islamic & Programming books in Bangladesh via bKash.',
  supportEmail: 'support@t7library.com',
  supportPhone: '+880 1700-000000',
  address: 'Dhaka, Bangladesh',
  facebookUrl: 'https://facebook.com',
  youtubeUrl: 'https://youtube.com',
  telegramUrl: 'https://t.me',
  footerText: 'Empowering Bangladeshi students and readers with instant, affordable digital knowledge.'
};

export const DEFAULT_CMS: SiteCmsContent = {
  heroTitle: 'Your Complete Digital Library, Ready in Seconds.',
  heroSubtitle:
    'Explore curated Academic, BCS, University Admission, Job Preparation, Islamic, and Programming PDF e-books. Pay securely with bKash and download immediately.',
  heroCtaText: 'Browse All Books',
  heroBannerUrl: '',
  promoBannerText: 'Instant PDF Delivery • Verified bKash Payments • Lifetime Library Access',
  showFeatured: true,
  showBestsellers: true,
  showRecent: true,
  showCategories: true,
  showSpecialOffers: true,
  showRecommended: true,
  showReviews: true,
  showNewsletter: true,
  aboutUsHtml:
    '<h3>About T7 Library</h3><p>T7 Library is a modern digital bookstore built specifically for students, competitive exam candidates, and passionate readers across Bangladesh. We make essential study materials and books accessible instantly in high-quality PDF format.</p>',
  contactUsHtml:
    '<h3>Contact Support</h3><p>Need help with a bKash payment or PDF download? Reach out to our team via email or phone between 9:00 AM and 10:00 PM (BST).</p>',
  faqHtml:
    '<h3>Frequently Asked Questions</h3><p><strong>How fast will I get my PDF?</strong><br/>Once your bKash payment is verified, the Download PDF button unlocks automatically inside your My Library page.</p><p><strong>Can I re-download my books later?</strong><br/>Yes! All purchased books stay permanently in your account under My Library.</p>',
  termsHtml:
    '<h3>Terms & Conditions</h3><p>All e-books sold on T7 Library are licensed for personal educational and reading use only. Unauthorized redistribution or piracy is strictly prohibited.</p>',
  privacyHtml:
    '<h3>Privacy Policy</h3><p>We respect your privacy. Your email, bKash transaction references, and reading history are encrypted and never shared with third parties.</p>'
};

interface SettingsContextType {
  settings: SiteSettings;
  cms: SiteCmsContent;
  loading: boolean;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: DEFAULT_SETTINGS,
  cms: DEFAULT_CMS,
  loading: true
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [cms, setCms] = useState<SiteCmsContent>(DEFAULT_CMS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubGeneral = onSnapshot(
      doc(db, 'settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          const incoming = { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
          // Replace the project's former built-in teal/pink palette with T7's blue/cyan identity,
          // while preserving any colours intentionally customized in the admin panel.
          if (incoming.primaryColor === '#0f766e') incoming.primaryColor = '#087bff';
          if (incoming.secondaryColor === '#0d9488') incoming.secondaryColor = '#00d9ff';
          if (incoming.accentColor === '#e11d48') incoming.accentColor = '#00d9ff';
          if (!incoming.logoUrl) incoming.logoUrl = '/t7-logo.png';
          setSettings(incoming);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );

    const unsubCms = onSnapshot(doc(db, 'settings', 'cms'), (snap) => {
      if (snap.exists()) {
        setCms({ ...DEFAULT_CMS, ...(snap.data() as Partial<SiteCmsContent>) });
      }
    });

    return () => {
      unsubGeneral();
      unsubCms();
    };
  }, []);

  // Dynamically inject branding colors, page title, and favicon into DOM
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-primary', settings.primaryColor || '#0f766e');
    root.style.setProperty('--brand-secondary', settings.secondaryColor || '#0d9488');
    root.style.setProperty('--brand-accent', settings.accentColor || '#e11d48');

    document.title = settings.seoTitle || `${settings.siteName} — Digital PDF Bookstore`;

    if (settings.faviconUrl) {
      let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = settings.faviconUrl;
    }
  }, [settings]);

  return (
    <SettingsContext.Provider value={{ settings, cms, loading }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);