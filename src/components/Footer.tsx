import type { NavTab } from '../types';

interface FooterProps {
  onNavigate: (tab: NavTab) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-[#DCD3C2] bg-[#EFE9DD]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-display text-lg font-semibold text-[#1C2A23]">
            LocalMind Huế
          </p>
          <p className="mt-1 text-sm text-[#625A4E]">
            Hệ thống khám phá ẩm thực, di sản và lưu trú tại cố đô Huế.
          </p>
        </div>

        <nav aria-label="Liên kết chân trang" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#625A4E]">
          <button type="button" onClick={() => onNavigate('home')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            Trang chủ
          </button>
          <button type="button" onClick={() => onNavigate('planner')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            AI Lịch trình
          </button>
          <button type="button" onClick={() => onNavigate('map')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            Bản đồ &amp; Google Maps
          </button>
          <button type="button" onClick={() => onNavigate('places')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            Danh sách địa điểm
          </button>
          <button type="button" onClick={() => onNavigate('saved')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            Đã lưu
          </button>
          <button type="button" onClick={() => onNavigate('feedback')} className="cursor-pointer transition-colors hover:text-[#1C2A23]">
            Góp ý cải thiện
          </button>
        </nav>
      </div>

      <div className="border-t border-[#DCD3C2]/70 px-5 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 text-xs text-[#625A4E] sm:flex-row sm:items-center sm:justify-between">
          <p>Dữ liệu gồm 26 địa điểm chọn lọc tại Huế · Lưu trữ cục bộ trên trình duyệt của bạn.</p>
          <p>© {new Date().getFullYear()} LocalMind Huế</p>
        </div>
      </div>
    </footer>
  );
}
