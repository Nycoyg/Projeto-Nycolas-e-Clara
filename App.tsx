import { useState, useMemo, useEffect } from "react";
import {
  LayoutDashboard, Package, Bell, User, LogOut, Plus, Search, X, Menu,
  AlertTriangle, CheckCircle2, Clock, Trash2, Pencil, Eye, EyeOff,
  Leaf, TrendingDown, DollarSign, Check, Snowflake, ArrowLeft, Save,
  Sparkles, Heart, Sun, Moon, Utensils, BarChart2, ChefHat,
  Flame, Gift, ThumbsUp,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from "recharts";

// ─── Types ─────────────────────────────────────────────────────────────────────

type View = "dashboard" | "products" | "add-product" | "notifications" | "profile" | "reports" | "ai-assistant";
type Status = "ok" | "expiring" | "critical" | "expired" | "consumed" | "discarded" | "donated";
type NotifType = "warning" | "danger" | "expired" | "success";
type FilterTab = "all" | "ok" | "expiring" | "critical" | "expired" | "consumed" | "discarded" | "donated";
type DisposalType = "consumed" | "discarded" | "donated";
type ReportPeriod = "week" | "month" | "year";

interface AppUser {
  name: string;
  email: string;
  alertDays: number;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

interface Product {
  id: number;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  purchaseDate: string;
  expiryDate: string;
  value: number;
  location: string;
  notes: string;
  consumed: boolean;
  disposalType?: DisposalType;
  disposalDate?: string;
  disposalReason?: string;
}

interface Notif {
  id: number;
  message: string;
  type: NotifType;
  createdAt: string;
  read: boolean;
}

interface ReportEntry {
  id: number;
  productName: string;
  category: string;
  action: DisposalType;
  value: number;
  date: string;
  reason?: string;
}

interface Recipe {
  id: number;
  name: string;
  emoji: string;
  time: string;
  difficulty: string;
  description: string;
  keywords: string[];
  ingredients: string[];
}

// ─── Constants ──────────────────────────────────────────────────────────────────

const CATEGORIES = [
  "Laticínios","Carnes","Frutas","Verduras","Legumes",
  "Congelados","Bebidas","Doces","Temperos","Outros",
];
const UNITS     = ["kg","g","litros","ml","unidades","pacotes"];
const LOCATIONS = [
  "Prateleira Superior","Prateleira Inferior","Gaveta de Frios",
  "Gaveta de Legumes","Gaveta de Frutas","Gaveta de Carnes",
  "Porta da Geladeira","Freezer","Outro",
];

const CAT_COLORS: Record<string, string> = {
  "Laticínios":"#22C55E","Carnes":"#EF4444","Frutas":"#FACC15",
  "Verduras":"#4ADE80","Legumes":"#86EFAC","Congelados":"#60A5FA",
  "Bebidas":"#34D399","Doces":"#F97316","Temperos":"#A3E635","Outros":"#CBD5E1",
};

const STATUS_CFG: Record<Status, { label:string; cls:string; dot:string; bar:string }> = {
  ok:        { label:"Em dia",      cls:"text-emerald-700 bg-emerald-50 border-emerald-200",  dot:"bg-emerald-500", bar:"bg-emerald-400" },
  expiring:  { label:"Próximo",     cls:"text-yellow-700 bg-yellow-50 border-yellow-200",     dot:"bg-yellow-400",  bar:"bg-yellow-400"  },
  critical:  { label:"Urgente",     cls:"text-orange-700 bg-orange-50 border-orange-200",     dot:"bg-orange-500",  bar:"bg-orange-500"  },
  expired:   { label:"Vencido",     cls:"text-red-700 bg-red-50 border-red-200",              dot:"bg-red-500",     bar:"bg-red-500"     },
  consumed:  { label:"Consumido",   cls:"text-green-700 bg-green-50 border-green-200",        dot:"bg-green-500",   bar:"bg-green-400"   },
  discarded: { label:"Descartado",  cls:"text-slate-600 bg-slate-50 border-slate-200",        dot:"bg-slate-500",   bar:"bg-slate-400"   },
  donated:   { label:"Doado",       cls:"text-blue-600 bg-blue-50 border-blue-200",           dot:"bg-blue-400",    bar:"bg-blue-400"    },
};

const RECIPES: Recipe[] = [
  { id:1, name:"Omelete",              emoji:"🍳", time:"15 min", difficulty:"Fácil",  description:"Rápido, nutritivo e versátil. Adicione queijo, tomate ou qualquer vegetal disponível.",           keywords:["ovo","queijo","tomate","cebola","cenoura"],   ingredients:["Ovos","Queijo","Tomate","Cebola"] },
  { id:2, name:"Salada Fresca",        emoji:"🥗", time:"10 min", difficulty:"Fácil",  description:"Combine os vegetais disponíveis para uma salada colorida e refrescante.",                          keywords:["alface","tomate","cenoura","pepino","cebola"], ingredients:["Alface","Tomate","Cenoura","Pepino"] },
  { id:3, name:"Sanduíche Quente",     emoji:"🥪", time:"10 min", difficulty:"Fácil",  description:"Clássico irresistível. Queijo derretido, tomate fresco e um toque de manteiga.",                   keywords:["queijo","tomate","pão","manteiga","presunto"],  ingredients:["Queijo","Pão","Tomate","Manteiga"] },
  { id:4, name:"Lasanha ao Forno",     emoji:"🍝", time:"60 min", difficulty:"Médio",  description:"Prato especial que agrada toda a família. Use o que tem de carne e queijo.",                       keywords:["carne","queijo","tomate","alho","cebola"],     ingredients:["Carne moída","Queijo","Tomate","Massa"] },
  { id:5, name:"Sopa de Legumes",      emoji:"🥣", time:"30 min", difficulty:"Fácil",  description:"Quentinha e nutritiva. Perfeita para aproveitar vegetais próximos do vencimento.",               keywords:["cenoura","batata","cebola","alho","abobrinha"],ingredients:["Cenoura","Batata","Cebola","Alho"] },
  { id:6, name:"Vitamina de Frutas",   emoji:"🥤", time:"5 min",  difficulty:"Fácil",  description:"Energizante e saborosa. Ideal para o café da manhã ou lanche.",                                   keywords:["morango","banana","leite","manga","mamão"],    ingredients:["Morango","Banana","Leite","Mel"] },
  { id:7, name:"Frango com Legumes",   emoji:"🍗", time:"35 min", difficulty:"Fácil",  description:"Saudável e proteico. Grelhe o frango e sirva com os legumes salteados.",                          keywords:["frango","cenoura","alface","abobrinha"],       ingredients:["Frango","Cenoura","Alho","Azeite"] },
  { id:8, name:"Stir-fry de Legumes",  emoji:"🥘", time:"20 min", difficulty:"Fácil",  description:"Rápido e cheio de sabor. Refogue os legumes em fogo alto com azeite e alho.",                     keywords:["cenoura","tomate","cebola","pimentão","alho"], ingredients:["Cenoura","Pimentão","Cebola","Azeite"] },
  { id:9, name:"Iogurte com Frutas",   emoji:"🍓", time:"5 min",  difficulty:"Fácil",  description:"Café da manhã ou sobremesa saudável. Combine iogurte com frutas frescas.",                        keywords:["iogurte","morango","banana","mel"],            ingredients:["Iogurte","Morango","Banana","Mel"] },
  { id:10,name:"Queijo Fundido",       emoji:"🧀", time:"15 min", difficulty:"Fácil",  description:"Aperitivo rápido e delicioso com os queijos que você tem disponíveis.",                           keywords:["queijo","requeijão","manteiga","pão"],         ingredients:["Queijo","Manteiga","Pão","Ervas"] },
];

const TODAY     = new Date("2026-06-30");
const TODAY_STR = "2026-06-30";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  return Math.ceil((d.getTime() - TODAY.getTime()) / 86_400_000);
}
function fmtDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("pt-BR");
}
function fmtBRL(val: number): string {
  return val.toLocaleString("pt-BR", { style:"currency", currency:"BRL" });
}
function getStatus(p: Product): Status {
  if (p.consumed) return (p.disposalType as Status) ?? "consumed";
  const d = daysUntil(p.expiryDate);
  if (d < 0)   return "expired";
  if (d <= 2)  return "critical";
  if (d <= 7)  return "expiring";
  return "ok";
}
function isInPeriod(dateStr: string, period: ReportPeriod): boolean {
  const d   = new Date(dateStr + "T00:00:00");
  const ms  = TODAY.getTime() - d.getTime();
  const days = ms / 86_400_000;
  if (period === "week")  return days <= 7;
  if (period === "month") return days <= 30;
  return days <= 365;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────────

const INITIAL_PRODUCTS: Product[] = [
  { id:1,  name:"Leite Integral",    category:"Laticínios", quantity:2,   unit:"litros",   purchaseDate:"2026-06-25", expiryDate:"2026-07-02", value:8.90,  location:"Prateleira Superior", notes:"",             consumed:false },
  { id:2,  name:"Queijo Mussarela",  category:"Laticínios", quantity:300, unit:"g",        purchaseDate:"2026-06-27", expiryDate:"2026-07-01", value:12.50, location:"Gaveta de Frios",     notes:"",             consumed:false },
  { id:3,  name:"Iogurte Natural",   category:"Laticínios", quantity:4,   unit:"unidades", purchaseDate:"2026-06-24", expiryDate:"2026-06-30", value:16.00, location:"Prateleira Superior", notes:"Sem lactose",  consumed:false },
  { id:4,  name:"Frango Congelado",  category:"Carnes",     quantity:1,   unit:"kg",       purchaseDate:"2026-06-20", expiryDate:"2026-08-15", value:22.90, location:"Freezer",             notes:"",             consumed:false },
  { id:5,  name:"Alface Americana",  category:"Verduras",   quantity:1,   unit:"unidades", purchaseDate:"2026-06-29", expiryDate:"2026-07-03", value:3.50,  location:"Gaveta de Legumes",   notes:"",             consumed:false },
  { id:6,  name:"Tomate Cereja",     category:"Legumes",    quantity:500, unit:"g",        purchaseDate:"2026-06-28", expiryDate:"2026-07-05", value:7.90,  location:"Gaveta de Legumes",   notes:"",             consumed:false },
  { id:7,  name:"Suco de Laranja",   category:"Bebidas",    quantity:1,   unit:"litros",   purchaseDate:"2026-06-26", expiryDate:"2026-07-07", value:6.50,  location:"Porta da Geladeira",  notes:"",             consumed:false },
  { id:8,  name:"Manteiga com Sal",  category:"Laticínios", quantity:200, unit:"g",        purchaseDate:"2026-06-15", expiryDate:"2026-09-01", value:9.90,  location:"Porta da Geladeira",  notes:"",             consumed:false },
  { id:9,  name:"Cenoura",           category:"Legumes",    quantity:500, unit:"g",        purchaseDate:"2026-06-28", expiryDate:"2026-07-08", value:4.50,  location:"Gaveta de Legumes",   notes:"",             consumed:false },
  { id:10, name:"Requeijão Cremoso", category:"Laticínios", quantity:250, unit:"g",        purchaseDate:"2026-06-22", expiryDate:"2026-06-28", value:8.50,  location:"Porta da Geladeira",  notes:"",             consumed:false },
  { id:11, name:"Morango",           category:"Frutas",     quantity:400, unit:"g",        purchaseDate:"2026-06-29", expiryDate:"2026-07-04", value:11.90, location:"Gaveta de Frutas",    notes:"",             consumed:true,  disposalType:"consumed",  disposalDate:"2026-06-29" },
  { id:12, name:"Carne Moída",       category:"Carnes",     quantity:500, unit:"g",        purchaseDate:"2026-06-28", expiryDate:"2026-07-02", value:18.90, location:"Gaveta de Carnes",    notes:"Resfriado",    consumed:true,  disposalType:"consumed",  disposalDate:"2026-06-30" },
];

const INITIAL_NOTIFS: Notif[] = [
  { id:1, message:"Seu Queijo Mussarela vence amanhã! Não esqueça de consumir.",      type:"danger",  createdAt:"2026-06-30", read:false },
  { id:2, message:"O Iogurte Natural vence hoje. Verifique se ainda está bom.",       type:"danger",  createdAt:"2026-06-30", read:false },
  { id:3, message:"O Requeijão Cremoso venceu há 2 dias. Considere descartá-lo.",     type:"expired", createdAt:"2026-06-30", read:false },
  { id:4, message:"Seu Leite Integral vence em 2 dias. Planeje o consumo.",           type:"warning", createdAt:"2026-06-30", read:false },
  { id:5, message:"A Alface Americana vence em 3 dias.",                              type:"warning", createdAt:"2026-06-30", read:true  },
  { id:6, message:"Você consumiu o Morango antes de vencer. Ótimo trabalho!",         type:"success", createdAt:"2026-06-29", read:true  },
  { id:7, message:"A Carne Moída foi consumida antes do vencimento. Continue assim!", type:"success", createdAt:"2026-06-28", read:true  },
];

const INITIAL_REPORT_ENTRIES: ReportEntry[] = [
  { id:1,  productName:"Leite",          category:"Laticínios", action:"consumed",  value:8.90,  date:"2026-01-05" },
  { id:2,  productName:"Iogurte",        category:"Laticínios", action:"discarded", value:4.50,  date:"2026-01-09", reason:"Venceu" },
  { id:3,  productName:"Alface",         category:"Verduras",   action:"discarded", value:3.20,  date:"2026-01-12", reason:"Estragou" },
  { id:4,  productName:"Frango",         category:"Carnes",     action:"consumed",  value:24.00, date:"2026-01-18" },
  { id:5,  productName:"Tomate",         category:"Legumes",    action:"consumed",  value:5.50,  date:"2026-01-22" },
  { id:6,  productName:"Manteiga",       category:"Laticínios", action:"consumed",  value:9.00,  date:"2026-02-04" },
  { id:7,  productName:"Suco",           category:"Bebidas",    action:"discarded", value:7.00,  date:"2026-02-09", reason:"Venceu" },
  { id:8,  productName:"Cenoura",        category:"Legumes",    action:"donated",   value:3.80,  date:"2026-02-14", reason:"Excesso" },
  { id:9,  productName:"Queijo",         category:"Laticínios", action:"consumed",  value:12.50, date:"2026-02-20" },
  { id:10, productName:"Banana",         category:"Frutas",     action:"consumed",  value:6.00,  date:"2026-02-25" },
  { id:11, productName:"Carne Bovina",   category:"Carnes",     action:"discarded", value:19.90, date:"2026-03-03", reason:"Freezer estragou" },
  { id:12, productName:"Leite",          category:"Laticínios", action:"consumed",  value:8.90,  date:"2026-03-08" },
  { id:13, productName:"Morango",        category:"Frutas",     action:"consumed",  value:11.50, date:"2026-03-14" },
  { id:14, productName:"Iogurte",        category:"Laticínios", action:"discarded", value:5.50,  date:"2026-03-20", reason:"Venceu" },
  { id:15, productName:"Maçã",           category:"Frutas",     action:"donated",   value:8.00,  date:"2026-03-25", reason:"Excesso" },
  { id:16, productName:"Requeijão",      category:"Laticínios", action:"consumed",  value:8.50,  date:"2026-04-02" },
  { id:17, productName:"Abobrinha",      category:"Legumes",    action:"discarded", value:4.20,  date:"2026-04-07", reason:"Mofou" },
  { id:18, productName:"Frango",         category:"Carnes",     action:"consumed",  value:22.00, date:"2026-04-12" },
  { id:19, productName:"Alface",         category:"Verduras",   action:"consumed",  value:3.50,  date:"2026-04-18" },
  { id:20, productName:"Leite",          category:"Laticínios", action:"consumed",  value:8.90,  date:"2026-04-24" },
  { id:21, productName:"Tomate",         category:"Legumes",    action:"discarded", value:6.80,  date:"2026-05-02", reason:"Venceu" },
  { id:22, productName:"Queijo",         category:"Laticínios", action:"consumed",  value:13.00, date:"2026-05-08" },
  { id:23, productName:"Manga",          category:"Frutas",     action:"consumed",  value:9.50,  date:"2026-05-14" },
  { id:24, productName:"Carne Moída",    category:"Carnes",     action:"consumed",  value:18.90, date:"2026-05-20" },
  { id:25, productName:"Cenoura",        category:"Legumes",    action:"donated",   value:4.50,  date:"2026-05-26", reason:"Excesso" },
  { id:26, productName:"Leite",          category:"Laticínios", action:"consumed",  value:8.90,  date:"2026-06-03" },
  { id:27, productName:"Iogurte",        category:"Laticínios", action:"discarded", value:6.00,  date:"2026-06-09", reason:"Venceu" },
  { id:28, productName:"Alface",         category:"Verduras",   action:"consumed",  value:3.50,  date:"2026-06-15" },
  { id:29, productName:"Morango",        category:"Frutas",     action:"consumed",  value:11.90, date:"2026-06-29" },
  { id:30, productName:"Carne Moída",    category:"Carnes",     action:"consumed",  value:18.90, date:"2026-06-30" },
];

const WASTE_MONTHLY = [
  { mes:"Jan", desperdicado:45.5,  economizado:97.4  },
  { mes:"Fev", desperdicado:25.3,  economizado:127.3 },
  { mes:"Mar", desperdicado:47.9,  economizado:109.8 },
  { mes:"Abr", desperdicado:10.4,  economizado:143.8 },
  { mes:"Mai", desperdicado:18.5,  economizado:175.7 },
  { mes:"Jun", desperdicado:22.5,  economizado:213.1 },
];

// ─── Micro Components ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_CFG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${s.dot}`} />
      {s.label}
    </span>
  );
}

