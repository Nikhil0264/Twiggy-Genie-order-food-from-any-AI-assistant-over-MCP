
import { LogOut } from "lucide-react";
import { logoutUser } from "../services/auth";

type HeaderProps = {
  onLogout: () => void;
};

export default function Header({ onLogout }: HeaderProps) {
  const handleLogout = () => {
    logoutUser();
    onLogout();
  };

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div>
        <h2 className="font-semibold text-slate-800">
          AI Food Assistant
        </h2>
        <p className="text-xs text-slate-500">
          Powered by Twiggy Genie
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="rounded-full bg-green-50 px-3 py-1 text-xs text-green-700">
          ● Online
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </header>
  );
}
