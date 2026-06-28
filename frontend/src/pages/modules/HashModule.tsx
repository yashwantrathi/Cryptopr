import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hash, Plus, Target, CheckCircle, Zap, BookOpen } from 'lucide-react';
import axios from 'axios';
import TheoryPanel from '../../components/ui/TheoryPanel';
import AttackLog, { type LogEntry } from '../../components/ui/AttackLog';
import ConfidenceBar from '../../components/ui/ConfidenceBar';
import { useAchievement } from '../../components/ui/AchievementToast';

const THEORY = `
<p>A <strong style="color:#facc15">cryptographic hash function</strong> maps arbitrary-size input to a fixed-size digest. Key properties:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong>Pre-image resistance</strong>: Given H(m), cannot find m</li>
  <li><strong>Collision resistance</strong>: Cannot find m₁ ≠ m₂ where H(m₁) = H(m₂)</li>
  <li><strong>Deterministic</strong>: Same input always produces the same hash</li>
</ul>
<br/>
<p>Common algorithms: <code style="background:rgba(250,204,21,0.1);padding:2px 6px;border-radius:4px">MD5</code> (128-bit, broken), <code style="background:rgba(250,204,21,0.1);padding:2px 6px;border-radius:4px">SHA-1</code> (160-bit, deprecated), <code style="background:rgba(250,204,21,0.1);padding:2px 6px;border-radius:4px">SHA-256</code> (256-bit, secure)</p>
`;

const ATTACK = `
<p><strong style="color:#ef4444">Dictionary Attack</strong>: Hash a wordlist and compare each result to the target hash. If a match is found, the password is recovered.</p>
<br/>
<p><strong style="color:#ef4444">Rainbow Table Attack</strong>: Precomputed hash-to-plaintext lookup tables allow instant cracking of common passwords.</p>
<br/>
<p>Weak hashes (MD5, SHA-1) are particularly vulnerable because they are fast to compute, allowing billions of attempts per second on GPUs.</p>
`;

const DEFENSE = `
<p>Secure password storage defenses:</p>
<br/>
<ul style="list-style:disc;padding-left:1.5rem">
  <li><strong style="color:#00f0ff">Salting</strong>: Prepend a random value to the password before hashing — defeats rainbow tables</li>
  <li><strong style="color:#00f0ff">bcrypt / Argon2</strong>: Deliberately slow hashing functions with configurable work factor</li>
  <li><strong style="color:#00f0ff">PBKDF2</strong>: Apply hash function many thousands of times (key stretching)</li>
  <li><strong style="color:#00f0ff">Never use MD5/SHA-1</strong> for password storage</li>
</ul>
`;

