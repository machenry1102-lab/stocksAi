
import React, { useState, useEffect, useMemo } from 'react';
import { Transaction, Language, translations, AppTab, ChatMessage } from './types';
import { extractTransactionsFromImage, chatWithAdvisor } from './services/geminiService';
import TransactionForm from './components/TransactionForm';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('zh');
  const [activeTab, setActiveTab] = useState<AppTab>('portfolio');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  
  // AI Advisor State
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const dict = translations[lang];

  useEffect(() => {
    const saved = localStorage.getItem('stock_transactions_v2');
    if (saved) setTransactions(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('stock_transactions_v2', JSON.stringify(transactions));
  }, [transactions]);

  const handleSaveTransaction = (data: Omit<Transaction, 'id' | 'profit' | 'returnRate'>) => {
    const profit = data.sellAmount - data.buyAmount;
    const returnRate = data.buyAmount !== 0 ? (profit / data.buyAmount) * 100 : 0;
    
    if (editingTransaction) {
      // Update existing
      setTransactions(prev => prev.map(t => 
        t.id === editingTransaction.id 
          ? { ...data, id: t.id, profit, returnRate } 
          : t
      ));
      setEditingTransaction(null);
    } else {
      // Add new
      const newTransaction: Transaction = { ...data, id: crypto.randomUUID(), profit, returnRate };
      setTransactions(prev => [newTransaction, ...prev]);
    }
    setIsModalOpen(false);
  };

  const handleEditClick = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setEditingTransaction(null);
    setIsModalOpen(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const extracted = await extractTransactionsFromImage(event.target?.result as string);
        extracted.forEach(item => {
          if (item.stockName && item.buyAmount && item.sellAmount) {
            // Reusing the save logic but generating ID immediately for bulk add
             const profit = item.sellAmount - item.buyAmount;
             const returnRate = item.buyAmount !== 0 ? (profit / item.buyAmount) * 100 : 0;
             const newTransaction: Transaction = {
               stockName: item.stockName,
               quantity: item.quantity || 0,
               price: item.price || 0,
               buyAmount: item.buyAmount,
               sellAmount: item.sellAmount,
               date: item.date || new Date().toISOString().split('T')[0],
               buyDate: item.buyDate || '',
               id: crypto.randomUUID(),
               profit,
               returnRate
             };
             setTransactions(prev => [newTransaction, ...prev]);
          }
        });
      } catch (err) { alert("Recognition Error"); }
      finally { setIsProcessing(false); e.target.value = ''; }
    };
    reader.readAsDataURL(file);
  };

  const exportCSV = () => {
    const headers = [dict.date, dict.buyDate, dict.stockName, dict.quantity, dict.price, dict.buyAmount, dict.sellAmount, dict.profit, dict.returnRate];
    const rows = transactions.map(t => [t.date, t.buyDate || '', t.stockName, t.quantity, t.price, t.buyAmount, t.sellAmount, t.profit, t.returnRate.toFixed(2)]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "stock_history.csv");
    document.body.appendChild(link);
    link.click();
  };

  const handleAskAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || isThinking) return;
    const msg = userInput;
    setUserInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: msg }]);
    setIsThinking(true);
    try {
      const response = await chatWithAdvisor(chatHistory, transactions, msg, lang);
      setChatHistory(prev => [...prev, { role: 'model', text: response || '' }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'model', text: 'Sorry, I encountered an error analysis your data.' }]);
    } finally {
      setIsThinking(false);
    }
  };

  // Get unique years from transactions
  const years = useMemo(() => {
    const yearSet = new Set(transactions.map(t => t.date.split('-')[0]));
    return Array.from(yearSet).sort().reverse();
  }, [transactions]);

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = t.stockName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesYear = selectedYear === 'all' || t.date.startsWith(selectedYear);
    return matchesSearch && matchesYear;
  });

  const stats = useMemo(() => {
    const totalProfit = filteredTransactions.reduce((s, t) => s + t.profit, 0);
    const winRate = filteredTransactions.length > 0 ? (filteredTransactions.filter(t => t.profit > 0).length / filteredTransactions.length) * 100 : 0;
    return { totalProfit, winRate };
  }, [filteredTransactions]);

  const cumulativeData = useMemo(() => {
    let sum = 0;
    // Sort logic needs to be careful. Reversing the original array is mutable if not copied.
    // Also, we want chronological order for the chart.
    const sorted = [...filteredTransactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sorted.map(t => {
      sum += t.profit;
      return { date: t.date, profit: sum };
    });
  }, [filteredTransactions]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-white border-b px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-700 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">{dict.title}</h1>
            <p className="text-xs text-indigo-500 font-bold uppercase tracking-widest">{dict.subtitle}</p>
          </div>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          {(['portfolio', 'analytics', 'advisor'] as AppTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {tab === 'portfolio' ? dict.tabPortfolio : tab === 'analytics' ? dict.tabAnalytics : dict.tabAdvisor}
            </button>
          ))}
        </div>
        <button onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} className="text-xs font-bold border px-3 py-1 rounded hover:bg-slate-50">
          {lang === 'zh' ? 'ENGLISH' : '繁體中文'}
        </button>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 space-y-8 overflow-hidden">
        
        {/* TAB 1: PORTFOLIO */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">{dict.totalProfit}</span>
                <div className={`text-2xl font-black mt-1 ${stats.totalProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  ${stats.totalProfit.toLocaleString()}
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-400 uppercase">{dict.winRate}</span>
                <div className="text-2xl font-black mt-1 text-slate-800">{stats.winRate.toFixed(1)}%</div>
              </div>
              <div className="md:col-span-2 flex items-center gap-4">
                <button onClick={() => { setEditingTransaction(null); setIsModalOpen(true); }} className="flex-1 h-full bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  {dict.addTransaction}
                </button>
                <label className="flex-1 h-full cursor-pointer">
                  <div className="h-full border-2 border-dashed border-indigo-200 bg-white rounded-2xl flex items-center justify-center text-indigo-600 font-bold hover:bg-indigo-50 transition-all gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    {isProcessing ? dict.processing : dict.uploadScreenshot}
                  </div>
                  <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                </label>
              </div>
            </div>

            <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50/50">
                <div className="flex gap-2 w-full md:w-auto">
                   {/* Year Filter */}
                   <select 
                    value={selectedYear} 
                    onChange={(e) => setSelectedYear(e.target.value)}
                    className="px-4 py-2 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white font-medium text-slate-700"
                  >
                    <option value="all">{dict.allYears}</option>
                    {years.map(year => (
                      <option key={year} value={year}>{year} {dict.year}</option>
                    ))}
                  </select>

                  <div className="relative flex-1 md:w-64">
                    <input 
                      type="text" 
                      placeholder={dict.searchPlaceholder}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                    />
                    <svg className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                </div>
               
                <button onClick={exportCSV} className="text-sm font-bold text-slate-600 flex items-center gap-2 hover:text-indigo-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  {dict.exportCsv}
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4">{dict.date}</th>
                      <th className="px-6 py-4">{dict.buyDate}</th>
                      <th className="px-6 py-4">{dict.stockName}</th>
                      <th className="px-6 py-4">{dict.quantity}</th>
                      <th className="px-6 py-4">{dict.buyAmount}</th>
                      <th className="px-6 py-4">{dict.sellAmount}</th>
                      <th className="px-6 py-4">{dict.profit}</th>
                      <th className="px-6 py-4">{dict.returnRate}</th>
                      <th className="px-6 py-4 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTransactions.map(t => (
                      <tr key={t.id} className="hover:bg-slate-50 transition-colors group">
                        <td className="px-6 py-4 whitespace-nowrap text-slate-500">{t.date}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-slate-400 text-xs">{t.buyDate || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">{t.stockName}</td>
                        <td className="px-6 py-4 whitespace-nowrap">{t.quantity.toLocaleString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap">${t.buyAmount.toLocaleString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap">${t.sellAmount.toLocaleString()}</td>
                        <td className={`px-6 py-4 whitespace-nowrap font-bold ${t.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {t.profit >= 0 ? '+' : ''}{t.profit.toLocaleString()}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap font-bold ${t.returnRate >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {t.returnRate.toFixed(2)}%
                        </td>
                        <td className="px-6 py-4 text-right flex justify-end gap-2">
                          <button onClick={() => handleEditClick(t)} className="text-slate-300 hover:text-indigo-500 opacity-0 group-hover:opacity-100 transition-all">
                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          </button>
                          <button onClick={() => setTransactions(prev => prev.filter(item => item.id !== t.id))} className="text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-6 rounded-3xl border shadow-sm h-96">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <div className="w-2 h-6 bg-indigo-500 rounded-full"></div>
                累計損益走勢 (Cumulative P/L)
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulativeData}>
                  <defs>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" hide />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <Tooltip 
                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}}
                    labelStyle={{fontWeight: 'bold', marginBottom: '4px'}}
                  />
                  <Area type="monotone" dataKey="profit" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorProfit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white p-6 rounded-3xl border shadow-sm h-96">
              <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <div className="w-2 h-6 bg-emerald-500 rounded-full"></div>
                個股盈虧分析 (Stock Performance)
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredTransactions.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="stockName" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10}} />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '16px', border: 'none'}} />
                  <Bar dataKey="profit" radius={[6, 6, 0, 0]}>
                    {filteredTransactions.slice(0, 10).map((t, i) => (
                      <Cell key={i} fill={t.profit >= 0 ? '#10b981' : '#f43f5e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* TAB 3: AI ADVISOR */}
        {activeTab === 'advisor' && (
          <div className="flex flex-col h-[600px] bg-white rounded-3xl border shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="p-4 bg-indigo-50 border-b flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h3 className="font-bold text-indigo-900">{dict.tabAdvisor}</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
              <div className="bg-indigo-100 text-indigo-900 p-4 rounded-2xl rounded-tl-none max-w-[80%] text-sm font-medium leading-relaxed shadow-sm">
                {dict.advisorIntro}
              </div>
              {chatHistory.map((chat, i) => (
                <div key={i} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`p-4 rounded-2xl max-w-[85%] text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                    chat.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white border text-slate-800 rounded-tl-none'
                  }`}>
                    {chat.text}
                  </div>
                </div>
              ))}
              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-white border p-4 rounded-2xl rounded-tl-none flex gap-2">
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-.15s]"></div>
                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:-.3s]"></div>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleAskAdvisor} className="p-4 bg-slate-50 border-t flex gap-3">
              <input 
                type="text" 
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                placeholder={dict.advisorPlaceholder}
                className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm"
              />
              <button disabled={isThinking} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 disabled:opacity-50">
                {dict.askAdvisor}
              </button>
            </form>
          </div>
        )}
      </main>

      {isModalOpen && (
        <TransactionForm 
          dictionary={dict} 
          onSave={handleSaveTransaction} 
          onClose={handleModalClose} 
          initialData={editingTransaction || undefined}
        />
      )}
    </div>
  );
};

export default App;
