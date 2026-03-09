import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { RefreshCw, LayoutDashboard, Wallet, ShieldCheck, Zap, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { BillingCard } from './components/BillingCard';
import { GuideModal } from './components/GuideModal';
import './index.css';

function App() {
  const { t, i18n } = useTranslation();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeGuide, setActiveGuide] = useState<string | null>(null);

  const fetchData = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await axios.get(`/api/billing${force ? '?refresh=true' : ''}`);
      setData(res.data);
    } catch (err) {
      console.error('API Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'zh-TW' : 'en';
    i18n.changeLanguage(newLang);
  };

  const totalSpend = data.reduce((acc, curr) => acc + (curr.status === 'success' ? curr.amount : 0), 0);

  return (
    <div className="min-h-screen bg-[#030304] text-white selection:bg-[#F7931A]/30 relative">
      {/* 背景裝飾 */}
      <div className="fixed inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#F7931A] opacity-[0.03] blur-[120px] rounded-full pointer-events-none animate-float" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#FFD600] opacity-[0.02] blur-[120px] rounded-full pointer-events-none" />

      {/* 語系切換按鈕 */}
      <div className="absolute top-6 right-6 z-50">
        <button 
          onClick={toggleLanguage}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors font-mono text-xs uppercase tracking-widest text-muted hover:text-white"
        >
          <Globe size={14} />
          {i18n.language === 'en' ? 'EN / 中' : '中 / EN'}
        </button>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 md:py-20">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-20">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono tracking-widest text-[#F7931A]">
              <ShieldCheck size={14} /> SECURE OPS TERMINAL v1.0
            </div>
            <h1 className="text-5xl md:text-7xl font-heading font-bold tracking-tight">
              {t('app.title').split(' ')[0]} <span className="text-gradient-bitcoin">{t('app.title').split(' ')[1]}</span>
            </h1>
            <p className="text-muted text-lg md:text-xl max-w-2xl font-light">
              {t('app.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block text-right mr-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-muted mb-1 font-mono">{t('app.total_spend')}</div>
              <div className="text-3xl font-mono font-medium text-white">
                USD {totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing || loading}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-bitcoin text-white font-bold uppercase tracking-wider text-sm shadow-orange-glow hover:scale-105 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? t('app.syncing') : t('app.sync_button')}
            </button>
          </div>
        </header>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading ? (
            // Skeleton Screens
            [1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-[#0F1115] border border-white/10 rounded-2xl animate-pulse" />
            ))
          ) : data.length > 0 ? (
            data.map((item) => (
              <BillingCard 
                key={item.id} 
                data={item} 
                onShowGuide={setActiveGuide}
              />
            ))
          ) : (
            <div className="col-span-full py-20 text-center glass-panel rounded-3xl border-dashed">
              <Zap size={48} className="mx-auto mb-6 text-muted opacity-20" />
              <h3 className="text-xl font-heading font-semibold mb-2 text-white">{t('app.no_platforms')}</h3>
              <p className="text-muted mb-10">{t('app.configure_prompt')}</p>
              
              <div className="flex flex-wrap justify-center gap-4 mb-6">
                {['gcp', 'render', 'neon', 'cloudflare'].map(p => (
                  <button 
                    key={p} 
                    onClick={() => setActiveGuide(p)}
                    className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 font-mono text-sm uppercase tracking-widest text-muted hover:text-[#F7931A] hover:border-[#F7931A]/50 hover:bg-[#F7931A]/5 transition-all group flex items-center gap-2"
                  >
                    <span className="group-hover:scale-110 transition-transform">{p}</span>
                    <Zap size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#F7931A]" />
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-muted/50 uppercase tracking-[0.2em] font-mono">{t('app.select_guide')}</p>
            </div>
          )}
        </div>

        {/* Supported Providers Section */}
        <section className="mt-20 pt-16 border-t border-white/5">
          <div className="mb-8">
            <h2 className="text-3xl font-heading font-bold text-white mb-2">{t('app.supported_catalog')}</h2>
            <p className="text-muted">{t('app.supported_catalog_desc')}</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {[
              { id: 'gcp', name: 'Google Cloud (BigQuery)', color: '#4285F4' },
              { id: 'render', name: 'Render.com', color: '#6366F1' },
              { id: 'neon', name: 'Neon Postgres', color: '#00E599' },
              { id: 'cloudflare', name: 'Cloudflare', color: '#F38020' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => setActiveGuide(p.id)}
                className="group relative flex flex-col items-start p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-white/20 transition-all text-left overflow-hidden"
              >
                <div 
                  className="absolute top-0 left-0 w-1 h-full opacity-50 group-hover:opacity-100 transition-opacity"
                  style={{ backgroundColor: p.color }}
                />
                <div className="text-xs font-mono uppercase tracking-[0.2em] text-muted mb-2 group-hover:text-white transition-colors">{p.id}</div>
                <div className="text-lg font-bold text-white group-hover:text-[#F7931A] transition-colors mb-4">{p.name}</div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#F7931A] opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-10px] group-hover:translate-x-0">
                  {t('app.view_guide')}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Footer Info */}
        <footer className="mt-24 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between gap-6 items-center">
          <div className="flex items-center gap-6 text-xs font-mono text-muted uppercase tracking-widest">
            <span className="flex items-center gap-2"><LayoutDashboard size={14} /> {t('app.global_view')}</span>
            <span className="flex items-center gap-2"><Wallet size={14} /> {t('app.non_custodial')}</span>
          </div>
          <div className="text-[10px] font-mono text-muted/50 uppercase tracking-widest">
            &copy; 2026 Open Fin-Ops. {t('app.engine_status').split('Active')[0].split('運作中')[0]}
            <span className="text-green-500">
              {t('app.engine_status').includes('Active') ? 'Active' : '運作中'}
            </span>
          </div>
        </footer>
      </div>

      <GuideModal 
        providerId={activeGuide} 
        onClose={() => setActiveGuide(null)} 
      />
    </div>
  );
}

export default App;