const WORDLIST = [
  // Top 10
  'password', '123456', 'qwerty', 'admin', 'iloveyou', 'secret',
  'dragon', 'letmein', 'sunshine', 'monkey',
  // Top 11-50
  'master', 'welcome', 'shadow', 'michael', 'football', 'batman',
  'superman', 'pass123', 'test', 'guest', 'hello', 'hello123',
  'abc123', '111111', '000000', 'password1', '1234567', '12345678',
  '123456789', '1234567890', 'qwerty123', 'qwertyuiop', 'asdfgh',
  'zxcvbn', 'baseball', 'soccer', 'hockey', 'dallas', 'harley',
  'ranger', 'jordan', 'hunter', 'buster', 'thomas', 'robert',
  'charlie', 'daniel', 'andrew', 'jessica', 'jennifer', 'joshua',
  'george', 'amanda', 'whatever',
  // Common patterns
  'password123', 'pass1234', 'user123', 'login', 'changeme',
  'pass', 'root', 'toor', 'letmein1', 'qwerty1', 'abc',
  'trustno1', 'starwars', 'solo', 'princess', 'cheese',
  'hammer', 'silver', 'golfer', 'wizard', 'ninja', 'samurai',
  'killer', 'trigger', 'maverick', 'thunder', 'lightning',
  'phoenix', 'dragon1', 'dragon123', 'cobra', 'viper', 'falcon',
  // Years
  '2000', '2001', '2010', '2020', '2021', '2022', '2023', '2024',
  '1990', '1991', '1992', '1993', '1994', '1995', '1996',
  // Names
  'james', 'john', 'william', 'david', 'richard', 'joseph',
  'thomas2', 'charles', 'christopher', 'mark', 'donald', 'steven',
  'edward', 'brian', 'matthew', 'anthony', 'donald1',
  'mary', 'patricia', 'linda', 'barbara', 'elizabeth', 'jennifer2',
  'maria', 'susan', 'margaret', 'dorothy', 'lisa', 'karen',
  // Keyboard walks
  '1q2w3e', '1q2w3e4r', 'qazwsx', 'q1w2e3', 'zxc123',
  '1qaz2wsx', '!qaz2wsx', '1qazxsw2',
  // Animals
  'tiger', 'lion', 'bear', 'wolf', 'eagle', 'shark',
  'panda', 'rabbit', 'turtle', 'parrot',
  // Words
  'love', 'hate', 'life', 'live', 'cool', 'game', 'play',
  'fire', 'ice', 'rock', 'music', 'movie', 'money',
  'bank', 'home', 'house', 'door', 'car', 'bike',
  // Tech
  'linux', 'ubuntu', 'debian', 'windows', 'apple', 'google',
  'facebook', 'twitter', 'amazon', 'netflix',
  'github', 'python', 'java', 'mysql', 'oracle', 'cisco',
  // Leaks from RockYou / HaveIBeenPwned
  '123123', '111222333', 'aaaaaa', 'abcabc', 'abcdef',
  'pass12', 'pass01', 'user', 'temp', 'demo', 'default',
  'system', 'public', 'private', 'test123', 'testing',
  'admin123', 'admin1', 'administrator', 'superuser',
  'superman1', 'batman1', 'spider', 'spiderman',
  'captain', 'ironman', 'hulk', 'thor', 'loki',
];

const hashAlgoInfo: Record<string, { bits: number; status: string; color: string }> = {
  md5: { bits: 128, status: 'BROKEN', color: '#ef4444' },
  sha1: { bits: 160, status: 'DEPRECATED', color: '#f97316' },
  sha256: { bits: 256, status: 'SECURE', color: '#00f0ff' },
};

