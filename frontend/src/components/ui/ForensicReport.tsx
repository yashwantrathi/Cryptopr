import { motion } from 'framer-motion';
import { FileText, Printer, X, ShieldAlert, Cpu, Activity, Fingerprint } from 'lucide-react';
import { ANALYST_DB } from './AICyberAnalyst';

interface ForensicReportProps {
  result: any;
  onClose: () => void;
}

export default function ForensicReport({ result, onClose }: ForensicReportProps) {
  if (!result) return null;

  const topCipher = result.top_cipher;
  const analystProfile = ANALYST_DB[topCipher] ?? ANALYST_DB['unknown'];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-sm print:bg-white print:p-0 print:block">
      <motion.div 
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="w-full max-w-4xl max-h-[90vh] bg-[#0a0a12] border border-white/10 rounded-xl flex flex-col overflow-hidden shadow-2xl print:shadow-none print:border-none print:max-h-none print:bg-white print:text-black"
      >
        {/* Header - non-printable controls */}
        <div className="flex items-center justify-between p-4 border-b border-white/5 bg-black/40 print:hidden">
          <div className="flex items-center gap-2 text-white font-mono font-bold">
            <FileText size={18} className="text-cyber-blue" />
            Forensic Investigation Report
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-mono text-white transition-colors">
              <Printer size={14} /> Print / Save PDF
            </button>
            <button onClick={onClose} className="p-1.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Report Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-8 print:overflow-visible print:p-8 custom-scrollbar">
          
          {/* Report Header */}
          <div className="flex items-start justify-between mb-8 border-b border-white/10 print:border-black/20 pb-6">
            <div>
              <h1 className="text-3xl font-bold text-white print:text-black mb-2 flex items-center gap-3">
                <ShieldAlert size={28} className="text-cyber-blue print:text-blue-600" />
                CB-LAB Forensic Analysis
              </h1>
              <p className="text-gray-400 font-mono text-sm print:text-gray-600">Generated: {new Date().toLocaleString()}</p>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono text-gray-500 uppercase tracking-widest mb-1 print:text-gray-500">Case Ref</div>
              <div className="font-mono text-white print:text-black font-bold">INV-{Math.random().toString(36).substring(2, 8).toUpperCase()}</div>
            </div>
          </div>

          {/* Grid Layout for print/screen */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            
            {/* Left Col: Evidence */}
            <div className="space-y-6">
              <section>
                <h2 className="text-sm font-mono font-bold text-cyber-blue print:text-blue-600 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/5 print:border-black/10 pb-2">
                  <Fingerprint size={14} /> Cryptographic Evidence
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-white/5 rounded border border-white/5 print:bg-gray-50 print:border-gray-200">
                    <div className="text-[10px] font-mono text-gray-500 uppercase">Ciphertext Length</div>
                    <div className="text-lg font-mono font-bold text-white print:text-black">{result.metrics.length} chars</div>
                  </div>
                  <div className="p-3 bg-white/5 rounded border border-white/5 print:bg-gray-50 print:border-gray-200">
                    <div className="text-[10px] font-mono text-gray-500 uppercase">Entropy</div>
                    <div className="text-lg font-mono font-bold text-white print:text-black">{result.metrics.entropy.toFixed(3)}</div>
                  </div>
                  <div className="p-3 bg-white/5 rounded border border-white/5 print:bg-gray-50 print:border-gray-200">
                    <div className="text-[10px] font-mono text-gray-500 uppercase">Index of Coincidence</div>
                    <div className="text-lg font-mono font-bold text-white print:text-black">{result.metrics.ic.toFixed(4)}</div>
                  </div>
                  <div className="p-3 bg-white/5 rounded border border-white/5 print:bg-gray-50 print:border-gray-200">
                    <div className="text-[10px] font-mono text-gray-500 uppercase">Best Shift χ² Score</div>
                    <div className="text-lg font-mono font-bold text-white print:text-black">{result.caesar_chi_score.toFixed(1)}</div>
                  </div>
                </div>
              </section>

              <section>
                <h2 className="text-sm font-mono font-bold text-cyber-purple print:text-purple-600 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/5 print:border-black/10 pb-2">
                  <Cpu size={14} /> Classification Result
                </h2>
                <div className="p-4 bg-cyber-purple/10 border border-cyber-purple/30 rounded print:bg-purple-50 print:border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono text-gray-400 print:text-gray-600 uppercase">Primary Classification</span>
                    <span className="text-xs font-mono font-bold text-cyber-purple print:text-purple-600 bg-cyber-purple/20 print:bg-purple-100 px-2 py-0.5 rounded">
                      {result.top_confidence}% Confidence
                    </span>
                  </div>
                  <div className="text-2xl font-bold text-white print:text-black capitalize">{topCipher} Cipher</div>
                </div>
              </section>
            </div>

            {/* Right Col: Recovery & Threat */}
            <div className="space-y-6">
              <section>
                <h2 className="text-sm font-mono font-bold text-cyber-green print:text-green-600 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/5 print:border-black/10 pb-2">
                  <Activity size={14} /> Recovery & Attack
                </h2>
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] font-mono text-gray-500 uppercase mb-1">Recommended Attack Vector</div>
                    <div className="text-sm text-white print:text-black bg-white/5 print:bg-gray-50 p-2 rounded border border-white/5 print:border-gray-200">
                      {result.attack_recommendation.name} — {result.attack_recommendation.method}
                    </div>
                  </div>
                  
                  {result.auto_attack.executed && result.auto_attack.result ? (
                    <div className="p-4 bg-cyber-green/10 border border-cyber-green/30 rounded print:bg-green-50 print:border-green-200">
                      <div className="text-xs font-mono text-cyber-green print:text-green-600 font-bold mb-2">Recovered Plaintext (Snippet)</div>
                      <div className="font-mono text-sm text-white print:text-black break-all">
                        {result.auto_attack.result.substring(0, 150)}...
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded print:bg-yellow-50 print:border-yellow-200">
                      <div className="text-xs font-mono text-yellow-400 print:text-yellow-600 font-bold mb-1">Auto-Recovery Unavailable</div>
                      <div className="text-xs text-gray-400 print:text-gray-600">Proceed to the {result.attack_recommendation.lab_tab} lab for manual cryptanalysis.</div>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>

          {/* Full width: Recommendations */}
          <section className="mt-8">
            <h2 className="text-sm font-mono font-bold text-white print:text-black uppercase tracking-widest mb-4 border-b border-white/10 print:border-black/20 pb-2">
              Analyst Assessment & Defense Recommendations
            </h2>
            <div className="p-5 bg-white/5 print:bg-gray-50 border border-white/10 print:border-gray-200 rounded-lg space-y-4">
              <div>
                <h3 className="text-xs font-mono text-gray-400 print:text-gray-500 uppercase mb-1">Assessment</h3>
                <p className="text-sm text-gray-300 print:text-gray-800 leading-relaxed">{analystProfile?.assessment}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/5 print:border-gray-200">
                <div>
                  <h3 className="text-xs font-mono text-red-400 print:text-red-600 uppercase mb-2">Cryptographic Weakness</h3>
                  <p className="text-sm text-gray-300 print:text-gray-800">{analystProfile?.weakness}</p>
                </div>
                <div>
                  <h3 className="text-xs font-mono text-cyber-green print:text-green-600 uppercase mb-2">Defense Strategy</h3>
                  <ul className="list-disc pl-4 text-sm text-gray-300 print:text-gray-800 space-y-1">
                    {analystProfile?.defense.map((d: string, i: number) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

        </div>
      </motion.div>
    </div>
  );
}
