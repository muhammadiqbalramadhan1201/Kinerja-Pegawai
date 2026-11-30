import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
} from 'lucide-react';

type StatusValue =
  | 'Draft'
  | 'Terkirim'
  | 'Terverifikasi'
  | 'Diajukan'
  | 'Disetujui'
  | 'Perlu Revisi'
  | string;

interface StatusTextProps {
  status: StatusValue;
  className?: string;
}

export function StatusText({ status, className = '' }: StatusTextProps) {
  let colorClass = 'text-slate-600';
  let Icon = FileEdit;

  switch (status) {
    case 'Terverifikasi':
    case 'Disetujui':
      colorClass = 'text-emerald-700';
      Icon = CheckCircle2;
      break;
    case 'Terkirim':
    case 'Diajukan':
      colorClass = 'text-teal-700';
      Icon = Send;
      break;
    case 'Perlu Revisi':
      colorClass = 'text-amber-700';
      Icon = AlertCircle;
      break;
    case 'Ditolak':
      colorClass = 'text-rose-700';
      Icon = AlertCircle;
      break;
    case 'Draft':
    default:
      colorClass = 'text-slate-500';
      Icon = Clock;
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
