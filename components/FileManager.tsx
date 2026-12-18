import React, { useState, useMemo, useRef } from 'react';
import { Transaction, TransactionType } from '../types';
import { FileText, Calendar, Eye, X, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Filter from './Filter';
import ActionMenu from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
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
import { Download } from 'lucide-react';

const PAGE_SIZE = 20;

interface FileManagerProps {
  transactions: Transaction[];
  currencySymbol: string;
}

const FILE_COLUMNS: ColumnOption[] = [
  { id: 'preview', label: 'Preview' },
  { id: 'description', label: 'Description' },
  { id: 'date', label: 'Date' },
  { id: 'category', label: 'Category' },
  { id: 'amount', label: 'Amount' },
  { id: 'options', label: 'Options' },
];

const FileManager: React.FC<FileManagerProps> = ({ transactions, currencySymbol }) => {
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedType, setSelectedType] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');
  const [viewingFile, setViewingFile] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(FILE_COLUMNS, 'files')
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const isColVisible = (id: string) => visibleColumns.includes(id);

  const files = useMemo(() => {
    return transactions
      .filter(t => {
        if (t.isArchived) return false;
        if (!t.attachmentUrl) return false;

        if (startDate || endDate) {
          if (startDate && t.date < startDate) return false;
          if (endDate && t.date > endDate) return false;
        } else {
          const d = new Date(t.date);
          const yearMatch =
            selectedYear === 'ALL' || d.getFullYear().toString() === selectedYear;
          const monthMatch =
            selectedMonth === 'ALL' || d.getMonth().toString() === selectedMonth;
          if (!yearMatch || !monthMatch) return false;
        }

        const typeMatch =
          selectedType === 'ALL' ||
          (selectedType === 'INCOME' && t.type === TransactionType.INCOME) ||
          (selectedType === 'EXPENSE' && t.type === TransactionType.EXPENSE);

        if (!typeMatch) return false;

        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          return (
            (t.description && t.description.toLowerCase().includes(q)) ||
            t.category.toLowerCase().includes(q) ||
            (t.payee && t.payee.toLowerCase().includes(q))
          );
        }

        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, selectedYear, selectedMonth, startDate, endDate, selectedType, searchTerm]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, selectedMonth, startDate, endDate, selectedType, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(files.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedFiles = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return files.slice(startIdx, startIdx + PAGE_SIZE);
  }, [files, safeCurrentPage]);

  const bulk = useBulkSelection(files, f => f.id);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    const endYear = currentYear + 5;
    const opts = [{ value: 'ALL', label: 'All Years' }];
    for (let i = endYear; i >= startYear; i--) {
      opts.push({ value: i.toString(), label: i.toString() });
    }
    return opts;
  }, []);

  const typeOptions = [
    { value: 'ALL', label: 'All Types' },
    { value: 'INCOME', label: 'Income Receipts' },
    { value: 'EXPENSE', label: 'Expense Bills' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in transition-all duration-300 ease-in-out">
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            File Manager
          </h2>
        </div>

        <PageTopActions>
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
            title="Search files"
            aria-label="Search files"
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
              isSearchOpen || Boolean(searchTerm)
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-4 h-4" />
            {Boolean(searchTerm) && !isSearchOpen && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
            )}
          </button>

          <Filter
            year={selectedYear}
            onYearChange={setSelectedYear}
            yearOptions={yearOptions}
            month={selectedMonth}
            onMonthChange={setSelectedMonth}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
            extraFilters={[
              {
                label: 'Document Type',
                value: selectedType,
                defaultValue: 'ALL',
                options: typeOptions,
                onChange: val => setSelectedType(val as 'ALL' | 'INCOME' | 'EXPENSE'),
              },
            ]}
          />

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={FILE_COLUMNS}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="files"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="filesViewMode"
          />

          <BulkToolbarControls
            totalCount={files.length}
            selectedCount={bulk.selectedCount}
            isAllSelected={bulk.isAllSelected}
            isSelectionMode={bulk.isSelectionMode}
            onSelectAll={bulk.selectAll}
            onClearSelection={bulk.clearSelection}
          />

          <MobileHeaderMenu
            columns={FILE_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="files"
          />
        </PageTopActions>
      </div>

      {/* Expandable Search Bar */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
          <input
            ref={searchInputRef}
            placeholder="Search receipts or categories..."
            className="w-full pl-9 pr-9 py-2 border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-white rounded-xl text-xs sm:text-sm outline-none focus:border-velaza-500 transition-colors"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setIsSearchOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white transition-colors"
            title="Close search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Render based on viewMode */}
      {files.length > 0 && (
        <div>
          {viewMode === 'TITLE' ? (
            <div
              key="files-title"
              className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-visible animate-fade-in"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead className="bg-velaza-50 dark:bg-neutral-800 text-[11px] uppercase text-velaza-500 dark:text-slate-400 border-b border-velaza-200 dark:border-neutral-800">
                    <tr>
                      <th className="w-9 px-3 py-3.5 text-center">
                        <BulkCheckbox
                          checked={bulk.isAllSelected}
                          indeterminate={bulk.isPartiallySelected}
                          onChange={() =>
                            bulk.isAllSelected ? bulk.clearSelection() : bulk.selectAll()
                          }
                          isSelectionMode={bulk.isSelectionMode}
                          title="Select all files"
                        />
                      </th>
                      {visibleColumns.map(colId => {
                        switch (colId) {
                          case 'preview':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                              >
                                Preview
                              </DraggableTableHeader>
                            );
                          case 'description':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="px-4 py-3.5 font-bold whitespace-nowrap"
                              >
                                Description
                              </DraggableTableHeader>
                            );
                          case 'date':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                              >
                                Date
                              </DraggableTableHeader>
                            );
                          case 'category':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                              >
                                Category
                              </DraggableTableHeader>
                            );
                          case 'amount':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="w-px px-3.5 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Amount
                              </DraggableTableHeader>
                            );
                          case 'options':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="files"
                                className="w-px px-3 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Options
                              </DraggableTableHeader>
                            );
                          default:
                            return null;
                        }
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {paginatedFiles.map(file => {
                      const isSelected = bulk.selectedIds.has(file.id);
                      const lp = bulk.getLongPressProps(file.id);
                      return (
                      <tr
                        key={file.id}
                        {...lp}
                        onClick={() => {
                          if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                            if (bulk.isSelectionMode) bulk.toggleOne(file.id);
                            return;
                          }
                          setViewingFile(file.attachmentUrl!);
                        }}
                        className={`hover:bg-velaza-50 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer ${
                          isSelected ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                        }`}
                      >
                        <td
                          className="w-9 px-3 py-4 align-middle text-center"
                          onClick={e => e.stopPropagation()}
                        >
                          <BulkCheckbox
                            checked={isSelected}
                            onChange={() => bulk.toggleOne(file.id)}
                            selectionMode={bulk.isSelectionMode}
                          />
                        </td>
                        {visibleColumns.map(colId => {
                          switch (colId) {
                            case 'preview':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle text-center whitespace-nowrap">
                                  <div className="w-8 h-8 rounded-lg bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center mx-auto overflow-hidden border border-velaza-200 dark:border-neutral-700">
                                    {file.attachmentUrl?.startsWith('data:image') ? (
                                      <img
                                        src={file.attachmentUrl}
                                        alt="Receipt"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <FileText className="w-4 h-4 text-velaza-500" />
                                    )}
                                  </div>
                                </td>
                              );
                            case 'description':
                              return (
                                <td key={colId} className="px-4 py-4 align-middle font-semibold text-velaza-900 dark:text-white max-w-[280px]">
                                  <span className="line-clamp-2 whitespace-normal break-words leading-snug">
                                    {file.description || file.category || 'Attached Receipt'}
                                  </span>
                                </td>
                              );
                            case 'date':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle font-mono tabular-nums text-velaza-500 dark:text-slate-400 whitespace-nowrap">
                                  {new Date(file.date).toLocaleDateString()}
                                </td>
                              );
                            case 'category':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle whitespace-nowrap">
                                  <span className="inline-block px-2 py-0.5 text-[10px] font-bold rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 border border-velaza-200 dark:border-neutral-700 whitespace-nowrap">
                                    {file.category}
                                  </span>
                                </td>
                              );
                            case 'amount':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums font-bold text-velaza-800 dark:text-slate-200 whitespace-nowrap">
                                  {currencySymbol}
                                  {file.amount.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'options':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3 py-4 align-middle text-right whitespace-nowrap"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Preview Document',
                                        icon: Eye,
                                        onClick: () => setViewingFile(file.attachmentUrl!),
                                      },
                                    ]}
                                  />
                                </td>
                              );
                            default:
                              return null;
                          }
                        })}
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div
              key={`files-${viewMode}`}
              className={`grid gap-3 sm:gap-4 animate-fade-in ${
                viewMode === 'SMALL'
                  ? 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              }`}
            >
              {paginatedFiles.map(file => {
                const isSelected = bulk.selectedIds.has(file.id);
                const lp = bulk.getLongPressProps(file.id);
                return (
                <div
                  key={file.id}
                  {...lp}
                  onClick={() => {
                    if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                      if (bulk.isSelectionMode) bulk.toggleOne(file.id);
                      return;
                    }
                    setViewingFile(file.attachmentUrl!);
                  }}
                  className={`bg-white dark:bg-neutral-900 rounded-2xl border overflow-visible hover:shadow-md transition-all group cursor-pointer relative flex flex-col h-full ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20'
                      : 'border-velaza-200 dark:border-neutral-800'
                  }`}
                >
                  <div
                    className={`${
                      viewMode === 'SMALL' ? 'h-24' : 'h-32 sm:h-40'
                    } bg-velaza-100 dark:bg-neutral-800 relative flex items-center justify-center overflow-hidden rounded-t-2xl shrink-0`}
                  >
                    <div
                      className="absolute top-2 left-2 z-10"
                      onClick={e => e.stopPropagation()}
                    >
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(file.id)}
                        selectionMode={bulk.isSelectionMode}
                      />
                    </div>
                    {file.attachmentUrl?.startsWith('data:image') ? (
                      <img
                        src={file.attachmentUrl}
                        alt="Receipt"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText
                        className={`${
                          viewMode === 'SMALL' ? 'w-7 h-7' : 'w-10 h-10'
                        } text-velaza-400 dark:text-slate-600`}
                      />
                    )}
                  </div>
                  <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs sm:text-sm text-velaza-900 dark:text-white line-clamp-2 break-words leading-snug">
                          {file.description || file.category}
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono tabular-nums text-velaza-500 dark:text-slate-400 mt-0.5">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>{new Date(file.date).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div onClick={e => e.stopPropagation()} className="shrink-0">
                        <ActionMenu
                          items={[
                            {
                              label: 'Preview Document',
                              icon: Eye,
                              onClick: () => setViewingFile(file.attachmentUrl!),
                            },
                          ]}
                        />
                      </div>
                    </div>
                    {viewMode !== 'SMALL' && (
                      <div className="mt-2 pt-1.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 border border-velaza-200 dark:border-neutral-700 line-clamp-1 break-all">
                          {file.category}
                        </span>
                        <span className="text-xs font-bold font-mono tabular-nums text-velaza-700 dark:text-slate-200 shrink-0">
                          {currencySymbol}
                          {file.amount.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={files.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {files.length === 0 && (
        <div className="text-center py-10 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800">
          <div className="bg-velaza-50 dark:bg-neutral-800 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-velaza-400" />
          </div>
          <h3 className="text-velaza-900 dark:text-white font-semibold text-sm">
            No files found
          </h3>
          <p className="text-velaza-500 dark:text-slate-400 text-xs mt-1">
            Upload receipts when adding transactions.
          </p>
        </div>
      )}

      {/* Modal for File Preview */}
      <SwipeableBottomSheet
        isOpen={Boolean(viewingFile)}
        onClose={() => setViewingFile(null)}
        maxWidthClass="sm:max-w-3xl"
      >
        {viewingFile && (
          <div className="flex flex-col max-h-[85vh]">
            <div className="px-4 py-3 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between bg-velaza-50/60 dark:bg-neutral-900 shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                <span className="text-sm font-bold text-velaza-900 dark:text-white">
                  Document Preview
                </span>
              </div>
              <button
                onClick={() => setViewingFile(null)}
                className="hidden sm:inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-800 rounded-full text-velaza-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex items-center justify-center bg-velaza-900/5 dark:bg-black/40 overflow-auto">
              <img
                src={viewingFile}
                alt="Receipt"
                className="max-w-full max-h-[72vh] object-contain rounded-xl shadow-md"
              />
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Floating Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={files.length}
        isAllSelected={bulk.isAllSelected}
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="documents"
        actions={[
          {
            id: 'export-csv',
            label: 'Export Metadata CSV',
            icon: Download,
            variant: 'primary',
            onClick: () => {
              const rows = bulk.selectedItems.map(f => ({
                Date: f.date,
                Type: f.type,
                Category: f.category,
                Description: f.description || '',
                Payee: f.payee || '',
                Amount: f.amount,
              }));
              exportRowsToCsv('church-receipts-export.csv', rows);
            },
          },
        ]}
      />
    </div>
  );
};

export default FileManager;