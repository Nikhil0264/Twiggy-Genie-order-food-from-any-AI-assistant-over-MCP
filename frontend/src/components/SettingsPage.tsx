import { MapPin, ShieldCheck, Wallet, Utensils } from "lucide-react";
import { getStoredUserProfile } from "../services/auth";
import { formatCurrency } from "../utils/format";

const dietLabels: Record<string, string> = {
  veg: "Vegetarian",
  nonveg: "Non-vegetarian",
  jain: "Jain",
  eggetarian: "Eggetarian",
};

export default function SettingsPage() {
  const profile = getStoredUserProfile();

  return (
    <section className="settings-page" aria-labelledby="settings-title">
      <div className="settings-page__inner">
        <div className="settings-intro">
          <p className="section-eyebrow">The details behind your recommendations</p>
          <h2 className="page-heading" id="settings-title">Your preferences</h2>
          <p className="page-subtitle">
            Genie uses these saved choices when searching menus and preparing an order preview.
          </p>
        </div>

        {!profile ? (
          <div className="empty-state">
            <span className="empty-state__icon"><Utensils size={23} /></span>
            <h3>Preferences unavailable</h3>
            <p>Your saved profile could not be read. Log out and create a new session to continue.</p>
          </div>
        ) : (
          <div className="settings-grid">
            <article className="settings-card">
              <div className="settings-card__icon"><MapPin size={19} /></div>
              <div className="settings-card__body">
                <h3>Delivery details</h3>
                <dl className="profile-facts">
                  <div><dt>City</dt><dd>{profile.city}</dd></div>
                  <div><dt>Address</dt><dd>{profile.address}</dd></div>
                  <div><dt>Distance estimate</dt><dd>{profile.latitude != null && profile.longitude != null ? "Coordinates provided" : "Coordinates not provided"}</dd></div>
                </dl>
              </div>
            </article>

            <article className="settings-card">
              <div className="settings-card__icon"><Utensils size={19} /></div>
              <div className="settings-card__body">
                <h3>Food preference</h3>
                <dl className="profile-facts">
                  <div><dt>Diet</dt><dd>{dietLabels[profile.diet] ?? profile.diet}</dd></div>
                  <div><dt>Default budget</dt><dd>{formatCurrency(profile.budget)}</dd></div>
                </dl>
              </div>
            </article>

            <article className="settings-card settings-card--wide">
              <div className="settings-card__icon"><ShieldCheck size={19} /></div>
              <div className="settings-card__body">
                <h3>Allergens to avoid</h3>
                {profile.allergens.length > 0 ? (
                  <ul className="profile-tags">
                    {profile.allergens.map((allergen) => <li key={allergen}>{allergen}</li>)}
                  </ul>
                ) : (
                  <p className="settings-card__note">No allergens were selected for this session.</p>
                )}
              </div>
            </article>

            <div className="notice notice--info settings-note">
              <Wallet size={17} aria-hidden="true" />
              <span>Preferences can’t be edited in this view. Log out from the top bar and create a new session with updated details.</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
