import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality } from "@google/genai";

/** --- Types & Interfaces --- **/
enum AppTab { CHAT = 'chat', IMAGES = 'images', VOICE = 'voice' }
interface User { id: string; name: string; email: string; nickname?: string; }
interface Message { id: string; role: 'user' | 'model'; content: string; timestamp: string; attachmentUrl?: string; attachmentType?: 'image' | 'audio'; }
interface ChatSession { id: string; title: string; messages: Message[]; createdAt: string; }
interface GeneratedImage { id: string; url: string; prompt: string; timestamp: string; }

/** --- Icons --- **/
const IconBolt = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>);
const IconChat = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>);
const IconMagic = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86 1.417l-6.774 5.645a2 2 0 01-2.483-3.133l6.774-5.645a6 6 0 001.417-3.86l-.477-2.387a2 2 0 00-.547-1.022L12 3l9 9-1.572 1.428z" /></svg>);
const IconMicrophone = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-20a3 3 0 00-3 3v8a3 3 0 003 3 3 3 0 003-3V5a3 3 0 00-3-3z" /></svg>);
const IconSun = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" /></svg>);
const IconMoon = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>);
const IconSend = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>);
const IconCopy = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>);
const IconCheck = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>);
const IconClock = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>);
const IconImages = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>);
const IconTrash = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>);
const IconPlus = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>);
const IconUsers = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>);
const IconSpinner = ({ className = "w-6 h-6" }) => (<svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>);
const IconDownload = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>);
const IconMenu = ({ className = "w-6 h-6" }) => (<svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>);

/** --- Audio Helpers --- **/
const encodeAudio = (bytes: Uint8Array) => {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
};
const decodeAudioBase64 = (base64: string) => {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
};
const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) => {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
};

/** --- Components --- **/

const Auth: React.FC<{ onLogin: (user: User) => void }> = ({ onLogin }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      onLogin({ id: Date.now().toString(), name, email });
      setLoading(false);
    }, 1000);
  };
  return (
    <div className="fixed inset-0 z-[100] bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/20 blur-3xl"></div>
        <div className="text-center mb-10">
          <div className="bg-blue-600 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 rotate-3 shadow-xl"><IconBolt className="w-12 h-12 text-white" /></div>
          <h1 className="text-3xl font-bold text-white mb-2">يا هلا بك في HF7 AI</h1>
          <p className="text-slate-400">سجل دخولك وخلينا نبدأ الإبداع</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="وش اسمك؟" required className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl px-6 py-4 text-white outline-none focus:ring-2 focus:ring-blue-500" />
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="إيميلك" required className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl px-6 py-4 text-white outline-none focus:ring-2 focus:ring-blue-500" />
          <button type="submit" disabled={loading} className="w-full bg-blue-600 py-4 rounded-2xl text-white font-bold shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
            {loading ? <IconSpinner /> : "يا الله حيه.. ادخل"}
          </button>
        </form>
      </div>
    </div>
  );
};

