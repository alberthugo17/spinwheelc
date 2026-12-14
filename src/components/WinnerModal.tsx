import React, { useEffect, useRef } from 'react';

interface WinnerModalProps {
  winnerName: string | null;
  round: number;
  accentColor: string;
  onContinue: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winnerName,
  round,
  accentColor,
  onContinue,
}) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!winnerName) {
      return;
    }

    buttonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onContinue();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [winnerName, onContinue]);

  if (!winnerName) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-[2px] animate-[fadeIn_160ms_ease-out]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="winner-modal-title"
        data-testid="winner-modal"
        className="fixed inset-0 z-50 flex items-center justify-center p-5 pointer-events-none animate-[fadeIn_160ms_ease-out]"
      >
        <div className="pointer-events-auto w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-7 sm:p-8 text-center flex flex-col items-center">
        <span
          aria-hidden="true"
          className="w-10 h-1.5 rounded-full mb-5"
          style={{ backgroundColor: accentColor }}
        />

        <p className="text-xs font-medium text-slate-500">
          Nama Terpilih · Putaran ke-{round}
        </p>

        <h2
          id="winner-modal-title"
          data-testid="winner-modal-name"
          className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight break-words max-w-full"
        >
          {winnerName}
        </h2>

        <button
          ref={buttonRef}
          type="button"
          onClick={onContinue}
          data-testid="continue-button"
          className="mt-7 w-full min-h-[48px] px-6 py-3 rounded-xl bg-slate-900 text-white text-base font-semibold tracking-tight hover:bg-slate-800 active:scale-[0.99] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
        >
          Lanjutkan
        </button>
        </div>
      </div>
    </>
  );
};
