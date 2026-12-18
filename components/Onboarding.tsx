import React, { useState } from 'react';
import { Church, ArrowRight, Loader2 } from 'lucide-react';
import { AppSettings } from '../types';
import { User } from 'firebase/auth';
import CustomSelect from './CustomSelect';

interface OnboardingProps {
  user: User;
  onComplete: (settings: AppSettings) => void;
  defaultName?: string;
}

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
];

const CURRENCY_OPTIONS = CURRENCIES.map(c => ({
  value: c.code,
  label: `${c.name} (${c.code})`,
  sublabel: `Symbol: ${c.symbol}`,
}));

const Onboarding: React.FC<OnboardingProps> = ({ user, onComplete, defaultName }) => {
  const [churchName, setChurchName] = useState('');
  const [currencyCode, setCurrencyCode] = useState('INR');
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [adminName, setAdminName] = useState(defaultName || user.displayName || '');
  const [isLoading, setIsLoading] = useState(false);

  const handleCurrencyChange = (code: string) => {
    setCurrencyCode(code);
    const selected = CURRENCIES.find(c => c.code === code);
    if (selected) setCurrencySymbol(selected.symbol);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!churchName || !adminName) return;

    setIsLoading(true);

    setTimeout(() => {
      const newSettings: AppSettings = {
        churchName,
        currency: currencyCode,
        currencySymbol,
        darkMode: false,
        administratorName: adminName,
        email: user.email || '',
      };
      onComplete(newSettings);
      setIsLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-velaza-50 dark:bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-5">
          <div className="w-16 h-16 bg-gradient-to-tr from-velaza-600 to-velaza-800 rounded-2xl flex items-center justify-center shadow-lg shadow-velaza-200 dark:shadow-none">
            <Church className="w-8 h-8 text-white" />
          </div>
        </div>

        <div className="text-center mb-6 space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-velaza-900 dark:text-white">
            Welcome to Church Fin Book
          </h1>
          <p className="text-xs sm:text-sm text-velaza-500 dark:text-slate-400">
            Let&apos;s set up your church profile to get started.
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-velaza-100 dark:border-neutral-800 p-5 sm:p-6 animate-fade-in">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Church Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Grace Community Church"
                value={churchName}
                onChange={e => setChurchName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all text-sm font-medium"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Currency
                </label>
                <CustomSelect
                  value={currencyCode}
                  onChange={handleCurrencyChange}
                  options={CURRENCY_OPTIONS}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Symbol
                </label>
                <div className="w-full px-3.5 py-2 sm:py-2.5 bg-velaza-100 dark:bg-neutral-800/50 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-500 dark:text-slate-400 font-bold font-mono cursor-not-allowed">
                  {currencySymbol}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Administrator Name
              </label>
              <input
                type="text"
                required
                placeholder="Your Name"
                value={adminName}
                onChange={e => setAdminName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all text-xs sm:text-sm font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !churchName}
              className="w-full py-3 bg-velaza-800 hover:bg-velaza-900 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-velaza-200 dark:shadow-none flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Get Started <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-velaza-400 mt-6">
          Church Fin Book • Secure Church Accounting
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
