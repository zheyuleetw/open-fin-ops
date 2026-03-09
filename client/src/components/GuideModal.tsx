import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

interface Props {
  providerId: string | null;
  onClose: () => void;
}

export const GuideModal: React.FC<Props> = ({ providerId, onClose }) => {
  const { t } = useTranslation();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (providerId) {
      setLoading(true);
      axios.get(`/api/guide/${providerId}`)
        .then(res => setContent(res.data.content))
        .catch((err) => {
          const errorMsg = `# 錯誤\n找不到該平台的接入指南。\n\n**診斷資訊:**\n- 平台 ID: \`${providerId}\`\n- 請求路徑: \`/api/guide/${providerId}\`\n- 錯誤訊息: \`${err.message}\``;
          setContent(errorMsg);
        })
        .finally(() => setLoading(false));
    }
  }, [providerId, t]);

  return (
    <AnimatePresence>
      {providerId && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, x: "-50%", y: "-45%" }}
            animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
            exit={{ opacity: 0, scale: 0.95, x: "-50%", y: "-45%" }}
            className="fixed left-1/2 top-1/2 w-full max-w-2xl max-h-[80vh] bg-[#0F1115] border border-white/10 rounded-3xl z-[101] overflow-hidden flex flex-col shadow-orange-glow"
          >
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-heading font-semibold text-white uppercase tracking-wider">
                {t('modal.guide_title')} <span className="text-[#F7931A]">{providerId}</span>
              </h2>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-white/5 transition-colors">
                <X size={20} className="text-muted hover:text-white" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="animate-pulse space-y-4">
                  <div className="h-4 bg-white/5 rounded w-3/4"></div>
                  <div className="h-4 bg-white/5 rounded w-1/2"></div>
                  <div className="h-24 bg-white/5 rounded"></div>
                </div>
              ) : (
                <article className="prose prose-invert prose-orange max-w-none font-sans">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({node, ...props}) => <h1 className="text-2xl font-bold mb-6 text-white" {...props} />,
                      h2: ({node, ...props}) => <h2 className="text-xl font-bold mt-8 mb-4 text-white border-b border-white/10 pb-2" {...props} />,
                      h3: ({node, ...props}) => <h3 className="text-lg font-bold mt-6 mb-3 text-[#F7931A]" {...props} />,
                      p: ({node, ...props}) => <p className="text-muted leading-relaxed mb-4" {...props} />,
                      code: ({node, ...props}) => <code className="bg-black/50 px-1.5 py-0.5 rounded font-mono text-sm text-[#FFD600]" {...props} />,
                      pre: ({node, ...props}) => (
                        <pre className="bg-black/50 p-4 rounded-xl border border-white/5 font-mono text-sm overflow-x-auto my-6" {...props} />
                      ),
                      ul: ({node, ...props}) => <ul className="list-disc list-inside space-y-2 mb-4 text-muted" {...props} />,
                      ol: ({node, ...props}) => <ol className="list-decimal list-inside space-y-2 mb-4 text-muted" {...props} />,
                      li: ({node, ...props}) => <li className="marker:text-[#F7931A]" {...props} />,
                      table: ({node, ...props}) => <table className="w-full text-left my-6 border-collapse overflow-hidden rounded-xl border border-white/10" {...props} />,
                      thead: ({node, ...props}) => <thead className="bg-white/5" {...props} />,
                      th: ({node, ...props}) => <th className="p-4 border-b border-white/10 font-bold text-white uppercase text-sm" {...props} />,
                      td: ({node, ...props}) => <td className="p-4 border-b border-white/5 text-muted text-sm" {...props} />,
                      tr: ({node, ...props}) => <tr className="hover:bg-white/[0.02] transition-colors last:border-b-0" {...props} />,
                    }}
                  >
                    {content}
                  </ReactMarkdown>
                </article>
              )}
            </div>
            
            <div className="p-6 border-t border-white/5 bg-black/20 flex justify-end">
              <button 
                onClick={onClose}
                className="px-6 py-2 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all font-semibold"
              >
                {t('modal.close_btn')}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
