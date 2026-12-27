import {
  LogOut,
  MapPin,
  MessageSquarePlus,
  ShoppingBag,
} from "lucide-react";
import type { AppSection } from "./Sidebar";
import { useCart } from "../context/useCart";

type Props = {
  activeSection: AppSection;
  city: string;
  onLogout: () => void;
  onNewChat: () => void;
  onOpenCart: () => void;
};

const sectionContent: Record<AppSection, { title: string; subtitle: string }> = {
  assistant: {
    title: "Your food, thoughtfully chosen",
    subtitle: "Tell Genie what you’re in the mood for.",
  },
  restaurants: {
    title: "Find your next favourite",
    subtitle: "Restaurants available for your profile and city.",
  },
  settings: {
    title: "Your preferences",
    subtitle: "The details Genie uses to make safer suggestions.",
  },
};

export default function Header({
  activeSection,
  city,
  onLogout,
  onNewChat,
  onOpenCart,
}: Props) {
  const { items } = useCart();
  const cartCount = items.reduce((total, item) => total + item.quantity, 0);
  const section = sectionContent[activeSection];

  return (
    <header className="app-header">
      <div className="header-heading">
        <p className="header-kicker">{activeSection === "assistant" ? "TWIGGY GENIE" : "YOUR FOOD SPACE"}</p>
        <h1>{section.title}</h1>
        <p className="header-subtitle">{section.subtitle}</p>
      </div>

      <div className="header-actions">
        {city && (
          <div className="header-location" aria-label={`Delivery city: ${city}`}>
            <MapPin size={16} aria-hidden="true" />
            <span>{city}</span>
          </div>
        )}

        <button
          type="button"
          className="icon-button header-new-chat"
          onClick={onNewChat}
          aria-label="Start a new chat"
          title="New chat"
        >
          <MessageSquarePlus size={19} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="header-cart-button"
          onClick={onOpenCart}
          aria-label={cartCount ? `Open cart, ${cartCount} items` : "Open cart"}
        >
          <ShoppingBag size={18} aria-hidden="true" />
          <span className="header-cart-label">Cart</span>
          <span className="header-cart-count" aria-hidden="true">{cartCount}</span>
        </button>

        <button
          type="button"
          className="icon-button header-logout"
          onClick={onLogout}
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
