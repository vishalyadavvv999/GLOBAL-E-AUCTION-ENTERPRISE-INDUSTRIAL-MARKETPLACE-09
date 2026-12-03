import React from 'react';
import { Clock } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { AuctionStatus } from '../../types';

export interface CountdownTimerProps {
  targetDate: string;
  status?: AuctionStatus;
  variant?: 'compact' | 'detailed';
  label?: string;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  targetDate,
  status = 'live',
  variant = 'compact',
  label,
}) => {
  const { days, hours, minutes, seconds, isExpired, formatted } =
    useCountdown(targetDate);

  const isClosed = status === 'completed' || (status === 'live' && isExpired);
  const isUrgent = status === 'live' && !isExpired && days === 0 && hours < 1;

  if (status === 'pending_approval') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-amber-700 tabular-nums">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>Awaiting Approval</span>
      </span>
    );
  }

  if (variant === 'detailed') {
    if (isClosed) {
      return (
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3.5 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Clock className="h-4 w-4 text-slate-400" />
            <span>{label || 'Auction Status'}</span>
          </span>
          <span className="font-mono text-xs font-semibold text-slate-600">
            Bidding Closed
          </span>
        </div>
      );
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const units = [
      { key: 'Days', value: pad(days) },
      { key: 'Hours', value: pad(hours) },
      { key: 'Mins', value: pad(minutes) },
      { key: 'Secs', value: pad(seconds) },
    ];

    return (
      <div>
        {label && (
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <Clock
                className={`h-3.5 w-3.5 ${
                  isUrgent
                    ? 'text-amber-600'
                    : status === 'live'
                    ? 'text-[#2563EB]'
                    : 'text-slate-400'
                }`}
              />
              <span>{label}</span>
            </span>
            {isUrgent && (
              <span className="font-mono text-[11px] font-semibold text-amber-700">
                Closing Soon
              </span>
            )}
          </div>
        )}

        <div
          className="grid grid-cols-4 gap-2"
          aria-label={`Time remaining: ${formatted}`}
        >
          {units.map((u) => (
            <div
              key={u.key}
              className="flex flex-col items-center rounded border border-slate-200 bg-white py-2"
            >
              <span
                className={`font-mono text-lg font-bold leading-none tabular-nums ${
                  isUrgent ? 'text-amber-700' : 'text-[#0F172A]'
                }`}
              >
                {u.value}
              </span>
              <span className="mt-1 text-[10px] font-medium text-slate-500">
                {u.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Compact inline variant for marketplace cards & dashboard tables
  if (isClosed) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-500 tabular-nums">
        <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>Closed</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums ${
        isUrgent
          ? 'text-amber-700'
          : status === 'live'
          ? 'text-[#0F172A]'
          : 'text-slate-600'
      }`}
    >
      <Clock
        className={`h-3.5 w-3.5 shrink-0 ${
          isUrgent
            ? 'text-amber-600'
            : status === 'live'
            ? 'text-[#2563EB]'
            : 'text-slate-400'
        }`}
      />
      <span>
        {status === 'upcoming' ? 'Opens in ' : ''}
        {formatted}
      </span>
    </span>
  );
};
