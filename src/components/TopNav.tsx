import { Upload } from "lucide-react";
import type { AppView } from "../types/studio";

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onUploadClick: () => void;
  historyCount: number;
}

export function TopNav({ activeView, onNavigate, onUploadClick, historyCount }: TopNavProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: "studio", label: "Studio" },
    {
      id: "history",
      label: historyCount > 0 ? `History (${historyCount})` : "History",
    },
    { id: "guide", label: "Guide" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E1DA] bg-[#F6F6F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4 md:px-10">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("studio")}
          className="font-display text-xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F6F3]"
        >
          Helios Studio
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="flex items-center gap-6 md:gap-8 text-sm font-medium">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] ${
                  isActive
                    ? "text-[#141413]"
                    : "text-[#5C5B57] hover:text-[#141413]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-[#141413]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C2B28] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141413] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F6F6F3]"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Upload Photo</span>
          </button>
        </div>
      </div>
    </header>
  );
}
