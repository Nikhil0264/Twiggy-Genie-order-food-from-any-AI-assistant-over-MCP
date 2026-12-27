import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Search,
  Star,
  Utensils,
  X,
} from "lucide-react";

import api from "../services/api";

type Restaurant = {
  id: string;
  name: string;
  city: string;
  cuisine: string[];
  rating: number | null;
  dishCount: number | null;
};

type RestaurantLoadState = {
  city: string;
  status: "loading" | "loaded" | "error";
  restaurants: Restaurant[];
  message?: string;
};

type Props = {
  city: string;
  onSelectRestaurant: (name: string, id: string) => void;
};

function normalizeRestaurant(value: unknown, fallbackCity: string): Restaurant | null {
  if (typeof value !== "object" || value === null) return null;

  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || typeof row.name !== "string") return null;

  const rating = Number(row.rating);
  const dishes = Array.isArray(row.dishes) ? row.dishes : null;

  return {
    id: row.id,
    name: row.name,
    city: typeof row.city === "string" ? row.city : fallbackCity,
    cuisine: Array.isArray(row.cuisine)
      ? row.cuisine.filter((item): item is string => typeof item === "string")
      : [],
    rating: Number.isFinite(rating) ? rating : null,
    dishCount: dishes ? dishes.length : null,
  };
}

export default function RestaurantsPage({ city, onSelectRestaurant }: Props) {
  const [search, setSearch] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [result, setResult] = useState<RestaurantLoadState>({
    city: "",
    status: "loading",
    restaurants: [],
  });

  useEffect(() => {
    if (!city.trim()) return;

    let active = true;

    api.get("/restaurants", { params: { city } })
      .then((response) => {
        if (!active) return;

        const rows: unknown = response.data?.restaurants;
        const restaurants = Array.isArray(rows)
          ? rows
              .map((row: unknown) => normalizeRestaurant(row, city))
              .filter((row: Restaurant | null): row is Restaurant => row !== null)
          : [];

        setResult({ city, status: "loaded", restaurants });
      })
      .catch((error: unknown) => {
        console.error("Restaurant list error:", error);
        if (active) {
          setResult({
            city,
            status: "error",
            restaurants: [],
            message: "We couldn’t load restaurants right now. Please try again.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [city, retryKey]);

  const loading = Boolean(city.trim()) &&
    (result.city !== city || result.status === "loading");
  const error = !city.trim()
    ? "Your session doesn’t include a delivery city. Log out and create a new session with your city."
    : result.city === city && result.status === "error"
      ? result.message ?? "We couldn’t load restaurants right now."
      : "";
  const visibleRestaurants = useMemo(() => {
    const restaurants = result.city === city ? result.restaurants : [];
    const term = search.trim().toLocaleLowerCase();
    if (!term) return restaurants;

    return restaurants.filter((restaurant) =>
      restaurant.name.toLocaleLowerCase().includes(term) ||
      restaurant.cuisine.some((cuisine) => cuisine.toLocaleLowerCase().includes(term))
    );
  }, [city, result, search]);

  return (
    <section className="restaurants-page" aria-labelledby="restaurants-title">
      <div className="restaurants-page__inner">
        <div className="restaurants-intro">
          <div>
            <p className="section-eyebrow">Made for your city</p>
            <h2 className="page-heading" id="restaurants-title">
              Restaurants in {city || "your city"}
            </h2>
            <p className="page-subtitle">
              Choose a restaurant and Genie will help you explore its menu using your saved food preferences.
            </p>
          </div>
          <div className="restaurants-count" aria-live="polite">
            {!loading && !error && `${visibleRestaurants.length} ${visibleRestaurants.length === 1 ? "place" : "places"}`}
          </div>
        </div>

        <label className="restaurant-search">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">Search restaurants or cuisine</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search restaurant or cuisine"
            type="search"
          />
          {search && (
            <button
              type="button"
              className="icon-button"
              aria-label="Clear search"
              onClick={() => setSearch("")}
            >
              <X size={17} />
            </button>
          )}
        </label>

        {error && (
          <div className="notice notice--error" role="alert">
            <span>{error}</span>
            {city.trim() && (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setRetryKey((key) => key + 1)}
              >
                Try again
              </button>
            )}
          </div>
        )}

        {loading && (
          <div className="restaurant-grid" aria-label="Loading restaurants">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="restaurant-card restaurant-card--loading" key={index} aria-hidden="true">
                <div className="restaurant-card__visual skeleton" />
                <div className="restaurant-card__body">
                  <div className="skeleton restaurant-skeleton-line" />
                  <div className="skeleton restaurant-skeleton-line restaurant-skeleton-line--short" />
                  <div className="skeleton restaurant-skeleton-line restaurant-skeleton-line--action" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && visibleRestaurants.length === 0 && (
          <div className="empty-state restaurants-empty">
            <span className="empty-state__icon"><Search size={23} /></span>
            <h3>{search ? "No matches found" : "No restaurants available"}</h3>
            <p>
              {search
                ? "Try a different restaurant name or cuisine."
                : `There aren’t any restaurants to show for ${city} right now.`}
            </p>
            {search && (
              <button type="button" className="button button--secondary" onClick={() => setSearch("")}>Clear search</button>
            )}
          </div>
        )}

        {!loading && !error && visibleRestaurants.length > 0 && (
          <div className="restaurant-grid">
            {visibleRestaurants.map((restaurant) => (
              <button
                key={restaurant.id}
                type="button"
                className="restaurant-card"
                onClick={() => onSelectRestaurant(restaurant.name, restaurant.id)}
                aria-label={`Ask Genie to show the menu at ${restaurant.name}`}
              >
                <span className="restaurant-card__visual" aria-hidden="true">
                  <span className="restaurant-card__dish-icon"><Utensils size={25} /></span>
                </span>
                <span className="restaurant-card__body">
                  <span className="restaurant-card__title-row">
                    <span className="restaurant-card__name">{restaurant.name}</span>
                    {restaurant.rating !== null && (
                      <span className="restaurant-rating">
                        <Star size={14} fill="currentColor" aria-hidden="true" />
                        {restaurant.rating.toFixed(1)}
                      </span>
                    )}
                  </span>
                  <span className="restaurant-card__meta">
                    {restaurant.cuisine.length > 0
                      ? restaurant.cuisine.join(" · ")
                      : "Cuisine details unavailable"}
                  </span>
                  <span className="restaurant-card__footer">
                    {restaurant.dishCount !== null && (
                      <span>{restaurant.dishCount} menu {restaurant.dishCount === 1 ? "item" : "items"}</span>
                    )}
                    <span className="restaurant-card__action">
                      View with Genie <ArrowUpRight size={16} aria-hidden="true" />
                    </span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
