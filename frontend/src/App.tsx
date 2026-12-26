import { useEffect, useState } from "react";
import Sidebar, { type AppSection } from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import Header from "./components/Header";
import UserSetup from "./components/UserSetup";
import RestaurantsPage from "./components/RestaurantsPage";
import SettingsPage from "./components/SettingsPage";
import { isAuthenticated, logoutUser } from "./services/auth";
import { CartProvider } from "./context/CartContext";
import { useCart } from "./context/useCart";

function AuthenticatedApp({ onLogout }: { onLogout: () => void }) {
  const { refreshCart } = useCart();
  const [activeSection, setActiveSection] = useState<AppSection>("assistant");
  const [chatSession, setChatSession] = useState(0);

  useEffect(() => {
    refreshCart().catch((error) => console.error("Unable to load cart:", error));
  }, [refreshCart]);

  const handleNewChat = () => {
    setChatSession((current) => current + 1);
    setActiveSection("assistant");
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar activeSection={activeSection} onNavigate={setActiveSection} onNewChat={handleNewChat} />
      <main className="flex min-w-0 flex-1 flex-col">
        <Header onLogout={onLogout} />
        {activeSection === "assistant" && <ChatWindow key={chatSession} />}
        {activeSection === "restaurants" && <RestaurantsPage />}
        {activeSection === "settings" && <SettingsPage />}
      </main>
      <CartPanel />
    </div>
  );
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(isAuthenticated());
  const handleLogout = () => { logoutUser(); setAuthenticated(false); };
  if (!authenticated) return <UserSetup onSuccess={() => setAuthenticated(true)} />;
  return <CartProvider><AuthenticatedApp onLogout={handleLogout} /></CartProvider>;
}
