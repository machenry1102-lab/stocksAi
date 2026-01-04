
export type Language = 'zh' | 'en';
export type AppTab = 'portfolio' | 'analytics' | 'advisor';

export interface Transaction {
  id: string;
  stockName: string;
  quantity: number;
  price: number;
  buyAmount: number;
  sellAmount: number;
  profit: number;
  returnRate: number;
  date: string; // This serves as the Sell Date
  buyDate?: string; // New field for Buy Date
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface Dictionary {
  title: string;
  subtitle: string;
  tabPortfolio: string;
  tabAnalytics: string;
  tabAdvisor: string;
  addTransaction: string;
  editTransaction: string; // New
  uploadScreenshot: string;
  stockName: string;
  quantity: string;
  price: string;
  buyAmount: string;
  sellAmount: string;
  profit: string;
  returnRate: string;
  date: string;
  buyDate: string; // New
  actions: string;
  save: string;
  cancel: string;
  totalProfit: string;
  avgReturn: string;
  processing: string;
  noData: string;
  delete: string;
  edit: string; // New
  searchPlaceholder: string;
  exportCsv: string;
  advisorIntro: string;
  advisorPlaceholder: string;
  askAdvisor: string;
  winRate: string;
  year: string; // New
  allYears: string; // New
}

export const translations: Record<Language, Dictionary> = {
  zh: {
    title: '智投損益管家',
    subtitle: '專業交易紀錄與 AI 策略診斷',
    tabPortfolio: '投資組合',
    tabAnalytics: '績效分析',
    tabAdvisor: 'AI 顧問',
    addTransaction: '新增交易',
    editTransaction: '編輯交易',
    uploadScreenshot: 'AI 識圖',
    stockName: '股票名稱',
    quantity: '成交數量',
    price: '成交股價',
    buyAmount: '買進金額',
    sellAmount: '賣出金額',
    profit: '損益',
    returnRate: '報酬率',
    date: '賣出日期',
    buyDate: '買入日期',
    actions: '操作',
    save: '儲存',
    cancel: '取消',
    totalProfit: '累計損益',
    avgReturn: '平均報酬',
    processing: '處理中...',
    noData: '尚無交易記錄',
    delete: '刪除',
    edit: '修改',
    searchPlaceholder: '搜尋股票名稱...',
    exportCsv: '匯出報表',
    advisorIntro: '我是您的 AI 投資顧問。我已準備好分析您的交易數據，或回答任何投資相關問題。',
    advisorPlaceholder: '詢問關於您的投資表現...',
    askAdvisor: '諮詢顧問',
    winRate: '交易勝率',
    year: '年度',
    allYears: '所有年度'
  },
  en: {
    title: 'Smart Stock Tracker',
    subtitle: 'Professional Records & AI Diagnosis',
    tabPortfolio: 'Portfolio',
    tabAnalytics: 'Analytics',
    tabAdvisor: 'AI Advisor',
    addTransaction: 'Add Trade',
    editTransaction: 'Edit Trade',
    uploadScreenshot: 'AI OCR',
    stockName: 'Stock Name',
    quantity: 'Quantity',
    price: 'Price',
    buyAmount: 'Buy Amt',
    sellAmount: 'Sell Amt',
    profit: 'P/L',
    returnRate: 'Return %',
    date: 'Sell Date',
    buyDate: 'Buy Date',
    actions: 'Actions',
    save: 'Save',
    cancel: 'Cancel',
    totalProfit: 'Total P/L',
    avgReturn: 'Avg Return',
    processing: 'Processing...',
    noData: 'No records found',
    delete: 'Delete',
    edit: 'Edit',
    searchPlaceholder: 'Search stock...',
    exportCsv: 'Export CSV',
    advisorIntro: 'I am your AI Investment Advisor. I am ready to analyze your data or answer investment questions.',
    advisorPlaceholder: 'Ask about your performance...',
    askAdvisor: 'Ask Advisor',
    winRate: 'Win Rate',
    year: 'Year',
    allYears: 'All Years'
  }
};
