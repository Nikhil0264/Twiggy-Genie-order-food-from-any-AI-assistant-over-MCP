import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  Check,
  ChefHat,
  CircleCheck,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  Utensils,
} from "lucide-react";

import {
  createUserSession,
  type UserProfile,
} from "../services/auth";

type Props = {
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

export default function UserSetup({ onSuccess }: Props) {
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setError("");

    const hasLatitude = latitude.trim() !== "";
    const hasLongitude = longitude.trim() !== "";
    if (hasLatitude !== hasLongitude) {
      setError("Enter both delivery coordinates, or leave both blank.");
      return;
    }

    const parsedLatitude = hasLatitude ? Number(latitude) : undefined;
    const parsedLongitude = hasLongitude ? Number(longitude) : undefined;
    if (
      (parsedLatitude !== undefined &&
        (!Number.isFinite(parsedLatitude) || parsedLatitude < -90 || parsedLatitude > 90)) ||
      (parsedLongitude !== undefined &&
        (!Number.isFinite(parsedLongitude) || parsedLongitude < -180 || parsedLongitude > 180))
    ) {
      setError("Check the latitude and longitude and try again.");
      return;
    }

    if (
      !AVAILABLE_CITIES.includes(city) ||
      !address.trim() ||
      !Number.isFinite(budget) ||
      budget <= 0 ||
      budget > 100000
    ) {
      setError("Complete each required field with a valid value.");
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
    } catch (sessionError) {
      console.error("Session creation error:", sessionError);
      setError("We couldn’t create your session. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="setup-page">
      <section className="setup-story" aria-label="Twiggy Genie">
        <a className="brand-lockup setup-brand" href="/" aria-label="Twiggy Genie home">
          <span className="brand-mark" aria-hidden="true"><Utensils size={20} /></span>
          <span className="brand-name">twiggy<span>genie</span></span>
        </a>

        <div className="setup-story__content">
          <p className="section-eyebrow">Good food, your way</p>
          <h1>Make every choice feel like yours.</h1>
          <p className="setup-story__copy">
            Set your food preferences once. Genie uses them while helping you discover menus and review your cart.
          </p>

          <div className="setup-benefits">
            <div className="setup-benefit">
              <span><MapPin size={18} /></span>
              <div><strong>Your city and address</strong><small>For restaurants and delivery estimates.</small></div>
            </div>
            <div className="setup-benefit">
              <span><ChefHat size={18} /></span>
              <div><strong>Your diet and budget</strong><small>Keep suggestions aligned with your choices.</small></div>
            </div>
            <div className="setup-benefit">
              <span><ShieldCheck size={18} /></span>
              <div><strong>Allergens to avoid</strong><small>Saved with this food session.</small></div>
            </div>
          </div>
        </div>

        <div className="setup-story__footer">
          <CircleCheck size={16} aria-hidden="true" />
          <span>Order details are reviewed with you before placement.</span>
        </div>
      </section>

      <section className="setup-main">
        <form className="setup-card" onSubmit={handleSubmit}>
          <div className="setup-card__heading">
            <p className="section-eyebrow">A few details first</p>
            <h2>Personalize your session</h2>
            <p>Your information helps Genie keep recommendations relevant to you.</p>
          </div>

          <div className="setup-fields-grid">
            <div className="setup-field">
              <label className="field-label" htmlFor="city">Your city</label>
              <select
                id="city"
                required
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="field-control"
              >
                {AVAILABLE_CITIES.map((availableCity) => (
                  <option key={availableCity} value={availableCity}>{availableCity}</option>
                ))}
              </select>
            </div>

            <div className="setup-field">
              <label className="field-label" htmlFor="diet">Dietary preference</label>
              <select
                id="diet"
                value={diet}
                onChange={(event) => setDiet(event.target.value as UserProfile["diet"])}
                className="field-control"
              >
                <option value="veg">Vegetarian</option>
                <option value="nonveg">Non-vegetarian</option>
                <option value="jain">Jain</option>
                <option value="eggetarian">Eggetarian</option>
              </select>
            </div>
          </div>

          <div className="setup-field">
            <label className="field-label" htmlFor="address">Delivery address</label>
            <textarea
              id="address"
              required
              maxLength={500}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="field-control field-control--textarea"
              placeholder="Apartment, street, area or landmark"
              rows={3}
            />
          </div>

          <details className="coordinates-details">
            <summary><MapPin size={16} /> Add delivery coordinates <span>Optional</span></summary>
            <p className="field-hint">Both values are needed to calculate distance-based delivery estimates.</p>
            <div className="setup-fields-grid setup-fields-grid--coordinates">
              <div className="setup-field">
                <label className="field-label" htmlFor="latitude">Latitude</label>
                <input
                  id="latitude"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={latitude}
                  onChange={(event) => setLatitude(event.target.value)}
                  className="field-control"
                  placeholder="Latitude"
                />
              </div>
              <div className="setup-field">
                <label className="field-label" htmlFor="longitude">Longitude</label>
                <input
                  id="longitude"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={longitude}
                  onChange={(event) => setLongitude(event.target.value)}
                  className="field-control"
                  placeholder="Longitude"
                />
              </div>
            </div>
          </details>

          <fieldset className="allergen-fieldset">
            <legend>Allergens to avoid</legend>
            <p className="field-hint">Choose any that should be excluded from recommendations.</p>
            <div className="allergen-options">
              {AVAILABLE_ALLERGENS.map((allergen) => {
                const checked = allergens.includes(allergen);
                return (
                  <label className={`allergen-option${checked ? " is-selected" : ""}`} key={allergen}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAllergen(allergen)}
                      disabled={loading}
                    />
                    <span className="allergen-option__check" aria-hidden="true">{checked && <Check size={13} />}</span>
                    <span>{allergen}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="setup-field setup-budget-field">
            <label className="field-label" htmlFor="budget">Default food budget</label>
            <div className="budget-input-wrap">
              <span aria-hidden="true">INR</span>
              <input
                id="budget"
                type="number"
                min="1"
                max="100000"
                step="1"
                required
                value={budget}
                onChange={(event) => setBudget(Number(event.target.value))}
                className="field-control"
              />
            </div>
          </div>

          {error && <div className="notice notice--error" role="alert">{error}</div>}

          <button
            type="submit"
            disabled={loading || !city || !address.trim() || !Number.isFinite(budget) || budget <= 0 || budget > 100000}
            className="button button--primary setup-submit"
          >
            {loading ? <LoaderCircle size={18} className="spin" /> : <ArrowRight size={18} />}
            {loading ? "Creating your session…" : "Continue to Genie"}
          </button>
          <p className="setup-footnote">Your food profile is used for this session’s restaurant and order requests.</p>
        </form>
      </section>
    </main>
  );
}
