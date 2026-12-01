import { useState } from 'react';
import {
  formatRupiah,
  formatRupiahCompact,
  getPredikatKinerja,
} from '../../utils/calculations';

export interface YearlyRapotPoint {
  year: string;
  averageScore: number;
  hasScore: boolean;
  periodCount: number;
}

export function YearlyRapotChart({ data }: { data: YearlyRapotPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const scoredPoints = data.filter((d) => d.hasScore);

  if (data.length === 0 || scoredPoints.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500">
        Belum ada riwayat nilai rapot tahunan yang tercatat.
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const padLeft = 38;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const ticks = [0, 25, 50, 75, 100];

  const slotW = plotW / data.length;
  const barW = Math.min(44, slotW * 0.44);

  const coords = data.map((pt, idx) => {
    const cx = padLeft + slotW * idx + slotW / 2;
    const val = pt.hasScore ? Math.max(0, Math.min(100, pt.averageScore)) : 0;
    const y = padTop + plotH - (val / 100) * plotH;
    return { cx, y, val, pt, idx };
  });

  const linePath = coords
    .filter((c) => c.pt.hasScore)
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.cx.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const activeInfo = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[380px] h-56 select-none"
          role="img"
          aria-label="Grafik Rekap Nilai Rapot Tiap Tahun"
        >
          {/* Horizontal gridlines */}
          {ticks.map((t) => {
            const y = padTop + plotH - (t / 100) * plotH;
            return (
              <g key={t}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={t === 80 ? '#93C5FD' : '#E2E8F0'}
                  strokeDasharray={t === 0 ? undefined : '3 3'}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {t}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {coords.map((c) => {
            const barH = c.pt.hasScore ? Math.max(3, (c.val / 100) * plotH) : 0;
            const isHovered = hoveredIdx === c.idx;
            return (
              <g
                key={c.pt.year}
                onMouseEnter={() => setHoveredIdx(c.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Background track */}
                <rect
                  x={c.cx - barW / 2}
                  y={padTop}
                  width={barW}
                  height={plotH}
                  rx={6}
                  fill="#F1F5F9"
                />
                {/* Value bar */}
                {c.pt.hasScore && (
                  <rect
                    x={c.cx - barW / 2}
                    y={c.y}
                    width={barW}
                    height={barH}
                    rx={6}
                    fill={isHovered ? '#1D4ED8' : '#93C5FD'}
                  />
                )}
                {/* X-axis label */}
                <text
                  x={c.cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-slate-700 text-[11px] font-semibold"
                >
                  {c.pt.year}
                </text>
              </g>
            );
          })}

          {/* Trend line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#1E40AF"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data dots & value labels */}
          {coords.map((c) =>
            c.pt.hasScore ? (
              <g
                key={`pt-${c.pt.year}`}
                onMouseEnter={() => setHoveredIdx(c.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={c.cx}
                  cy={c.y}
                  r={hoveredIdx === c.idx ? 5.5 : 4}
                  fill="#1E40AF"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
                <text
                  x={c.cx}
                  y={Math.max(12, c.y - 10)}
                  textAnchor="middle"
                  className="fill-blue-900 text-[11px] font-bold font-mono"
                >
                  {c.val.toFixed(1)}
                </text>
              </g>
            ) : (
              <text
                key={`empty-${c.pt.year}`}
                x={c.cx}
                y={padTop + plotH - 8}
                textAnchor="middle"
                className="fill-slate-400 text-[10px]"
              >
                -
              </text>
            ),
          )}
        </svg>
      </div>

      {/* Caption / Hover Detail */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
        {activeInfo && activeInfo.pt.hasScore ? (
          <span>
            Tahun Ajaran <strong>{activeInfo.pt.year}</strong>: Nilai{' '}
            <strong className="text-blue-900 tabular-nums">
              {activeInfo.pt.averageScore.toFixed(2)}
            </strong>{' '}
            ({getPredikatKinerja(activeInfo.pt.averageScore, true).label})
          </span>
        ) : (
          <span>
            Menampilkan rekap rata-rata nilai rapot per tahun ajaran (skala
            0–100).
          </span>
        )}
        <span className="text-[11px] text-slate-400">
          Arahkan kursor ke batang tahun untuk detail
        </span>
      </div>
    </div>
  );
}

export interface AdminRapotBarPoint {
  employeeId: string;
  nama: string;
  jabatan: string;
  score: number;
  hasScore: boolean;
}

export function AdminRapotBarChart({
  data,
  onSelectEmployee,
}: {
  data: AdminRapotBarPoint[];
  onSelectEmployee?: (employeeId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500">
        Belum ada data pegawai.
      </div>
    );
  }

  const maxScore = 100;
  const activePoint = data.find((d) => d.employeeId === hoveredId);

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {data.map((item) => {
          const pct = item.hasScore
            ? Math.max(2, Math.min(100, (item.score / maxScore) * 100))
            : 0;
          const pred = getPredikatKinerja(item.score, item.hasScore);
          const isHovered = hoveredId === item.employeeId;

          return (
            <button
              key={item.employeeId}
              type="button"
              onMouseEnter={() => setHoveredId(item.employeeId)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectEmployee?.(item.employeeId)}
              className="w-full text-left group"
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <span className="font-medium text-slate-800 group-hover:text-blue-800 truncate">
                  {item.nama}{' '}
                  <span className="text-slate-400 font-normal">
                    · {item.jabatan}
                  </span>
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {item.hasScore ? item.score.toFixed(2) : 'Belum dinilai'}
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    !item.hasScore
                      ? 'bg-slate-300'
                      : isHovered
                        ? 'bg-blue-900'
                        : 'bg-blue-800'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Predikat: {pred.label}
                {pred.arab !== '-' ? ` (${pred.arab})` : ''}
              </p>
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <span>
          {activePoint
            ? `Klik untuk membuka Rapot ${activePoint.nama}`
            : 'Klik nama pegawai untuk melihat Rapot Kinerja'}
        </span>
        <span className="font-mono">Skala Maks: 100</span>
      </div>
    </div>
  );
}

export interface AdminRabBarPoint {
  employeeId: string;
  nama: string;
  jabatan: string;
  approvedAmount: number;
  pendingAmount: number;
  totalAmount: number;
}

export function AdminRabBarChart({
  data,
  onSelectEmployee,
}: {
  data: AdminRabBarPoint[];
  onSelectEmployee?: (employeeId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const maxTotal = Math.max(1, ...data.map((d) => d.totalAmount));
  const grandTotal = data.reduce((sum, d) => sum + d.totalAmount, 0);
  const activePoint = data.find((d) => d.employeeId === hoveredId);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-500">
        Belum ada data RAB pegawai.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {data.map((item) => {
          const approvedPct = (item.approvedAmount / maxTotal) * 100;
          const pendingPct = (item.pendingAmount / maxTotal) * 100;

          return (
            <button
              key={item.employeeId}
              type="button"
              onMouseEnter={() => setHoveredId(item.employeeId)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectEmployee?.(item.employeeId)}
              className="w-full text-left group"
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <span className="font-medium text-slate-800 group-hover:text-blue-800 truncate">
                  {item.nama}{' '}
                  <span className="text-slate-400 font-normal">
                    · {item.jabatan}
                  </span>
                </span>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {formatRupiah(item.totalAmount)}
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                {item.approvedAmount > 0 && (
                  <div
                    className="h-full bg-blue-800 transition-all duration-200"
                    style={{ width: `${approvedPct}%` }}
                    title={`Disetujui: ${formatRupiah(item.approvedAmount)}`}
                  />
                )}
                {item.pendingAmount > 0 && (
                  <div
                    className="h-full bg-sky-400 transition-all duration-200"
                    style={{ width: `${pendingPct}%` }}
                    title={`Menunggu/Draft: ${formatRupiah(item.pendingAmount)}`}
                  />
                )}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>
                  ACC: {formatRupiahCompact(item.approvedAmount)} · Proses:{' '}
                  {formatRupiahCompact(item.pendingAmount)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-800" />
            Disetujui (ACC)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
            Diajukan / Draft
          </span>
        </div>
        <span className="font-mono font-semibold text-slate-800 tabular-nums">
          {activePoint
            ? `${activePoint.nama}: ${formatRupiah(activePoint.totalAmount)}`
            : `Total Semua: ${formatRupiah(grandTotal)}`}
        </span>
      </div>
    </div>
  );
}
