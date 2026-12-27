import {
  MessageSquareText,
  Plus,
  Settings2,
  Utensils,
} from "lucide-react";

export type AppSection = "assistant" | "restaurants" | "settings";

type Props = {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onNewChat: () => void;
};

const navigation: Array<{
  id: AppSection;
  label: string;
  icon: typeof MessageSquareText;
}> = [
  { id: "assistant", label: "Genie", icon: MessageSquareText },
  { id: "restaurants", label: "Restaurants", icon: Utensils },
  { id: "settings", label: "Preferences", icon: Settings2 },
];

export default function Sidebar({ activeSection, onNavigate, onNewChat }: Props) {
  const navButton = (item: (typeof navigation)[number], mobile = false) => {
    const Icon = item.icon;
    const active = activeSection === item.id;

    return (
      <button
        key={item.id}
        type="button"
        className={`nav-item${active ? " is-active" : ""}${mobile ? " nav-item--mobile" : ""}`}
        onClick={() => onNavigate(item.id)}
        aria-current={active ? "page" : undefined}
      >
        <Icon size={19} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <>
      <aside className="app-sidebar" aria-label="Main navigation">
        <button type="button" className="brand-lockup" onClick={() => onNavigate("assistant")}>
          <span className="brand-mark" aria-hidden="true"><Utensils size={20} /></span>
          <span className="brand-name">twiggy<span>genie</span></span>
        </button>

        <button type="button" className="button button--primary sidebar-new-chat" onClick={onNewChat}>
          <Plus size={18} aria-hidden="true" />
          Start a new chat
        </button>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-navigation">
          {navigation.map((item) => navButton(item))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note-icon" aria-hidden="true"><Utensils size={16} /></div>
          <div>
            <p>Thoughtful food choices</p>
            <span>Your preferences stay in view.</span>
          </div>
        </div>
      </aside>

      <nav className="mobile-navigation" aria-label="Mobile navigation">
        {navigation.map((item) => navButton(item, true))}
      </nav>
    </>
  );
}
