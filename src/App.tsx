/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { 
  CreditCard, 
  Search, 
  Info, 
  ArrowRight, 
  CheckCircle2, 
  Copy, 
  ExternalLink,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [pixKey] = useState('434.654.508-41');
  const [amount] = useState('0.10');
  const [searchQuery, setSearchQuery] = useState('Index:of');
  const [searchResult, setSearchResult] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [copied, setCopied] = useState(false);
  const [groundingUrls, setGroundingUrls] = useState<{ uri: string; title: string }[]>([]);

  // Simple PIX Static Payload Generator (Simplified for demo)
  // In a real app, use a proper library like 'pix-payload-generator'
  const generatePixPayload = () => {
    // This is a simplified static payload for demonstration
    // Real PIX payloads follow the EMV QRCPS standard
    return `00020126330014BR.GOV.BCB.PIX0114${pixKey.replace(/\D/g, '')}5204000053039865404${amount}5802BR5913PIX PORTAL6008BRASILIA62070503***6304`;
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchResult(null);
    setGroundingUrls([]);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: searchQuery,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      setSearchResult(response.text || "No information found.");
      
      // Extract grounding URLs
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        const urls = chunks
          .filter(chunk => chunk.web)
          .map(chunk => ({
            uri: chunk.web?.uri || '',
            title: chunk.web?.title || 'Source'
          }));
        setGroundingUrls(urls);
      }
    } catch (error) {
      console.error("Search error:", error);
      setSearchResult("An error occurred while searching for information.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
      <header className="bg-white border-b border-black/5 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white">
              <Zap size={18} fill="currentColor" />
            </div>
            <span className="font-semibold tracking-tight text-lg">PIX Portal</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-black/60">
            <a href="#payment" className="hover:text-black transition-colors">Payment</a>
            <a href="#search" className="hover:text-black transition-colors">Information</a>
            <a href="#security" className="hover:text-black transition-colors">Security</a>
          </nav>
          <button className="bg-black text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-black/80 transition-all active:scale-95">
            Connect Wallet
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 space-y-12">
        {/* Hero Section / Payment */}
        <section id="payment" className="grid md:grid-cols-2 gap-8 items-start">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-700 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck size={14} />
              Secure Transaction
            </div>
            <h1 className="text-5xl font-light tracking-tight leading-[1.1]">
              Send <span className="font-semibold text-emerald-600">R$ {amount}</span> instantly via PIX.
            </h1>
            <p className="text-black/60 text-lg leading-relaxed max-w-md">
              Support our project or test your connection by sending a micro-payment to the registered PIX key below.
            </p>
            
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold text-black/40">PIX Key (CPF)</label>
                <div className="flex items-center justify-between bg-[#f9f9f9] p-4 rounded-2xl border border-black/5 group">
                  <span className="font-mono text-lg tracking-tighter">{pixKey}</span>
                  <button 
                    onClick={handleCopyKey}
                    className="p-2 hover:bg-white rounded-xl transition-all active:scale-90 text-black/40 hover:text-emerald-600"
                  >
                    {copied ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Copy size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setShowQR(!showQR)}
                  className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-semibold text-lg hover:bg-emerald-600 transition-all active:scale-[0.98] shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
                >
                  <CreditCard size={20} />
                  {showQR ? 'Hide QR Code' : 'Pay R$ 0,10 Now'}
                </button>
                <p className="text-center text-[11px] text-black/40 font-medium">
                  Transactions are processed by the Central Bank of Brazil.
                </p>
              </div>

              {showQR && (
                <div className="pt-6 border-t border-black/5 flex flex-col items-center gap-6 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="p-4 bg-white border border-black/5 rounded-3xl shadow-inner">
                    <QRCodeSVG value={generatePixPayload()} size={200} level="H" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="font-semibold">Scan to Pay</p>
                    <p className="text-xs text-black/40">Open your bank app and scan the code</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="hidden md:block relative">
            <div className="absolute inset-0 bg-emerald-500/5 blur-3xl rounded-full" />
            <div className="relative bg-white rounded-[40px] p-2 shadow-2xl border border-black/5 overflow-hidden">
              <img 
                src="https://picsum.photos/seed/banking/800/1000" 
                alt="Modern Banking" 
                className="rounded-[32px] w-full h-[600px] object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-8 left-8 right-8 bg-white/80 backdrop-blur-xl p-6 rounded-3xl border border-white/20 shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white">
                    <Zap size={24} fill="currentColor" />
                  </div>
                  <div>
                    <p className="font-bold text-lg">Instant Delivery</p>
                    <p className="text-sm text-black/60">Funds arrive in seconds, 24/7.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Search Section */}
        <section id="search" className="space-y-8 pt-12 border-t border-black/5">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight mb-4">Search Information</h2>
            <p className="text-black/60">
              Use our AI-powered search to find information about PIX, financial security, or any other topic.
            </p>
          </div>

          <form onSubmit={handleSearch} className="relative max-w-3xl">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for information (e.g., Index:of)..."
              className="w-full bg-white border border-black/10 rounded-2xl px-6 py-5 pl-14 text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-sm"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-black/30" size={24} />
            <button 
              type="submit"
              disabled={isSearching}
              className="absolute right-3 top-1/2 -translate-y-1/2 bg-black text-white px-6 py-2.5 rounded-xl font-medium hover:bg-black/80 transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isSearching ? 'Searching...' : 'Search'}
              {!isSearching && <ArrowRight size={18} />}
            </button>
          </form>

          {searchResult && (
            <div className="bg-white rounded-3xl p-8 border border-black/5 shadow-sm space-y-6 animate-in fade-in duration-700">
              <div className="flex items-center gap-2 text-emerald-600 font-semibold text-sm uppercase tracking-wider">
                <Info size={16} />
                Search Results
              </div>
              <div className="prose prose-emerald max-w-none prose-p:text-black/70 prose-headings:text-black prose-strong:text-black">
                <ReactMarkdown>{searchResult}</ReactMarkdown>
              </div>
              
              {groundingUrls.length > 0 && (
                <div className="pt-6 border-t border-black/5 space-y-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-black/40">Sources</p>
                  <div className="flex flex-wrap gap-3">
                    {groundingUrls.map((url, i) => (
                      <a 
                        key={i} 
                        href={url.uri} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-[#f9f9f9] border border-black/5 px-4 py-2 rounded-xl text-sm font-medium hover:bg-black hover:text-white transition-all group"
                      >
                        {url.title}
                        <ExternalLink size={14} className="opacity-40 group-hover:opacity-100" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Security Info */}
        <section id="security" className="grid md:grid-cols-3 gap-6 pt-12 border-t border-black/5">
          <div className="bg-white p-8 rounded-3xl border border-black/5 space-y-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
              <ShieldCheck size={24} />
            </div>
            <h3 className="font-bold text-xl">End-to-End Encryption</h3>
            <p className="text-sm text-black/60 leading-relaxed">
              Your transaction data is encrypted using industry-standard protocols, ensuring your privacy and security.
            </p>
          </div>
          <div className="bg-white p-8 rounded-3xl border border-black/5 space-y-4">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
              <CreditCard size={24} />
            </div>
            <h3 className="font-bold text-xl">Central Bank Regulated</h3>
            <p className="text-sm text-black/60 leading-relaxed">
              PIX is a payment system created and regulated by the Central Bank of Brazil, offering maximum reliability.
            </p>
          </div>
          <div className="bg-white p-8 rounded-3xl border border-black/5 space-y-4">
            <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center">
              <Zap size={24} />
            </div>
            <h3 className="font-bold text-xl">Real-Time Verification</h3>
            <p className="text-sm text-black/60 leading-relaxed">
              Every transaction is verified in real-time, preventing fraud and ensuring funds reach the correct destination.
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-black/5 text-center space-y-4">
        <p className="text-sm text-black/40 font-medium">© 2026 PIX Payment Portal. All rights reserved.</p>
        <div className="flex justify-center gap-6 text-xs text-black/40 font-bold uppercase tracking-widest">
          <a href="#" className="hover:text-black transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-black transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-black transition-colors">Contact Us</a>
        </div>
      </footer>
    </div>
  );
}
