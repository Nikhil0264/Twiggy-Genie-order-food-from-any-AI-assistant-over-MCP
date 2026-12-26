import { useEffect, useMemo, useState } from "react";
import { Search, Star, LoaderCircle, Utensils } from "lucide-react";
import api from "../services/api";

type Restaurant = {
  id: string;
  name: string;
  description?: string | null;
  cuisine: string[];
  city: string;
  rating: number;
  isOpen: boolean;
};

type Props = {
  city: string;
  onSelectRestaurant: (name: string, id: string) => void;
};

export default function RestaurantsPage({ city, onSelectRestaurant }: Props) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!city.trim()) {
      setRestaurants([]);
      setError("Your city is not available in this session. Please log out and create a new session with your city.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    api.get("/restaurants", { params: { city } })
      .then((response) => {
        if (!active) return;
        const data = response.data?.restaurants ?? response.data?.data?.restaurants;
        const rows = Array.isArray(data) ? data : [];
        setRestaurants(rows.map((item: any) => ({
          ...item,
          id: String(item.id ?? ""),
          name: String(item.name ?? "Unnamed restaurant"),
          city: String(item.city ?? city),
          cuisine: Array.isArray(item.cuisine) ? item.cuisine.filter((value: unknown) => typeof value === "string") : [],
          rating: Number.isFinite(Number(item.rating)) ? Number(item.rating) : 0,
          isOpen: item.isOpen !== false,
        })).filter((item: Restaurant) => item.id && item.name));
      })
      .catch((err) => {
        console.error("Restaurant list error:", err);
        if (active) setError("Unable to load restaurants for " + city + ". Please try again.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [city]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return restaurants.filter((restaurant) =>
      !term ||
      restaurant.name.toLowerCase().includes(term) ||
      (restaurant.cuisine ?? []).some((c) => c.toLowerCase().includes(term))
    );
  }, [restaurants, search]);

  return (
    <section className="flex-1 overflow-y-auto p-5">
      <div className="mx-auto max-w-4xl space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Restaurants in {city || "your city"}</h2>
          <p className="mt-1 text-sm text-slate-500">Choose a restaurant to ask Genie for its menu, then add dishes to your cart.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <Search size={17} className="text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search restaurant or cuisine" className="w-full outline-none" />
        </div>
        {loading && <p className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle size={16} className="animate-spin" /> Loading restaurants in {city}...</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {!loading && !error && visible.length === 0 && <p className="text-sm text-slate-500">No matching restaurants found in {city}.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((restaurant) => (
            <button
              key={restaurant.id}
              type="button"
              onClick={() => onSelectRestaurant(restaurant.name, restaurant.id)}
              disabled={!restaurant.isOpen}
              className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-orange-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              aria-label={`View menu for ${restaurant.name}`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-slate-900">{restaurant.name}</h3>
                <span className="flex shrink-0 items-center gap-1 text-sm text-amber-600"><Star size={14} fill="currentColor" /> {Number(restaurant.rating).toFixed(1)}</span>
              </div>
              {restaurant.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{restaurant.description}</p>}
              <p className="mt-2 text-sm text-slate-500">{Array.isArray(restaurant.cuisine) ? restaurant.cuisine.join(" · ") : "Cuisine not listed"}</p>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="text-slate-400">{restaurant.city} · {restaurant.isOpen ? "Open" : "Closed"}</span>
                <span className="flex items-center gap-1 font-semibold text-orange-600"><Utensils size={14} /> View menu</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
