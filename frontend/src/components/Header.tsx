
export default function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div>
        <h2 className="font-semibold text-slate-800">AI Food Assistant</h2>
        <p className="text-xs text-slate-500">Powered by Twiggy Genie</p>
      </div>

      <div className="rounded-full bg-green-50 px-3 py-1 text-xs text-green-700">
        ● Online
      </div>
    </header>
  );
}