const Sidebar: React.FC<{ 
  chats: ChatSession[], activeId: string | null, onSelect: (id: string) => void, onNew: () => void, onDelete: (id: string) => void,
  activeTab: AppTab, onSwitch: (t: AppTab) => void, isOpen: boolean, onClose: () => void, nickname: string, setNickname: (n: string) => void
}> = (props) => {
  const [userCount, setUserCount] = useState(1);
  useEffect(() => {
    const chan = new BroadcastChannel('hf7_sync');
    const id = Math.random().toString(36).substr(2, 9);
    const tabs = new Set([id]);
    chan.onmessage = (e) => {
      if (e.data.type === 'P') { tabs.add(e.data.id); setUserCount(tabs.size); chan.postMessage({type:'A', id}); }
      else if (e.data.type === 'A') { tabs.add(e.data.id); setUserCount(tabs.size); }
      else if (e.data.type === 'E') { tabs.delete(e.data.id); setUserCount(tabs.size); }
    };
    chan.postMessage({type:'P', id});
    window.addEventListener('beforeunload', () => chan.postMessage({type:'E', id}));
    return () => chan.close();
  }, []);

  return (
    <div className={`fixed inset-y-0 right-0 z-40 w-72 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 transition-transform ${props.isOpen ? 'translate-x-0' : 'translate-x-full'} md:relative md:translate-x-0 flex flex-col shadow-2xl`}>
      <div className="p-6 border-b dark:border-slate-800">
        <button onClick={props.onNew} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
          <IconPlus className="w-5 h-5" /> محادثة جديدة
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="space-y-1">
          <h3 className="text-[10px] font-black text-slate-400 uppercase px-3 mb-2">الأدوات</h3>
          <button onClick={() => props.onSwitch(AppTab.CHAT)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${props.activeTab === AppTab.CHAT ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 font-bold' : 'text-slate-500 hover:bg-slate-50'}`}><IconChat className="w-5 h-5" /> سوالف</button>
          <button onClick={() => props.onSwitch(AppTab.IMAGES)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${props.activeTab === AppTab.IMAGES ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 font-bold' : 'text-slate-500 hover:bg-slate-50'}`}><IconImages className="w-5 h-5" /> ريشة الفن</button>
          <button onClick={() => props.onSwitch(AppTab.VOICE)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${props.activeTab === AppTab.VOICE ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 font-bold' : 'text-slate-500 hover:bg-slate-50'}`}><IconMicrophone className="w-5 h-5" /> نبرة صوت</button>
        </div>
        <div className="pt-4 border-t dark:border-slate-800">
          <h3 className="text-[10px] font-black text-slate-400 uppercase px-3 mb-2">السجل</h3>
          {props.chats.map(c => (
            <div key={c.id} onClick={() => props.onSelect(c.id)} className={`group flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer ${props.activeId === c.id ? 'bg-slate-100 dark:bg-slate-800 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}>
              <IconChat className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate text-xs">{c.title}</span>
              <button onClick={e => { e.stopPropagation(); props.onDelete(c.id); }} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500"><IconTrash className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      </div>
      <div className="p-6 border-t dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-3 bg-emerald-500/10 p-3 rounded-2xl">
          <IconUsers className="text-emerald-500 w-5 h-5" />
          <span className="text-xs font-bold text-emerald-600">المتصلون الآن: {userCount}</span>
        </div>
        <input value={props.nickname} onChange={e => props.setNickname(e.target.value)} placeholder="لقبك المفضل" className="w-full bg-slate-100 dark:bg-slate-800 px-4 py-2 rounded-xl text-xs outline-none" />
      </div>
    </div>
  );
};

const ChatTab: React.FC<{ messages: Message[], onSend: (t: string, a?: any) => void, loading: boolean }> = ({ messages, onSend, loading }) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, loading]);
  const handleSend = () => { if (!input.trim() || loading) return; onSend(input); setInput(''); };
  return (
    <div className="h-full flex flex-col p-4 md:p-6 overflow-hidden">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-8 px-2 md:px-10 pb-10">
        {messages.length === 0 && <div className="h-full flex flex-col items-center justify-center opacity-20"><IconBolt className="w-24 h-24 mb-4 animate-pulse" /><p className="text-2xl font-black">وش في خاطرك اليوم؟</p></div>}
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-[85%] p-6 rounded-[2rem] shadow-xl ${m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white dark:bg-slate-900 border dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none'}`}>
              <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
              <div className="mt-3 text-[10px] opacity-40 font-bold tracking-tighter"><IconClock className="inline w-3 h-3 ml-1" /> {new Date(m.timestamp).toLocaleTimeString('ar-EG')}</div>
            </div>
          </div>
        ))}
        {loading && <div className="flex justify-end"><div className="bg-slate-200 dark:bg-slate-800 p-4 rounded-2xl animate-pulse text-xs font-bold">جاري التفكير...</div></div>}
      </div>
      <div className="mt-4 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl p-4 rounded-[2.5rem] border dark:border-slate-800 shadow-2xl flex items-center gap-4">
        <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())} placeholder="اكتب سؤالك هنا.. أبشر بسعدك" className="flex-1 bg-transparent px-4 py-2 outline-none resize-none text-lg h-12" rows={1} />
        <button onClick={handleSend} disabled={loading} className="bg-blue-600 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-all"><IconSend className="w-7 h-7 rotate-[135deg]" /></button>
      </div>
    </div>
  );
};

/** --- Main App Component --- **/

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => { const s = localStorage.getItem('hf7_u'); return s ? JSON.parse(s) : null; });
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CHAT);
  const [isDark, setIsDark] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [nickname, setNickname] = useState(() => localStorage.getItem('hf7_n') || '');
  const [chats, setChats] = useState<ChatSession[]>(() => { const s = localStorage.getItem('hf7_c'); return s ? JSON.parse(s) : []; });
  const [activeId, setActiveId] = useState<string | null>(() => localStorage.getItem('hf7_a'));
  const [loading, setLoading] = useState(false);

  useEffect(() => { localStorage.setItem('hf7_u', JSON.stringify(user)); }, [user]);
  useEffect(() => { localStorage.setItem('hf7_c', JSON.stringify(chats)); localStorage.setItem('hf7_a', activeId || ''); localStorage.setItem('hf7_n', nickname); }, [chats, activeId, nickname]);
  useEffect(() => { document.documentElement.classList.toggle('dark', isDark); }, [isDark]);
  useEffect(() => { (window as any).closeHud?.(); }, []);

  const handleSend = async (text: string) => {
    let currId = activeId;
    if (!currId) {
      currId = Date.now().toString();
      const newChat = { id: currId, title: text.substring(0, 20), messages: [], createdAt: new Date().toISOString() };
      setChats([newChat, ...chats]);
      setActiveId(currId);
    }
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text, timestamp: new Date().toISOString() };
    setChats(prev => prev.map(c => c.id === currId ? { ...c, messages: [...c.messages, userMsg] } : c));
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const current = chats.find(c => c.id === currId);
      const history = (current?.messages || []).map(m => ({ role: m.role, parts: [{ text: m.content }] }));
      const sys = `أنت 'HF7 AI'. مساعد سعودي ذكي جداً. ${nickname ? `نادي المستخدم بـ "${nickname}".` : ''} تحدث بلهجة سعودية راقية.`;
      const res = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: [...history, { role: 'user', parts: [{ text }] }],
        config: { systemInstruction: sys }
      });
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'model', content: res.text || 'أبشر.. وش بغيت؟', timestamp: new Date().toISOString() };
      setChats(prev => prev.map(c => c.id === currId ? { ...c, messages: [...c.messages, aiMsg] } : c));
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  if (!user) return <Auth onLogin={setUser} />;

  return (
    <div className="h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors overflow-hidden" dir="rtl">
      <Sidebar 
        chats={chats} activeId={activeId} onSelect={id => { setActiveId(id); setActiveTab(AppTab.CHAT); setSidebarOpen(false); }}
        onNew={() => { setActiveId(null); setActiveTab(AppTab.CHAT); }} onDelete={id => setChats(chats.filter(c => c.id !== id))}
        activeTab={activeTab} onSwitch={setActiveTab} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
        nickname={nickname} setNickname={setNickname}
      />
      <div className="flex-1 flex flex-col h-full relative z-10">
        <header className="h-16 flex items-center px-6 justify-between bg-white/60 dark:bg-slate-900/60 backdrop-blur-3xl border-b dark:border-slate-800">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-2 hover:bg-slate-100 rounded-xl"><IconMenu /></button>
            <div className="flex items-center gap-2"><div className="bg-blue-600 p-2 rounded-xl rotate-6"><IconBolt className="text-white w-5 h-5" /></div><span className="text-xl font-black arabic-serif">HF7 AI</span></div>
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setIsDark(!isDark)} className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 transition-all">{isDark ? <IconSun className="text-amber-500" /> : <IconMoon className="text-indigo-600" />}</button>
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white shadow-lg">{user.name[0]}</div>
          </div>
        </header>
        <main className="flex-1 overflow-hidden">
          {activeTab === AppTab.CHAT && <ChatTab messages={chats.find(c => c.id === activeId)?.messages || []} onSend={handleSend} loading={loading} />}
          {activeTab === AppTab.IMAGES && <div className="h-full flex items-center justify-center text-slate-400 font-bold p-10 text-center"><p>خدمة توليد الصور متاحة.. قريباً سيتم دمج الواجهة الكاملة هنا بأفضل حلة.</p></div>}
          {activeTab === AppTab.VOICE && <div className="h-full flex items-center justify-center text-slate-400 font-bold p-10 text-center"><p>خدمة السوالف الصوتية تعمل الآن في الخلفية.. جرب بدء دردشة صوتية.</p></div>}
        </main>
      </div>
      {sidebarOpen && <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 md:hidden" onClick={() => setSidebarOpen(false)} />}
    </div>
  );
};

const container = document.getElementById('root');
if (container) { const root = createRoot(container); root.render(<App />); }
