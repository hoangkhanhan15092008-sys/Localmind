import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { NavTab } from '../types';

interface HeaderProps {
  activeTab: NavTab;
  savedCount: number;
  onNavigate: (tab: NavTab) => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'planner', label: 'AI Lịch trình' },
  { id: 'map', label: 'Bản đồ' },
  { id: 'places', label: 'Địa điểm' },
  { id: 'saved', label: 'Đã lưu' },
  { id: 'feedback', label: 'Góp ý' },
];

export function Header({ activeTab, savedCount, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCD3C2]/90 bg-[#F7F3EB]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="font-display shrink-0 cursor-pointer text-xl font-semibold tracking-tight text-[#1C2A23] whitespace-nowrap transition-opacity hover:opacity-80"
        >
          LocalMind Huế
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative shrink-0 cursor-pointer py-1.5 text-sm whitespace-nowrap transition-colors ${
                  isActive
                    ? 'font-semibold text-[#1C2A23]'
                    : 'font-medium text-[#625A4E] hover:text-[#1C2A23]'
                }`}
              >
                {item.label}
                {item.id === 'saved' && savedCount > 0 && (
                  <span className="ml-1 text-xs font-medium text-[#B55331] tabular-nums">
                    ({savedCount})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#B55331]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (desktop) + mobile menu toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => handleSelect('planner')}
            className="hidden shrink-0 cursor-pointer rounded-md bg-[#283B32] px-4 py-2 text-xs font-semibold text-[#FDFBF7] whitespace-nowrap transition-colors hover:bg-[#1C2A23] md:inline-flex"
          >
            Lập lịch trình
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DCD3C2] bg-[#FDFBF7] text-[#1C2A23] transition-colors hover:bg-[#EDE7DA] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="border-t border-[#DCD3C2] bg-[#FDFBF7] px-5 py-3 md:hidden"
        >
          <div className="flex flex-col divide-y divide-[#EDE7DA]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-between py-2.5 text-left text-sm transition-colors ${
                    isActive ? 'font-semibold text-[#B55331]' : 'font-medium text-[#252320]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'saved' && savedCount > 0 && (
                    <span className="text-xs font-semibold text-[#B55331] tabular-nums">
                      {savedCount} mục
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
