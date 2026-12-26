
import { useEffect, useState } from "react";

import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
// import Header from "./components/Header";
import UserSetup from "./components/UserSetup";

import {
  isAuthenticated,
  logoutUser,
} from "./services/auth";

import {
  CartProvider,
  useCart,
} from "./context/CartContext";

function AuthenticatedApp({
  onLogout,
}: {
  onLogout: () => void;
}) {
  const { refreshCart } = useCart();

  useEffect(() => {
    refreshCart().catch((error) => {
      console.error("Unable to load cart:", error);
    });
  }, [refreshCart]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* <Header onLogout={onLogout} /> */}
        <ChatWindow />
      </main>

      <CartPanel />
    </div>
  );
}

function App() {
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

export default App;
