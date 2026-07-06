// components/AIChatbot.tsx
"use client";

import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, Loader2 } from 'lucide-react';

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // เพิ่ม useRef สำหรับทำ Auto-scroll
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // ประวัติการแชท
  const [messages, setMessages] = useState<{role: 'user'|'bot', text: string}[]>([
    { role: 'bot', text: 'สวัสดีครับ! ผมคือ ChemSafe AI 🤖 \nมีเหตุฉุกเฉินหรือต้องการสอบถามวิธีจัดการสารเคมี พิมพ์บอกผมได้เลยครับ!' }
  ]);

  //  ฟังก์ชันเลื่อนหน้าจอแชทลงล่างสุดอัตโนมัติ
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg })
      });
      
      // เช็กว่า API ตอบกลับมาสำเร็จหรือไม่
      if (!res.ok) throw new Error("API Connection Failed");
      
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'bot', text: data.reply }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'bot', text: 'ขออภัยครับ ระบบมีปัญหาเล็กน้อย ไม่สามารถเชื่อมต่อกับ AI ได้ในขณะนี้ 🚨' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* ปุ่มกลมๆ สำหรับเปิดแชท */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-green-600 hover:bg-green-500 text-white p-4 rounded-full shadow-lg shadow-green-900/50 transition-transform hover:scale-110 flex items-center gap-2 group"
        >
          <MessageSquare size={24} />
          <span className="absolute right-16 bg-[#111] text-sm text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            ถาม AI ผู้ช่วยฉุกเฉิน
          </span>
        </button>
      )}

      {/* หน้าต่างแชท */}
      {isOpen && (
        <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl w-[320px] sm:w-[380px] h-[500px] flex flex-col shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-10">
          
          {/* Header แชท */}
          <div className="bg-gradient-to-r from-green-950 to-[#0a0a0a] p-4 flex justify-between items-center border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="bg-green-900/50 p-2 rounded-xl border border-green-800">
                <Bot className="text-green-500" size={20} />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm">ChemSafe AI</h3>
                <p className="text-xs text-green-400 flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> Online
                </p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors bg-[#111] p-1.5 rounded-lg border border-slate-800">
              <X size={16} />
            </button>
          </div>

          {/* พื้นที่แสดงข้อความ */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-[#050505] scrollbar-thin scrollbar-thumb-slate-800 flex flex-col">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'bot' && (
                  <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center shrink-0 border border-slate-800">
                    <Bot size={16} className="text-green-500" />
                  </div>
                )}
                <div className={`p-3 text-sm whitespace-pre-line leading-relaxed ${
                  msg.role === 'user' 
                  ? 'bg-green-600 text-white rounded-2xl rounded-tr-sm max-w-[80%]' 
                  : 'bg-slate-800 text-slate-200 rounded-2xl rounded-tl-sm max-w-[85%] border border-slate-700'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {/* อนิเมชั่นตอน AI กำลังพิมพ์ */}
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center shrink-0 border border-slate-800">
                  <Bot size={16} className="text-green-500" />
                </div>
                <div className="p-3 bg-slate-800 text-slate-400 text-sm rounded-2xl rounded-tl-sm border border-slate-700 flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin text-green-500" /> <span className="animate-pulse">กำลังประมวลผล...</span>
                </div>
              </div>
            )}
            
           
            <div ref={messagesEndRef} />
          </div>

          {/* ช่องพิมพ์ข้อความ */}
          <form onSubmit={sendMessage} className="p-3 border-t border-slate-800 bg-[#0a0a0a]">
            <div className="relative">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="เช่น สารเคมีหกทำยังไง, น้ำกรดเข้าตา..."
                className="w-full bg-[#111] border border-slate-700 rounded-full py-2.5 pl-4 pr-12 text-sm text-slate-200 focus:outline-none focus:border-green-600 transition-colors placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 bg-green-600 hover:bg-green-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-full transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
          
        </div>
      )}
    </div>
  );
}