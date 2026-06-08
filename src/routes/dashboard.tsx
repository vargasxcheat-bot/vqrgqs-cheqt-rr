import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Paperclip, Mic, ArrowUp, Code2, Binary, BookOpenCheck, Sparkles, KeyRound, 
  MessageSquare, ArrowLeft, GraduationCap, Clock, Zap, CreditCard, X, Square, 
  CheckCircle2, Smartphone, BarChart3, PlayCircle, Loader2, Tv, ChevronRight,
  Moon, Sun, Github, Instagram, Settings, Trash2
} from "lucide-react";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { chatCompletion, getApiKey, setApiKey, type ChatMessage } from "@/lib/openrouter";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

const quickActions = [
  {
    icon: Code2,
    title: "Expliquer un algorithme",
    desc: "Décortiquer un algorithme étape par étape avec exemples C#, C++ ou Python.",
    prompt: "Explique-moi l'algorithme d'un tri rapide (quicksort) avec une implémentation commentée en C#.",
  },
  {
    icon: Binary,
    title: "Réviser un concept",
    desc: "Fondamentaux POO, structures de données, complexité, conception logicielle.",
    prompt: "Réalise une fiche de révision sur la programmation orientée objet en Python.",
  },
  {
    icon: BookOpenCheck,
    title: "Préparer un examen",
    desc: "Plan de révision personnalisé aligné sur le programme officiel OFPPT.",
    prompt: "Propose un plan de révision de 7 jours pour l'examen de fin de module du curriculum OFPPT.",
  },
];

interface ChatSession {
  id: string;
  title: string;
  date: string;
  messages: ChatMessage[];
}

