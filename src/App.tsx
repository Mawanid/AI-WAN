import { GoogleGenAI } from '@google/genai';
import clsx from 'clsx';
import { Bot, Send, Trash2, User } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Types
type Role = 'user' | 'model';
interface Message {
  id: string;
  role: Role;
  text: string;
  isStreaming?: boolean;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      text: 'SISTEM DIINISIALISASI. Menunggu input untuk tugas kognitif...',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom limit
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Adjust textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userId = Date.now().toString();
    const modelId = (Date.now() + 1).toString();

    // Add user message
    const newMessages: Message[] = [
      ...messages,
      { id: userId, role: 'user', text: userText },
    ];
    setMessages(newMessages);

    // Add empty model message for streaming
    setMessages((prev) => [
      ...prev,
      { id: modelId, role: 'model', text: '', isStreaming: true },
    ]);

    setIsLoading(true);

    try {
      // Build contents array for API
      const contents = newMessages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      const stream = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: contents,
        config: {
          systemInstruction: 'Anda adalah Neural Core v4.0. Selalu gunakan Bahasa Indonesia dalam setiap respons dengan gaya bahasa lugas dan sedikit bernuansa sci-fi terminal.',
        }
      });

      let fullText = '';
      for await (const chunk of stream) {
        if (chunk.text) {
          fullText += chunk.text;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === modelId ? { ...msg, text: fullText } : msg
            )
          );
        }
      }

      // Finalize message
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === modelId ? { ...msg, isStreaming: false } : msg
        )
      );
    } catch (error: any) {
      console.error('Error generating response:', error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === modelId
            ? { ...msg, text: `[CRITICAL ERROR] ${error.message}`, isStreaming: false }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'init',
        role: 'model',
        text: 'MEMORI DIBERSIHKAN. Sistem siap untuk instruksi baru.',
      },
    ]);
  };

  return (
    <div className="flex h-screen w-full flex-col bg-[#0B0C0E] text-[#E0E0E0] font-sans overflow-hidden">
      {/* Header */}
      <header className="h-16 border-b border-[#2A2D35] flex items-center px-6 justify-between bg-[#0F1115] shrink-0">
        <div className="flex items-center gap-8">
          <div className="flex flex-col">
            <h1 className="text-[10px] uppercase tracking-[0.2em] text-[#6B7280] font-bold">NEURAL_CORE_V4.0</h1>
            <div className="mt-0.5 text-[10px] font-mono text-[#F59E0B] font-bold">STATUS: ONLINE</div>
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="text-[9px] uppercase tracking-widest text-[#6B7280]">Intelligence Index</span>
             <span className="text-sm font-mono font-bold text-[#6366F1]">0.982 <span className="text-[10px] opacity-50">SOTA</span></span>
          </div>
          <div className="hidden sm:flex flex-col">
             <span className="text-[9px] uppercase tracking-widest text-[#6B7280]">Inference Engine</span>
             <span className="text-sm font-mono font-bold text-[#10B981]">GEMINI_3.1 <span className="text-[10px] opacity-50">PRO</span></span>
          </div>
        </div>
        <button
          onClick={clearChat}
          className="px-4 py-1.5 border border-[#4B5563] text-[10px] font-bold uppercase tracking-tighter hover:bg-[#1A1C21] transition"
          title="Hapus Konteks"
        >
          Bersihkan Memori
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        
        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#0B0C0E]">
          <div className="mx-auto flex max-w-4xl flex-col gap-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={clsx(
                  'flex gap-4 p-4 border',
                  msg.role === 'user' 
                    ? 'border-[#2A2D35] bg-[#14161A] ml-8' 
                    : 'border-[#2A2D35] bg-[#0F1115] border-l-2 border-l-[#F59E0B] mr-8'
                )}
              >
                {/* Meta Panel */}
                <div className="w-16 shrink-0 flex flex-col gap-1 border-r border-[#2A2D35] pr-3">
                   <div className={clsx(
                     "text-[10px] font-mono font-bold",
                     msg.role === 'user' ? "text-[#10B981]" : "text-[#F59E0B]"
                   )}>
                     {msg.role === 'user' ? 'USR_IN' : 'SYS_OUT'}
                   </div>
                   <div className="text-[9px] text-[#4B5563] font-mono">
                     {new Date(parseInt(msg.id) || Date.now()).toISOString().substring(11, 19)}
                   </div>
                   {msg.role === 'model' && (
                     <div className="mt-auto text-[9px] uppercase tracking-widest text-[#6366F1]">
                       AUTO
                     </div>
                   )}
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <div className="prose prose-invert prose-sm max-w-none 
                    prose-p:leading-relaxed prose-p:text-[#E0E0E0] prose-p:text-[13px] 
                    prose-pre:bg-black prose-pre:border prose-pre:border-[#2A2D35] prose-pre:rounded-none
                    prose-code:text-[#F59E0B] prose-code:font-mono prose-code:text-[11px]
                    prose-headings:text-[#E0E0E0] prose-headings:font-serif prose-headings:italic prose-h3:text-sm
                    prose-a:text-[#6366F1] prose-strong:text-white"
                  >
                    <Markdown>{msg.text}</Markdown>
                  </div>
                  {msg.isStreaming && (
                    <div className="mt-3 flex items-center gap-1 font-mono text-[10px] text-[#F59E0B]">
                      <span className="animate-pulse">_ MEMBUAT_TOKEN...</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Right Sidebar: Metrics (Hidden on Mobile) */}
        <aside className="hidden lg:flex w-64 border-l border-[#2A2D35] flex-col overflow-y-auto bg-[#14161A] shrink-0">
           <div className="p-4 flex flex-col gap-6">
              <div>
                <h2 className="text-[11px] italic font-serif text-[#9CA3AF] mb-4">Hyperparameters</h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span>Temperature</span>
                      <span className="text-[#F59E0B]">0.7</span>
                    </div>
                    <div className="h-1 bg-[#1F2937] w-full"><div className="h-full bg-[#F59E0B] w-[70%]" /></div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span>Top-P Sampling</span>
                      <span className="text-[#F59E0B]">0.9</span>
                    </div>
                    <div className="h-1 bg-[#1F2937] w-full"><div className="h-full bg-[#F59E0B] w-[90%]" /></div>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-[#2A2D35]">
                 <h2 className="text-[11px] italic font-serif text-[#9CA3AF] mb-4">Live Monitoring</h2>
                 <div className="bg-black border border-[#2A2D35] p-3 h-48 font-mono text-[10px] leading-relaxed overflow-hidden flex flex-col justify-end">
                    <div className="text-[#6B7280]">[SYS] Model dimuat...</div>
                    <div className="text-[#6B7280]">[SYS] Konteks diinisialisasi...</div>
                    {(isLoading) && <div className="text-[#F59E0B]">[WARN] Komputasi melonjak...</div>}
                    <div className="text-[#10B981]">[OK] Menunggu prompt.</div>
                    <div className="animate-pulse text-white mt-1">_</div>
                 </div>
              </div>
           </div>
        </aside>

      </div>

      {/* Input Area */}
      <div className="shrink-0 border-t border-[#2A2D35] bg-[#14161A] p-4 sm:p-6">
        <div className="mx-auto flex max-w-4xl flex-col gap-2">
          <div className="flex justify-between px-1">
             <span className="text-[10px] font-mono text-[#6B7280] uppercase">Input_Terminal</span>
             <span className="text-[10px] font-mono text-[#4B5563]">CTRL+ENTER untuk eksekusi</span>
          </div>
          <div className="flex bg-black border border-[#2A2D35] focus-within:border-[#F59E0B] transition-colors relative">
            <div className="w-8 shrink-0 flex items-center justify-center border-r border-[#2A2D35] bg-[#1A1C21] text-[#9CA3AF] text-[10px] font-mono">
              &gt;_
            </div>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Masukkan set instruksi..."
              className="max-h-[150px] min-h-[44px] w-full resize-none bg-transparent p-3 text-[12px] font-mono text-[#10B981] placeholder-[#4B5563] focus:outline-none"
              rows={1}
              disabled={isLoading}
            />
            <div className="p-1 border-l border-[#2A2D35] bg-[#1A1C21]">
               <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="flex h-full w-12 items-center justify-center bg-[#F59E0B] text-black transition disabled:cursor-not-allowed disabled:opacity-30 hover:opacity-80"
                >
                  <Send size={14} />
                </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

