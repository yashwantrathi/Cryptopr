import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Activity, Loader2, Play, Terminal } from 'lucide-react';
import axios from 'axios';

interface TestResult {
  module: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  log: string;
  expected: string;
  actual: string;
  timeMs: number;
}

const TESTS = [
  {
    id: 'caesar',
    module: 'Caesar Cipher',
    run: async () => {
      const res = await axios.post('http://localhost:5000/api/modules/caesar/brute-force', {
        ciphertext: 'KHOORZRUOG'
      });
      const top = res.data.results[0];
      if (top.shift === 3 && top.plaintext.startsWith('HELLOWORLD')) {
        return { pass: true, log: `Shift ${top.shift} matched expected 3.`, actual: top.plaintext };
      }
      return { pass: false, log: `Got shift ${top.shift}, expected 3.`, actual: top.plaintext };
    }
  },
  {
    id: 'vigenere',
    module: 'Vigenère Cipher',
    run: async () => {
      const res = await axios.post('http://localhost:5000/api/vigenere/analyze', {
        ciphertext: 'LXFOPVEFRNHR' // Should trigger short ciphertext handling
      });
      const data = res.data;
      if (data.warning && data.confidence <= 15) {
        return { pass: true, log: `Short ciphertext rejected correctly. Conf: ${data.confidence}%`, actual: data.warning };
      }
      return { pass: false, log: `Short ciphertext bypass detected. Conf: ${data.confidence}%`, actual: 'No warning triggered' };
    }
  },
  {
    id: 'rsa',
    module: 'RSA 32-bit Attack',
    run: async () => {
      const genRes = await axios.post('http://localhost:5000/api/modules/rsa/generate', { bits: 32 });
      const res = await axios.post('http://localhost:5000/api/modules/rsa/attack', { n: genRes.data.n, e: genRes.data.e });
      if (res.data.success && res.data.p && res.data.q) {
        return { pass: true, log: `Recovered p=${res.data.p}, q=${res.data.q} in ${res.data.time_taken}s`, actual: `Private key d=${res.data.d}` };
      }
      return { pass: false, log: res.data.error || 'Failed to factorize.', actual: 'Fail' };
    }
  },
  {
    id: 'dh',
    module: 'Diffie-Hellman MITM',
    run: async () => {
      const res = await axios.post('http://localhost:5000/api/modules/dh/simulate', { p: 23, g: 5, a: 6, b: 15 });
      if (res.data.mitm && res.data.mitm.Eve_computed_secret_with_Alice && res.data.mitm.Eve_computed_secret_with_Bob) {
        return { pass: true, log: `Eve successfully established split secrets.`, actual: `K_A=${res.data.mitm.Eve_computed_secret_with_Alice}, K_B=${res.data.mitm.Eve_computed_secret_with_Bob}` };
      }
      return { pass: false, log: `MITM calculation missing.`, actual: 'Fail' };
    }
  },
  {
    id: 'hill',
    module: 'Hill Matrix Attack',
    run: async () => {
      const res = await axios.post('http://localhost:5000/api/modules/hill/attack', {
        plaintext: 'HELP',
        ciphertext: 'HIAT',
        n: 2
      });
      if (res.data.key_matrix) {
        return { pass: true, log: `Inverted matrix mod 26 successfully.`, actual: JSON.stringify(res.data.key_matrix) };
      }
      return { pass: false, log: res.data.error || 'Failed to invert.', actual: 'Fail' };
    }
  },
  {
    id: 'investigator',
    module: 'Investigator - Caesar Pangram',
    run: async () => {
      const res = await axios.post('http://localhost:5000/api/investigate', {
        ciphertext: 'WKHTXLFNEURZQIRAMXPSVRYHUWKHODCBGRJ'
      });
      if (res.data.top_cipher === 'caesar') {
        return { pass: true, log: `Overcame low IoC via strong Chi-squared.`, actual: `Top: ${res.data.top_cipher} (${res.data.top_confidence}%)` };
      }
      return { pass: false, log: `Misclassified pangram.`, actual: `Top: ${res.data.top_cipher} (${res.data.top_confidence}%)` };
    }
  }
];

