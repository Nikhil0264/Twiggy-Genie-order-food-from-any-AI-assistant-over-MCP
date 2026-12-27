import { useEffect, useState } from "react";

import Sidebar, { type AppSection } from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import Header from "./components/Header";
import UserSetup from "./components/UserSetup";
import RestaurantsPage from "./components/RestaurantsPage";
import SettingsPage from "./components/SettingsPage";

import {
  getStoredUserProfile,
  isAuthenticated,
  logoutUser,
} from "./services/auth";

import { CartProvider } from "./context/CartContext";
import { useCart } from "./context/useCart";

function AuthenticatedApp({ onLogout }: { onLogout: () => void }) {
  const { refreshCart } = useCart();
  const [activeSection, setActiveSection] = useState<AppSection>("assistant");
  const [chatSession, setChatSession] = useState(0);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const city = getStoredUserProfile()?.city ?? "";

  useEffect(() => {
    void refreshCart().catch((error) => {
      console.error("Unable to load cart:", error);
    });
  }, [refreshCart]);

  const handleNewChat = () => {
    localStorage.removeItem("twiggy_chat_history");
    setChatSession((current) => current + 1);
    setPendingPrompt(null);
    setActiveSection("assistant");
  };

  const handleSelectRestaurant = (restaurantName: string, restaurantId: string) => {
    setPendingPrompt({
      id: Date.now(),
      text: `Show me the menu for ${restaurantName}. Restaurant ID: ${restaurantId}. Only use this restaurant's menu.`,
    });
    setActiveSection("assistant");
  };

  const handleReviewCart = () => {
    setPendingPrompt({
      id: Date.now(),
      text: "Please create and show me an order preview for my current cart. Do not place the order; wait for my explicit confirmation.",
    });
    setActiveSection("assistant");
    setMobileCartOpen(false);
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onNewChat={handleNewChat}
      />

      <main className="app-main">
        <Header
          activeSection={activeSection}
          city={city}
          onLogout={onLogout}
          onNewChat={handleNewChat}
          onOpenCart={() => setMobileCartOpen(true)}
        />

        <div className="app-content">
          <div
            className={`app-view app-view--assistant${activeSection === "assistant" ? " is-visible" : " is-hidden"}`}
            aria-hidden={activeSection !== "assistant"}
          >
            <ChatWindow
              key={chatSession}
              initialPrompt={pendingPrompt}
              onInitialPromptConsumed={() => setPendingPrompt(null)}
            />
          </div>

          {activeSection === "restaurants" && (
            <RestaurantsPage
              city={city}
              onSelectRestaurant={handleSelectRestaurant}
            />
          )}

          {activeSection === "settings" && <SettingsPage />}
        </div>
      </main>

      <CartPanel
        mobileOpen={mobileCartOpen}
        onClose={() => setMobileCartOpen(false)}
        onBrowse={() => {
          setMobileCartOpen(false);
          setActiveSection("restaurants");
        }}
        onReview={handleReviewCart}
      />
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(isAuthenticated());

  const handleLogout = () => {
    logoutUser();
    setAuthenticated(false);
  };

  if (!authenticated) {
    return <UserSetup onSuccess={() => setAuthenticated(true)} />;
  }

  return (
    <CartProvider>
      <AuthenticatedApp onLogout={handleLogout} />
    </CartProvider>
  );
}
