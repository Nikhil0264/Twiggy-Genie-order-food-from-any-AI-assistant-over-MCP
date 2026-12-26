import { useEffect, useState } from "react";
import { Search, Star, LoaderCircle } from "lucide-react";
import api from "../services/api";

type Restaurant = { id: string; name: string; description?: string | null; cuisine: string[]; city: string; rating: number; isOpen: boolean };

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/restaurants", { params: { city: "Pune" } })
      .then((response) => {
        if (active) setRestaurants(response.data?.restaurants ?? []);
      })
      .catch((err) => {
        console.error("Restaurant list error:", err);
        if (active) setError("Unable to load restaurants. Please try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const visible = restaurants.filter((restaurant) => {
    const term = search.trim().toLowerCase();
    return !term || restaurant.name.toLowerCase().includes(term) || restaurant.cuisine.some((c) => c.toLowerCase().includes(term));
  });

  return (
    <section className="flex-1 overflow-y-auto p-5">
      <div className="mx-auto max-w-4xl space-y-5">
        <div><h2 className="text-xl font-bold text-slate-900">Restaurants in Pune</h2><p className="mt-1 text-sm text-slate-500">Browse currently open restaurants, or ask Twiggy Genie for recommendations.</p></div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"><Search size={17} className="text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search restaurant or cuisine" className="w-full outline-none" /></div>
        {loading && <p className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin" /> Loading restaurants...</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {!loading && !error && visible.length === 0 && <p className="text-sm text-slate-500">No matching open restaurants found.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((restaurant) => <article key={restaurant.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><h3 className="font-semibold text-slate-900">{restaurant.name}</h3><span className="flex shrink-0 items-center gap-1 text-sm text-amber-600"><Star size={14} fill="currentColor" /> {Number(restaurant.rating).toFixed(1)}</span></div><p className="mt-2 text-sm text-slate-500">{restaurant.cuisine.join(" · ")}</p><p className="mt-2 text-xs text-slate-400">{restaurant.city} · Open</p></article>)}
        </div>
      </div>
    </section>
  );
}