const HashModule = () => {
  const [text, setText] = useState('');
  const [hashType, setHashType] = useState('md5');
  const [generatedHash, setGeneratedHash] = useState('');

  const [targetHash, setTargetHash] = useState('');
  const [attackHashType, setAttackHashType] = useState('md5');
  const [attackResult, setAttackResult] = useState<any>(null);
  const [isAttacking, setIsAttacking] = useState(false);
  const [attackProgress, setAttackProgress] = useState(0);
  const [currentWord, setCurrentWord] = useState('');
  const [triedWords, setTriedWords] = useState<{ word: string; matched: boolean }[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [attackMode, setAttackMode] = useState<'dictionary' | 'rules'>('dictionary');
  const [customWords, setCustomWords] = useState('');
  const { unlock, Toast } = useAchievement();

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, {
      id: `${Date.now()}-${Math.random()}`,
      message, type,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false })
    }]);
  }, []);

  const generate = async () => {
    if (!text) return;
    try {
      const response = await axios.post('http://localhost:5000/api/modules/hash/generate', { text, hash_type: hashType });
      setGeneratedHash(response.data.hash);
      setTargetHash(response.data.hash);
      setAttackHashType(hashType);
    } catch (err) {
      console.error(err);
    }
  };

  const attack = async () => {
    if (!targetHash) return;
    setIsAttacking(true);
    setAttackResult(null);
    setAttackProgress(0);
    setTriedWords([]);
    setCurrentWord('');
    setLogs([]);

    addLog('Starting dictionary attack...', 'system');
    addLog(`Target hash: ${targetHash.slice(0, 24)}...`, 'info');
    addLog(`Algorithm: ${attackHashType.toUpperCase()}`, 'info');
    addLog(`Wordlist size: ${WORDLIST.length} entries (RockYou + HaveIBeenPwned curated)`, 'info');

    // Animate through words - faster for large list
    const animDelay = WORDLIST.length > 50 ? 40 : 120;
    for (let i = 0; i < WORDLIST.length; i++) {
      const word = WORDLIST[i];
      setCurrentWord(word);
      setAttackProgress(((i + 1) / WORDLIST.length) * 100);
      if (i % 10 === 0) addLog(`Testing: "${word}"`, 'info');
      await new Promise(r => setTimeout(r, animDelay));
    }

    setCurrentWord('');
    addLog('All words tested. Requesting server result...', 'warning');

    try {
      const extraWords = customWords.split(/[,\n ]+/).map(w => w.trim()).filter(Boolean);
      const response = await axios.post('http://localhost:5000/api/modules/hash/attack', {
        target_hash: targetHash,
        hash_type: attackHashType,
        extra_words: extraWords
      });
      setAttackResult(response.data);
      if (response.data.success) {
        setTriedWords(WORDLIST.slice(0, response.data.attempts).map((w, i) => ({
          word: w,
          matched: i === response.data.attempts - 1
        })));
        addLog(`CRACKED! Password = "${response.data.password}"`, 'success');
        addLog(`Found in ${response.data.attempts}/${response.data.wordlist_size ?? WORDLIST.length} attempts.`, 'success');
        unlock('Hash Cracker', 'Successfully cracked a hash via dictionary attack!');
      } else {
        setTriedWords(WORDLIST.map(w => ({ word: w, matched: false })));
        addLog(`Attack failed — not in ${response.data.wordlist_size ?? WORDLIST.length}-word dictionary.`, 'error');
      }
    } catch (err) {
      addLog('Server error during attack.', 'error');
    }
    setIsAttacking(false);
  };

  const attackRules = async () => {
    if (!targetHash) return;
    setIsAttacking(true);
    setAttackResult(null);
    setAttackProgress(0);
    setTriedWords([]);
    setCurrentWord('');
    setLogs([]);

    addLog('Starting Rule-Based Mutation Attack...', 'system');
    addLog(`Target hash: ${targetHash.slice(0, 24)}...`, 'info');
    addLog(`Algorithm: ${attackHashType.toUpperCase()}`, 'info');
    addLog('Applying mutation rules: leet speak, capitalization, suffixes, prefixes...', 'info');

    // Show animated mutations of sample words
    const sampleWords = ['password', 'dragon', 'admin', 'secret', 'shadow'];
    const sampleMutations = [
      'P@ssword', 'dr@g0n', '@dm1n', '$ecret', 'Sh@d0w',
      'Password123', 'Dragon123!', 'Admin#', 'Secret2024', 'Shadow!1',
      'p4ssword', 'Dr4g0n', '4dm1n', 's3cr3t', 'sh4dow',
    ];
    for (let i = 0; i < sampleMutations.length; i++) {
      setCurrentWord(sampleMutations[i]);
      setAttackProgress((i / sampleMutations.length) * 70);
      if (i % 3 === 0) addLog(`Trying mutation: "${sampleMutations[i]}"`, 'info');
      await new Promise(r => setTimeout(r, 120));
    }

    addLog('Sending full rule-based scan to server...', 'warning');
    setCurrentWord('');

    try {
      const extraWords = customWords.split(/[,\n ]+/).map(w => w.trim()).filter(Boolean);
      const response = await axios.post('http://localhost:5000/api/modules/hash/attack-rules', {
        target_hash: targetHash,
        hash_type: attackHashType,
        extra_words: extraWords
      });
      setAttackResult(response.data);
      setAttackProgress(100);

      if (response.data.success) {
        setTriedWords([{ word: response.data.base_word, matched: true }]);
        addLog(`CRACKED! Mutated form: "${response.data.password}"`, 'success');
        addLog(`Base word: "${response.data.base_word}" → Rule applied → "${response.data.password}"`, 'success');
        addLog(`Total mutations tested: ${response.data.attempts}`, 'success');
        unlock('Rule Buster', 'Cracked a complex password with mutation rules!');
      } else {
        addLog(`Failed — ${response.data.attempts} mutations tried. No match.`, 'error');
      }
    } catch (err) {
      addLog('Server error during rule-based attack.', 'error');
    }
    setIsAttacking(false);
  };



  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      <Toast />
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <Hash className="text-yellow-400" size={30} />
            Hash Dictionary Attack
          </h2>
          <p className="text-gray-400 text-sm">Attacking one-way hash functions using precomputed wordlists.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-cyber-green/10 text-cyber-green border border-cyber-green/30">Easy</span>
          <span className="badge-pill bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/30">Module 06</span>
        </div>
      </div>

      <TheoryPanel theory={THEORY} attack={ATTACK} defense={DEFENSE} accentColor="#facc15" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Generator */}
        <div className="glass-card p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 mb-1">
            <Plus size={16} className="text-yellow-400" />
            <span className="text-sm font-bold text-white">Hash Generator</span>
          </div>

          <div>
            <label className="block text-xs font-mono text-yellow-400 uppercase tracking-widest mb-2">Plaintext</label>
            <input type="text" value={text} onChange={e => setText(e.target.value)}
              className="cyber-input" placeholder="e.g. password, dragon" />
          </div>

          <div>
            <label className="block text-xs font-mono text-yellow-400 uppercase tracking-widest mb-2">Algorithm</label>
            <div className="flex flex-col gap-1.5">
              {Object.entries(hashAlgoInfo).map(([algo, info]) => (
                <button key={algo} onClick={() => setHashType(algo)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-mono transition-all ${
                    hashType === algo ? 'border-yellow-400/50 bg-yellow-400/5' : 'border-white/5 hover:border-white/15'
                  }`}>
                  <span className="text-white font-bold">{algo.toUpperCase()}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">{info.bits}-bit</span>
                    <span className="font-bold" style={{ color: info.color }}>{info.status}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button onClick={generate} className="w-full py-2.5 font-bold rounded-xl text-sm transition-all"
            style={{ background: 'linear-gradient(135deg,#facc15,#f59e0b)', color: '#000' }}>
            Generate Hash
          </button>

          {generatedHash && (
            <div className="p-3 bg-yellow-400/5 border border-yellow-400/20 rounded-xl">
              <div className="text-xs font-mono text-yellow-400 mb-1">Generated Hash</div>
              <div className="font-mono text-white text-xs break-all">{generatedHash}</div>
            </div>
          )}

          {/* Attack input */}
          <div className="border-t border-white/5 pt-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Target size={16} className="text-red-500" />
              <span className="text-sm font-bold text-white">Dictionary Attack</span>
            </div>
            <div>
              <label className="block text-xs font-mono text-red-400 uppercase tracking-widest mb-2">Target Hash</label>
              <input type="text" value={targetHash} onChange={e => setTargetHash(e.target.value)}
                className="cyber-input" placeholder="Paste hash to crack..." />
            </div>
            <div>
              <label className="block text-xs font-mono text-red-400 uppercase tracking-widest mb-2">Algorithm</label>
              <select value={attackHashType} onChange={e => setAttackHashType(e.target.value)}
                className="cyber-input">
                {Object.keys(hashAlgoInfo).map(a => <option key={a} value={a}>{a.toUpperCase()}</option>)}
              </select>
            </div>
            {/* Attack mode toggle */}
            <div>
              <label className="block text-xs font-mono text-red-400 uppercase tracking-widest mb-2">Attack Mode</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setAttackMode('dictionary')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                    attackMode === 'dictionary' ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'border-white/10 text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <BookOpen size={11} /> Dictionary
                </button>
                <button
                  onClick={() => setAttackMode('rules')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                    attackMode === 'rules' ? 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400' : 'border-white/10 text-gray-500 hover:text-gray-300'
                  }`}
                >
                  <Zap size={11} /> Rule-Based
                </button>
              </div>
              {attackMode === 'rules' && (
                <div className="mt-2 p-2 rounded-lg bg-yellow-500/8 border border-yellow-500/20 text-[10px] font-mono text-yellow-400/80">
                  Applies 30+ mutations per word: leet (p@$$w0rd), capitalize, suffix (123, !, 2024), prefix, double-word and more.
                </div>
              )}
            </div>

            {/* Custom words — OSINT / targeted attack */}
            <div>
              <label className="block text-xs font-mono text-orange-400 uppercase tracking-widest mb-1">Custom Words <span className="text-gray-600 normal-case">(targeted/OSINT)</span></label>
              <textarea
                value={customWords}
                onChange={e => setCustomWords(e.target.value)}
                className="cyber-input w-full text-xs py-1.5 resize-none h-16"
                placeholder="yash, 1998, mumbai, dog, favourite team... (comma or space separated)"
              />
              <div className="text-[10px] font-mono text-gray-600 mt-1">
                These words + all their mutations are tried first. Simulates a real targeted OSINT attack.
              </div>
            </div>
            <button onClick={attackMode === 'dictionary' ? attack : attackRules} disabled={isAttacking || !targetHash}
              className={`w-full py-2.5 font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 ${
                attackMode === 'rules'
                  ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-black'
                  : 'cyber-btn-danger'
              }`}>
              {isAttacking ? 'Cracking...' : attackMode === 'rules' ? '⚡ Launch Rule-Based Attack' : 'Launch Dictionary Attack'}
            </button>
          </div>
        </div>

        {/* Attack Visualization */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="glass-card p-5 flex flex-col min-h-[300px]">
            <h3 className="text-base font-bold text-white border-b border-white/5 pb-3 mb-4 flex items-center gap-2">
              <Target size={16} className="text-red-500" /> Attack Progress
            </h3>

            {/* Progress bar */}
            {(isAttacking || attackResult) && (
              <div className="mb-4 space-y-2">
                <div className="flex justify-between text-xs font-mono text-gray-500">
                  <span>Dictionary scan</span>
                  <span>{Math.round(attackProgress)}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-red-500 to-yellow-400"
                    animate={{ width: `${attackProgress}%` }} transition={{ duration: 0.2 }} />
                </div>
              </div>
            )}

            {/* Current word being tested */}
            {isAttacking && currentWord && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="mb-4 p-3 bg-white/3 border border-white/10 rounded-xl text-center">
                <div className="text-xs text-gray-500 font-mono mb-1">Testing</div>
                <div className="text-xl font-mono font-bold text-yellow-400 animate-pulse">{currentWord}</div>
              </motion.div>
            )}

            {/* Word list visualization */}
            {triedWords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-4 max-h-32 overflow-y-auto">
                {triedWords.map((w, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold border ${
                      w.matched
                        ? 'bg-cyber-green/20 border-cyber-green text-cyber-green animate-glow-green'
                        : 'bg-white/3 border-white/10 text-gray-500 line-through'
                    }`}
                  >
                    {w.word}
                  </motion.span>
                ))}
              </div>
            )}

            {/* Result */}
            <AnimatePresence>
              {attackResult && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-xl border ${
                    attackResult.success
                      ? 'bg-cyber-green/8 border-cyber-green/40 animate-cracked'
                      : 'bg-red-500/8 border-red-500/40'
                  }`}>
                  {attackResult.success ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle size={20} className="text-cyber-green" />
                        <span className="text-cyber-green font-bold">CRACKED SUCCESSFULLY</span>
                        <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded border" style={{
                          color: attackResult.mode === 'rule-based' ? '#facc15' : '#00f0ff',
                          borderColor: attackResult.mode === 'rule-based' ? '#facc1540' : '#00f0ff40',
                          background: attackResult.mode === 'rule-based' ? '#facc1508' : '#00f0ff08'
                        }}>
                          {attackResult.mode === 'rule-based' ? '⚡ RULE-BASED' : '📖 DICTIONARY'}
                        </span>
                      </div>
                      <div className="font-mono text-sm space-y-1">
                        <div className="text-gray-400">Algorithm: <span className="text-white">{attackHashType.toUpperCase()}</span></div>
                        <div className="text-gray-400">Attempts: <span className="text-white">{attackResult.attempts}</span></div>
                        {attackResult.base_word && (
                          <div className="text-gray-400">Base word: <span className="text-yellow-400">"{attackResult.base_word}"</span> → <span className="text-white">mutated to</span></div>
                        )}
                        <div className="text-gray-400">Cracked Password: <span className="text-cyber-green text-xl font-bold">"{attackResult.password}"</span></div>
                      </div>
                      <ConfidenceBar score={99} label="Attack Success" size="sm" />
                    </div>
                  ) : (
                    <div className="text-red-400 font-mono text-sm">
                      <div className="font-bold mb-1">ATTACK FAILED</div>
                      <div>Target not found in wordlist ({attackResult.attempts} words tried).</div>
                      <div className="text-xs text-gray-500 mt-2">Try generating a hash for "password", "dragon", or "admin".</div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {!isAttacking && !attackResult && (
              <div className="flex-1 flex items-center justify-center text-gray-600 font-mono text-sm">
                Generate a hash and launch the dictionary attack
              </div>
            )}
          </div>

          <AttackLog entries={logs} title="dictionary-attack.log" maxHeight="180px" />
        </div>
      </div>
    </div>
  );
};

export default HashModule;