function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  
  // --- PERSISTENCE STATE INITIALIZATION ---
  const [allChats, setAllChats] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem('ofppt_chats');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  
  const [currentChatId, setCurrentChatId] = useState<string | null>(() => {
    return localStorage.getItem('ofppt_current_chat_id') || null;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const currentId = localStorage.getItem('ofppt_current_chat_id');
    if (!currentId) return [];
    try {
      const saved = localStorage.getItem('ofppt_chats');
      if (saved) {
        const chats: ChatSession[] = JSON.parse(saved);
        const active = chats.find(c => c.id === currentId);
        return active ? active.messages : [];
      }
    } catch {}
    return [];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showKeyPrompt, setShowKeyPrompt] = useState(false);
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('ofppt_theme');
    return saved ? saved === 'dark' : true;
  });
  
  // Payment States
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'none' | 'ads' | 'orange' | 'visa'>('none');
  const [orangeCode, setOrangeCode] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [adCountdown, setAdCountdown] = useState(15);
  
  // Token Tracking
  const [totalTokensUsed, setTotalTokensUsed] = useState(0);
  
  // Input States
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const [currentView, setCurrentView] = useState<'chat' | 'history_page'>('chat');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- EFFECTS FOR PERSISTENCE & THEME ---
  useEffect(() => {
    const u = getCurrentUser();
    if (!u) { navigate({ to: "/login" }); return; }
    setUser(u);
    if (!getApiKey()) setShowKeyPrompt(true);
  }, [navigate]);

  useEffect(() => {
    localStorage.setItem('ofppt_theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('ofppt_chats', JSON.stringify(allChats));
    localStorage.setItem('ofppt_current_chat_id', currentChatId || '');
  }, [allChats, currentChatId]);

  useEffect(() => {
    if (currentView === 'chat') {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading, currentView]);

  // --- HELPERS ---
  const estimateTokens = (text: string): number => {
    if (!text) return 0;
    return Math.ceil(text.length / 4);
  };

  const getCardType = (number: string) => {
    const re = {
      visa: /^4/,
      mastercard: /^5[1-5]/,
      amex: /^3[47]/,
      discover: /^6(?:011|5)/,
    };
    if (re.visa.test(number)) return 'visa';
    if (re.mastercard.test(number)) return 'mastercard';
    if (re.amex.test(number)) return 'amex';
    if (re.discover.test(number)) return 'discover';
    return 'unknown';
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) return parts.join(' ');
    return value;
  };

  // --- HANDLERS ---
  const handleWatchAds = () => {
    setIsProcessingPayment(true);
    setAdCountdown(15);
    const interval = setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsProcessingPayment(false);
          setPaymentSuccess(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleVisaPayment = async () => {
    setIsProcessingPayment(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      setPaymentSuccess(true);
    } catch (err) {
      setError("Erreur lors du traitement du paiement Visa.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleOrangePayment = async () => {
    if (orangeCode.trim().length < 14) {
      alert("Veuillez entrer un code de recharge Orange valide.");
      return;
    }
    setIsProcessingPayment(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      setPaymentSuccess(true);
    } catch (err) {
      setError("Code de recharge invalide.");
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
      };
      
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      setError("Impossible d'accéder au microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setAttachedFile({ name: file.name, content: content });
    };
    reader.readAsText(file);
  };

  const deleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newChats = allChats.filter(c => c.id !== id);
    setAllChats(newChats);
    if (currentChatId === id) {
      setMessages([]);
      setCurrentChatId(null);
    }
  };

  const send = async (text: string) => {
    let finalPrompt = text.trim();
    if (attachedFile) finalPrompt += `\n\n[Fichier attaché: ${attachedFile.name}]\nContenu du fichier:\n\`\`\`\n${attachedFile.content}\n\`\`\``;
    if (audioBlob) finalPrompt += `\n\n[Note: Message envoyé par note vocale audio]`;

    if (!finalPrompt && !audioBlob && !attachedFile) return;
    if (loading) return;
    if (!getApiKey()) { setShowKeyPrompt(true); return; }
    
    setError(null);
    let uiContent = text.trim();
    if (attachedFile) uiContent += ` 📁 (${attachedFile.name})`;
    if (audioBlob) uiContent += ` 🎙️ (Note Vocale)`;

    const newUserMessage: ChatMessage = { role: "user" as const, content: uiContent };
    const nextMessages = [...messages, newUserMessage];
    setMessages(nextMessages);
    setInput("");
    
    setTotalTokensUsed(prev => prev + estimateTokens(finalPrompt));
    setAttachedFile(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setLoading(true);

    let activeId = currentChatId;
    if (!activeId) {
      activeId = Date.now().toString();
      setCurrentChatId(activeId);
      const newSession: ChatSession = {
        id: activeId,
        title: uiContent.length > 28 ? uiContent.slice(0, 25) + "..." : uiContent,
        date: new Date().toLocaleDateString('fr-FR'),
        messages: nextMessages
      };
      setAllChats(prev => [newSession, ...prev]);
    } else {
      setAllChats(prev => prev.map(c => c.id === activeId ? { ...c, messages: nextMessages } : c));
    }

    try {
      const apiMessages: ChatMessage[] = [
        ...messages.map(m => ({ role: m.role as "user" | "assistant" | "system", content: m.content })),
        { role: "user" as const, content: finalPrompt }
      ];
      const reply = await chatCompletion(apiMessages);
      setTotalTokensUsed(prev => prev + estimateTokens(reply));

      const finalMessages: ChatMessage[] = [...nextMessages, { role: "assistant" as const, content: reply }];
      setMessages(finalMessages);
      setAllChats(prev => prev.map(c => c.id === activeId ? { ...c, messages: finalMessages } : c));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setCurrentChatId(null);
    setError(null);
    setCurrentView('chat');
  };

  const saveKey = () => {
    if (apiKeyInput.trim().length < 10) return;
    setApiKey(apiKeyInput);
    setApiKeyInput("");
    setShowKeyPrompt(false);
  };

  if (!user) return null;
  const empty = messages.length === 0;

  return (
    <div className={`flex min-h-screen transition-colors duration-500 ease-in-out font-sans ${isDarkMode ? 'bg-[#020617] text-slate-200' : 'bg-gray-50 text-slate-900'}`}>
      
      {/* SIDEBAR CONTAINER */}
      <aside className={`w-72 flex flex-col justify-between border-r transition-all duration-300 ${isDarkMode ? 'bg-[#0f172a]/80 border-white/5 backdrop-blur-xl' : 'bg-white border-gray-200'}`}>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-10">
            <div className="h-10 w-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <div className="text-[15px] font-bold tracking-tight leading-none">OFPPT AI</div>
              <div className="text-[10px] font-medium text-muted-foreground mt-1 tracking-wider uppercase opacity-70">Espace Pédagogique</div>
            </div>
          </div>

          <button 
            onClick={() => { setPaymentSuccess(false); setPaymentMethod('none'); setShowUpgradePrompt(true); }}
            className="w-full mb-8 group relative overflow-hidden flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white rounded-xl px-4 py-3 text-[13px] font-bold shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
          >
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12" />
            <Zap className="h-4 w-4 fill-white" />
            Upgrade to Premium
          </button>

          <div className="space-y-1.5">
            <button 
              onClick={() => setCurrentView('chat')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-medium transition-all duration-200 ${currentView === 'chat' ? 'bg-primary/10 text-primary border border-primary/10 shadow-sm' : 'text-muted-foreground hover:bg-surface hover:text-foreground'}`}
            >
              <Sparkles className="h-4 w-4" />
              Assistant IA
            </button>

            <button 
              onClick={() => setCurrentView('history_page')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[13.5px] font-medium transition-all duration-200 ${currentView === 'history_page' ? 'bg-primary/10 text-primary border border-primary/10 shadow-sm' : 'text-muted-foreground hover:bg-surface hover:text-foreground'}`}
            >
              <Clock className="h-4 w-4" />
              Historique
              {allChats.length > 0 && (
                <span className="ml-auto bg-primary/20 text-primary font-bold text-[10px] px-2 py-0.5 rounded-full">{allChats.length}</span>
              )}
            </button>
          </div>
          
          <div className={`mt-8 p-4 rounded-2xl border transition-colors duration-300 ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-gray-100 border-gray-200'}`}>
            <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground mb-2">
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
              <span>Consommation API</span>
            </div>
            <div className="text-[16px] font-mono font-bold text-foreground">{totalTokensUsed.toLocaleString()} <span className="text-[10px] text-muted-foreground font-sans opacity-60">tokens</span></div>
          </div>
        </div>

        {/* FOOTER WITH SOCIALS & THEME TOGGLE */}
        <div className={`p-5 border-t transition-colors duration-300 ${isDarkMode ? 'border-white/5 bg-black/20' : 'border-gray-200 bg-gray-50'}`}>
          <div className="flex items-center justify-between mb-4">
             <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold grid place-items-center">
                  {user.name.slice(0,2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-foreground truncate">{user.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">Étudiant OFPPT</div>
                </div>
              </div>
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`p-2 rounded-lg transition-all duration-300 ${isDarkMode ? 'bg-white/10 text-yellow-400 hover:bg-white/20' : 'bg-gray-200 text-slate-600 hover:bg-gray-300'}`}
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
          </div>
          
          <div className="flex items-center justify-center gap-4 pt-2 border-t border-dashed border-border/50">
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground transition-colors p-1.5 hover:bg-white/5 rounded-md">
              <Github className="h-4 w-4" />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-pink-500 transition-colors p-1.5 hover:bg-white/5 rounded-md">
              <Instagram className="h-4 w-4" />
            </a>
            <a href="#" className="text-muted-foreground hover:text-blue-500 transition-colors p-1.5 hover:bg-white/5 rounded-md">
              <Settings className="h-4 w-4" />
            </a>
          </div>
        </div>
      </aside>

      {/* CORE FRAME CONTENT */}
      <main className="flex min-h-screen flex-1 overflow-hidden relative">
        {currentView === 'chat' && (
          <div className="flex flex-1 flex-col animate-in fade-in duration-200">
            <header className={`flex h-16 items-center justify-between border-b px-6 backdrop-blur-md sticky top-0 z-10 transition-colors duration-300 ${isDarkMode ? 'bg-[#020617]/80 border-white/5' : 'bg-white/80 border-gray-200'}`}>
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <span>Espace de travail</span>
                <span className="text-border">/</span>
                <span className="font-medium text-foreground">Assistant IA</span>
              </div>
              <div className="flex items-center gap-4">
                <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-mono transition-colors ${isDarkMode ? 'bg-white/5 text-slate-400' : 'bg-gray-100 text-slate-500'}`}>
                  <span>Session: {estimateTokens(messages.map(m => m.content).join(" "))} tkn</span>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowKeyPrompt(true)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-medium transition-all shadow-sm ${isDarkMode ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10' : 'border-gray-200 bg-white text-slate-600 hover:bg-gray-50'}`}>
                    <KeyRound className="h-3.5 w-3.5" />
                    Clé API
                  </button>
                  <button onClick={startNewChat} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-[12px] font-semibold text-primary transition hover:bg-primary/20 active:scale-95 shadow-sm">
                    <MessageSquare className="h-3.5 w-3.5" />
                    New Chat
                  </button>
                </div>
              </div>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto scroll-smooth">
              <div className="mx-auto w-full max-w-3xl px-6 py-12">
                {empty ? (
                  <div className="pt-10 text-center animate-in fade-in duration-200">
                    <div className={`mx-auto mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm transition-colors ${isDarkMode ? 'bg-white/5 border-white/10 text-primary' : 'bg-white border-gray-200 text-primary'}`}>
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <h1 className="text-[36px] font-bold tracking-tight text-foreground">
                      Bonjour, <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-cyan-400">{user.name}</span>.
                    </h1>
                    <p className="mx-auto mt-3 max-w-sm text-[15px] text-muted-foreground">Posez vos questions ou uploadez des fichiers de code.</p>
                  </div>
                ) : (
                  <div className="space-y-8 pt-2">
                    {messages.map((m, i) => (
                      <MessageBubble key={i} message={m} userName={user.name} estimateTokens={estimateTokens} isDarkMode={isDarkMode} />
                    ))}
                    {loading && <Skeleton isDarkMode={isDarkMode} />}
                    {error && <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}
                  </div>
                )}
              </div>
            </div>

            {/* Input Workspace Footer */}
            <div className={`border-t px-6 py-6 transition-colors duration-300 ${isDarkMode ? 'bg-[#020617] border-white/5' : 'bg-white border-gray-200'}`}>
              <div className="mx-auto w-full max-w-3xl">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".txt,.cs,.cpp,.py,.js,.ts,.html,.css,.json" />
                
                {(attachedFile || audioUrl) && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {attachedFile && (
                      <div className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs shadow-sm transition-colors ${isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-gray-50 border-gray-200 text-slate-700'}`}>
                        <span className="truncate max-w-45 font-medium">📁 {attachedFile.name}</span>
                        <button onClick={() => setAttachedFile(null)} className="text-muted-foreground hover:text-red-500"><X className="h-3 w-3" /></button>
                      </div>
                    )}
                    {audioUrl && (
                      <div className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs shadow-sm transition-colors ${isDarkMode ? 'bg-white/5 border-white/10 text-slate-200' : 'bg-gray-50 border-gray-200 text-slate-700'}`}>
                        <span>🎙️ Note vocale</span>
                        <audio src={audioUrl} controls className="h-5 max-w-30" />
                        <button onClick={() => { setAudioBlob(null); setAudioUrl(null); }} className="text-muted-foreground hover:text-red-500"><X className="h-3 w-3" /></button>
                      </div>
                    )}
                  </div>
                )}

                <Composer value={input} onChange={setInput} onSend={() => send(input)} disabled={loading} isRecording={isRecording} onRecordToggle={isRecording ? stopRecording : startRecording} onAttachClick={() => fileInputRef.current?.click()} isDarkMode={isDarkMode} />

                {empty && (
                  <div className="mt-8 grid gap-4 sm:grid-cols-3">
                    {quickActions.map((a) => (
                      <button
                        key={a.title}
                        onClick={() => send(a.prompt)}
                        className={`group relative overflow-hidden rounded-xl border p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md cursor-pointer ${isDarkMode ? 'bg-white/5 border-white/5 hover:border-primary/30' : 'bg-white border-gray-200 hover:border-primary/30'}`}
                      >
                        <span className={`absolute inset-y-3 left-0 w-0.5 rounded-r transition-all duration-300 group-hover:bg-primary ${isDarkMode ? 'bg-white/10' : 'bg-gray-200'}`} />
                        <a.icon className="h-5 w-5 text-muted-foreground transition group-hover:text-primary mb-3" />
                        <div className="text-[14px] font-semibold tracking-tight text-foreground">{a.title}</div>
                        <div className="mt-1.5 line-clamp-2 text-[12.5px] text-muted-foreground leading-relaxed">{a.desc}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* HISTORIQUE BLOCK */}
        {currentView === 'history_page' && (
          <div className={`flex flex-1 flex-col animate-in fade-in duration-200 transition-colors ${isDarkMode ? 'bg-[#020617]' : 'bg-gray-50'}`}>
            <header className={`flex h-16 items-center gap-4 border-b px-6 transition-colors ${isDarkMode ? 'bg-[#0f172a] border-white/5' : 'bg-white border-gray-200'}`}>
              <button onClick={() => setCurrentView('chat')} className={`grid h-9 w-9 place-items-center rounded-lg border shadow-sm cursor-pointer transition-colors ${isDarkMode ? 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10' : 'border-gray-200 bg-white text-slate-600 hover:bg-gray-50'}`}><ArrowLeft className="h-4 w-4" /></button>
              <div className="text-[15px] font-semibold text-foreground">Archive Historique</div>
            </header>
            <div className="flex-1 overflow-y-auto px-8 py-10">
              <div className="mx-auto w-full max-w-4xl">
                <div className="grid gap-4 md:grid-cols-2 mt-6">
                  {allChats.map((item) => (
                    <div key={item.id} onClick={() => { setMessages(item.messages); setCurrentChatId(item.id); setCurrentView('chat'); }} className={`group relative cursor-pointer rounded-xl border p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 ${isDarkMode ? 'bg-[#0f172a] border-white/5 hover:border-primary/30' : 'bg-white border-gray-200 hover:border-primary/30'}`}>
                      <div className="flex justify-between items-start">
                        <div className="text-[14px] font-semibold text-foreground truncate pr-4">{item.title}</div>
                        <button 
                          onClick={(e) => deleteChat(item.id, e)}
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-red-500 transition-opacity p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        {item.date}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ULTRA HIGH DESIGN MODERN PAYMENT MODAL */}
      {showUpgradePrompt && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-4 backdrop-blur-sm transition-all duration-300">
          <div className={`w-full max-w-lg rounded-3xl border p-8 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-white/10' : 'bg-white border-gray-200'}`}>
            
            <div className="absolute -top-24 -left-24 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-amber-500/10 rounded-full blur-[80px] pointer-events-none" />

            <button 
              onClick={() => { if (!isProcessingPayment) setShowUpgradePrompt(false); }} 
              className={`absolute right-5 top-5 h-8 w-8 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-30 cursor-pointer ${isDarkMode ? 'bg-white/5 text-slate-400 hover:bg-white/10' : 'bg-gray-100 text-slate-500 hover:bg-gray-200'}`}
              disabled={isProcessingPayment}
            >
              <X className="h-4 w-4" />
            </button>

            {!paymentSuccess ? (
              <>
                <div className="text-center mb-8 relative z-10">
                  <div className="mx-auto inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full text-xs font-semibold text-amber-600 mb-4 animate-pulse">
                    <Zap className="h-3 w-3 fill-amber-500" /> Premium Account
                  </div>
                  <h3 className="text-2xl font-black text-foreground tracking-tight">
                    Débloquez la Puissance Maximale
                  </h3>
                  <p className="text-sm text-muted-foreground mt-2 max-w-xs mx-auto">Choisissez votre méthode d'accès préférée.</p>
                </div>

                {paymentMethod === 'none' && (
                  <div className="space-y-3 animate-in fade-in duration-200 relative z-10">
                    <div 
                      onClick={() => setPaymentMethod('ads')}
                      className={`group relative border p-4 rounded-2xl transition-all duration-300 flex items-center justify-between cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-0.5 ${isDarkMode ? 'bg-white/5 border-white/5 hover:border-emerald-500/30' : 'bg-gray-50 border-gray-200 hover:border-emerald-500/30'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                          <Tv className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-[14px] font-bold text-foreground flex items-center gap-2">
                            Watch Ads 
                            <span className="text-[10px] font-extrabold tracking-wide uppercase bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded-md">Free</span>
                          </div>
                          <div className="text-[12px] text-muted-foreground mt-0.5">Regardez un clip de 15 secondes.</div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                    </div>

                    <div 
                      onClick={() => setPaymentMethod('orange')}
                      className={`group relative border p-4 rounded-2xl transition-all duration-300 flex items-center justify-between cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-0.5 ${isDarkMode ? 'bg-white/5 border-white/5 hover:border-orange-500/30' : 'bg-gray-50 border-gray-200 hover:border-orange-500/30'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                          <Smartphone className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-[14px] font-bold text-foreground">Recharge Orange (*6)</div>
                          <div className="text-[12px] text-muted-foreground mt-0.5">Recharge classique Maroc Telecom / Orange.</div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
                    </div>

                    <div 
                      onClick={() => setPaymentMethod('visa')}
                      className={`group relative border p-4 rounded-2xl transition-all duration-300 flex items-center justify-between cursor-pointer shadow-sm hover:shadow-lg hover:-translate-y-0.5 ${isDarkMode ? 'bg-white/5 border-white/5 hover:border-indigo-500/30' : 'bg-gray-50 border-gray-200 hover:border-indigo-500/30'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                          <CreditCard className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-[14px] font-bold text-foreground flex items-center gap-1.5">
                            Carte Bancaire
                          </div>
                          <div className="text-[12px] text-muted-foreground mt-0.5">Visa, Mastercard, Amex.</div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                )}

                {paymentMethod === 'ads' && (
                  <div className="space-y-5 animate-in fade-in duration-150 text-center relative z-10">
                    {!isProcessingPayment ? (
                      <>
                        <div className="text-left">
                          <button onClick={() => setPaymentMethod('none')} className="text-xs text-primary font-semibold flex items-center gap-1 mb-2 cursor-pointer hover:underline"><ArrowLeft className="h-3 w-3" /> Retour</button>
                        </div>
                        <div className={`h-40 w-full rounded-2xl border flex flex-col items-center justify-center p-5 relative overflow-hidden group transition-colors ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-200'}`}>
                          <PlayCircle className="h-12 w-12 text-emerald-500 mb-3 transition-transform duration-300 group-hover:scale-110" />
                          <p className="text-[14px] font-bold text-foreground">Prêt pour la vidéo sponsorisée</p>
                          <p className="text-xs text-muted-foreground mt-1 max-w-xs">15 secondes pour recharger vos crédits.</p>
                        </div>
                        <button 
                          onClick={handleWatchAds}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-4 rounded-xl shadow-lg shadow-emerald-600/20 transition-all duration-200 cursor-pointer hover:brightness-110"
                        >
                          Lancer la vidéo publicitaire
                        </button>
                      </>
                    ) : (
                      <div className="py-8 flex flex-col items-center justify-center">
                        <Loader2 className="h-12 w-12 text-emerald-500 animate-spin mb-6" />
                        <div className="text-lg font-black text-foreground tracking-tight">Publicité en cours... {adCountdown}s</div>
                        <div className={`w-full h-2 rounded-full mt-6 max-w-xs overflow-hidden border p-[2px] ${isDarkMode ? 'bg-white/10 border-white/5' : 'bg-gray-200 border-gray-300'}`}>
                          <div 
                            className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-linear shadow-[0_0_12px_rgba(16,185,129,0.5)]" 
                            style={{ width: `${((15 - adCountdown) / 15) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === 'orange' && (
                  <div className="space-y-4 animate-in fade-in duration-150 relative z-10">
                    <button onClick={() => setPaymentMethod('none')} className="text-xs text-primary font-semibold flex items-center gap-1 cursor-pointer hover:underline"><ArrowLeft className="h-3 w-3" /> Retour</button>
                    <div className="text-xs font-bold uppercase text-orange-500 tracking-wider">Code de Recharge Maroc</div>
                    
                    <div className={`rounded-2xl p-4 text-[13px] leading-relaxed border ${isDarkMode ? 'bg-orange-500/5 border-orange-500/10 text-slate-300' : 'bg-orange-50 border-orange-100 text-slate-600'}`}>
                      Veuillez saisir le code secret à <span className="font-bold text-orange-600">14 ou 16 chiffres</span>.
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Code secret de la carte</label>
                      <input 
                        type="text" 
                        maxLength={16}
                        placeholder="•••• •••• •••• ••••" 
                        value={orangeCode}
                        onChange={(e) => setOrangeCode(e.target.value.replace(/\D/g, ''))}
                        className={`w-full text-lg font-mono tracking-[0.25em] text-center rounded-xl border px-4 py-4 focus:outline-none focus:ring-4 transition-all ${isDarkMode ? 'bg-white/5 border-white/10 focus:border-orange-500/60 focus:bg-white/10 focus:ring-orange-500/10' : 'bg-gray-50 border-gray-200 focus:border-orange-500 focus:bg-white focus:ring-orange-500/10'}`} 
                      />
                    </div>

                    <button 
                      onClick={handleOrangePayment}
                      disabled={isProcessingPayment || orangeCode.length < 14}
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold py-4 rounded-xl mt-3 flex justify-center items-center shadow-lg shadow-orange-500/20 disabled:opacity-40 transition-all duration-200 cursor-pointer hover:brightness-110"
                    >
                      {isProcessingPayment ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Envoyer le Code"}
                    </button>
                  </div>
                )}

                {paymentMethod === 'visa' && (
                  <div className="space-y-4 animate-in fade-in duration-150 relative z-10">
                    <button onClick={() => setPaymentMethod('none')} className="text-xs text-primary font-semibold flex items-center gap-1 cursor-pointer hover:underline"><ArrowLeft className="h-3 w-3" /> Retour</button>
                    <div className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Paiement Sécurisé</div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Numéro de Carte</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          placeholder="0000 0000 0000 0000" 
                          value={apiKeyInput} 
                          onChange={(e) => setApiKeyInput(formatCardNumber(e.target.value))}
                          className={`w-full text-sm rounded-xl border px-4 py-3.5 pr-12 focus:outline-none focus:ring-4 transition-all ${isDarkMode ? 'bg-white/5 border-white/10 focus:border-indigo-500/60 focus:bg-white/10 focus:ring-indigo-500/10' : 'bg-gray-50 border-gray-200 focus:border-indigo-500 focus:bg-white focus:ring-indigo-500/10'}`} 
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          {getCardType(apiKeyInput) === 'visa' && (
                            <div className="h-8 w-12 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-[10px] italic shadow-sm">VISA</div>
                          )}
                          {getCardType(apiKeyInput) === 'mastercard' && (
                            <div className="h-8 w-12 bg-red-600 rounded flex items-center justify-center text-white font-bold text-[10px] shadow-sm">MC</div>
                          )}
                          {getCardType(apiKeyInput) === 'amex' && (
                            <div className="h-8 w-12 bg-green-600 rounded flex items-center justify-center text-white font-bold text-[10px] shadow-sm">AMEX</div>
                          )}
                          {getCardType(apiKeyInput) === 'unknown' && (
                            <CreditCard className="h-5 w-5 text-muted-foreground/50" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Expiration</label>
                        <input type="text" placeholder="MM/AA" className={`w-full text-sm rounded-xl border px-4 py-3.5 focus:outline-none focus:ring-4 transition-all ${isDarkMode ? 'bg-white/5 border-white/10 focus:border-indigo-500/60 focus:bg-white/10 focus:ring-indigo-500/10' : 'bg-gray-50 border-gray-200 focus:border-indigo-500 focus:bg-white focus:ring-indigo-500/10'}`} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">CVC / CVV</label>
                        <input type="password" placeholder="•••" maxLength={3} className={`w-full text-sm rounded-xl border px-4 py-3.5 focus:outline-none focus:ring-4 transition-all ${isDarkMode ? 'bg-white/5 border-white/10 focus:border-indigo-500/60 focus:bg-white/10 focus:ring-indigo-500/10' : 'bg-gray-50 border-gray-200 focus:border-indigo-500 focus:bg-white focus:ring-indigo-500/10'}`} />
                      </div>
                    </div>

                    <button 
                      onClick={handleVisaPayment}
                      disabled={isProcessingPayment}
                      className="w-full bg-primary text-white text-sm font-bold py-4 rounded-xl mt-3 flex justify-center items-center shadow-lg shadow-primary/20 disabled:opacity-50 transition-all duration-200 cursor-pointer hover:brightness-110"
                    >
                      {isProcessingPayment ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Traitement sécurisé...
                        </>
                      ) : "Confirmer le paiement de 300 DH"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 animate-in zoom-in-95 duration-300 relative z-10">
                <div className="mx-auto h-20 w-20 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mb-6 border border-green-500/20 shadow-[0_0_30px_rgba(34,197,94,0.2)]">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h3 className="text-2xl font-black text-foreground tracking-tight">Accès Premium Activé !</h3>
                <p className="text-sm text-muted-foreground mt-3 max-w-xs mx-auto leading-relaxed">
                  Félicitations ! Vos privilèges premium sont maintenant actifs.
                </p>
                <button 
                  onClick={() => { setShowUpgradePrompt(false); setPaymentSuccess(false); setPaymentMethod('none'); }} 
                  className="mt-8 w-full bg-primary text-white py-3.5 text-sm font-bold rounded-xl shadow-lg shadow-primary/20 transition-all duration-200 hover:brightness-110 cursor-pointer"
                >
                  Ouvrir mon tableau de bord
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLÉ API MODAL */}
      {showKeyPrompt && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${isDarkMode ? 'bg-[#0f172a] border-white/10' : 'bg-white border-gray-200'}`}>
            <h3 className="text-[16px] font-semibold text-foreground">Configurer la clé OpenRouter</h3>
            <input type="password" placeholder="sk-or-v1-…" value={apiKeyInput} onChange={(e) => setApiKeyInput(e.target.value)} className={`w-full rounded-xl border px-4 py-3 text-[13px] mt-4 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-gray-50 border-gray-200 text-slate-900'}`} />
            <button onClick={saveKey} className="w-full bg-primary text-white text-sm py-3 rounded-xl mt-4 cursor-pointer font-semibold hover:brightness-110 transition-all">Enregistrer</button>
          </div>
        </div>
      )}

    </div>
  );
}

function Composer({ value, onChange, onSend, disabled, isRecording, onRecordToggle, onAttachClick, isDarkMode }: 
  { value: string; onChange: (v: string) => void; onSend: () => void; disabled: boolean; isRecording: boolean; onRecordToggle: () => void; onAttachClick: () => void; isDarkMode: boolean }) {
  return (
    <div className={`rounded-2xl border p-2 shadow-sm transition-all duration-300 focus-within:ring-2 focus-within:ring-primary/20 ${isDarkMode ? 'bg-white/5 border-white/10 focus-within:border-primary/30' : 'bg-white border-gray-200 focus-within:border-primary/30'}`}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
        rows={1}
        className={`block max-h-48 min-h-10 w-full resize-none bg-transparent px-3 py-3 text-[14px] placeholder:text-muted-foreground/60 focus:outline-none ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}
        placeholder={isRecording ? "Enregistrement audio en cours..." : "Posez une question..."}
        disabled={isRecording}
      />
      <div className="flex items-center justify-between px-2 pb-1">
        <div className="flex items-center gap-1">
          <button onClick={onAttachClick} type="button" className={`grid h-9 w-9 place-items-center rounded-lg transition cursor-pointer ${isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-slate-200' : 'text-slate-500 hover:bg-gray-100 hover:text-slate-700'}`}>
            <Paperclip className="h-4 w-4" />
          </button>
          <button onClick={onRecordToggle} type="button" className={`grid h-9 w-9 place-items-center rounded-lg transition cursor-pointer ${isRecording ? 'bg-red-500/20 text-red-500 animate-pulse' : isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-slate-200' : 'text-slate-500 hover:bg-gray-100 hover:text-slate-700'}`}>
            {isRecording ? <Square className="h-4 w-4 fill-red-500" /> : <Mic className="h-4 w-4" />}
          </button>
        </div>
        <button onClick={onSend} disabled={disabled || isRecording || !value.trim()} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-md shadow-primary/20 disabled:opacity-50 disabled:shadow-none cursor-pointer hover:brightness-110 transition-all">
          Envoyer
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ message, userName, estimateTokens, isDarkMode }: { message: ChatMessage; userName: string; estimateTokens: (t: string) => number; isDarkMode: boolean }) {
  const isUser = message.role === "user";
  return (
    <div className="flex gap-4 animate-in fade-in duration-200">
      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold shadow-sm ${isUser ? (isDarkMode ? 'bg-white/10 text-slate-200 border border-white/5' : 'bg-gray-100 text-slate-700 border border-gray-200') : "bg-primary text-primary-foreground shadow-primary/20"}`}>
        {isUser ? userName.slice(0, 2).toUpperCase() : "IA"}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between mb-1.5">
          <div className="text-[12px] font-semibold text-muted-foreground">{isUser ? userName : "Assistant"}</div>
          <div className="text-[10px] font-mono text-muted-foreground/40">{estimateTokens(message.content ?? "")} tkns</div>
        </div>
        <div className={`whitespace-pre-wrap rounded-2xl px-5 py-4 text-[14px] leading-relaxed shadow-sm border ${isDarkMode ? 'bg-white/5 border-white/5 text-slate-200' : 'bg-white border-gray-100 text-slate-800'}`}>{message.content}</div>
      </div>
    </div>
  );
}

function Skeleton({ isDarkMode }: { isDarkMode: boolean }) {
  return (
    <div className="flex gap-4">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-xs font-semibold text-white shadow-primary/20">IA</div>
      <div className={`flex-1 space-y-2 rounded-2xl border px-5 py-4 shadow-sm ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-white border-gray-100'}`}>
        <div className="h-3 w-3/4 animate-pulse rounded bg-muted/20" />
      </div>
    </div>
  );
}