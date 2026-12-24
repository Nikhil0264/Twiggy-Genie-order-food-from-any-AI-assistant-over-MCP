
import { ShoppingCart } from "lucide-react";

export default function CartPanel() {
  return (
    <aside className="hidden w-80 flex-col border-l bg-white p-5 xl:flex">
      <div className="mb-6 flex items-center gap-2">
        <ShoppingCart className="text-orange-500" />
        <h2 className="text-lg font-semibold">Your Cart</h2>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <ShoppingCart size={42} className="mb-3 text-slate-300" />

        <p className="font-medium text-slate-700">Your cart is empty</p>

        <p className="mt-1 text-sm text-slate-400">
          Add delicious dishes through the AI assistant.
        </p>
      </div>

      <div className="border-t pt-4">
        <div className="mb-3 flex justify-between text-sm">
          <span className="text-slate-500">Subtotal</span>
          <span className="font-semibold">₹0</span>
        </div>

        <button
          disabled
          className="w-full rounded-xl bg-slate-200 p-3 font-semibold text-slate-400"
        >
          Preview Order
        </button>
      </div>
    </aside>
  );
}
