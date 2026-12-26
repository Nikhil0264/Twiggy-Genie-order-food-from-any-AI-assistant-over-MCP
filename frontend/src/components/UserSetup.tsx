
import { useState } from "react";
import type { FormEvent } from "react";

import {
  createUserSession,
  type UserProfile,
} from "../services/auth";

type UserSetupProps = {
  onSuccess: () => void;
};

const AVAILABLE_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Pune",
];

const AVAILABLE_ALLERGENS = [
  "peanuts",
  "milk",
  "gluten",
  "soy",
  "tree nuts",
  "shellfish",
];

export default function UserSetup({ onSuccess }: UserSetupProps) {
  const [diet, setDiet] = useState<UserProfile["diet"]>("veg");
  const [city, setCity] = useState("Mumbai");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [budget, setBudget] = useState(500);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function toggleAllergen(value: string) {
    setAllergens((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value]
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");

    const hasLatitude = latitude.trim() !== "";
    const hasLongitude = longitude.trim() !== "";

    if (hasLatitude !== hasLongitude) {
      setError(
        "Please enter both latitude and longitude, or leave both blank."
      );
      return;
    }

    const parsedLatitude = hasLatitude
      ? Number(latitude)
      : undefined;

    const parsedLongitude = hasLongitude
      ? Number(longitude)
      : undefined;

    if (
      (parsedLatitude !== undefined &&
        (!Number.isFinite(parsedLatitude) ||
          parsedLatitude < -90 ||
          parsedLatitude > 90)) ||
      (parsedLongitude !== undefined &&
        (!Number.isFinite(parsedLongitude) ||
          parsedLongitude < -180 ||
          parsedLongitude > 180))
    ) {
      setError("Please enter valid geographic coordinates.");
      return;
    }

    if (
      !AVAILABLE_CITIES.includes(city) ||
      !address.trim() ||
      !Number.isFinite(budget) ||
      budget <= 0 ||
      budget > 100000
    ) {
      setError("Please enter valid profile information.");
      return;
    }

    setLoading(true);

    try {
      const profile: UserProfile = {
        diet,
        allergens,
        city: city.trim(),
        budget,
        address: address.trim(),
        latitude: parsedLatitude,
        longitude: parsedLongitude,
      };

      await createUserSession(profile);
      onSuccess();
    } catch (err) {
      console.error("Session creation error:", err);

      setError(
        "Unable to create your session. Please check your backend connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg space-y-5 rounded-2xl border bg-white p-7 shadow-sm"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold text-orange-600">
            Twiggy Genie
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Let's personalize your food experience.
          </p>
        </div>

        <div>
          <label
            htmlFor="city"
            className="mb-2 block text-sm font-medium"
          >
            Your city
          </label>

          <select
            id="city"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            {AVAILABLE_CITIES.map((availableCity) => (
              <option key={availableCity} value={availableCity}>
                {availableCity}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="address"
            className="mb-2 block text-sm font-medium"
          >
            Delivery address
          </label>

          <textarea
            id="address"
            required
            maxLength={500}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border p-3"
            placeholder="Flat, building, street, area and landmark"
            rows={3}
          />
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">
            Delivery coordinates (optional)
          </h3>

          <div>
            <label
              htmlFor="latitude"
              className="mb-2 block text-sm font-medium"
            >
              Latitude
            </label>

            <input
              id="latitude"
              type="number"
              step="any"
              min="-90"
              max="90"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Example: 19.0760"
            />
          </div>

          <div>
            <label
              htmlFor="longitude"
              className="mb-2 block text-sm font-medium"
            >
              Longitude
            </label>

            <input
              id="longitude"
              type="number"
              step="any"
              min="-180"
              max="180"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Example: 72.8777"
            />
          </div>

          <p className="text-xs text-slate-500">
            Enter both coordinates to enable distance-based delivery
            estimates. You can leave both blank for now.
          </p>
        </div>

        <div>
          <label
            htmlFor="diet"
            className="mb-2 block text-sm font-medium"
          >
            Dietary preference
          </label>

          <select
            id="diet"
            value={diet}
            onChange={(e) =>
              setDiet(e.target.value as UserProfile["diet"])
            }
            className="w-full rounded-lg border p-3"
          >
            <option value="veg">Vegetarian</option>
            <option value="nonveg">Non-vegetarian</option>
            <option value="jain">Jain</option>
            <option value="eggetarian">Eggetarian</option>
          </select>
        </div>

        <div>
          <p className="mb-2 block text-sm font-medium">
            Allergens to avoid
          </p>

          <div className="grid grid-cols-2 gap-3">
            {AVAILABLE_ALLERGENS.map((allergen) => (
              <label
                key={allergen}
                className="flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={allergens.includes(allergen)}
                  onChange={() => toggleAllergen(allergen)}
                  disabled={loading}
                />

                {allergen}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="budget"
            className="mb-2 block text-sm font-medium"
          >
            Food budget (₹)
          </label>

          <input
            id="budget"
            type="number"
            min="1"
            max="100000"
            step="1"
            required
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="w-full rounded-lg border p-3"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={
            loading ||
            !city ||
            !address.trim() ||
            !Number.isFinite(budget) ||
            budget <= 0 ||
            budget > 100000
          }
          className="w-full rounded-xl bg-orange-500 p-3 font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Creating session..." : "Start ordering"}
        </button>
      </form>
    </div>
  );
}
