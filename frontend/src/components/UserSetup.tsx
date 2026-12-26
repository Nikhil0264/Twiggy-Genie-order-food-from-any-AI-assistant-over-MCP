
import { useState } from "react";
import {
  createUserSession,
  type UserProfile,
} from "../services/auth";

type UserSetupProps = {
  onSuccess: () => void;
};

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

  const availableAllergens = [
    "peanuts",
    "milk",
    "gluten",
    "soy",
    "tree nuts",
    "shellfish",
  ];

  function toggleAllergen(value: string) {
    setAllergens((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const hasLatitude = latitude.trim() !== "";
    const hasLongitude = longitude.trim() !== "";

    if (hasLatitude !== hasLongitude) {
      setError("Please enter both latitude and longitude, or leave both blank.");
      return;
    }

    const parsedLatitude = hasLatitude ? Number(latitude) : undefined;
    const parsedLongitude = hasLongitude ? Number(longitude) : undefined;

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

    if (!city.trim() || !address.trim() || budget <= 0) {
      setError("Please complete all required profile fields.");
      return;
    }

    setLoading(true);

    try {
      const profile = {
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
      setError(
        "Unable to create your session. Check your backend connection."
      );
      console.error(err);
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
          <label className="mb-2 block text-sm font-medium">
            Your city
          </label>
          <input
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-lg border p-3"
            placeholder="Enter your city"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Delivery address
          </label>
          <textarea
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-lg border p-3"
            placeholder="Flat, building, street, area and landmark"
            rows={3}
          />
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Delivery latitude (optional)
            </label>
            <input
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
            <label className="mb-2 block text-sm font-medium">
              Delivery longitude (optional)
            </label>
            <input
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
          <label className="mb-2 block text-sm font-medium">
            Dietary preference
          </label>
          <select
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
          <label className="mb-2 block text-sm font-medium">
            Allergens to avoid
          </label>

          <div className="grid grid-cols-2 gap-3">
            {availableAllergens.map((allergen) => (
              <label
                key={allergen}
                className="flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={allergens.includes(allergen)}
                  onChange={() => toggleAllergen(allergen)}
                />
                {allergen}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Food budget (₹)
          </label>
          <input
            type="number"
            min="1"
            max="100000"
            required
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value))}
            className="w-full rounded-lg border p-3"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <button
          type="submit"
          disabled={
            loading ||
            !city.trim() ||
            !address.trim() ||
            budget <= 0
          }
          className="w-full rounded-xl bg-orange-500 p-3 font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {loading ? "Creating session..." : "Start ordering"}
        </button>
      </form>
    </div>
  );
}
