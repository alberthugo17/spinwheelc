import React, { useCallback, useState } from 'react';
import { Plus, RotateCcw, Trash2, Volume2, VolumeX } from 'lucide-react';
import { SpinWheel } from './components/SpinWheel';
import { WinnerModal } from './components/WinnerModal';
import { ConfettiBurst } from './components/ConfettiBurst';
import {
  INITIAL_NAMES,
  getSegmentColor,
  prepareNextSpin,
} from './utils/spinLogic';
import { prepareWinSound } from './utils/sound';

interface SpinRecord {
  round: number;
  name: string;
}

interface ModalWinnerState {
  name: string;
  round: number;
  accentColor: string;
}

export default function App() {
  const [segments, setSegments] = useState<string[]>([...INITIAL_NAMES]);
  const [spinCount, setSpinCount] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [targetRotation, setTargetRotation] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [pendingWinner, setPendingWinner] = useState<string | null>(null);
  const [lastWinner, setLastWinner] = useState<string | null>(null);
  const [history, setHistory] = useState<SpinRecord[]>([]);
  const [newName, setNewName] = useState<string>('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [modalWinner, setModalWinner] = useState<ModalWinnerState | null>(null);

  const handleSpin = useCallback(() => {
    if (isSpinning || segments.length === 0) {
      return;
    }

    prepareWinSound();
    const prep = prepareNextSpin(segments, spinCount, rotation, Math.random());

    setSegments(prep.segments);
    setTargetRotation(prep.targetRotation);
    setPendingWinner(prep.targetName);
    setModalWinner(null);
    setNameError(null);
    setIsSpinning(true);
  }, [isSpinning, segments, spinCount, rotation]);

  const handleSpinComplete = useCallback(
    (finalRotation: number) => {
      setIsSpinning(false);
      setRotation(finalRotation);
      setTargetRotation(null);

      if (pendingWinner) {
        const nextRound = spinCount + 1;
        const winnerIndex = segments.findIndex(
          (n) => n.toLowerCase() === pendingWinner.toLowerCase()
        );
        const accentColor = getSegmentColor(winnerIndex >= 0 ? winnerIndex : 0).fill;

        setLastWinner(pendingWinner);
        setSpinCount(nextRound);
        setHistory((prev) => [{ round: nextRound, name: pendingWinner }, ...prev]);
        setModalWinner({
          name: pendingWinner,
          round: nextRound,
          accentColor,
        });
        setPendingWinner(null);
      }
    },
    [pendingWinner, spinCount, segments]
  );

  const handleCloseModal = useCallback(() => {
    setModalWinner(null);
  }, []);

  const handleReset = useCallback(() => {
    if (isSpinning) {
      return;
    }
    setSegments([...INITIAL_NAMES]);
    setSpinCount(0);
    setRotation(0);
    setTargetRotation(null);
    setPendingWinner(null);
    setLastWinner(null);
    setModalWinner(null);
    setHistory([]);
    setNewName('');
    setNameError(null);
  }, [isSpinning]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSpinning) {
      return;
    }
    const trimmed = newName.trim();
    if (!trimmed) {
      setNameError('Masukkan nama terlebih dahulu.');
      return;
    }
    if (segments.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
      setNameError('Nama sudah ada di daftar.');
      return;
    }
    setSegments((prev) => [...prev, trimmed]);
    setNewName('');
    setNameError(null);
  };

  const handleRemoveName = (indexToRemove: number) => {
    if (isSpinning || segments.length <= 2) {
      return;
    }
    setSegments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setNameError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Simple single-row header */}
      <header className="w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Urutan Presentasi
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={isSpinning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left / Primary Focus: Spinwheel & Primary Action */}
          <section
            aria-label="Roda pemutar nama"
            className="lg:col-span-7 flex flex-col items-center gap-7"
          >
            <SpinWheel
              segments={segments}
              isSpinning={isSpinning}
              rotation={rotation}
              targetRotation={targetRotation}
              muted={muted}
              onSpinClick={handleSpin}
              onSpinComplete={handleSpinComplete}
            />

            <div className="flex flex-col items-center gap-3 w-full max-w-xs">
              <button
                type="button"
                onClick={handleSpin}
                disabled={isSpinning || segments.length === 0}
                data-testid="spin-button"
                className="w-full min-h-[48px] px-8 py-3 rounded-xl bg-slate-900 text-white text-base font-semibold tracking-tight shadow-sm hover:bg-slate-800 active:scale-[0.99] transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
              >
                {isSpinning ? 'Memutar...' : 'Putar Roda'}
              </button>

              <p
                role="status"
                aria-live="polite"
                data-testid="spin-status"
                className="text-sm text-slate-500 min-h-[20px] text-center"
              >
                {isSpinning
                  ? 'Roda sedang berputar...'
                  : lastWinner
                    ? `Putaran ke-${spinCount} berhenti di ${lastWinner}`
                    : 'Tekan Putar Roda untuk memulai'}
              </p>
            </div>
          </section>

          {/* Right / Clean Supporting Panel */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            {/* Result Box */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <p className="text-xs font-medium text-slate-500">Hasil Terpilih</p>
              <div className="mt-2 min-h-[44px] flex items-center">
                {isSpinning ? (
                  <p className="text-2xl font-bold text-slate-400 tracking-tight">
                    Mengundi...
                  </p>
                ) : lastWinner ? (
                  <p
                    data-testid="winner-display"
                    className="text-3xl font-extrabold text-slate-900 tracking-tight"
                  >
                    {lastWinner}
                  </p>
                ) : (
                  <p className="text-xl font-semibold text-slate-400 tracking-tight">
                    Belum ada hasil
                  </p>
                )}
              </div>
            </div>

            {/* Names List */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-sm font-semibold text-slate-900">Daftar Nama</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {segments.length} peserta
                </span>
              </div>

              <ul className="divide-y divide-slate-100" aria-label="Peserta pada roda">
                {segments.map((name, idx) => {
                  const color = getSegmentColor(idx);
                  return (
                    <li
                      key={`${name}-${idx}`}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rounded-sm shrink-0"
                          style={{ backgroundColor: color.fill }}
                        />
                        <span className="text-sm font-medium text-slate-800 truncate">
                          {name}
                        </span>
                      </div>

                      {segments.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveName(idx)}
                          disabled={isSpinning}
                          aria-label={`Hapus ${name}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>

              <form onSubmit={handleAddName} className="flex gap-2 pt-1">
                <label htmlFor="new-name-input" className="sr-only">
                  Tambah nama baru
                </label>
                <input
                  id="new-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  disabled={isSpinning}
                  placeholder="Tambah nama..."
                  maxLength={24}
                  className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-2 focus:outline-slate-900 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isSpinning}
                  aria-label="Tambah nama"
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-medium hover:bg-slate-200 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah</span>
                </button>
              </form>

              {nameError && (
                <p role="alert" className="text-xs text-rose-600">
                  {nameError}
                </p>
              )}
            </div>

            {/* History List */}
            {history.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-sm font-semibold text-slate-900">Riwayat Putaran</h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {history.length} kali
                  </span>
                </div>

                <ol
                  data-testid="spin-history"
                  className="divide-y divide-slate-100 max-h-48 overflow-y-auto"
                >
                  {history.map((item) => (
                    <li
                      key={item.round}
                      className="py-2 flex items-center justify-between text-sm"
                    >
                      <span className="text-slate-500 tabular-nums">
                        Putaran {item.round}
                      </span>
                      <span className="font-semibold text-slate-900">{item.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      </main>

      <ConfettiBurst active={modalWinner !== null} />
      <WinnerModal
        winnerName={modalWinner?.name ?? null}
        round={modalWinner?.round ?? spinCount}
        accentColor={modalWinner?.accentColor ?? '#0F172A'}
        onContinue={handleCloseModal}
      />
    </div>
  );
}
