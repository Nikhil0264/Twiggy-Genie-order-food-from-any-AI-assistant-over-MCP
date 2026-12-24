
import { MessageSquare, Plus, Utensils, Settings } from "lucide-react";

export default function Sidebar() {
  return (
    <aside className="hidden w-64 flex-col border-r bg-white p-4 md:flex">
      <h1 className="mb-8 text-2xl font-bold text-orange-600">
        Twiggy Genie
      </h1>

      <button className="mb-6 flex items-center gap-2 rounded-xl bg-orange-500 p-3 text-white hover:bg-orange-600">
        <Plus size={18} />
        New Chat
      </button>

      <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
        Navigation
      </p>

      <nav className="space-y-2">
        <button className="flex w-full items-center gap-3 rounded-lg bg-orange-50 p-3 text-orange-600">
          <MessageSquare size={18} />
          AI Assistant
        </button>

        <button className="flex w-full items-center gap-3 rounded-lg p-3 text-slate-600 hover:bg-slate-100">
          <Utensils size={18} />
          Restaurants
        </button>

        <button className="flex w-full items-center gap-3 rounded-lg p-3 text-slate-600 hover:bg-slate-100">
          <Settings size={18} />
          Settings
        </button>
      </nav>

      <div className="mt-auto border-t pt-4 text-sm text-slate-500">
        Your personal food assistant
      </div>
    </aside>
  );
}
