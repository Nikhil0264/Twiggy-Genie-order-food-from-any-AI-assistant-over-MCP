
import Header from "./Header";
import ChatInput from "./ChatInput";

export default function ChatWindow() {
  return (
    <>
      <Header />

      <section className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6">
        <div className="max-w-xl text-center">
          <div className="mb-5 text-5xl">🍽️</div>

          <h2 className="mb-3 text-3xl font-bold text-slate-800">
            What are you craving today?
          </h2>

          <p className="text-slate-500">
            Tell Twiggy Genie what you want to eat.
            I'll find restaurants, explore menus and help you order.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {["Find dosa", "Veg food under ₹300", "Show restaurants nearby"].map(
              (item) => (
                <button
                  key={item}
                  className="rounded-full border bg-white px-4 py-2 text-sm text-slate-600 hover:border-orange-400"
                >
                  {item}
                </button>
              )
            )}
          </div>
        </div>
      </section>

      <ChatInput />
    </>
  );
}
