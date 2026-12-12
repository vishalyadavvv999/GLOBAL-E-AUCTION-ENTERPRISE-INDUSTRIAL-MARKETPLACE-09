import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMarketLanguage } from '../../usability/language';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  const { t } = useMarketLanguage();
  if (totalPages <= 1) return null;
  return <nav aria-label={t('Result pages', 'नतीजों के पेज')} className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
    <button type="button" className="easy-btn" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}>
      <ChevronLeft size={16} aria-hidden="true" />{t('Previous', 'पिछला')}
    </button>
    <p role="status" className="text-sm tabular-nums text-slate-700">{t('Page', 'पेज')} {currentPage} / {totalPages}</p>
    <button type="button" className="easy-btn" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage === totalPages}>
      {t('Next', 'अगला')}<ChevronRight size={16} aria-hidden="true" />
    </button>
  </nav>;
}
