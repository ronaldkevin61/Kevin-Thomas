import React, { useState } from 'react';
import { Transaction, TransactionType, IncomeCategory, ExpenseCategory, PaymentMethod, Member } from '../types';
import { PlusCircle, Save } from 'lucide-react';

interface TransactionFormProps {
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  members: Member[];
}

const TransactionForm: React.FC<TransactionFormProps> = ({ onAddTransaction, members }) => {
  const [activeTab, setActiveTab] = useState<TransactionType>(TransactionType.INCOME);
  const [amount, setAmount] = useState('');
  const [hasProcessingFee, setHasProcessingFee] = useState(false);
  const [feeMode, setFeeMode] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [feeInputValue, setFeeInputValue] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<string>('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [memberId, setMemberId] = useState<string>('');

  const grossAmountNum = parseFloat(amount || '0') || 0;
  const rawFeeVal = parseFloat(feeInputValue || '0') || 0;
  const computedFeeAmount = hasProcessingFee
    ? Math.min(
        grossAmountNum,
        feeMode === 'PERCENT'
          ? Math.round(((grossAmountNum * rawFeeVal) / 100) * 100) / 100
          : rawFeeVal
      )
    : 0;
  const netRecordedAmount = hasProcessingFee
    ? Math.max(0, Math.round((grossAmountNum - computedFeeAmount) * 100) / 100)
    : grossAmountNum;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;

    onAddTransaction({
      date,
      amount: netRecordedAmount,
      ...(hasProcessingFee && computedFeeAmount > 0
        ? {
            grossAmount: grossAmountNum,
            processingFee: computedFeeAmount,
            feeDeductible: true,
            ...(feeMode === 'PERCENT' && rawFeeVal > 0 ? { feePercentage: rawFeeVal } : {}),
          }
        : {}),
      type: activeTab,
      category: category as IncomeCategory | ExpenseCategory,
      description,
      paymentMethod,
      ...(activeTab === TransactionType.INCOME && memberId ? { memberId } : {}),
    });

    setAmount('');
    setHasProcessingFee(false);
    setFeeInputValue('');
    setDescription('');
    setCategory('');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden max-w-2xl mx-auto">
      <div className="px-6 pt-5 pb-3 border-b border-slate-100">
        <h2 className="text-xl font-extrabold text-slate-900">Add Transaction</h2>
      </div>
      <div className="w-full grid grid-cols-2 border-b border-slate-200">
        <button
          type="button"
          className={`w-full py-3.5 text-center font-bold transition-colors ${
            activeTab === TransactionType.INCOME 
              ? 'text-green-600 border-b-2 border-green-600 bg-green-50' 
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
          onClick={() => { setActiveTab(TransactionType.INCOME); setCategory(''); }}
        >
          Income
        </button>
        <button
          type="button"
          className={`w-full py-3.5 text-center font-bold transition-colors ${
            activeTab === TransactionType.EXPENSE 
              ? 'text-red-600 border-b-2 border-red-600 bg-red-50' 
              : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
          }`}
          onClick={() => { setActiveTab(TransactionType.EXPENSE); setCategory(''); }}
        >
          Expenses
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
            <input
              type="date"
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹)</label>
            <input
              type="number"
              required
              min="0"
              step="1"
              placeholder="0.00"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <div className="flex items-center justify-between pt-1">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                <button
                  type="button"
                  role="switch"
                  aria-checked={hasProcessingFee}
                  onClick={() => {
                    const next = !hasProcessingFee;
                    setHasProcessingFee(next);
                    if (!next) setFeeInputValue('');
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    hasProcessingFee ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                      hasProcessingFee ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span
                  onClick={() => {
                    const next = !hasProcessingFee;
                    setHasProcessingFee(next);
                    if (!next) setFeeInputValue('');
                  }}
                  className="cursor-pointer select-none"
                >
                  Deductible Processing Fee
                </span>
              </div>
              {hasProcessingFee && (
                <button
                  type="button"
                  onClick={() => {
                    setHasProcessingFee(false);
                    setFeeInputValue('');
                  }}
                  className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                >
                  Remove Fee
                </button>
              )}
            </div>
            {hasProcessingFee && (
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center gap-2">
                  <select
                    value={feeMode}
                    onChange={e => setFeeMode(e.target.value as 'FIXED' | 'PERCENT')}
                    className="px-2 py-1 border border-slate-300 rounded text-xs font-semibold bg-white"
                  >
                    <option value="FIXED">Fee (₹)</option>
                    <option value="PERCENT">Fee (%)</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={feeInputValue}
                    onChange={e => setFeeInputValue(e.target.value)}
                    placeholder={feeMode === 'PERCENT' ? 'e.g. 2.9' : 'e.g. 25'}
                    className="flex-1 px-2.5 py-1 border border-slate-300 rounded text-xs font-mono bg-white"
                  />
                </div>
                <p className="text-[11px] font-mono text-slate-600">
                  Net Deposit: ₹{netRecordedAmount.toLocaleString('en-IN')} (Fee: ₹{computedFeeAmount.toLocaleString('en-IN')})
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <select
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Select Category</option>
              {activeTab === TransactionType.INCOME 
                ? Object.values(IncomeCategory).map(c => <option key={c} value={c}>{c}</option>)
                : Object.values(ExpenseCategory).map(c => <option key={c} value={c}>{c}</option>)
              }
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Payment Method</label>
            <select
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              {Object.values(PaymentMethod).map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
        </div>

        {activeTab === TransactionType.INCOME && (
           <div>
             <label className="block text-sm font-medium text-slate-700 mb-1">Member (Optional - For Tithe/Offering)</label>
             <select
               className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
               value={memberId}
               onChange={(e) => setMemberId(e.target.value)}
             >
               <option value="">Guest / Anonymous</option>
               {members.map(m => (
                 <option key={m.id} value={m.id}>{m.name} ({m.mobile})</option>
               ))}
             </select>
           </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description / Notes</label>
          <textarea
            rows={2}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            placeholder={activeTab === TransactionType.INCOME ? "e.g., Sunday Service Tithe" : "e.g., Office Supplies"}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className={`w-full py-3 px-4 rounded-lg font-medium text-white flex items-center justify-center gap-2 transition-colors ${
            activeTab === TransactionType.INCOME ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          <Save className="w-5 h-5" />
          Record {activeTab === TransactionType.INCOME ? 'Income' : 'Expense'}
        </button>
      </form>
    </div>
  );
};

export default TransactionForm;