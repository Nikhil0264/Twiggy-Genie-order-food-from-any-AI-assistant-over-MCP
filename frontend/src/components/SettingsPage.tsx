export default function SettingsPage() {
  return (
    <section className="flex-1 overflow-y-auto p-5">
      <div className="mx-auto max-w-2xl space-y-4">
        <div><h2 className="text-xl font-bold text-slate-900">Settings</h2><p className="mt-1 text-sm text-slate-500">Your food preferences are applied to your current Genie session.</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-800">Diet and allergen preferences</h3><p className="mt-2 text-sm text-slate-600">These preferences are set when your session is created. To change them, log out and start a new session with the updated preferences.</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold text-slate-800">Delivery details</h3><p className="mt-2 text-sm text-slate-600">Your delivery address and optional coordinates are associated with your current session.</p></div>
      </div>
    </section>
  );
}