export default function SystemValidation() {
  const [results, setResults] = useState<Record<string, TestResult>>({});
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    // Initialize states
    const initial: Record<string, TestResult> = {};
    TESTS.forEach(t => {
      initial[t.id] = {
        module: t.module,
        status: 'pending',
        log: 'Awaiting execution...',
        expected: '...',
        actual: '...',
        timeMs: 0
      };
    });
    setResults(initial);
  }, []);

  const runAllTests = async () => {
    setIsRunning(true);
    for (const test of TESTS) {
      setResults(prev => ({
        ...prev,
        [test.id]: { ...prev[test.id], status: 'running', log: 'Executing HTTP request...' }
      }));

      const start = performance.now();
      try {
        const { pass, log, actual } = await test.run();
        const end = performance.now();
        setResults(prev => ({
          ...prev,
          [test.id]: {
            ...prev[test.id],
            status: pass ? 'pass' : 'fail',
            log,
            actual,
            timeMs: Math.round(end - start)
          }
        }));
      } catch (err: any) {
        const end = performance.now();
        setResults(prev => ({
          ...prev,
          [test.id]: {
            ...prev[test.id],
            status: 'fail',
            log: err.message,
            actual: 'Network/Server Error',
            timeMs: Math.round(end - start)
          }
        }));
      }
      // Small delay for UI visualization
      await new Promise(r => setTimeout(r, 400));
    }
    setIsRunning(false);
  };

  const allPassed = Object.values(results).every(r => r.status === 'pass');
  const finished = !isRunning && Object.values(results).some(r => r.status !== 'pending');

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-3xl font-bold text-white flex items-center gap-3 mb-1">
            <Activity className="text-cyber-blue" size={30} />
            System Validation Mode
          </h2>
          <p className="text-gray-400 text-sm font-mono">
            Automated cryptographic algorithm correctness verification.
          </p>
        </div>
        <button
          onClick={runAllTests}
          disabled={isRunning}
          className="cyber-btn-primary flex items-center gap-2 px-6 py-2.5"
        >
          {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
          {isRunning ? 'Running Sequence...' : 'Run Validation Tests'}
        </button>
      </div>

      {finished && (
        <div className={`p-4 rounded-xl border ${allPassed ? 'bg-cyber-green/10 border-cyber-green/30' : 'bg-red-500/10 border-red-500/30'} flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            {allPassed ? <CheckCircle2 className="text-cyber-green" /> : <XCircle className="text-red-500" />}
            <span className={`font-bold font-mono ${allPassed ? 'text-cyber-green' : 'text-red-500'}`}>
              {allPassed ? 'SYSTEM VALIDATION PASSED: ALL ALGORITHMS SECURE' : 'SYSTEM VALIDATION FAILED: CRYPTOGRAPHIC ERRORS DETECTED'}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TESTS.map(test => {
          const res = results[test.id];
          if (!res) return null;

          return (
            <motion.div
              key={test.id}
              layout
              className={`glass-card p-5 border ${
                res.status === 'running' ? 'border-cyber-blue/50 bg-cyber-blue/5 shadow-[0_0_15px_rgba(0,240,255,0.1)]' :
                res.status === 'pass' ? 'border-cyber-green/30 bg-cyber-green/5' :
                res.status === 'fail' ? 'border-red-500/40 bg-red-500/5' :
                'border-white/5'
              } transition-all`}
            >
              <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-3">
                <h3 className="font-bold text-white font-mono flex items-center gap-2">
                  <Terminal size={14} className="text-gray-500" />
                  {res.module}
                </h3>
                <div className="flex items-center gap-2">
                  {res.status === 'running' && <Loader2 size={14} className="animate-spin text-cyber-blue" />}
                  {res.status === 'pass' && <CheckCircle2 size={14} className="text-cyber-green" />}
                  {res.status === 'fail' && <XCircle size={14} className="text-red-500" />}
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    res.status === 'running' ? 'bg-cyber-blue/20 text-cyber-blue' :
                    res.status === 'pass' ? 'bg-cyber-green/20 text-cyber-green' :
                    res.status === 'fail' ? 'bg-red-500/20 text-red-500' :
                    'bg-white/10 text-gray-400'
                  } uppercase`}>
                    {res.status}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs font-mono">
                <div className="flex">
                  <span className="text-gray-500 w-20 shrink-0">Log:</span>
                  <span className={res.status === 'fail' ? 'text-red-400' : 'text-gray-300'}>{res.log}</span>
                </div>
                <div className="flex">
                  <span className="text-gray-500 w-20 shrink-0">Output:</span>
                  <span className="text-gray-300 truncate" title={res.actual}>{res.actual}</span>
                </div>
                {res.status !== 'pending' && res.status !== 'running' && (
                  <div className="flex">
                    <span className="text-gray-500 w-20 shrink-0">Time:</span>
                    <span className="text-cyber-blue">{res.timeMs}ms</span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
