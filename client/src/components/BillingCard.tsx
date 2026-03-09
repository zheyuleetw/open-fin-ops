import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface BillingData {
  id: string;
  platformType: string;
  displayName: string;
  amount: number;
  currency: string;
  sourceType: 'official' | 'estimated';
  platformUrl: string;
  status: 'loading' | 'success' | 'error';
  lastUpdated: string;
  errorMessage?: string;
}

interface Props {
  data: BillingData;
  onShowGuide: (id: string) => void;
}

export const BillingCard: React.FC<Props> = ({ data, onShowGuide }) => {
  const { t } = useTranslation();
  const isEstimated = data.sourceType === 'estimated';
  const isError = data.status === 'error';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      className={`relative bg-[#0F1115] border ${isError ? 'border-red-500/50' : 'border-white/10'} rounded-2xl p-8 transition-all duration-300 hover:border-[#F7931A]/50 hover:shadow-orange-glow group overflow-hidden`}
    >
      <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
         <div className="text-8xl font-bold uppercase">{data.platformType[0]}</div>
      </div>

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-1">
            <h3 className="text-xl font-heading font-semibold text-white group-hover:text-gradient-bitcoin transition-all">
              {data.displayName}
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono text-muted uppercase tracking-widest">
              {data.platformType}
              {isEstimated && (
                <span 
                  className="px-1.5 py-0.5 rounded bg-[#F7931A]/10 text-[#F7931A] border border-[#F7931A]/20 flex items-center gap-1 cursor-help"
                  title="即時毫秒級預估，可能與官方 Dashboard 存在 15-60 分鐘的同步價差"
                >
                  <Info size={10} /> {t('card.estimated')}
                </span>
              )}
            </div>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => onShowGuide(data.platformType)}
              className="p-2 rounded-full hover:bg-white/5 text-muted hover:text-white transition-colors"
              title="View Guide"
            >
              <Info size={18} />
            </button>
            <a 
              href={data.platformUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="p-2 rounded-full hover:bg-white/5 text-muted hover:text-[#F7931A] transition-colors"
            >
              <ExternalLink size={18} />
            </a>
          </div>
        </div>

        <div className="mb-6">
          <div className="text-4xl font-mono font-medium text-white tracking-tighter">
            {new Intl.NumberFormat('en-US', { style: 'currency', currency: data.currency }).format(data.amount)}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-white/5">
          <div className="flex items-center gap-2">
            {isError ? (
              <AlertCircle size={14} className="text-red-500" />
            ) : (
              <div className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </div>
            )}
            <span className="text-xs text-muted font-mono">
              {isError ? t('card.sync_failed') : t('card.synced_at', { time: new Date(data.lastUpdated).toLocaleTimeString() })}
            </span>
          </div>
          
          {isError && (
            <div className="text-[10px] text-red-400 font-mono truncate max-w-[120px]" title={data.errorMessage}>
              {data.errorMessage}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
