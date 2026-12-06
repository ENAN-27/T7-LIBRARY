import React from 'react';
import { useSettings } from '../../contexts/SettingsContext';

interface InfoPageProps {
  page: 'about' | 'contact' | 'faq' | 'terms' | 'privacy';
}

export const InfoPage: React.FC<InfoPageProps> = ({ page }) => {
  const { cms, settings } = useSettings();

  const contentMap = {
    about: { title: `About ${settings.siteName}`, html: cms.aboutUsHtml },
    contact: { title: 'Contact Us', html: cms.contactUsHtml },
    faq: { title: 'Frequently Asked Questions', html: cms.faqHtml },
    terms: { title: 'Terms & Conditions', html: cms.termsHtml },
    privacy: { title: 'Privacy Policy', html: cms.privacyHtml }
  };

  const current = contentMap[page];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-sm space-y-6">
        <h1 className="text-3xl font-extrabold">{current.title}</h1>
        <div
          className="prose prose-slate dark:prose-invert max-w-none text-sm sm:text-base leading-relaxed space-y-4"
          dangerouslySetInnerHTML={{ __html: current.html }}
        />
        {page === 'contact' && (
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-sm space-y-1">
            <div>
              <strong>Support Email:</strong> {settings.supportEmail}
            </div>
            <div>
              <strong>Phone / WhatsApp:</strong> {settings.supportPhone}
            </div>
            <div>
              <strong>Address:</strong> {settings.address}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};