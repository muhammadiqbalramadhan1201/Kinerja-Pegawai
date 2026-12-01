import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'login';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'login'
            ? 'no-print w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors'
            : 'no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-white border border-sky-300 rounded-lg hover:bg-sky-50 transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-3.5 h-3.5 text-blue-800" />
        Install Aplikasi
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'login'
              ? 'no-print w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors'
              : 'no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-white border border-sky-300 rounded-lg hover:bg-sky-50 transition-colors whitespace-nowrap'
          }
        >
          <Smartphone className="w-3.5 h-3.5 text-blue-800" />
          Install di iPhone / iPad
        </button>

        {showIOSGuide && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-xl bg-white border border-slate-200 p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-900">
                  Pasang Aplikasi di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal list-inside">
                <li>
                  Ketuk tombol{' '}
                  <strong className="inline-flex items-center gap-1 text-slate-900">
                    Bagikan <Share className="w-3.5 h-3.5 text-blue-800" />
                  </strong>{' '}
                  pada bilah menu Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih{' '}
                  <strong className="text-slate-900">
                    Tambah ke Layar Utama (Add to Home Screen)
                  </strong>
                  .
                </li>
                <li>
                  Ketuk <strong className="text-slate-900">Tambah</strong> di
                  pojok kanan atas.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-blue-800 py-2 text-sm font-medium text-white hover:bg-blue-900 transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
