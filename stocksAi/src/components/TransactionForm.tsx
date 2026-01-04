
import React, { useState } from 'react';
import { Transaction, Dictionary } from '../types';

interface Props {
  dictionary: Dictionary;
  onSave: (transaction: Omit<Transaction, 'id' | 'profit' | 'returnRate'>) => void;
  onClose: () => void;
  initialData?: Partial<Transaction>;
}

const TransactionForm: React.FC<Props> = ({ dictionary, onSave, onClose, initialData }) => {
  const [formData, setFormData] = useState({
    stockName: initialData?.stockName || '',
    quantity: initialData?.quantity || 0,
    price: initialData?.price || 0,
    buyAmount: initialData?.buyAmount || 0,
    sellAmount: initialData?.sellAmount || 0,
    date: initialData?.date || new Date().toISOString().split('T')[0],
    buyDate: initialData?.buyDate || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h2 className="text-xl font-bold">
            {initialData && Object.keys(initialData).length > 0 ? dictionary.editTransaction : dictionary.addTransaction}
          </h2>
          <button onClick={onClose} className="hover:text-slate-300 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-slate-600">{dictionary.stockName}</label>
            <input
              required
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={formData.stockName}
              onChange={e => setFormData({ ...formData, stockName: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.quantity}</label>
              <input
                type="number"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.quantity}
                onChange={e => setFormData({ ...formData, quantity: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.price}</label>
              <input
                type="number"
                step="0.01"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.price}
                onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.buyAmount}</label>
              <input
                type="number"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.buyAmount}
                onChange={e => setFormData({ ...formData, buyAmount: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.sellAmount}</label>
              <input
                type="number"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.sellAmount}
                onChange={e => setFormData({ ...formData, sellAmount: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.buyDate}</label>
              <input
                type="date"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.buyDate}
                onChange={e => setFormData({ ...formData, buyDate: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-slate-600">{dictionary.date}</label>
              <input
                type="date"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              {dictionary.cancel}
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold shadow-lg shadow-indigo-200"
            >
              {dictionary.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionForm;
