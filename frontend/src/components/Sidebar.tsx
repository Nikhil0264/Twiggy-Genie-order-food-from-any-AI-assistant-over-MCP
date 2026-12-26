import { MessageSquare, Plus, Utensils, Settings } from "lucide-react";

export type AppSection = "assistant" | "restaurants" | "settings";

type Props = {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onNewChat: () => void;
};

export default function Sidebar({ activeSection, onNavigate, onNewChat }: Props) {
  const navClass = (section: AppSection) =>
    `flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${
      activeSection === section
        ? "bg-orange-50 text-orange-600"
        : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r bg-white p-4 md:flex">
      <h1 className="mb-8 text-2xl font-bold text-orange-600">Twiggy Genie</h1>
      <button type="button" onClick={onNewChat} className="mb-6 flex items-center gap-2 rounded-xl bg-orange-500 p-3 text-white hover:bg-orange-600">
        <Plus size={18} /> New Chat
      </button>
      <p className="mb-3 text-xs font-semibold uppercase text-slate-400">Navigation</p>
      <nav className="space-y-2">
        <button type="button" onClick={() => onNavigate("assistant")} className={navClass("assistant")} aria-current={activeSection === "assistant" ? "page" : undefined}>
          <MessageSquare size={18} /> AI Assistant
        </button>
        <button type="button" onClick={() => onNavigate("restaurants")} className={navClass("restaurants")} aria-current={activeSection === "restaurants" ? "page" : undefined}>
          <Utensils size={18} /> Restaurants
        </button>
        <button type="button" onClick={() => onNavigate("settings")} className={navClass("settings")} aria-current={activeSection === "settings" ? "page" : undefined}>
          <Settings size={18} /> Settings
        </button>
      </nav>
      <div className="mt-auto border-t pt-4 text-sm text-slate-500">Your personal food assistant</div>
    </aside>
  );
}
