import { useState } from 'react';
import { CheckCircle2, MessageSquare, Star, Trash2 } from 'lucide-react';
import type { SiteFeedback, SiteFeedbackTopic } from '../types';
import { FEEDBACK_TOPICS, RATING_LABELS, validateSiteFeedback } from '../utils/reviews';

interface FeedbackViewProps {
  feedbacks: SiteFeedback[];
  onSubmitFeedback: (input: {
    topic: SiteFeedbackTopic;
    rating: number;
    author: string;
    message: string;
  }) => void;
  onDeleteFeedback: (id: string) => void;
}

export function FeedbackView({
  feedbacks,
  onSubmitFeedback,
  onDeleteFeedback,
}: FeedbackViewProps) {
  const [topic, setTopic] = useState<SiteFeedbackTopic>('Giao diện');
  const [rating, setRating] = useState(4);
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validateSiteFeedback({ rating, message });
    if (validationError) {
      setError(validationError);
      setSuccess(null);
      return;
    }

    onSubmitFeedback({ topic, rating, author, message });
    setAuthor('');
    setMessage('');
    setRating(4);
    setTopic('Giao diện');
    setError(null);
    setSuccess('Cảm ơn bạn đã góp ý! Nội dung đã được ghi nhận để cải thiện LocalMind Huế.');
  };

  return (
    <section className="mx-auto max-w-4xl px-5 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#DCD3C2] pb-6">
        <p className="text-xs font-semibold text-[#B55331]">Lắng nghe người dùng</p>
        <h1 className="font-display mt-1 text-3xl font-semibold text-[#1C2A23]">
          Góp ý cải thiện LocalMind Huế
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#625A4E]">
          Chia sẻ những điểm bạn thấy chưa thuận tiện hoặc tính năng nên bổ sung cho trang web. Mọi góp ý được lưu ngay trên trình duyệt để bạn tiện theo dõi.
        </p>
      </div>

      {/* Feedback form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-5 sm:p-7"
      >
        <div>
          <span className="block text-sm font-semibold text-[#1C2A23]">
            Bạn muốn góp ý về mục nào?
          </span>
          <div
            role="group"
            aria-label="Chọn chủ đề góp ý"
            className="mt-2.5 flex flex-wrap gap-2"
          >
            {FEEDBACK_TOPICS.map((item) => {
              const active = topic === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTopic(item)}
                  className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#283B32] text-[#FDFBF7]'
                      : 'border border-[#DCD3C2] bg-[#F7F3EB] text-[#625A4E] hover:text-[#1C2A23]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <span className="block text-sm font-semibold text-[#1C2A23]">
            Mức độ hài lòng hiện tại của bạn
          </span>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Chọn mức độ hài lòng"
              className="flex items-center gap-1.5"
            >
              {[1, 2, 3, 4, 5].map((starValue) => {
                const active = starValue <= rating;
                return (
                  <button
                    key={starValue}
                    type="button"
                    aria-label={`${starValue} sao - ${RATING_LABELS[starValue]}`}
                    aria-pressed={starValue === rating}
                    onClick={() => setRating(starValue)}
                    className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        active ? 'fill-[#B57A1A] text-[#B57A1A]' : 'text-[#DCD3C2]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-medium text-[#625A4E]">
              {RATING_LABELS[rating]}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4">
          <div>
            <label
              htmlFor="feedback-author-input"
              className="block text-sm font-semibold text-[#1C2A23]"
            >
              Tên của bạn <span className="font-normal text-[#625A4E]">(không bắt buộc)</span>
            </label>
            <input
              id="feedback-author-input"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Ví dụ: Khánh An"
              className="mt-1.5 w-full rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-4 py-2.5 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="feedback-message-input"
              className="block text-sm font-semibold text-[#1C2A23]"
            >
              Nội dung cần cải thiện
            </label>
            <textarea
              id="feedback-message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ví dụ: Nên bổ sung thêm quán chè Huế, ảnh thực tế từng món, hoặc bộ lọc theo khoảng giá..."
              className="mt-1.5 w-full rounded-lg border border-[#DCD3C2] bg-[#F7F3EB] px-4 py-3 text-sm text-[#1C2A23] placeholder:text-[#7B7264] focus:border-[#B55331] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-[#933F22]">
            {error}
          </p>
        )}

        {success && (
          <p
            role="status"
            className="mt-3 flex items-center gap-2 rounded-md border border-[#283B32]/25 bg-[#E4EBE6] px-3.5 py-2.5 text-xs font-medium text-[#1C2A23]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F4A33]" aria-hidden="true" />
            <span>{success}</span>
          </p>
        )}

        <div className="mt-5">
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#B55331] px-5 py-2.5 text-sm font-semibold text-[#FDFBF7] transition-colors hover:bg-[#933F22]"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>Gửi góp ý</span>
          </button>
        </div>
      </form>

      {/* Submitted feedback list */}
      <div className="mt-10 border-t border-[#DCD3C2] pt-8">
        <h2 className="font-display text-2xl font-semibold text-[#1C2A23]">
          Các góp ý đã gửi <span className="tabular-nums">({feedbacks.length})</span>
        </h2>

        {feedbacks.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#DCD3C2] bg-[#FDFBF7] p-8 text-center">
            <p className="text-sm text-[#625A4E]">
              Chưa có góp ý nào được gửi. Hãy là người đầu tiên chia sẻ điều bạn muốn LocalMind Huế cải thiện nhé.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {feedbacks.map((item) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-[#DCD3C2] bg-[#FDFBF7] p-5"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#625A4E]">
                    <span className="font-semibold text-[#B55331]">{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1C2A23]">{item.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${
                            idx < item.rating
                              ? 'fill-[#B57A1A] text-[#B57A1A]'
                              : 'text-[#DCD3C2]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.createdAt}</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#3E3932]">
                    {item.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteFeedback(item.id)}
                  aria-label={`Xóa góp ý của ${item.author}`}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#DCD3C2] text-[#625A4E] transition-colors hover:border-[#B55331] hover:text-[#B55331]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
