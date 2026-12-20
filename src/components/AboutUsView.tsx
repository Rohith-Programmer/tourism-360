import React from 'react';
import { CheckCircle2, Compass, HeartHandshake, Leaf, ShieldCheck, Wallet } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const ICONS = [Compass, CheckCircle2, ShieldCheck, HeartHandshake, Wallet, Leaf];

export const AboutUsView: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="border-b border-emerald-100 pb-6 text-center">
        <p className="text-xs font-medium text-emerald-700 mb-1">{t.aboutTagline}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900">
          {t.aboutHeading}
        </h1>
      </div>

      <section className="bg-white border border-emerald-100 rounded-xl p-6 sm:p-8 space-y-4 leading-relaxed text-slate-700 text-base">
        <p>{t.aboutP1}</p>
        <p>{t.aboutP2}</p>
        <p>{t.aboutP3}</p>
        <p className="text-emerald-900 font-medium">{t.aboutP4}</p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-slate-900 text-center">
          {t.ourObjectives}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {t.objectives.map((obj, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <div
                key={obj.title}
                className="bg-white border border-emerald-100 rounded-xl p-5 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-orange-600" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {obj.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{obj.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