function ExpiryLabel({ expiryDate, consumed }: { expiryDate: string; consumed: boolean }) {
  if (consumed) return <span className="text-xs text-muted-foreground font-mono-data">—</span>;
  const d = daysUntil(expiryDate);
  if (d < 0)   return <span className="text-xs font-semibold text-red-600 font-mono-data">Venceu há {Math.abs(d)}d</span>;
  if (d === 0) return <span className="text-xs font-semibold text-red-600">Vence hoje!</span>;
  if (d === 1) return <span className="text-xs font-semibold text-orange-600">Vence amanhã</span>;
  if (d <= 7)  return <span className="text-xs text-yellow-600 font-mono-data">Em {d} dias</span>;
  return <span className="text-xs text-muted-foreground font-mono-data">Em {d} dias</span>;
}

const inputCls  = "w-full px-3.5 py-2.5 rounded-xl border border-border bg-white dark:bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all text-sm";
const selectCls = "w-full px-3.5 py-2.5 rounded-xl border border-border bg-white dark:bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all text-sm";

// ─── Disposal Modal ────────────────────────────────────────────────────────────

function DisposalModal({ product, onConfirm, onClose }: {
  product: Product;
  onConfirm: (type: DisposalType, date: string, reason: string) => void;
  onClose: () => void;
}) {
  const [dtype,  setDtype]  = useState<DisposalType>("consumed");
  const [date,   setDate]   = useState(TODAY_STR);
  const [reason, setReason] = useState("");

  const options: { id: DisposalType; label: string; icon: typeof CheckCircle2; color: string; active: string }[] = [
    { id:"consumed",  label:"Consumido",  icon:CheckCircle2, color:"text-emerald-600", active:"bg-emerald-50 border-emerald-400 dark:bg-emerald-950/40" },
    { id:"discarded", label:"Descartado", icon:Trash2,       color:"text-red-600",     active:"bg-red-50 border-red-400 dark:bg-red-950/40"             },
    { id:"donated",   label:"Doado",      icon:Heart,        color:"text-blue-600",    active:"bg-blue-50 border-blue-400 dark:bg-blue-950/40"           },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-foreground font-display text-lg">Registrar Ação</h3>
            <p className="text-muted-foreground text-sm mt-0.5">{product.name} · {product.category}</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted/50 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {options.map(({ id, label, icon: Icon, color, active }) => (
            <button key={id} onClick={() => setDtype(id)}
              className={`flex flex-col items-center gap-2 p-3.5 rounded-xl border-2 transition-all text-xs font-semibold
                ${dtype === id ? `${active} ${color}` : "border-border bg-muted/30 text-muted-foreground hover:border-border/60"}`}>
              <Icon size={20} className={dtype === id ? color : "text-muted-foreground"} />
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">Data</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
        </div>

        {dtype !== "consumed" && (
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Motivo {dtype === "discarded" ? "do descarte" : "da doação"}
            </label>
            <textarea value={reason} onChange={e => setReason(e.target.value)}
              placeholder={dtype === "discarded" ? "Ex: produto vencido, estragou..." : "Ex: excesso, doação para vizinhos..."}
              rows={2} className={inputCls + " resize-none"} />
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground text-sm font-semibold hover:bg-muted/50 transition-colors">
            Cancelar
          </button>
          <button onClick={() => onConfirm(dtype, date, reason)}
            className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Auth ──────────────────────────────────────────────────────────────────────

function AuthPanel() {
  return (
    <div className="hidden lg:flex w-[45%] bg-[#14231A] flex-col justify-between p-14 relative overflow-hidden flex-shrink-0">
      <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/[0.04]" />
      <div className="absolute top-1/3 -left-8 w-40 h-40 rounded-full bg-[#22C55E]/15" />
      <div className="absolute -bottom-20 right-8 w-56 h-56 rounded-full bg-white/[0.03]" />
      <div className="flex items-center gap-3 relative z-10">
        <div className="w-10 h-10 rounded-xl bg-[#22C55E] flex items-center justify-center">
          <Snowflake size={20} className="text-[#14231A]" strokeWidth={2.5} />
        </div>
        <span className="text-white font-semibold text-lg tracking-tight">Geladeira Inteligente</span>
      </div>
      <div className="relative z-10 space-y-8">
        <div className="space-y-4">
          <h1 className="text-white text-[2.5rem] font-bold leading-tight font-display">
            Reduza o<br />desperdício.<br />
            <span className="text-[#22C55E]">Economize mais.</span>
          </h1>
          <p className="text-white/60 text-base leading-relaxed max-w-xs">
            Controle seus alimentos, receba alertas e deixe a IA sugerir receitas com o que você tem.
          </p>
        </div>
        <div className="space-y-3">
          {[
            { icon:Bell,     text:"Alertas automáticos de vencimento" },
            { icon:Sparkles, text:"IA sugere receitas com seus produtos" },
            { icon:Leaf,     text:"Contribua para a sustentabilidade" },
            { icon:DollarSign,text:"Economize reduzindo desperdícios" },
          ].map(({ icon:Icon, text }) => (
            <div key={text} className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                <Icon size={14} className="text-[#22C55E]" />
              </div>
              <span className="text-white/70 text-sm">{text}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-white/25 text-xs relative z-10">© 2026 Geladeira Inteligente</p>
    </div>
  );
}

function LoginScreen({ onLogin, onGoRegister }: { onLogin: (name:string, email:string)=>void; onGoRegister:()=>void }) {
  const [email,    setEmail]    = useState("maria@email.com");
  const [password, setPassword] = useState("senha12345");
  const [showPw,   setShowPw]   = useState(false);
  const [remember, setRemember] = useState(false);
  const [err,      setErr]      = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password)  { setErr("Preencha todos os campos."); return; }
    if (password.length < 8)  { setErr("A senha deve ter pelo menos 8 caracteres."); return; }
    setErr(""); onLogin("Maria Silva", email);
  };

  return (
    <div className="min-h-screen flex">
      <AuthPanel />
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Snowflake size={14} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">Geladeira Inteligente</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground font-display">Bem-vindo de volta</h2>
            <p className="text-muted-foreground text-sm mt-1">Entre na sua conta para continuar.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            {err && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-sm">{err}</div>}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">E-mail</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" className={inputCls} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Senha</label>
              <div className="relative">
                <input type={showPw?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" className={inputCls+" pr-10"} />
                <button type="button" onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <div onClick={()=>setRemember(!remember)} className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer transition-colors ${remember?"bg-primary border-primary":"border-border bg-white"}`}>
                  {remember && <Check size={10} className="text-primary-foreground" strokeWidth={3}/>}
                </div>
                <span className="text-sm text-muted-foreground">Permanecer conectado</span>
              </label>
              <button type="button" className="text-xs text-primary hover:underline">Esqueceu a senha?</button>
            </div>
            <button type="submit" className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all shadow-sm">
              Entrar
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {"Não tem uma conta? "}
            <button onClick={onGoRegister} className="text-primary font-semibold hover:underline">Criar conta</button>
          </p>
        </div>
      </div>
    </div>
  );
}

function RegisterScreen({ onRegister, onGoLogin }: { onRegister:(name:string,email:string)=>void; onGoLogin:()=>void }) {
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [err,      setErr]      = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name||!email||!password||!confirm){ setErr("Preencha todos os campos."); return; }
    if (password.length < 8)              { setErr("A senha deve ter pelo menos 8 caracteres."); return; }
    if (password !== confirm)             { setErr("As senhas não coincidem."); return; }
    setErr(""); onRegister(name, email);
  };

  return (
    <div className="min-h-screen flex">
      <AuthPanel />
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm space-y-7">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Snowflake size={14} className="text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">Geladeira Inteligente</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground font-display">Criar conta</h2>
            <p className="text-muted-foreground text-sm mt-1">Cadastre-se gratuitamente.</p>
          </div>
          <form onSubmit={submit} className="space-y-4">
            {err && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-sm">{err}</div>}
            {[
              { label:"Nome completo", type:"text",     val:name,     set:setName,     ph:"Seu nome completo"      },
              { label:"E-mail",        type:"email",    val:email,    set:setEmail,    ph:"seu@email.com"          },
            ].map(({ label, type, val, set, ph }) => (
              <div key={label} className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">{label}</label>
                <input type={type} value={val} onChange={e=>set(e.target.value)} placeholder={ph} className={inputCls} />
              </div>
            ))}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Senha</label>
              <div className="relative">
                <input type={showPw?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 8 caracteres" className={inputCls+" pr-10"} />
                <button type="button" onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Confirmar senha</label>
              <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Digite a senha novamente" className={inputCls} />
            </div>
            <button type="submit" className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-semibold text-sm hover:bg-primary/90 active:scale-[0.99] transition-all shadow-sm">
              Criar conta
            </button>
          </form>
          <p className="text-center text-sm text-muted-foreground">
            {"Já tem uma conta? "}
            <button onClick={onGoLogin} className="text-primary font-semibold hover:underline">Entrar</button>
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ───────────────────────────────────────────────────────────────────

const NAV = [
  { id:"dashboard",     label:"Dashboard",      icon:LayoutDashboard },
  { id:"products",      label:"Meus Produtos",  icon:Package          },
  { id:"reports",       label:"Relatórios",     icon:BarChart2        },
  { id:"ai-assistant",  label:"Assistente IA",  icon:Sparkles         },
  { id:"notifications", label:"Notificações",   icon:Bell             },
  { id:"profile",       label:"Perfil",         icon:User             },
] as const;

function Sidebar({ view, onNav, user, onLogout, unread, open, onClose, dark, onToggleDark }: {
  view:View; onNav:(v:View)=>void; user:AppUser; onLogout:()=>void;
  unread:number; open:boolean; onClose:()=>void; dark:boolean; onToggleDark:()=>void;
}) {
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed top-0 left-0 h-full z-50 w-60 bg-[#14231A] dark:bg-sidebar flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${open?"translate-x-0":"-translate-x-full"}`}>
        <div className="p-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#22C55E] flex items-center justify-center flex-shrink-0">
              <Snowflake size={16} className="text-[#14231A]" strokeWidth={2.5} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-semibold text-sm leading-tight">Geladeira</div>
              <div className="text-[#22C55E] text-xs">Inteligente</div>
            </div>
            <button onClick={onClose} className="lg:hidden text-white/40 hover:text-white"><X size={17}/></button>
          </div>
        </div>

        <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
          {NAV.map(({ id, label, icon:Icon }) => {
            const active = view === id;
            return (
              <button key={id} onClick={() => { onNav(id as View); onClose(); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all
                  ${active ? "bg-white/14 text-white" : "text-white/55 hover:text-white hover:bg-white/8"}`}>
                <Icon size={17} className={active ? "text-[#22C55E]" : ""} />
                <span className="flex-1 text-left">{label}</span>
                {id === "notifications" && unread > 0 && (
                  <span className="bg-[#EF4444] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
                {id === "ai-assistant" && (
                  <span className="text-[10px] bg-[#FACC15]/20 text-[#FACC15] px-1.5 py-0.5 rounded-full font-bold">IA</span>
                )}
              </button>
            );
          })}
          <div className="pt-2 mt-1 border-t border-white/10">
            <button onClick={() => { onNav("add-product" as View); onClose(); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#22C55E]/18 hover:bg-[#22C55E]/28 text-[#22C55E] transition-all text-sm font-bold">
              <Plus size={17} /><span>Adicionar Produto</span>
            </button>
          </div>
        </nav>

        <div className="p-2.5 border-t border-white/10 space-y-1">
          <button onClick={onToggleDark}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-white/50 hover:text-white hover:bg-white/8 transition-all text-sm font-semibold">
            {dark ? <Sun size={16} className="text-[#FACC15]" /> : <Moon size={16} />}
            <span>{dark ? "Modo Claro" : "Modo Escuro"}</span>
          </button>
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl">
            <div className="w-8 h-8 rounded-full bg-[#22C55E]/25 flex items-center justify-center flex-shrink-0">
              <span className="text-[#22C55E] text-sm font-bold">{user.name.charAt(0)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white text-xs font-semibold truncate">{user.name}</div>
              <div className="text-white/35 text-[11px] truncate">{user.email}</div>
            </div>
            <button onClick={onLogout} className="text-white/35 hover:text-white/80 transition-colors" title="Sair">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────

function DashboardView({ products, userName }: { products: Product[]; userName: string }) {
  const active   = products.filter(p => !p.consumed);
  const expired  = active.filter(p => getStatus(p) === "expired");
  const critical = active.filter(p => getStatus(p) === "critical");
  const expiring = active.filter(p => getStatus(p) === "expiring");
  const consumed = products.filter(p => p.consumed && p.disposalType === "consumed");
  const savings  = consumed.reduce((s,p) => s + p.value, 0);
  const urgent   = [...expired, ...critical, ...expiring].slice(0, 5);

  const catData = useMemo(() => {
    const m: Record<string,number> = {};
    active.forEach(p => { m[p.category] = (m[p.category]||0)+1; });
    return Object.entries(m).map(([name,value]) => ({ name, value }));
  }, [active]);

  const stats = [
    { label:"Total de produtos",      value:active.length,                   sub:`${consumed.length} consumidos`,     icon:Package,       color:"text-primary",        bg:"bg-primary/10"       },
    { label:"Próximos do vencimento", value:critical.length+expiring.length, sub:`${critical.length} urgentes`,       icon:Clock,         color:"text-yellow-600",     bg:"bg-yellow-50 dark:bg-yellow-900/20" },
    { label:"Produtos vencidos",      value:expired.length,                  sub:"requerem atenção",                   icon:AlertTriangle, color:"text-red-600",        bg:"bg-red-50 dark:bg-red-900/20"       },
    { label:"Economia estimada",      value:fmtBRL(savings),                 sub:"valor consumido a tempo",            icon:TrendingDown,  color:"text-emerald-600",    bg:"bg-emerald-50 dark:bg-emerald-900/20"},
  ];

  return (
    <div className="p-5 md:p-7 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-display">
          {"Olá, "}{userName.split(" ")[0]}{"! 👋"}
        </h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          {TODAY.toLocaleDateString("pt-BR", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {stats.map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-card rounded-2xl p-4 border border-border shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
              <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}>
                <Icon size={18} className={s.color} />
              </div>
              <div className={`text-2xl font-bold ${s.color} font-display`}>{s.value}</div>
              <div className="text-xs font-semibold text-foreground mt-0.5 leading-tight">{s.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
          <h3 className="font-semibold text-foreground text-sm mb-4">Produtos por Categoria</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={catData} cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3} dataKey="value">
                {catData.map(e => <Cell key={e.name} fill={CAT_COLORS[e.name]||"#CBD5E1"} />)}
              </Pie>
              <Tooltip formatter={(v:number) => [`${v} itens`]} contentStyle={{ fontSize:12, borderRadius:10, border:"1px solid rgba(0,0,0,0.08)" }} />
              <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ fontSize:11 }}>{v}</span>} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
          <h3 className="font-semibold text-foreground text-sm mb-4">Desperdício × Economia (R$)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={WASTE_MONTHLY} barCategoryGap="35%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v:number) => [fmtBRL(v)]} contentStyle={{ fontSize:12, borderRadius:10, border:"1px solid rgba(0,0,0,0.08)" }} />
              <Bar dataKey="desperdicado" name="Desperdiçado" fill="#EF4444" radius={[4,4,0,0]} />
              <Bar dataKey="economizado"  name="Economizado"  fill="#22C55E" radius={[4,4,0,0]} />
              <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ fontSize:11 }}>{v}</span>} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {urgent.length > 0 && (
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground text-sm">Requerem Atenção</h3>
            <span className="text-xs text-muted-foreground font-mono-data">{urgent.length} itens</span>
          </div>
          <div className="divide-y divide-border">
            {urgent.map(p => {
              const st = getStatus(p);
              const s  = STATUS_CFG[st];
              return (
                <div key={p.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/30 transition-colors">
                  <div className={`w-1 h-10 rounded-full ${s.bar} flex-shrink-0`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground truncate">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.category}</div>
                  </div>
                  <StatusBadge status={st} />
                  <div className="text-right flex-shrink-0">
                    <ExpiryLabel expiryDate={p.expiryDate} consumed={false} />
                    <div className="text-xs text-muted-foreground font-mono-data">{fmtDate(p.expiryDate)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Products View ─────────────────────────────────────────────────────────────

function ProductsView({ products, onAdd, onDelete, onDispose, onEdit }: {
  products: Product[]; onAdd:()=>void;
  onDelete:(id:number)=>void; onDispose:(p:Product)=>void; onEdit:(p:Product)=>void;
}) {
  const [search,    setSearch]    = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [filterCat, setFilterCat] = useState("");

  const TABS: { id:FilterTab; label:string }[] = [
    { id:"all",       label:"Todos"      },
    { id:"critical",  label:"Urgentes"   },
    { id:"expiring",  label:"Próximos"   },
    { id:"expired",   label:"Vencidos"   },
    { id:"ok",        label:"Em dia"     },
    { id:"consumed",  label:"Consumidos" },
    { id:"discarded", label:"Descartados"},
    { id:"donated",   label:"Doados"     },
  ];

  const counts = useMemo(() => {
    const c: Record<string,number> = { all:products.length };
    products.forEach(p => { const s = getStatus(p); c[s] = (c[s]||0)+1; });
    return c;
  }, [products]);

  const filtered = useMemo(() =>
    products.filter(p => {
      const st = getStatus(p);
      return (filterTab==="all"||st===filterTab) &&
             (!filterCat||p.category===filterCat) &&
             (!search||p.name.toLowerCase().includes(search.toLowerCase()));
    }), [products, filterTab, filterCat, search]);

  return (
    <div className="p-5 md:p-7 space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-display">Meus Produtos</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{products.filter(p=>!p.consumed).length} produtos ativos</p>
        </div>
        <button onClick={onAdd} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm">
          <Plus size={16}/><span className="hidden sm:inline">Adicionar</span>
        </button>
      </div>

      <div className="flex gap-2.5">
        <div className="flex-1 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar produto..." className={inputCls+" pl-9"} />
        </div>
        <select value={filterCat} onChange={e=>setFilterCat(e.target.value)} className={selectCls+" flex-shrink-0 w-auto"}>
          <option value="">Todas as categorias</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {TABS.map(t => (
          <button key={t.id} onClick={()=>setFilterTab(t.id)}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all
              ${filterTab===t.id ? "bg-primary text-primary-foreground shadow-sm" : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"}`}>
            {t.label}{counts[t.id]>0 && <span className={`ml-1.5 ${filterTab===t.id?"text-primary-foreground/70":""}`}>({counts[t.id]})</span>}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <Package size={44} className="mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Nenhum produto encontrado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {filtered.map(p => {
            const st = getStatus(p);
            const s  = STATUS_CFG[st];
            return (
              <div key={p.id} className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden hover:shadow-md transition-all hover:-translate-y-0.5">
                <div className={`h-1 ${s.bar}`} />
                <div className="p-4">
                  <div className="flex items-start justify-between mb-2.5">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground text-sm leading-tight truncate">{p.name}</h3>
                      <span className="text-xs text-muted-foreground">{p.category}</span>
                    </div>
                    <StatusBadge status={st} />
                  </div>
                  <div className="space-y-1.5 mt-3">
                    {[
                      { l:"Quantidade", v:`${p.quantity} ${p.unit}` },
                      { l:"Local",      v:p.location                },
                    ].map(({ l, v }) => (
                      <div key={l} className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{l}</span>
                        <span className="font-medium text-foreground truncate max-w-[140px] text-right">{v}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-muted-foreground">Validade</span>
                      <div className="text-right">
                        <span className="font-medium text-foreground font-mono-data block">{fmtDate(p.expiryDate)}</span>
                        <ExpiryLabel expiryDate={p.expiryDate} consumed={p.consumed} />
                      </div>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Valor</span>
                      <span className="font-medium text-foreground font-mono-data">{fmtBRL(p.value)}</span>
                    </div>
                    {p.disposalDate && (
                      <div className="flex justify-between text-xs border-t border-border pt-1.5 mt-1">
                        <span className="text-muted-foreground">{p.disposalType==="consumed"?"Consumido em":p.disposalType==="discarded"?"Descartado em":"Doado em"}</span>
                        <span className="font-mono-data text-foreground">{fmtDate(p.disposalDate)}</span>
                      </div>
                    )}
                    {p.disposalReason && (
                      <div className="text-xs text-muted-foreground italic">{p.disposalReason}</div>
                    )}
                  </div>

                  {!p.consumed ? (
                    <div className="flex gap-2 mt-4 pt-3 border-t border-border">
                      <button onClick={()=>onDispose(p)} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-bold hover:bg-primary/20 transition-colors">
                        <CheckCircle2 size={13}/>Registrar
                      </button>
                      <button onClick={()=>onEdit(p)} className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
                        <Pencil size={14}/>
                      </button>
                      <button onClick={()=>onDelete(p.id)} className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors">
                        <Trash2 size={14}/>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 pt-3 border-t border-border flex items-center gap-2">
                      {p.disposalType==="consumed"  && <CheckCircle2 size={13} className="text-emerald-600"/>}
                      {p.disposalType==="discarded" && <Trash2 size={13} className="text-slate-500"/>}
                      {p.disposalType==="donated"   && <Heart size={13} className="text-blue-500"/>}
                      <span className={`text-xs font-semibold flex-1 ${p.disposalType==="consumed"?"text-emerald-600":p.disposalType==="discarded"?"text-slate-500":"text-blue-500"}`}>
                        {STATUS_CFG[getStatus(p)].label}
                      </span>
                      <button onClick={()=>onDelete(p.id)} className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors">
                        <Trash2 size={13}/>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Add / Edit Product ────────────────────────────────────────────────────────

type ProductForm = Omit<Product,"id">;

function AddProductView({ onSave, onCancel, editProduct }: {
  onSave:(p:ProductForm)=>void; onCancel:()=>void; editProduct?:Product|null;
}) {
  const [form, setForm] = useState<ProductForm>({
    name:         editProduct?.name         ?? "",
    category:     editProduct?.category     ?? "Laticínios",
    quantity:     editProduct?.quantity     ?? 1,
    unit:         editProduct?.unit         ?? "unidades",
    purchaseDate: editProduct?.purchaseDate ?? TODAY_STR,
    expiryDate:   editProduct?.expiryDate   ?? "",
    value:        editProduct?.value        ?? 0,
    location:     editProduct?.location     ?? "Prateleira Superior",
    notes:        editProduct?.notes        ?? "",
    consumed:     editProduct?.consumed     ?? false,
    disposalType: editProduct?.disposalType,
    disposalDate: editProduct?.disposalDate,
    disposalReason: editProduct?.disposalReason,
  });
  const [err, setErr] = useState("");

  const set = (field: keyof ProductForm, val: string|number|boolean) =>
    setForm(prev => ({ ...prev, [field]: val }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name)       { setErr("Nome do produto é obrigatório."); return; }
    if (!form.expiryDate) { setErr("Data de validade é obrigatória."); return; }
    setErr(""); onSave(form);
  };

  return (
    <div className="p-5 md:p-7 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onCancel} className="p-2 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
          <ArrowLeft size={18}/>
        </button>
        <div>
          <h1 className="text-xl font-bold text-foreground font-display">{editProduct?"Editar Produto":"Adicionar Produto"}</h1>
          <p className="text-muted-foreground text-xs mt-0.5">Preencha as informações do alimento.</p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        {err && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-sm">{err}</div>}

        <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Informações Básicas</h3>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Nome do produto *</label>
            <input type="text" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Ex: Leite Integral, Frango..." className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Categoria</label>
              <select value={form.category} onChange={e=>set("category",e.target.value)} className={selectCls}>
                {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Local</label>
              <select value={form.location} onChange={e=>set("location",e.target.value)} className={selectCls}>
                {LOCATIONS.map(l=><option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Quantidade</label>
              <input type="number" min={0} step={0.1} value={form.quantity} onChange={e=>set("quantity",parseFloat(e.target.value)||0)} className={inputCls} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Unidade</label>
              <select value={form.unit} onChange={e=>set("unit",e.target.value)} className={selectCls}>
                {UNITS.map(u=><option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Datas & Valor</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Data da compra</label>
              <input type="date" value={form.purchaseDate} onChange={e=>set("purchaseDate",e.target.value)} className={inputCls} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Data de validade *</label>
              <input type="date" value={form.expiryDate} onChange={e=>set("expiryDate",e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Valor estimado (R$)</label>
            <input type="number" min={0} step={0.01} value={form.value||""} onChange={e=>set("value",parseFloat(e.target.value)||0)} placeholder="0,00" className={inputCls} />
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Observações</h3>
          <textarea value={form.notes} onChange={e=>set("notes",e.target.value)} placeholder="Informações adicionais (opcional)..." rows={3} className={inputCls+" resize-none"} />
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground text-sm font-semibold hover:bg-muted/50 transition-all">
            Cancelar
          </button>
          <button type="submit" className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:bg-primary/90 transition-all shadow-sm">
            <Save size={15}/>{editProduct?"Salvar alterações":"Adicionar produto"}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── Reports View ──────────────────────────────────────────────────────────────

function ReportsView({ entries }: { entries: ReportEntry[] }) {
  const [period, setPeriod] = useState<ReportPeriod>("month");

  const filtered = useMemo(() => entries.filter(e => isInPeriod(e.date, period)), [entries, period]);

  const consumed  = filtered.filter(e => e.action === "consumed");
  const discarded = filtered.filter(e => e.action === "discarded");
  const donated   = filtered.filter(e => e.action === "donated");

  const totalConsumedVal  = consumed.reduce((s,e) => s+e.value, 0);
  const totalDiscardedVal = discarded.reduce((s,e) => s+e.value, 0);
  const totalDonatedVal   = donated.reduce((s,e) => s+e.value, 0);
  const total             = filtered.length;
  const wasteRate         = total > 0 ? Math.round((discarded.length / total) * 100) : 0;

  const catWasteMap: Record<string,number> = {};
  const catConsumeMap: Record<string,number> = {};
  discarded.forEach(e => { catWasteMap[e.category] = (catWasteMap[e.category]||0) + e.value; });
  consumed.forEach(e  => { catConsumeMap[e.category] = (catConsumeMap[e.category]||0) + e.value; });

  const catWasteData   = Object.entries(catWasteMap).map(([name,value]) => ({ name, value: parseFloat(value.toFixed(2)) })).sort((a,b) => b.value-a.value).slice(0,6);
  const catConsumeData = Object.entries(catConsumeMap).map(([name,value]) => ({ name, value: parseFloat(value.toFixed(2)) })).sort((a,b) => b.value-a.value).slice(0,6);

  const periodLabel = { week:"última semana", month:"último mês", year:"último ano" }[period];

  const kpis = [
    { label:"Consumido",    value:fmtBRL(totalConsumedVal),  count:consumed.length,  icon:CheckCircle2, color:"text-primary",     bg:"bg-primary/10",    border:"border-primary/20"    },
    { label:"Descartado",   value:fmtBRL(totalDiscardedVal), count:discarded.length, icon:Trash2,       color:"text-red-600",     bg:"bg-red-50 dark:bg-red-900/20",      border:"border-red-200"       },
    { label:"Doado",        value:fmtBRL(totalDonatedVal),   count:donated.length,   icon:Heart,        color:"text-blue-600",    bg:"bg-blue-50 dark:bg-blue-900/20",    border:"border-blue-200"      },
    { label:"Taxa desperd.",value:`${wasteRate}%`,            count:discarded.length, icon:AlertTriangle,color:"text-orange-600",  bg:"bg-orange-50 dark:bg-orange-900/20",border:"border-orange-200"    },
  ];

  const PERIODS: { id:ReportPeriod; label:string }[] = [
    { id:"week",  label:"Semana"  },
    { id:"month", label:"Mês"     },
    { id:"year",  label:"Ano"     },
  ];

  return (
    <div className="p-5 md:p-7 space-y-6 max-w-5xl">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-display">Relatórios</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Estatísticas do {periodLabel}</p>
        </div>
        <div className="flex gap-1.5 bg-muted/70 rounded-xl p-1">
          {PERIODS.map(({ id, label }) => (
            <button key={id} onClick={() => setPeriod(id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${period===id?"bg-white dark:bg-card text-foreground shadow-sm":"text-muted-foreground hover:text-foreground"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {kpis.map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className={`bg-card rounded-2xl p-4 border ${k.border} shadow-sm`}>
              <div className={`w-9 h-9 rounded-xl ${k.bg} flex items-center justify-center mb-3`}>
                <Icon size={18} className={k.color} />
              </div>
              <div className={`text-xl font-bold ${k.color} font-display`}>{k.value}</div>
              <div className="text-xs font-semibold text-foreground mt-0.5">{k.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5 font-mono-data">{k.count} {k.count===1?"item":"itens"}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
          <h3 className="font-semibold text-foreground text-sm mb-1">Categorias Mais Desperdiçadas</h3>
          <p className="text-xs text-muted-foreground mb-4">Por valor (R$)</p>
          {catWasteData.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">Nenhum desperdício nesse período 🎉</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={catWasteData} layout="vertical" margin={{ left:4, right:16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis type="number" tick={{ fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>`R$${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize:10 }} axisLine={false} tickLine={false} width={70} />
                <Tooltip formatter={(v:number) => [fmtBRL(v)]} contentStyle={{ fontSize:12, borderRadius:8 }} />
                <Bar dataKey="value" fill="#EF4444" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
          <h3 className="font-semibold text-foreground text-sm mb-1">Categorias Mais Consumidas</h3>
          <p className="text-xs text-muted-foreground mb-4">Por valor (R$)</p>
          {catConsumeData.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">Nenhum consumo nesse período</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={catConsumeData} layout="vertical" margin={{ left:4, right:16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.05)" />
                <XAxis type="number" tick={{ fontSize:10 }} axisLine={false} tickLine={false} tickFormatter={v=>`R$${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize:10 }} axisLine={false} tickLine={false} width={70} />
                <Tooltip formatter={(v:number) => [fmtBRL(v)]} contentStyle={{ fontSize:12, borderRadius:8 }} />
                <Bar dataKey="value" fill="#22C55E" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
        <h3 className="font-semibold text-foreground text-sm mb-4">Evolução Mensal — Desperdício × Economia</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={WASTE_MONTHLY}>
            <defs>
              <linearGradient id="ecoGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#22C55E" stopOpacity={0.25}/>
                <stop offset="95%" stopColor="#22C55E" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="wastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#EF4444" stopOpacity={0.25}/>
                <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
            <XAxis dataKey="mes" tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize:11 }} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v:number) => [fmtBRL(v)]} contentStyle={{ fontSize:12, borderRadius:10, border:"1px solid rgba(0,0,0,0.08)" }} />
            <Area type="monotone" dataKey="economizado" name="Economizado" stroke="#22C55E" strokeWidth={2} fill="url(#ecoGrad)" />
            <Area type="monotone" dataKey="desperdicado" name="Desperdiçado" stroke="#EF4444" strokeWidth={2} fill="url(#wastGrad)" />
            <Legend iconType="circle" iconSize={7} formatter={v => <span style={{ fontSize:11 }}>{v}</span>} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {filtered.length > 0 && (
        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-foreground text-sm">Histórico de Ações</h3>
            <span className="text-xs text-muted-foreground font-mono-data">{filtered.length} registros</span>
          </div>
          <div className="divide-y divide-border max-h-72 overflow-y-auto">
            {[...filtered].reverse().map(e => (
              <div key={e.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/20 transition-colors">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${e.action==="consumed"?"bg-primary/10":e.action==="discarded"?"bg-red-50":"bg-blue-50"}`}>
                  {e.action==="consumed"  && <CheckCircle2 size={13} className="text-primary"/>}
                  {e.action==="discarded" && <Trash2 size={13} className="text-red-500"/>}
                  {e.action==="donated"   && <Heart size={13} className="text-blue-500"/>}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-semibold text-foreground">{e.productName}</span>
                  <span className="text-xs text-muted-foreground ml-2">{e.category}</span>
                  {e.reason && <div className="text-xs text-muted-foreground italic">{e.reason}</div>}
                </div>
                <div className="text-right flex-shrink-0">
                  <div className={`text-xs font-bold ${e.action==="consumed"?"text-primary":e.action==="discarded"?"text-red-600":"text-blue-600"}`}>{fmtBRL(e.value)}</div>
                  <div className="text-xs text-muted-foreground font-mono-data">{fmtDate(e.date)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── AI Assistant ──────────────────────────────────────────────────────────────

function AIAssistantView({ products }: { products: Product[] }) {
  const active = products.filter(p => !p.consumed);

  const suggestions = useMemo(() => {
    const urgent = active
      .filter(p => { const d = daysUntil(p.expiryDate); return d <= 7 && d >= 0; })
      .sort((a,b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
    const expired = active.filter(p => daysUntil(p.expiryDate) < 0);

    return [
      ...expired.map(p => ({
        id: p.id, type:"expired" as const, product:p,
        message:`O ${p.name} já venceu. Verifique o estado e descarte se necessário.`,
        priority: 0,
      })),
      ...urgent.map(p => {
        const d = daysUntil(p.expiryDate);
        const msg = d === 0 ? `Consuma o ${p.name} hoje — ele vence agora!`
                  : d === 1 ? `Consuma o ${p.name} amanhã antes que vença.`
                  :           `Você tem ${d} dias para consumir o ${p.name}.`;
        return { id: p.id, type:"warning" as const, product:p, message:msg, priority:d };
      }),
    ];
  }, [active]);

  const matchedRecipes = useMemo(() => {
    const productNames = active.map(p => p.name.toLowerCase());
    return RECIPES.map(r => {
      const matched = r.keywords.filter(k => productNames.some(n => n.includes(k)));
      return { ...r, matchCount: matched.length, matchedKeywords: matched };
    }).filter(r => r.matchCount >= 1).sort((a,b) => b.matchCount - a.matchCount).slice(0, 6);
  }, [active]);

  const groupedProducts = useMemo(() => {
    const nearExpiry = active.filter(p => { const d = daysUntil(p.expiryDate); return d >= 0 && d <= 7; });
    return nearExpiry.slice(0, 5);
  }, [active]);

  return (
    <div className="p-5 md:p-7 space-y-6 max-w-4xl">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#4ADE80] flex items-center justify-center flex-shrink-0 shadow-md">
          <Sparkles size={24} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground font-display">Assistente da Geladeira</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Sugestões inteligentes baseadas nos seus produtos cadastrados.</p>
        </div>
      </div>

      {groupedProducts.length > 0 && (
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 rounded-2xl border border-primary/20 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Flame size={16} className="text-primary" />
            <span className="text-sm font-bold text-foreground">Produtos que precisam de atenção</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {groupedProducts.map(p => (
              <span key={p.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-card rounded-xl border border-primary/20 text-sm font-semibold text-foreground shadow-sm">
                {p.name}
                <span className="text-xs font-mono-data text-primary">{daysUntil(p.expiryDate)}d</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ThumbsUp size={16} className="text-foreground" />
          <h2 className="font-bold text-foreground text-base">Sugestões de Consumo</h2>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-mono-data">{suggestions.length}</span>
        </div>

        {suggestions.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border p-8 text-center">
            <CheckCircle2 size={36} className="mx-auto text-primary mb-3" />
            <p className="font-semibold text-foreground">Tudo em ordem!</p>
            <p className="text-muted-foreground text-sm mt-1">Nenhum produto urgente no momento. Continue assim!</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {suggestions.map(s => {
              const isExp = s.type === "expired";
              return (
                <div key={s.id} className={`flex items-start gap-3.5 p-4 rounded-2xl border ${isExp ? "bg-red-50 border-red-200 dark:bg-red-950/20" : "bg-yellow-50 border-yellow-200 dark:bg-yellow-950/20"}`}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isExp ? "bg-red-100" : "bg-yellow-100"}`}>
                    {isExp ? <AlertTriangle size={16} className="text-red-600" /> : <Clock size={16} className="text-yellow-600" />}
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm font-semibold ${isExp ? "text-red-700" : "text-yellow-700"}`}>{s.message}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-muted-foreground">{s.product.category}</span>
                      <span className="text-xs font-mono-data text-muted-foreground">{fmtDate(s.product.expiryDate)}</span>
                      <span className="text-xs font-semibold text-muted-foreground">{fmtBRL(s.product.value)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ChefHat size={16} className="text-foreground" />
          <h2 className="font-bold text-foreground text-base">Sugestões de Receitas</h2>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-mono-data">{matchedRecipes.length}</span>
        </div>

        {matchedRecipes.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border p-8 text-center">
            <Utensils size={36} className="mx-auto text-muted-foreground/40 mb-3" />
            <p className="font-semibold text-foreground">Adicione mais produtos</p>
            <p className="text-muted-foreground text-sm mt-1">Cadastre alimentos na geladeira para receber sugestões de receitas personalizadas.</p>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <div className="bg-card rounded-2xl border border-border p-4 text-sm text-foreground">
                <span className="font-semibold text-primary">Ingredientes disponíveis: </span>
                {active.slice(0,8).map(p => p.name).join(", ")}
                {active.length > 8 && <span className="text-muted-foreground"> e mais {active.length-8}...</span>}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {matchedRecipes.map(r => (
                <div key={r.id} className="bg-card rounded-2xl border border-border p-4 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-3xl leading-none">{r.emoji}</span>
                    <div className="text-right">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.matchCount >= 3 ? "bg-primary/15 text-primary" : r.matchCount >= 2 ? "bg-yellow-100 text-yellow-700" : "bg-muted text-muted-foreground"}`}>
                        {r.matchCount} ingrediente{r.matchCount !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-bold text-foreground text-base font-display leading-tight">{r.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{r.description}</p>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
                    <span className="text-xs font-mono-data text-muted-foreground">⏱ {r.time}</span>
                    <span className={`text-xs font-semibold ${r.difficulty==="Fácil"?"text-primary":r.difficulty==="Médio"?"text-yellow-600":"text-red-600"}`}>{r.difficulty}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {r.ingredients.slice(0,4).map(ing => {
                      const hasIt = active.some(p => p.name.toLowerCase().includes(ing.toLowerCase()));
                      return (
                        <span key={ing} className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${hasIt ? "bg-primary/10 text-primary border-primary/20" : "bg-muted text-muted-foreground border-border"}`}>
                          {hasIt ? "✓ " : ""}{ing}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Notifications ─────────────────────────────────────────────────────────────

function NotificationsView({ notifs, onMarkAll, onMarkOne }: {
  notifs: Notif[]; onMarkAll:()=>void; onMarkOne:(id:number)=>void;
}) {
  const [tab, setTab] = useState<"all"|"unread"|"read">("all");
  const unread = notifs.filter(n => !n.read);
  const shown  = notifs.filter(n => tab==="unread"?!n.read:tab==="read"?n.read:true);

  const NCFG: Record<NotifType, { icon:typeof AlertTriangle; color:string; bg:string; border:string }> = {
    danger:  { icon:AlertTriangle, color:"text-orange-600", bg:"bg-orange-50 dark:bg-orange-950/20",  border:"border-orange-200"  },
    expired: { icon:X,             color:"text-red-600",    bg:"bg-red-50 dark:bg-red-950/20",         border:"border-red-200"     },
    warning: { icon:Clock,         color:"text-yellow-600", bg:"bg-yellow-50 dark:bg-yellow-950/20",   border:"border-yellow-200"  },
    success: { icon:CheckCircle2,  color:"text-primary",    bg:"bg-primary/5",                         border:"border-primary/20"  },
  };

  return (
    <div className="p-5 md:p-7 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-display">Notificações</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{unread.length > 0 ? `${unread.length} não lidas` : "Todas lidas"}</p>
        </div>
        {unread.length > 0 && (
          <button onClick={onMarkAll} className="text-xs text-primary font-bold hover:underline">Marcar todas como lidas</button>
        )}
      </div>

      <div className="flex gap-1 mb-5 bg-muted/70 rounded-xl p-1 w-fit">
        {([["all","Todas"],["unread","Não lidas"],["read","Lidas"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${tab===id?"bg-white dark:bg-card text-foreground shadow-sm":"text-muted-foreground hover:text-foreground"}`}>
            {label}
            {id==="unread" && unread.length > 0 && (
              <span className="ml-1.5 bg-primary text-primary-foreground text-[9px] font-bold w-4 h-4 rounded-full inline-flex items-center justify-center">{unread.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {shown.length === 0 ? (
          <div className="py-20 text-center">
            <Bell size={40} className="mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground text-sm">Nenhuma notificação aqui.</p>
          </div>
        ) : (
          shown.map(n => {
            const cfg  = NCFG[n.type];
            const Icon = cfg.icon;
            return (
              <div key={n.id} onClick={()=>onMarkOne(n.id)}
                className={`flex items-start gap-3.5 p-4 rounded-2xl border cursor-pointer transition-all hover:opacity-100 ${n.read ? "border-border bg-card opacity-55" : `${cfg.border} ${cfg.bg}`}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ${n.read ? "bg-muted border-border" : cfg.bg+" "+cfg.border}`}>
                  <Icon size={16} className={n.read ? "text-muted-foreground" : cfg.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm leading-snug ${n.read ? "text-muted-foreground" : "text-foreground font-semibold"}`}>{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono-data">{fmtDate(n.createdAt)}</p>
                </div>
                {!n.read && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1.5" />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ─── Profile ───────────────────────────────────────────────────────────────────

function ProfileView({ user, onUpdate, dark, onToggleDark }: {
  user:AppUser; onUpdate:(u:AppUser)=>void; dark:boolean; onToggleDark:()=>void;
}) {
  const [form, setForm] = useState<AppUser>({ ...user });
  const [saved, setSaved] = useState(false);

  const set = (field: keyof AppUser, val: string|number|boolean) =>
    setForm(prev => ({ ...prev, [field]:val }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(form); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const Toggle = ({ on, onClick }: { on:boolean; onClick:()=>void }) => (
    <div onClick={onClick} className={`w-11 h-6 rounded-full cursor-pointer transition-colors relative flex-shrink-0 ${on?"bg-primary":"bg-muted"}`}>
      <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${on?"translate-x-5":"translate-x-0.5"}`} />
    </div>
  );

  return (
    <div className="p-5 md:p-7 max-w-xl">
      <h1 className="text-2xl font-bold text-foreground mb-6 font-display">Meu Perfil</h1>

      <div className="bg-card rounded-2xl border border-border p-6 mb-5 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-primary/12 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold text-primary font-display">{form.name.charAt(0)}</span>
        </div>
        <div>
          <h2 className="font-bold text-foreground">{form.name}</h2>
          <p className="text-muted-foreground text-sm">{form.email}</p>
          <button className="text-xs text-primary font-semibold hover:underline mt-1">Alterar foto de perfil</button>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Informações Pessoais</h3>
          {[
            { label:"Nome completo", type:"text",  val:form.name,  field:"name"  as const },
            { label:"E-mail",        type:"email", val:form.email, field:"email" as const },
          ].map(({ label, type, val, field }) => (
            <div key={field} className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">{label}</label>
              <input type={type} value={val} onChange={e=>set(field, e.target.value)} className={inputCls} />
            </div>
          ))}
        </div>

        <div className="bg-card rounded-2xl border border-border p-5 space-y-5">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Aparência</h3>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-foreground">Modo Escuro</div>
              <div className="text-xs text-muted-foreground mt-0.5">Tema escuro para uso noturno</div>
            </div>
            <Toggle on={dark} onClick={onToggleDark} />
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border p-5 space-y-5">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Preferências de Notificação</h3>
          {[
            { label:"Notificações por e-mail", sub:"Receba alertas no seu e-mail", field:"emailNotifications" as const, val:form.emailNotifications },
            { label:"Notificações push",       sub:"Alertas no navegador",          field:"pushNotifications"  as const, val:form.pushNotifications  },
          ].map(({ label, sub, field, val }) => (
            <div key={field} className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-foreground">{label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
              </div>
              <Toggle on={val} onClick={() => set(field, !val)} />
            </div>
          ))}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-foreground">Dias de antecedência</div>
                <div className="text-xs text-muted-foreground mt-0.5">Alertar {form.alertDays} dias antes do vencimento</div>
              </div>
              <span className="text-lg font-bold text-primary font-display">{form.alertDays}d</span>
            </div>
            <input type="range" min={1} max={14} value={form.alertDays} onChange={e=>set("alertDays",parseInt(e.target.value))} className="w-full accent-primary" />
            <div className="flex justify-between text-xs text-muted-foreground font-mono-data">
              <span>1 dia</span><span>14 dias</span>
            </div>
          </div>
        </div>

        <button type="submit" className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${saved?"bg-emerald-600 text-white":"bg-primary text-primary-foreground hover:bg-primary/90"}`}>
          {saved ? <><CheckCircle2 size={15}/>Salvo com sucesso!</> : <><Save size={15}/>Salvar alterações</>}
        </button>
      </form>
    </div>
  );
}

// ─── App Root ──────────────────────────────────────────────────────────────────

export default function App() {
  const [authScreen,      setAuthScreen]      = useState<"login"|"register">("login");
  const [user,            setUser]            = useState<AppUser|null>(null);
  const [view,            setView]            = useState<View>("dashboard");
  const [products,        setProducts]        = useState<Product[]>(INITIAL_PRODUCTS);
  const [notifs,          setNotifs]          = useState<Notif[]>(INITIAL_NOTIFS);
  const [reportEntries,   setReportEntries]   = useState<ReportEntry[]>(INITIAL_REPORT_ENTRIES);
  const [sidebarOpen,     setSidebarOpen]     = useState(false);
  const [editingProduct,  setEditingProduct]  = useState<Product|null>(null);
  const [disposalTarget,  setDisposalTarget]  = useState<Product|null>(null);
  const [dark,            setDark]            = useState(false);

  const nextId  = useMemo(() => Math.max(0, ...products.map(p => p.id)) + 1, [products]);
  const unread  = notifs.filter(n => !n.read).length;

  useEffect(() => {
    if (dark) document.documentElement.classList.add("dark");
    else      document.documentElement.classList.remove("dark");
  }, [dark]);

  const handleLogin  = (name:string, email:string) =>
    setUser({ name, email, alertDays:7, emailNotifications:true, pushNotifications:true });
  const handleLogout = () => { setUser(null); setAuthScreen("login"); };

  const handleSave = (data: Omit<Product,"id">) => {
    if (editingProduct) {
      setProducts(ps => ps.map(p => p.id===editingProduct.id ? { ...data, id:p.id } : p));
    } else {
      setProducts(ps => [...ps, { ...data, id:nextId }]);
      const d = daysUntil(data.expiryDate);
      if (d <= 7) {
        const msg = d < 0 ? `${data.name} já está vencido!`
                  : d === 0 ? `${data.name} vence hoje!`
                  : d === 1 ? `${data.name} vence amanhã!`
                  :           `${data.name} vence em ${d} dias.`;
        const type: NotifType = d < 0 ? "expired" : d <= 2 ? "danger" : "warning";
        setNotifs(ns => [{ id:Date.now(), message:msg, type, createdAt:TODAY_STR, read:false }, ...ns]);
      }
    }
    setEditingProduct(null); setView("products");
  };

  const handleDispose = (product: Product) => setDisposalTarget(product);

  const handleConfirmDisposal = (dtype: DisposalType, date: string, reason: string) => {
    if (!disposalTarget) return;
    setProducts(ps => ps.map(p => p.id===disposalTarget.id
      ? { ...p, consumed:true, disposalType:dtype, disposalDate:date, disposalReason:reason }
      : p));
    const entry: ReportEntry = {
      id: Date.now(),
      productName: disposalTarget.name,
      category: disposalTarget.category,
      action: dtype,
      value: disposalTarget.value,
      date,
      reason: reason || undefined,
    };
    setReportEntries(es => [...es, entry]);
    const msgs: Record<DisposalType, string> = {
      consumed:  `Você consumiu ${disposalTarget.name} antes de vencer. Ótimo!`,
      discarded: `${disposalTarget.name} foi descartado. Tente evitar no futuro.`,
      donated:   `${disposalTarget.name} foi doado. Muito generoso!`,
    };
    const types: Record<DisposalType, NotifType> = { consumed:"success", discarded:"warning", donated:"success" };
    setNotifs(ns => [{ id:Date.now(), message:msgs[dtype], type:types[dtype], createdAt:TODAY_STR, read:false }, ...ns]);
    setDisposalTarget(null);
  };

  const handleDelete  = (id:number) => setProducts(ps => ps.filter(p => p.id !== id));
  const handleEdit    = (p:Product) => { setEditingProduct(p); setView("add-product"); };

  if (!user) {
    return authScreen === "login"
      ? <LoginScreen onLogin={handleLogin} onGoRegister={() => setAuthScreen("register")} />
      : <RegisterScreen onRegister={handleLogin} onGoLogin={() => setAuthScreen("login")} />;
  }

  return (
    <div className={`h-screen flex overflow-hidden bg-background`}>
      {disposalTarget && (
        <DisposalModal
          product={disposalTarget}
          onConfirm={handleConfirmDisposal}
          onClose={() => setDisposalTarget(null)}
        />
      )}

      <Sidebar
        view={view} onNav={setView} user={user} onLogout={handleLogout}
        unread={unread} open={sidebarOpen} onClose={() => setSidebarOpen(false)}
        dark={dark} onToggleDark={() => setDark(d => !d)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-card border-b border-border flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
            <Menu size={20}/>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <Snowflake size={12} className="text-primary-foreground"/>
            </div>
            <span className="font-semibold text-sm text-foreground">Geladeira Inteligente</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setDark(d=>!d)} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
              {dark ? <Sun size={18} className="text-yellow-400"/> : <Moon size={18}/>}
            </button>
            <button onClick={() => setView("notifications")} className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors">
              <Bell size={18}/>
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full flex items-center justify-center">{unread}</span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {view==="dashboard"     && <DashboardView products={products} userName={user.name} />}
          {view==="products"      && <ProductsView products={products} onAdd={() => { setEditingProduct(null); setView("add-product"); }} onDelete={handleDelete} onDispose={handleDispose} onEdit={handleEdit} />}
          {view==="add-product"   && <AddProductView onSave={handleSave} onCancel={() => setView("products")} editProduct={editingProduct} />}
          {view==="reports"       && <ReportsView entries={reportEntries} />}
          {view==="ai-assistant"  && <AIAssistantView products={products} />}
          {view==="notifications" && <NotificationsView notifs={notifs} onMarkAll={() => setNotifs(ns => ns.map(n => ({ ...n, read:true })))} onMarkOne={id => setNotifs(ns => ns.map(n => n.id===id?{...n,read:true}:n))} />}
          {view==="profile"       && <ProfileView user={user} onUpdate={u=>setUser(u)} dark={dark} onToggleDark={() => setDark(d=>!d)} />}
        </main>
      </div>
    </div>
  );
}
