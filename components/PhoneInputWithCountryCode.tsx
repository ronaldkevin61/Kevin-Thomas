import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import {
  COUNTRY_DIAL_CODES,
  extractDialCodeAndNumber,
  formatPhoneInput,
  getGlobalPhoneCountryCode,
} from '../constants';

interface PhoneInputWithCountryCodeProps {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
  inputClassName?: string;
  defaultDialCode?: string;
  id?: string;
  compact?: boolean;
}

export const PhoneInputWithCountryCode: React.FC<PhoneInputWithCountryCodeProps> = ({
  value,
  onChange,
  placeholder = '98765 43210',
  required = false,
  disabled = false,
  error,
  className = '',
  inputClassName = '',
  defaultDialCode,
  id,
}) => {
  const fallbackCode = defaultDialCode || getGlobalPhoneCountryCode() || '+91';
  const parsed = useMemo(
    () => extractDialCodeAndNumber(value, fallbackCode),
    [value, fallbackCode]
  );

  const [selectedDialCode, setSelectedDialCode] = useState<string>(
    parsed.dialCode || fallbackCode
  );
  const [selectedCountryName, setSelectedCountryName] = useState<string>(() => {
    const match = COUNTRY_DIAL_CODES.find(
      c => c.dialCode === (parsed.dialCode || fallbackCode)
    );
    return match?.country || 'India';
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value && value.trim().startsWith('+')) {
      setSelectedDialCode(parsed.dialCode);
      const match = COUNTRY_DIAL_CODES.find(c => c.dialCode === parsed.dialCode);
      if (match) setSelectedCountryName(match.country);
    }
  }, [parsed.dialCode, value]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const displayLocalNumber = useMemo(
    () => formatPhoneInput(parsed.localDigits, selectedDialCode),
    [parsed.localDigits, selectedDialCode]
  );

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      onChange('');
      return;
    }
    const formattedLocal = formatPhoneInput(raw, selectedDialCode);
    if (!formattedLocal) {
      onChange('');
      return;
    }
    onChange(`${selectedDialCode} ${formattedLocal}`);
  };

  const handleSelectCountry = (country: string, dialCode: string) => {
    setSelectedCountryName(country);
    setSelectedDialCode(dialCode);
    setDropdownOpen(false);
    setCountrySearch('');
    if (parsed.localDigits) {
      const formattedLocal = formatPhoneInput(parsed.localDigits, dialCode);
      onChange(formattedLocal ? `${dialCode} ${formattedLocal}` : '');
    }
  };

  const shortCountryIso = useMemo(() => {
    const map: Record<string, string> = {
      India: 'IN',
      'United States': 'US',
      Canada: 'CA',
      'United Kingdom': 'UK',
      Australia: 'AU',
      'United Arab Emirates': 'AE',
      Nigeria: 'NG',
      Kenya: 'KE',
      Ghana: 'GH',
      'South Africa': 'ZA',
      Singapore: 'SG',
      'New Zealand': 'NZ',
      Germany: 'DE',
      Philippines: 'PH',
      Malaysia: 'MY',
    };
    return (
      map[selectedCountryName] ||
      selectedCountryName.slice(0, 2).toUpperCase()
    );
  }, [selectedCountryName]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_DIAL_CODES;
    return COUNTRY_DIAL_CODES.filter(
      item =>
        item.country.toLowerCase().includes(q) ||
        item.dialCode.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const hasError = Boolean(error && error.trim());

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      <div
        className={`rounded-xl transition-colors ${
          hasError ? 'bg-red-100/90 dark:bg-red-950/50' : ''
        }`}
      >
        <div
          className={`h-[38px] sm:h-[36px] flex items-stretch rounded-xl border transition-[border-color,box-shadow] duration-150 ${
            hasError
              ? 'bg-white dark:bg-neutral-900 border-[1.5px] border-red-600 dark:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20'
              : 'border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 focus-within:border-velaza-600 dark:focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-velaza-600/15 dark:focus-within:ring-emerald-500/20'
          } ${disabled ? 'opacity-50 pointer-events-none' : ''} ${inputClassName}`}
        >
          <button
            type="button"
            disabled={disabled}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            onClick={() => setDropdownOpen(prev => !prev)}
            title={`${selectedCountryName} (${selectedDialCode})`}
            className={`h-full px-2.5 border-r border-velaza-200 dark:border-neutral-700 text-xs font-semibold font-mono tabular-nums text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-700/70 rounded-l-[11px] inline-flex items-center gap-1 shrink-0 cursor-pointer select-none transition-colors ${
              dropdownOpen ? 'bg-velaza-50 dark:bg-neutral-700/80' : ''
            }`}
          >
            <span className="text-[10.5px] font-sans font-bold text-velaza-800 dark:text-emerald-400">
              {shortCountryIso}
            </span>
            <span>{selectedDialCode}</span>
            <ChevronDown
              className={`w-3 h-3 text-velaza-400 dark:text-neutral-400 transition-transform duration-150 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <input
            id={id}
            type="tel"
            required={required}
            disabled={disabled}
            value={displayLocalNumber}
            onChange={handleNumberChange}
            placeholder={placeholder}
            aria-invalid={hasError || undefined}
            className="flex-1 min-w-0 px-2.5 bg-transparent border-0 outline-none text-[13px] sm:text-xs font-medium font-mono tabular-nums text-velaza-900 dark:text-white placeholder:font-sans placeholder:text-velaza-400 dark:placeholder:text-neutral-500 rounded-r-[11px]"
          />
        </div>
        {hasError && (
          <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-red-900 dark:text-red-200 leading-snug">
            {error}
          </div>
        )}
      </div>

      {dropdownOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-[120] w-72 max-w-[calc(100vw-2rem)] bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
          <div className="p-2 border-b border-velaza-100 dark:border-neutral-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={countrySearch}
                onChange={e => setCountrySearch(e.target.value)}
                placeholder="Search country or code (+91, +1)..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-velaza-600 dark:focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar" role="listbox">
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                No matching countries
              </div>
            ) : (
              filteredCountries.map(item => {
                const isSelected =
                  item.dialCode === selectedDialCode &&
                  item.country === selectedCountryName;
                return (
                  <button
                    key={`${item.country}-${item.dialCode}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectCountry(item.country, item.dialCode)}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-velaza-50 dark:bg-emerald-950/40 text-velaza-900 dark:text-emerald-300 font-semibold'
                        : 'text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="truncate">{item.country}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[11px] text-velaza-500 dark:text-neutral-400 shrink-0">
                      <span>{item.dialCode}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-velaza-800 dark:text-emerald-400" />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PhoneInputWithCountryCode;
