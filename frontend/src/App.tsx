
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

function AuthenticatedApp({
  onLogout,
}: {
  onLogout: () => void;
}) {
  const { refreshCart } = useCart();

  const [activeSection, setActiveSection] =
    useState<AppSection>("assistant");

  const [chatSession, setChatSession] = useState(0);

  const [pendingPrompt, setPendingPrompt] = useState<{
    id: number;
    text: string;
  } | null>(null);

  // Read the city selected during user setup.
  const city = getStoredUserProfile()?.city ?? "";

  useEffect(() => {
    refreshCart().catch((error) => {
      console.error("Unable to load cart:", error);
    });
  }, [refreshCart]);

  // Start a completely new conversation.
  const handleNewChat = () => {
    localStorage.removeItem("twiggy_chat_history");

    setChatSession((current) => current + 1);
    setPendingPrompt(null);
    setActiveSection("assistant");
  };

  // Open the selected restaurant in Genie.
  const handleSelectRestaurant = (
    restaurantName: string,
    restaurantId: string
  ) => {
    setPendingPrompt({
      id: Date.now(),
      text: `Show me the menu for ${restaurantName}. Restaurant ID: ${restaurantId}. Only use this restaurant's menu.`,
    });

    setActiveSection("assistant");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onNewChat={handleNewChat}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <Header onLogout={onLogout} />

        {/* Keep ChatWindow mounted so navigation does not destroy chat state. */}
        <div
          className={
            activeSection === "assistant"
              ? "flex min-h-0 flex-1"
              : "hidden"
          }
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
      </main>

      {/* Shared cart remains available across sections. */}
      <CartPanel />
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(
    isAuthenticated()
  );

  const handleLogout = () => {
    logoutUser();
    setAuthenticated(false);
  };

  if (!authenticated) {
    return (
      <UserSetup
        onSuccess={() => setAuthenticated(true)}
      />
    );
  }

  return (
    <CartProvider>
      <AuthenticatedApp onLogout={handleLogout} />
    </CartProvider>
  );
}
