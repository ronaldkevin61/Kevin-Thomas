import React, { useState, useMemo, useRef } from 'react';
import { Transaction, TransactionType, Member, Fund } from '../types';
import {
  Printer,
  Search,
  ShieldCheck,
  Building2,
  Church,
  FileText,
  ChevronLeft,
  Settings2,
  X,
  Check,
  Landmark,
  Eye,
  Download,
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { findFundForCategory } from '../constants';
import Filter, { STANDARD_MONTH_OPTIONS } from './Filter';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import ListPagination from './ListPagination';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  MobileHeaderMenu,
  PageTopActions,
  exportRowsToCsv,
} from './BulkActionSystem';

const PAGE_SIZE = 20;
const STATEMENT_TEMPLATE_STORAGE_KEY = 'cfb_statement_template_v1';

const parseSafeLocalDate = (dateStr: string): Date => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T00:00:00`);
  }
  return new Date(dateStr);
};

interface StatementTemplateConfig {
  churchSubtitle: string;
  thankYouNote: string;
  taxDisclaimer: string;
  signatoryName: string;
  signatoryTitle: string;
}

const DEFAULT_TEMPLATE: StatementTemplateConfig = {
  churchSubtitle: 'Official Donor Contribution & Tax Statement',
  thankYouNote:
    'Thank you for your faithful generosity and partnership in the ministry. Your contributions make a lasting impact in our church and community.',
  taxDisclaimer:
    'No goods or services were provided in exchange for these contributions other than intangible religious benefits. Please retain this statement for your tax records.',
  signatoryName: '',
  signatoryTitle: 'Church Treasurer / Authorized Signatory',
};

interface StatementsProps {
  transactions: Transaction[];
  members: Member[];
  funds?: Fund[];
  churchName: string;
  currencySymbol: string;
  logoUrl?: string;
}

interface ContributorSummary {
  member: Member;
  txs: Transaction[];
  taxDeductibleTotal: number;
  nonDeductibleTotal: number;
  combinedTotal: number;
  fundBreakdown: { fundName: string; amount: number; count: number; isTaxDeductible: boolean }[];
  lastGiftDate: string;
}

const Statements: React.FC<StatementsProps> = ({
  transactions,
  members,
  funds = [],
  churchName,
  currencySymbol,
  logoUrl,
}) => {
  const resolvedLogoUrl = useMemo(() => {
    if (logoUrl) return logoUrl;
    try {
      const raw = localStorage.getItem('settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.logoUrl) return parsed.logoUrl as string;
      }
    } catch {
      // ignore
    }
    return '';
  }, [logoUrl]);
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<string>(currentYear.toString());
  const [month, setMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [periodPreset, setPeriodPreset] = useState<'THIS_YEAR' | 'LAST_YEAR' | 'ALL_TIME' | 'CUSTOM'>('THIS_YEAR');
  const [taxFilter, setTaxFilter] = useState<'ALL' | 'TAX_DEDUCTIBLE' | 'NON_DEDUCTIBLE'>('ALL');
  const [fundFilter, setFundFilter] = useState<string>('ALL');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Selected Donor for Individual Preview or Bulk Print List
  const [previewMemberIds, setPreviewMemberIds] = useState<string[]>([]);

  // Customizable Letterhead & Tax Disclaimer Modal 
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [templateConfig, setTemplateConfig] = useState<StatementTemplateConfig>(() => {
    try {
      const raw = localStorage.getItem(STATEMENT_TEMPLATE_STORAGE_KEY);
      if (!raw) return DEFAULT_TEMPLATE;
      return { ...DEFAULT_TEMPLATE, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_TEMPLATE;
    }
  });

  const saveTemplateConfig = (next: StatementTemplateConfig) => {
    setTemplateConfig(next);
    try {
      localStorage.setItem(STATEMENT_TEMPLATE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    setIsTemplateModalOpen(false);
  };

  const yearOptions = useMemo(() => {
    const startYear = 2020;
    const endYear = currentYear + 2;
    const opts = [{ value: 'ALL', label: 'All Years' }];
    for (let i = endYear; i >= startYear; i--) {
      opts.push({ value: i.toString(), label: i.toString() });
    }
    return opts;
  }, [currentYear]);

  const fundOptions = useMemo(() => {
    return [
      { value: 'ALL', label: 'All Funds' },
      ...funds
        .filter(f => !f.isArchived)
        .map(f => ({ value: f.id, label: f.name })),
    ];
  }, [funds]);

  const methodOptions = useMemo(() => {
    const methods = new Set<string>();
    transactions.forEach(t => {
      if (t.type === TransactionType.INCOME && t.paymentMethod) {
        methods.add(t.paymentMethod);
      }
    });
    return [
      { value: 'ALL', label: 'All Payment Methods' },
      ...Array.from(methods).map(m => ({ value: m, label: m })),
    ];
  }, [transactions]);

  const isTxTaxDeductible = (t: Transaction): boolean => {
    const resolvedFund = findFundForCategory(t.category, funds, t.fundId);
    if (!resolvedFund) return true;
    return resolvedFund.isTaxDeductible !== false;
  };

  const applyPreset = (preset: 'THIS_YEAR' | 'LAST_YEAR' | 'ALL_TIME') => {
    setPeriodPreset(preset);
    setStartDate('');
    setEndDate('');
    setMonth('ALL');
    if (preset === 'THIS_YEAR') {
      setYear(currentYear.toString());
    } else if (preset === 'LAST_YEAR') {
      setYear((currentYear - 1).toString());
    } else {
      setYear('ALL');
    }
    setCurrentPage(1);
  };

  // Filter all income transactions with a memberId in the selected period
  const filteredIncomeTransactions = useMemo(() => {
    return transactions
      .filter(t => {
        if (t.isArchived || t.type !== TransactionType.INCOME || !t.memberId) {
          return false;
        }
        if (startDate || endDate) {
          if (startDate && t.date < startDate) return false;
          if (endDate && t.date > endDate) return false;
        } else {
          const txDate = parseSafeLocalDate(t.date);
          if (year !== 'ALL' && txDate.getFullYear().toString() !== year) {
            return false;
          }
          if (month !== 'ALL' && txDate.getMonth().toString() !== month) {
            return false;
          }
        }
        if (fundFilter !== 'ALL') {
          const resolvedFund = findFundForCategory(t.category, funds, t.fundId);
          if (resolvedFund?.id !== fundFilter) return false;
        }
        if (
          methodFilter !== 'ALL' &&
          (t.paymentMethod || '').toLowerCase() !== methodFilter.toLowerCase()
        ) {
          return false;
        }
        if (taxFilter === 'TAX_DEDUCTIBLE' && !isTxTaxDeductible(t)) {
          return false;
        }
        if (taxFilter === 'NON_DEDUCTIBLE' && isTxTaxDeductible(t)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => parseSafeLocalDate(a.date).getTime() - parseSafeLocalDate(b.date).getTime());
  }, [
    transactions,
    year,
    month,
    startDate,
    endDate,
    fundFilter,
    methodFilter,
    taxFilter,
    funds,
  ]);

  // Group by Member to build / Tithely Contributor Summaries
  const contributorSummaries = useMemo<ContributorSummary[]>(() => {
    const memberMap = new Map<string, Member>();
    members.forEach(m => {
      if (!m.isArchived) memberMap.set(m.id, m);
    });

    const grouped = new Map<string, Transaction[]>();
    filteredIncomeTransactions.forEach(tx => {
      if (!tx.memberId || !memberMap.has(tx.memberId)) return;
      const list = grouped.get(tx.memberId) || [];
      list.push(tx);
      grouped.set(tx.memberId, list);
    });

    const summaries: ContributorSummary[] = [];
    grouped.forEach((txs, memberId) => {
      const member = memberMap.get(memberId);
      if (!member) return;

      let taxDeductibleTotal = 0;
      let nonDeductibleTotal = 0;
      const fundMap = new Map<
        string,
        { fundName: string; amount: number; count: number; isTaxDeductible: boolean }
      >();

      txs.forEach(t => {
        const resolvedFund = findFundForCategory(t.category, funds, t.fundId);
        const fundName = resolvedFund?.name || t.category || 'General Fund';
        const taxDed = resolvedFund ? resolvedFund.isTaxDeductible !== false : true;

        if (taxDed) {
          taxDeductibleTotal += t.amount;
        } else {
          nonDeductibleTotal += t.amount;
        }

        const existing = fundMap.get(fundName);
        if (existing) {
          existing.amount += t.amount;
          existing.count += 1;
        } else {
          fundMap.set(fundName, {
            fundName,
            amount: t.amount,
            count: 1,
            isTaxDeductible: taxDed,
          });
        }
      });

      const lastGiftDate = txs[txs.length - 1]?.date || '';

      summaries.push({
        member,
        txs,
        taxDeductibleTotal,
        nonDeductibleTotal,
        combinedTotal: taxDeductibleTotal + nonDeductibleTotal,
        fundBreakdown: Array.from(fundMap.values()).sort((a, b) => b.amount - a.amount),
        lastGiftDate,
      });
    });

    const q = searchTerm.trim().toLowerCase();
    const searched = q
      ? summaries.filter(
          s =>
            s.member.name.toLowerCase().includes(q) ||
            (s.member.mobile || '').toLowerCase().includes(q) ||
            (s.member.email || '').toLowerCase().includes(q)
        )
      : summaries;

    return searched.sort((a, b) => b.combinedTotal - a.combinedTotal);
  }, [filteredIncomeTransactions, members, funds, searchTerm]);

  const bulk = useBulkSelection(contributorSummaries, item => item.member.id);

  const overallStats = useMemo(() => {
    let taxDeductible = 0;
    let nonDeductible = 0;
    let giftCount = 0;
    contributorSummaries.forEach(s => {
      taxDeductible += s.taxDeductibleTotal;
      nonDeductible += s.nonDeductibleTotal;
      giftCount += s.txs.length;
    });
    return {
      contributors: contributorSummaries.length,
      giftCount,
      taxDeductible,
      nonDeductible,
      combined: taxDeductible + nonDeductible,
    };
  }, [contributorSummaries]);

  const periodLabel = useMemo(() => {
    if (startDate || endDate) {
      return `${startDate || 'Start'} to ${endDate || 'Present'}`;
    }
    const monthName =
      month !== 'ALL'
        ? `${STANDARD_MONTH_OPTIONS.find(m => m.value === month)?.label || ''} `
        : '';
    return `${monthName}${year === 'ALL' ? 'All Years' : year}`;
  }, [startDate, endDate, month, year]);

  const totalPages = Math.max(1, Math.ceil(contributorSummaries.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedContributors = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return contributorSummaries.slice(start, start + PAGE_SIZE);
  }, [contributorSummaries, safeCurrentPage]);

  const previewSummaries = useMemo(() => {
    if (previewMemberIds.length === 0) return [];
    const idSet = new Set(previewMemberIds);
    return contributorSummaries.filter(s => idSet.has(s.member.id));
  }, [contributorSummaries, previewMemberIds]);

  const handlePrintStatements = () => {
    const reportEl = document.getElementById('printable-statements');
    if (!reportEl) {
      window.focus();
      window.print();
      return;
    }

    try {
      const existingFrame = document.getElementById('churchfin-statement-print-frame');
      if (existingFrame) existingFrame.remove();

      const iframe = document.createElement('iframe');
      iframe.id = 'churchfin-statement-print-frame';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) {
        window.focus();
        window.print();
        return;
      }

      const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
        .map(el => el.outerHTML)
        .join('\n');

      doc.open();
      doc.write(`
        <!DOCTYPE html>
        <html lang="en">
          <head>
            <meta charset="UTF-8" />
            <title>${churchName} - Giving Statements (${periodLabel})</title>
            <script src="https://cdn.tailwindcss.com"></script>
            ${styles}
            <style>
              body {
                background: #ffffff !important;
                color: #000000 !important;
                padding: 16px !important;
                margin: 0 !important;
                font-family: 'Inter', sans-serif;
              }
              .font-mono, .tabular-nums {
                font-family: 'JetBrains Mono', monospace !important;
                font-variant-numeric: tabular-nums;
              }
              .print\\:hidden, .no-print {
                display: none !important;
              }
              .statement-page-break {
                page-break-after: always;
                break-after: page;
              }
              .statement-page-break:last-child {
                page-break-after: auto;
                break-after: auto;
              }
            </style>
          </head>
          <body>
            <div id="printable-statements">${reportEl.innerHTML}</div>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          window.focus();
          window.print();
        }
      }, 350);
    } catch {
      window.focus();
      window.print();
    }
  };

  const openAndPrintMember = (memberId: string) => {
    setPreviewMemberIds([memberId]);
    setTimeout(() => {
      handlePrintStatements();
    }, 150);
  };

  const openAndBulkPrint = () => {
    const targetIds =
      bulk.selectedCount > 0
        ? Array.from(bulk.selectedIds)
        : contributorSummaries.map(s => s.member.id);
    if (targetIds.length === 0) return;
    setPreviewMemberIds(targetIds);
    setTimeout(() => {
      handlePrintStatements();
    }, 180);
  };

  const handleBulkExportCsv = () => {
    const rows = bulk.selectedItems.map(item => ({
      DonorName: item.member.name,
      Phone: item.member.mobile || '',
      Email: item.member.email || '',
      Period: periodLabel,
      GiftCount: item.txs.length,
      TaxDeductibleGiving: item.taxDeductibleTotal,
      NonDeductibleGiving: item.nonDeductibleTotal,
      TotalContributed: item.combinedTotal,
      LastGiftDate: item.lastGiftDate,
    }));
    exportRowsToCsv(`giving_statements_${periodLabel.replace(/\s+/g, '_')}.csv`, rows);
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
      {/* Top Header & Action Controls */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 print:hidden no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          {previewMemberIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPreviewMemberIds([])}
              className="w-9 h-9 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 flex items-center justify-center hover:bg-velaza-50 shrink-0"
              title="Back to All Contributors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
              {previewMemberIds.length > 0
                ? previewMemberIds.length === 1
                  ? 'Donor Giving Statement'
                  : `Bulk Giving Statements (${previewMemberIds.length} Donors)`
                : 'Giving Statements'}
            </h2>
          </div>
        </div>

        <PageTopActions>
          {previewMemberIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPreviewMemberIds([])}
              className="lg:hidden w-9 h-9 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 flex items-center justify-center hover:bg-velaza-50 shrink-0"
              title="Back to All Contributors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          {previewMemberIds.length === 0 && (
            <BulkToolbarControls
              selectedCount={bulk.selectedCount}
              totalCount={bulk.totalCount}
              isAllSelected={bulk.isAllSelected}
              onToggleSelectAll={bulk.toggleSelectAll}
            />
          )}

          {previewMemberIds.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(prev => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => searchInputRef.current?.focus(), 40);
                  } else {
                    setSearchTerm('');
                  }
                  return next;
                });
              }}
              title="Search contributors"
              className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
                isSearchOpen || Boolean(searchTerm)
                  ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          <Filter
            year={year}
            onYearChange={val => {
              setYear(val);
              setPeriodPreset('CUSTOM');
            }}
            yearOptions={yearOptions}
            defaultYear={currentYear.toString()}
            month={month}
            onMonthChange={val => {
              setMonth(val);
              setPeriodPreset('CUSTOM');
            }}
            startDate={startDate}
            onStartDateChange={val => {
              setStartDate(val);
              setPeriodPreset('CUSTOM');
            }}
            endDate={endDate}
            onEndDateChange={val => {
              setEndDate(val);
              setPeriodPreset('CUSTOM');
            }}
            extraFilters={[
              {
                label: 'Church Fund',
                value: fundFilter,
                defaultValue: 'ALL',
                options: fundOptions,
                onChange: setFundFilter,
              },
              {
                label: 'Payment Method',
                value: methodFilter,
                defaultValue: 'ALL',
                options: methodOptions,
                onChange: setMethodFilter,
              },
            ]}
          />

          <button
            type="button"
            onClick={() => setIsTemplateModalOpen(true)}
            data-mobile-label="Customize Letter"
            className="hidden sm:flex h-9 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold items-center gap-1.5 shrink-0"
            title="Customize Letter"
          >
            <Settings2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Customize Letter</span>
          </button>

          {previewMemberIds.length > 0 ? (
            <button
              type="button"
              onClick={handlePrintStatements}
              data-mobile-label="Print Statement"
              className="flex items-center gap-1.5 bg-velaza-900 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:opacity-90 shadow-sm font-bold text-xs sm:text-sm transition-opacity cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print {previewMemberIds.length > 1 ? `(${previewMemberIds.length})` : 'Statement'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openAndBulkPrint}
              disabled={contributorSummaries.length === 0}
              data-mobile-label={
                bulk.selectedCount > 0
                  ? `Print (${bulk.selectedCount})`
                  : 'Print All'
              }
              className="flex items-center gap-1.5 bg-velaza-900 dark:bg-emerald-600 text-white px-3 sm:px-3.5 py-2 rounded-xl hover:opacity-90 shadow-sm font-bold text-xs whitespace-nowrap transition-opacity disabled:opacity-40 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {bulk.selectedCount > 0
                  ? `Print (${bulk.selectedCount})`
                  : 'Print All'}
              </span>
            </button>
          )}

          <MobileHeaderMenu
            showColumns={false}
            mobileSections={[
              {
                id: 'statement-tax-period',
                title: 'Tax Year & Period',
                icon: Calendar,
                badge:
                  periodPreset === 'THIS_YEAR'
                    ? String(currentYear)
                    : periodPreset === 'LAST_YEAR'
                      ? String(currentYear - 1)
                      : periodPreset === 'ALL_TIME'
                        ? 'All Time'
                        : year === 'ALL'
                          ? 'Custom'
                          : year,
                content: (
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        { id: 'THIS_YEAR', label: `This Year (${currentYear})` },
                        {
                          id: 'LAST_YEAR',
                          label: `Last Year Tax (${currentYear - 1})`,
                        },
                        { id: 'ALL_TIME', label: 'All Time' },
                      ] as const
                    ).map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyPreset(p.id)}
                        className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          periodPreset === p.id
                            ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-2xs'
                            : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50'
                        }`}
                      >
                        <span>{p.label}</span>
                        {periodPreset === p.id && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </PageTopActions>
      </div>

      {/* Expandable Search Bar */}
      {(isSearchOpen || Boolean(searchTerm)) && previewMemberIds.length === 0 && (
        <div className="relative print:hidden no-print">
          <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search donor name, phone number, or email..."
            className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Desktop Quick Period & Tax Status Bar (Moved into Page Options on Mobile) */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 print:hidden no-print">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(
            [
              { id: 'THIS_YEAR', label: `This Year (${currentYear})` },
              { id: 'LAST_YEAR', label: `Last Year Tax (${currentYear - 1})` },
              { id: 'ALL_TIME', label: 'All Time' },
            ] as const
          ).map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                periodPreset === p.id
                  ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-2xs'
                  : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-600 dark:text-slate-300 hover:bg-velaza-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full sm:w-auto">
          {(
            [
              { id: 'ALL', label: 'All Gifts' },
              { id: 'TAX_DEDUCTIBLE', label: 'Tax-Deductible' },
              { id: 'NON_DEDUCTIBLE', label: 'Non-Deductible' },
            ] as const
          ).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTaxFilter(tab.id)}
              className={`py-1.5 px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap ${
                taxFilter === tab.id
                  ? 'bg-white dark:bg-neutral-700 text-velaza-900 dark:text-white shadow-2xs'
                  : 'text-velaza-500 dark:text-slate-400 hover:text-velaza-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Card Summary Strip (Responsive on Mobile) */}
      {previewMemberIds.length === 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 print:hidden no-print">
          <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
            <p className="text-[10px] sm:text-xs font-bold text-velaza-400 dark:text-slate-400 uppercase tracking-wider truncate">
              Contributors ({periodLabel})
            </p>
            <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-800 dark:text-white mt-0.5">
              {overallStats.contributors}
            </p>
            <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
              {overallStats.giftCount} recorded gifts
            </p>
          </div>

          <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
            <p className="text-[10px] sm:text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider truncate">
              Tax-Deductible Giving
            </p>
            <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
              {currencySymbol}
              {overallStats.taxDeductible.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
              Eligible for tax receipts
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
            <p className="text-[10px] sm:text-xs font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Combined Total Given
            </p>
            <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5 truncate">
              {currencySymbol}
              {overallStats.combined.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
              Non-deductible: {currencySymbol}
              {overallStats.nonDeductible.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 1: CONTRIBUTORS OVERVIEW TABLE (BULK & INDIVIDUAL SELECTION)
      ===================================================================== */}
      {previewMemberIds.length === 0 ? (
        contributorSummaries.length === 0 ? (
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white">
                No donor contributions found for {periodLabel}
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 max-w-md mx-auto">
                Record member-linked income transactions or switch the year/period filter above to generate individual or bulk giving statements.
              </p>
            </div>
          </div>
        ) : (
          <>
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-velaza-50/70 dark:bg-neutral-800/70 border-b border-velaza-100 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                    <th className="py-3 px-3 w-10 text-center align-middle">
                      <BulkCheckbox
                        checked={bulk.isAllSelected}
                        indeterminate={bulk.isPartiallySelected}
                        onChange={bulk.toggleSelectAll}
                        isSelectionMode={bulk.isSelectionMode}
                        ariaLabel="Select all contributors"
                      />
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Donor / Member</th>
                    <th className="py-3 px-4 whitespace-nowrap">Fund Breakdown</th>
                    <th className="w-px py-3 px-3.5 text-right whitespace-nowrap">Gifts</th>
                    <th className="w-px py-3 px-3.5 text-right whitespace-nowrap">Tax-Deductible</th>
                    <th className="w-px py-3 px-3.5 text-right whitespace-nowrap">Total Given</th>
                    <th className="w-px py-3 px-3.5 text-right whitespace-nowrap">Statement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                  {paginatedContributors.map(item => {
                    const isChecked = bulk.isSelected(item.member.id);
                    return (
                      <tr
                        key={item.member.id}
                        {...bulk.getItemSelectionProps(item.member.id, () =>
                          setPreviewMemberIds([item.member.id])
                        )}
                        className={`hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors ${
                          isChecked ? 'bg-velaza-50/90 dark:bg-emerald-950/20' : ''
                        }`}
                      >
                        <td
                          className="py-3 px-3 text-center align-middle"
                          onClick={e => e.stopPropagation()}
                        >
                          <BulkCheckbox
                            checked={isChecked}
                            onChange={() => bulk.toggleSelect(item.member.id)}
                            isSelectionMode={bulk.isSelectionMode}
                            ariaLabel={`Select ${item.member.name}`}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-velaza-900 dark:text-white">
                            {item.member.name}
                          </div>
                          <div className="text-[11px] text-velaza-500 dark:text-slate-400">
                            {item.member.mobile || 'No phone'}
                            {item.member.email ? ` · ${item.member.email}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {item.fundBreakdown.slice(0, 3).map(fb => (
                              <span
                                key={fb.fundName}
                                className="px-2 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/70 dark:border-neutral-700 text-[10px] font-semibold text-velaza-700 dark:text-slate-300 font-mono tabular-nums"
                              >
                                {fb.fundName}: {currencySymbol}
                                {fb.amount.toLocaleString('en-IN')}
                              </span>
                            ))}
                            {item.fundBreakdown.length > 3 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] text-velaza-400">
                                +{item.fundBreakdown.length - 3} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="w-px py-3 px-3.5 text-right font-mono tabular-nums font-semibold text-velaza-700 dark:text-slate-300 whitespace-nowrap">
                          {item.txs.length}
                        </td>
                        <td className="w-px py-3 px-3.5 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {currencySymbol}
                          {item.taxDeductibleTotal.toLocaleString('en-IN')}
                        </td>
                        <td className="w-px py-3 px-3.5 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white whitespace-nowrap">
                          {currencySymbol}
                          {item.combinedTotal.toLocaleString('en-IN')}
                        </td>
                        <td
                          className="w-px py-3 px-3.5 text-right whitespace-nowrap"
                          onClick={e => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewMemberIds([item.member.id])}
                              className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openAndPrintMember(item.member.id)}
                              className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={contributorSummaries.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
          </>
        )
      ) : (
        /* =====================================================================
            MODE 2: FORMATTED DONOR STATEMENT PREVIEW & BULK PRINT VIEW
        ===================================================================== */
        <div id="printable-statements" className="space-y-8">
          {previewSummaries.map(summary => (
            <div
              key={summary.member.id}
              className="statement-page-break bg-white p-5 sm:p-8 md:p-10 rounded-2xl shadow-lg border border-velaza-100 max-w-5xl mx-auto print:shadow-none print:border-none print:p-0 print:w-full dark:bg-neutral-900 dark:border-neutral-800 print:dark:bg-white print:dark:text-black overflow-hidden relative"
            >
              {/* Watermark */}
              <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                <Church className="w-40 h-40 sm:w-56 sm:h-56 text-velaza-900 dark:text-white" />
              </div>

              {/* Church Statement Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-velaza-900 dark:border-white pb-4 sm:pb-6 mb-6 print:border-black gap-4 relative z-10">
                <div className="flex gap-3 items-center">
                  {resolvedLogoUrl ? (
                    <img
                      src={resolvedLogoUrl}
                      alt={churchName}
                      className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl object-contain bg-white border border-velaza-200 dark:border-neutral-700 p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 sm:w-14 sm:h-14 bg-velaza-900 dark:bg-white text-white dark:text-black flex items-center justify-center rounded-xl shrink-0">
                      <Building2 className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                  )}
                  <div>
                    <h1 className="text-lg sm:text-2xl font-extrabold text-velaza-900 dark:text-white print:text-black tracking-tight">
                      {churchName}
                    </h1>
                    <p className="text-xs text-velaza-500 dark:text-slate-400 print:text-gray-600 font-medium mt-0.5 uppercase tracking-wide">
                      {templateConfig.churchSubtitle}
                    </p>
                  </div>
                </div>

                <div className="text-left sm:text-right w-full sm:w-auto bg-velaza-50 dark:bg-neutral-800/50 print:bg-transparent p-3 rounded-xl sm:bg-transparent sm:p-0">
                  <h2 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white print:text-black">
                    Contribution Statement
                  </h2>
                  <p className="text-xs text-velaza-500 dark:text-slate-400 print:text-gray-600 mt-0.5">
                    Statement Period:{' '}
                    <span className="font-semibold font-mono tabular-nums text-velaza-900 dark:text-white print:text-black">
                      {periodLabel}
                    </span>
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-velaza-400 mt-1 print:text-gray-500">
                    Issued: {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* Donor Recipient Block & Thank-You Note */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 relative z-10">
                <div className="p-4 rounded-xl bg-velaza-50 dark:bg-neutral-800 print:bg-slate-50 border border-velaza-200 dark:border-neutral-700 print:border-slate-300">
                  <p className="text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Prepared For Donor:
                  </p>
                  <p className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white print:text-black">
                    {summary.member.name}
                  </p>
                  {summary.member.mobile && (
                    <p className="text-xs text-velaza-600 dark:text-slate-300 print:text-black mt-0.5">
                      Phone: {summary.member.mobile}
                    </p>
                  )}
                  {summary.member.email && (
                    <p className="text-xs text-velaza-600 dark:text-slate-300 print:text-black">
                      Email: {summary.member.email}
                    </p>
                  )}
                </div>

                {templateConfig.thankYouNote && (
                  <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 print:bg-slate-50 border border-emerald-200/70 dark:border-emerald-900/40 print:border-slate-300 flex items-center">
                    <p className="text-xs text-velaza-700 dark:text-slate-300 print:text-black leading-relaxed italic">
                      "{templateConfig.thankYouNote}"
                    </p>
                  </div>
                )}
              </div>

              {/* Summary Cards + Fund Breakdown  */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 relative z-10">
                <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 print:bg-white border border-emerald-200 dark:border-emerald-900/50 print:border-slate-300">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Tax-Deductible Total</span>
                  </span>
                  <span className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 print:text-black block mt-1">
                    {currencySymbol}
                    {summary.taxDeductibleTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 print:bg-white border border-velaza-200 dark:border-neutral-700 print:border-slate-300">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 block">
                    Non-Deductible Giving
                  </span>
                  <span className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white print:text-black block mt-1">
                    {currencySymbol}
                    {summary.nonDeductibleTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 print:bg-slate-50 border border-velaza-200 dark:border-neutral-700 print:border-slate-300">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-300 block">
                    Total Contributed ({summary.txs.length} Gifts)
                  </span>
                  <span className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white print:text-black block mt-1">
                    {currencySymbol}
                    {summary.combinedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Giving by Fund / Category Summary Table */}
              <div className="mb-6 relative z-10">
                <div className="flex items-center gap-1.5 mb-2">
                  <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-velaza-700 dark:text-slate-300 print:text-black">
                    Summary by Fund &amp; Category
                  </h3>
                </div>
                <div className="rounded-xl border border-velaza-200 dark:border-neutral-700 print:border-slate-300 overflow-hidden">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-velaza-50 dark:bg-neutral-800 print:bg-slate-100 border-b border-velaza-200 dark:border-neutral-700 print:border-slate-300 text-left">
                        <th className="py-2 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Fund / Designation
                        </th>
                        <th className="py-2 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Tax Status
                        </th>
                        <th className="py-2 px-3 text-right font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Gifts
                        </th>
                        <th className="py-2 px-3 text-right font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 print:divide-slate-200">
                      {summary.fundBreakdown.map(fb => (
                        <tr key={fb.fundName}>
                          <td className="py-2 px-3 font-semibold text-velaza-900 dark:text-white print:text-black">
                            {fb.fundName}
                          </td>
                          <td className="py-2 px-3">
                            {fb.isTaxDeductible ? (
                              <span className="text-emerald-700 dark:text-emerald-400 print:text-black font-semibold">
                                Tax-Deductible
                              </span>
                            ) : (
                              <span className="text-velaza-500 dark:text-slate-400 print:text-gray-600">
                                Non-Deductible
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-velaza-600 dark:text-slate-300 print:text-black">
                            {fb.count}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white print:text-black">
                            {currencySymbol}
                            {fb.amount.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Itemized Chronological Contributions Table */}
              <div className="relative z-10">
                <h3 className="text-xs font-bold uppercase tracking-wider text-velaza-700 dark:text-slate-300 print:text-black mb-2">
                  Itemized Contribution Records
                </h3>
                <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-700 print:border-slate-300">
                  <table className="w-full text-xs sm:text-sm border-collapse min-w-[520px]">
                    <thead>
                      <tr className="text-left bg-velaza-50 dark:bg-neutral-800 print:bg-slate-100 border-b border-velaza-200 dark:border-neutral-700 print:border-slate-300">
                        <th className="py-2.5 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Date
                        </th>
                        <th className="py-2.5 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Category &amp; Fund
                        </th>
                        <th className="py-2.5 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Method
                        </th>
                        <th className="py-2.5 px-3 font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Notes / Reference
                        </th>
                        <th className="py-2.5 px-3 text-right font-bold text-velaza-700 dark:text-slate-200 print:text-black">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 print:divide-slate-200">
                      {summary.txs.map(t => {
                        const resolvedFund = findFundForCategory(t.category, funds, t.fundId);
                        return (
                          <tr key={t.id} className="print:text-black">
                            <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300 print:text-black whitespace-nowrap font-mono">
                              {parseSafeLocalDate(t.date).toLocaleDateString()}
                            </td>
                            <td className="py-2.5 px-3 text-velaza-800 dark:text-slate-200 print:text-black">
                              <span className="font-semibold">{t.category}</span>
                              {resolvedFund && (
                                <span className="text-xs text-velaza-500 dark:text-slate-400 print:text-gray-600">
                                  {' '}
                                  · {resolvedFund.name}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300 print:text-black">
                              {t.paymentMethod}
                            </td>
                            <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300 print:text-black">
                              {t.description || t.referenceNumber || '-'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400 print:text-black">
                              {currencySymbol}
                              {t.amount.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tax Disclaimer & Authorized Signature Footer */}
              <div className="mt-8 pt-5 border-t border-velaza-200 dark:border-neutral-700 print:border-black flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 relative z-10">
                <div className="max-w-xl space-y-1">
                  <p className="text-[11px] text-velaza-600 dark:text-slate-300 print:text-black leading-relaxed">
                    {templateConfig.taxDisclaimer}
                  </p>
                  <p className="text-[10px] text-velaza-400 dark:text-slate-500 print:text-gray-600">
                    Generated electronically by {churchName}.
                  </p>
                </div>
                <div className="text-center shrink-0">
                  {templateConfig.signatoryName && (
                    <p className="text-xs font-bold text-velaza-900 dark:text-white print:text-black mb-1">
                      {templateConfig.signatoryName}
                    </p>
                  )}
                  <div className="w-40 sm:w-48 border-b border-velaza-400 dark:border-slate-500 mb-1.5 print:border-black" />
                  <p className="text-[10px] font-semibold text-velaza-500 dark:text-slate-400 uppercase tracking-wider print:text-black">
                    {templateConfig.signatoryTitle || 'Authorized Signature'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Standardized Bulk Action Bar (Desktop Bar + Mobile Compact Pill) */}
      {previewMemberIds.length === 0 && (
        <BulkActionBar
          selectedCount={bulk.selectedCount}
          totalCount={bulk.totalCount}
          isAllSelected={bulk.isAllSelected}
          onToggleSelectAll={bulk.toggleSelectAll}
          onClearSelection={bulk.clearSelection}
          entityLabel="donor"
          pluralLabel="donors"
          actions={[
            {
              id: 'view-selected',
              label: 'Preview Statements',
              icon: Eye,
              variant: 'default',
              onClick: () => setPreviewMemberIds(Array.from(bulk.selectedIds)),
            },
            {
              id: 'print-selected',
              label: 'Print Statements',
              icon: Printer,
              variant: 'emerald',
              onClick: openAndBulkPrint,
            },
            {
              id: 'export-csv',
              label: 'Export Summary CSV',
              icon: Download,
              variant: 'default',
              onClick: handleBulkExportCsv,
            },
          ]}
        />
      )}

      {/* =====================================================================
          CUSTOMIZE STATEMENT LETTERHEAD & TAX NOTE MODAL
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        maxWidthClass="sm:max-w-lg"
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
            <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
              Customize Giving Statement Letter
            </h3>
            <button
              type="button"
              onClick={() => setIsTemplateModalOpen(false)}
              className="p-1.5 rounded-full text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Statement Subtitle / Address Line
              </label>
              <input
                type="text"
                value={templateConfig.churchSubtitle}
                onChange={e =>
                  setTemplateConfig(prev => ({
                    ...prev,
                    churchSubtitle: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Pastoral / Thank-You Note
              </label>
              <textarea
                rows={3}
                value={templateConfig.thankYouNote}
                onChange={e =>
                  setTemplateConfig(prev => ({
                    ...prev,
                    thankYouNote: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500 resize-y min-h-[76px]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Tax-Deductible Disclaimer Footer
              </label>
              <textarea
                rows={2}
                value={templateConfig.taxDisclaimer}
                onChange={e =>
                  setTemplateConfig(prev => ({
                    ...prev,
                    taxDisclaimer: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500 resize-y min-h-[60px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                  Signatory Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Ps. John Mathew"
                  value={templateConfig.signatoryName}
                  onChange={e =>
                    setTemplateConfig(prev => ({
                      ...prev,
                      signatoryName: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                  Signatory Title
                </label>
                <input
                  type="text"
                  value={templateConfig.signatoryTitle}
                  onChange={e =>
                    setTemplateConfig(prev => ({
                      ...prev,
                      signatoryTitle: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => saveTemplateConfig(DEFAULT_TEMPLATE)}
                className="px-3.5 py-2.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 text-xs font-bold"
              >
                Reset Default
              </button>
              <button
                type="button"
                onClick={() => saveTemplateConfig(templateConfig)}
                className="px-4 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Letter Settings</span>
              </button>
            </div>
          </div>
        </div>
      </SwipeableBottomSheet>
    </div>
  );
};

export default Statements;
