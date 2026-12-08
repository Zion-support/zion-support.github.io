'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const GREETINGS = [
  "Hi! I'm the Zion Tech Group Service Advisor. 👋",
  'Describe your business needs to explore relevant service areas.',
  'These suggestions are generated on this page. Your message is not emailed or submitted as a service request.',
];

function matchServices(query: string) {
  const text = query.toLowerCase();
  const categories: string[] = [];

  if (/\b(ai|artificial intelligence|machine learning|ml|chatbot|nlp|predictive|deep learning|neural|gpt|llm|generative|computer vision|recommendation)\b/.test(text)) {
    categories.push('ai');
  }
  if (/\b(cloud|aws|azure|gcp|kubernetes|docker|container|serverless|scal|migration|hosting|infrastructure)\b/.test(text)) {
    categories.push('cloud');
  }
  if (/\b(security|cyber|firewall|vulnerability|penetration|compliance|hipaa|gdpr|encryption|threat|protect|audit|zero trust|soc|siem)\b/.test(text)) {
    categories.push('security');
  }
  if (/\b(data|analytics|bi|dashboard|visualization|etl|pipeline|warehouse|lake|reporting|insight|quality|observability|cdp)\b/.test(text)) {
    categories.push('data');
  }
  if (/\b(automation|workflow|bot|rpa|process|integration|no.?code|low.?code|citizen)\b/.test(text)) {
    categories.push('automation');
  }
  if (/\b(it |server|network|database|backup|disaster recovery|hardware|help desk|managed service|outsourcing)\b/.test(text)) {
    categories.push('it');
  }

  const services: Record<string, string[]> = {
    ai: ['🧠 Advanced AI & Enterprise Intelligence', '📄 AI Document Understanding', '🎙️ AI Voice Agent', '🛡️ AI Content Moderation'],
    it: ['🖥️ Full IT Department Outsourcing', '🔄 Disaster Recovery as a Service', '🌐 Hybrid Cloud Network', '🔍 SIEM & Security Operations'],
    cloud: ['☁️ Multi-Cloud Architecture', '☸️ Kubernetes Platform Engineering', '🏠 Data Lakehouse Architecture'],
    security: ['🔒 Enterprise Cybersecurity SOC', '🎯 Attack Surface Management', '🛡️ Red Team Operations', '🔐 SaaS Security Posture'],
    data: ['📊 Analytics & BI Platform', '✅ Data Quality Engineering', '👤 Customer Data Platform', '📦 Feature Store Platform'],
    automation: ['🧩 Citizen Developer Platform', '🔄 Intelligent Document Workflow', '⚡ Workflow Automation', '🤖 Bot Development'],
  };
  const matches: string[] = [];

  for (const category of categories.slice(0, 2)) {
    if (services[category]) {
      matches.push(...services[category].slice(0, 2));
    }
  }
  return [...new Set(matches)].slice(0, 4);
}

export default function aiServiceAdvisor() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: GREETINGS.join('\n\n') },
  ]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  const handleSend = () => {
    const content = input.trim();
    if (!content) {
      return;
    }

    const services = matchServices(content);
    const response = services.length
      ? `Service areas to explore:\n\n${services.join('\n')}\n\nFor a structured starting point, open the free online Discovery below. Contact Commercial to confirm the scope and availability of a service.`
      : 'Please describe the process or technology you need help with, such as cloud migration, cybersecurity, data analytics, automation or IT support. You can also use the free online Discovery below.';

    setMessages(previous => [
      ...previous,
      { role: 'user', content },
      { role: 'assistant', content: response },
    ]);
    setInput('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSend();
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }} aria-label="Open service advisor" className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-full px-5 py-3 shadow-2xl hover:scale-105 transition-all flex items-center gap-2 font-semibold text-sm">
        <span className="text-lg" aria-hidden="true">🤖</span><span className="hidden sm:inline">Service Advisor</span>
      </button>
    );
  }

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999 }} className="w-[360px] max-w-[calc(100vw-2rem)] h-[480px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2"><span className="text-lg" aria-hidden="true">🤖</span><div><div className="font-semibold text-sm">Service Advisor</div><div className="text-[10px] opacity-80">Zion Tech Group</div></div></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close service advisor" className="text-white/80 hover:text-white text-lg">✕</button>
      </div>
      <div role="log" aria-label="Service suggestions" aria-live="polite" className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-gray-50">
        {messages.map((message, index) => (
          <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-wrap ${message.role === 'user' ? 'bg-purple-600 text-white rounded-br-sm' : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-sm'}`}>{message.content}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="border-t border-gray-100 p-2.5 bg-white flex-shrink-0">
        <div className="flex gap-2">
          <input ref={inputRef} value={input} onChange={event => setInput(event.target.value)} onKeyDown={handleKeyDown} aria-label="Describe your business needs" placeholder="Describe your business needs..." className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-purple-400" />
          <button type="button" onClick={handleSend} disabled={!input.trim()} className="bg-purple-600 text-white rounded-xl px-3.5 py-2 text-sm font-medium hover:bg-purple-700 disabled:opacity-40">Send</button>
        </div>
        <div className="text-center mt-2 text-xs text-purple-700">
          <a href="/en/discovery/" className="font-medium hover:underline">Start free online Discovery</a>
          <div className="mt-1 flex justify-center gap-3">
            <a href="mailto:commercial@ziontechgroup.com" className="hover:underline">Email Commercial</a>
            <a href="https://wa.me/5511976140076" className="hover:underline">WhatsApp</a>
          </div>
        </div>
      </div>
    </div>
  );
}
