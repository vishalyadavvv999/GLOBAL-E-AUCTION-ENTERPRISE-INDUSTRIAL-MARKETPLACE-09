import React from 'react';
import { Clock } from 'lucide-react';
import { useCountdown } from '../../hooks/useCountdown';
import { AuctionStatus } from '../../types';

interface CountdownBadgeProps {
  targetIso: string;
  status: AuctionStatus;
  compact?: boolean;
}

export const CountdownBadge: React.FC<CountdownBadgeProps> = ({
  targetIso,
  status,
  compact = false,
}) => {
  const { formatted, isExpired } = useCountdown(targetIso);

  if (status === 'completed' || (status === 'live' && isExpired)) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-500 tabular-nums">
        <Clock className="h-3.5 w-3.5 text-slate-400" />
        Closed
      </span>
    );
  }

  if (status === 'pending_approval') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-amber-700 tabular-nums">
        <Clock className="h-3.5 w-3.5" />
        Awaiting Approval
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono tabular-nums ${
        compact ? 'text-xs' : 'text-sm'
      } font-medium ${status === 'live' ? 'text-[#0F172A]' : 'text-slate-600'}`}
    >
      <Clock
        className={`h-3.5 w-3.5 shrink-0 ${
          status === 'live' ? 'text-[#2563EB]' : 'text-slate-400'
        }`}
      />
      <span>
        {status === 'upcoming' ? 'Opens in ' : ''}
        {formatted}
      </span>
    </span>
  );
};
