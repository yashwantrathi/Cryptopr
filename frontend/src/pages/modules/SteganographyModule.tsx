import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image as ImageIcon, Lock, Unlock, Download, UploadCloud,
  FileImage, Eye, EyeOff, ShieldCheck, AlertCircle, RefreshCw, ShieldAlert
} from 'lucide-react';
import axios from 'axios';

const SteganographyModule = () => {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  
  // Encode State
  const [encodeFile, setEncodeFile] = useState<File | null>(null);
  const [encodeImagePreview, setEncodeImagePreview] = useState<string>('');
  const [secretText, setSecretText] = useState('');
  const [stegoImage, setStegoImage] = useState<string>('');
  
  // Decode State
  const [decodeFile, setDecodeFile] = useState<File | null>(null);
  const [decodeImagePreview, setDecodeImagePreview] = useState<string>('');
  const [extractedText, setExtractedText] = useState('');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [isSiteLockError, setIsSiteLockError] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'encode' | 'decode') => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG/JPG).');
      return;
    }
    
    setError('');
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (type === 'encode') {
        setEncodeFile(file);
        setEncodeImagePreview(base64);
        setStegoImage('');
      } else {
        setDecodeFile(file);
        setDecodeImagePreview(base64);
        setExtractedText('');
      }
    };
    reader.readAsDataURL(file);
  };

  const encodeImage = async () => {
    if (!encodeImagePreview || !secretText) return;
    setIsProcessing(true);
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/stego/encode', {
        image: encodeImagePreview,
        text: secretText
      });
      setStegoImage(res.data.image);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to encode image');
    }
    setIsProcessing(false);
  };

  const decodeImage = async () => {
    if (!decodeImagePreview) return;
    setIsProcessing(true);
    setError('');
    setIsSiteLockError(false);
    try {
      const res = await axios.post('http://localhost:5000/api/stego/decode', {
        image: decodeImagePreview
      });
      setExtractedText(res.data.text || 'No secret message found in this image.');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to decode image';
      // Detect site-lock errors specifically
      const isLock = msg.toLowerCase().includes('site-lock') || msg.toLowerCase().includes('encoded through cryptobreak') || msg.toLowerCase().includes('encoded elsewhere');
      setIsSiteLockError(isLock);
      setError(msg);
    }
    setIsProcessing(false);
  };

  const downloadImage = () => {
    if (!stegoImage) return;
    const a = document.createElement('a');
    a.href = stegoImage;
    a.download = 'stego_secret.png'; // Must be PNG to preserve LSB
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
            <ImageIcon className="text-pink-400" size={30} />
            Image Steganography (LSB)
          </h2>
          <p className="text-gray-400 text-sm">
            Hide secret text inside the Least Significant Bits of image pixels. Visually identical.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="badge-pill bg-pink-500/10 text-pink-400 border border-pink-500/30">Steganography</span>
          <span className="badge-pill bg-yellow-500/10 text-yellow-400 border border-yellow-500/30">Data Hiding</span>
        </div>
      </div>

      {/* Mode Toggle */}
      <div className="flex justify-center">
        <div className="flex p-1 bg-black/40 rounded-xl border border-white/10 backdrop-blur-md">
          <button
            onClick={() => { setMode('encode'); setError(''); }}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              mode === 'encode' ? 'bg-pink-500/20 text-pink-400 border border-pink-500/50 shadow-[0_0_15px_rgba(236,72,153,0.2)]' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Lock size={16} /> Hide Secret
          </button>
          <button
            onClick={() => { setMode('decode'); setError(''); }}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${
              mode === 'decode' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Unlock size={16} /> Extract Secret
          </button>
        </div>
      </div>

      {error && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
            isSiteLockError
              ? 'bg-orange-500/10 border-orange-500/30 text-orange-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}>
          {isSiteLockError
            ? <ShieldAlert size={18} className="shrink-0 mt-0.5" />
            : <AlertCircle size={16} className="shrink-0" />}
          <div>
            {isSiteLockError && (
              <div className="font-bold font-mono text-xs uppercase tracking-widest mb-1">🔒 Site-Lock Active</div>
            )}
            <div>{error}</div>
          </div>
        </motion.div>
      )}

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* LEFT PANEL: Input & Actions */}
        <div className="glass-card p-6 space-y-6 border-t-2" style={{ borderTopColor: mode === 'encode' ? '#f472b6' : '#22d3ee' }}>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${mode === 'encode' ? 'bg-pink-400' : 'bg-cyan-400'} animate-pulse`} />
            <h3 className={`text-xs font-mono font-bold uppercase tracking-widest ${mode === 'encode' ? 'text-pink-400' : 'text-cyan-400'}`}>
              {mode === 'encode' ? '1. Upload Cover Image' : '1. Upload Stego Image'}
            </h3>
          </div>

          {/* File Upload Zone */}
          <div className="relative">
            <input
              type="file"
              accept="image/png, image/jpeg, image/jpg"
              onChange={(e) => handleFileChange(e, mode)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className={`flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed transition-colors
              ${mode === 'encode' 
                ? (encodeImagePreview ? 'border-pink-500/30 bg-pink-500/5' : 'border-gray-700 bg-black/20 hover:border-pink-500/50') 
                : (decodeImagePreview ? 'border-cyan-500/30 bg-cyan-500/5' : 'border-gray-700 bg-black/20 hover:border-cyan-500/50')}`}>
              <UploadCloud size={32} className={mode === 'encode' ? 'text-pink-400 mb-3' : 'text-cyan-400 mb-3'} />
              <div className="text-sm font-bold text-white mb-1">Click or drag image here</div>
              <div className="text-xs text-gray-500 font-mono">Supports PNG, JPG (Max 5MB)</div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'encode' && encodeImagePreview && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden">
                <div className="text-xs font-mono font-bold text-pink-400 uppercase tracking-widest mt-4">2. Secret Message</div>
                <textarea
                  value={secretText}
                  onChange={(e) => setSecretText(e.target.value)}
                  className="cyber-input w-full h-24 resize-none font-mono text-sm"
                  placeholder="Type the classified data to hide in the pixels..."
                />
                <button
                  onClick={encodeImage}
                  disabled={!secretText || isProcessing}
                  className="w-full py-3 rounded-lg font-bold text-sm text-white bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 transition-all shadow-[0_0_20px_rgba(236,72,153,0.3)] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isProcessing ? <RefreshCw size={18} className="animate-spin" /> : <Lock size={18} />}
                  {isProcessing ? 'Injecting Data into LSBs...' : 'Hide Secret Message'}
                </button>
              </motion.div>
            )}

            {mode === 'decode' && decodeImagePreview && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-4 overflow-hidden mt-4">
                <button
                  onClick={decodeImage}
                  disabled={isProcessing}
                  className="w-full py-3 rounded-lg font-bold text-sm text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isProcessing ? <RefreshCw size={18} className="animate-spin" /> : <Unlock size={18} />}
                  {isProcessing ? 'Extracting LSBs...' : 'Extract Secret Message'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT PANEL: Preview & Results */}
        <div className="glass-card p-6 flex flex-col">
          <div className="text-xs font-mono font-bold text-gray-500 uppercase tracking-widest mb-4">
            Preview & Output
          </div>

          <div className="flex-1 flex flex-col items-center justify-center border border-white/5 rounded-xl bg-black/40 overflow-hidden relative min-h-[300px]">
            {/* Empty State */}
            {!encodeImagePreview && !decodeImagePreview && (
              <div className="text-center p-6 opacity-30 flex flex-col items-center">
                <FileImage size={48} className="mb-4" />
                <div className="font-mono text-sm">Awaiting image data...</div>
              </div>
            )}

            {/* Encode Preview State */}
            {mode === 'encode' && encodeImagePreview && !stegoImage && (
              <img src={encodeImagePreview} alt="Original" className="max-w-full max-h-[400px] object-contain p-2 opacity-80" />
            )}

            {/* Encode Success State */}
            {mode === 'encode' && stegoImage && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full flex flex-col items-center justify-center p-4">
                <img src={stegoImage} alt="Stego" className="max-w-full max-h-[220px] object-contain mb-4 rounded border border-pink-500/30 shadow-[0_0_30px_rgba(236,72,153,0.15)]" />
                <div className="flex flex-col items-center gap-2 mb-4">
                  <div className="flex items-center gap-2 text-pink-400 font-mono text-xs bg-pink-500/10 px-3 py-1.5 rounded-full border border-pink-500/20">
                    <ShieldCheck size={14} /> Data successfully hidden in LSBs
                  </div>
                  {/* Site-lock badge */}
                  <div className="flex items-center gap-2 text-orange-400 font-mono text-xs bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/20">
                    <ShieldAlert size={13} /> AES-Encrypted — Decodable only on CryptoBreak
                  </div>
                </div>

                {/* WhatsApp Warning */}
                <div className="w-full mb-4 p-3 rounded-xl border border-amber-600/30 bg-amber-50 text-left">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs mb-2">
                    <span>⚠️</span> Sharing via WhatsApp?
                  </div>
                  <p className="text-amber-900/90 text-xs leading-relaxed mb-2">
                    WhatsApp <span className="font-bold text-amber-900">compresses images</span> and destroys hidden LSB data when sent as a photo.
                  </p>
                  <div className="text-amber-900/80 text-xs space-y-1 font-mono">
                    <div>1. Tap the <span className="text-amber-900 font-bold">📎 paperclip / attachment</span> icon</div>
                    <div>2. Choose <span className="text-amber-900 font-bold">Document</span> (NOT Photo/Gallery)</div>
                    <div>3. Select the downloaded <span className="text-amber-900 font-bold">.png</span> file</div>
                    <div className="text-emerald-700 pt-1 font-semibold">✓ File mode skips compression — data stays intact</div>
                  </div>
                </div>

                <button
                  onClick={downloadImage}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-pink-500/20 hover:bg-pink-500/30 text-pink-400 border border-pink-500/50 transition-colors font-bold text-sm"
                >
                  <Download size={16} /> Download Stego-Image (.PNG)
                </button>
                <div className="text-[9px] text-gray-500 font-mono mt-2 text-center max-w-xs">
                  Always share as a Document/File, never as a Photo.
                </div>
              </motion.div>
            )}

            {/* Decode Preview State */}
            {mode === 'decode' && decodeImagePreview && !extractedText && (
              <img src={decodeImagePreview} alt="To Decode" className="max-w-full max-h-[400px] object-contain p-2 opacity-80" />
            )}

            {/* Decode Success State */}
            {mode === 'decode' && extractedText && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full flex flex-col p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Unlock size={18} className="text-cyan-400" />
                  <div className="text-sm font-bold text-cyan-400">Extracted Payload</div>
                </div>
                <div className="flex-1 bg-black/60 border border-cyan-500/30 rounded-xl p-4 font-mono text-sm text-green-400 whitespace-pre-wrap overflow-y-auto shadow-[inset_0_0_20px_rgba(6,182,212,0.1)]">
                  {extractedText}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
      
      {/* Theory Banner */}
      <div className="glass-card p-5 border-l-4 border-l-purple-500">
        <h4 className="text-sm font-bold text-white mb-2">How LSB Steganography Works</h4>
        <p className="text-xs text-gray-400 leading-relaxed font-mono">
          Every pixel in an image is made of Red, Green, and Blue values (0-255). In binary, 255 is <span className="text-pink-400">11111111</span>.
          By changing the <span className="text-cyan-400 font-bold">Least Significant Bit</span> (the last 1), we change the color from 255 to 254. 
          The human eye cannot detect this 1/255th color shift. We stream your secret text into binary and overwrite these last bits across the image pixels.
        </p>
      </div>

    </div>
  );
};

export default SteganographyModule;
