
import { useState } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import CartPanel from "./components/CartPanel";
import UserSetup from "./components/UserSetup";
import { isAuthenticated } from "./services/auth";

import { useEffect } from "react";
import { CartProvider, useCart } from "./context/CartContext";

function AuthenticatedApp() {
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
        <ChatWindow />
      </main>
      <CartPanel />
    </div>
  );
}


function App() {
  const [authenticated, setAuthenticated] = useState(isAuthenticated());

  if (!authenticated) {
    return (
      <UserSetup onSuccess={() => setAuthenticated(true)} />
    );
  }

  return (
  <CartProvider>
    <AuthenticatedApp />
  </CartProvider>
);
}

export default App;
