import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, MonitorPlay, Search, Volume2, VolumeX, X } from 'lucide-react';
import {
  ALL_GLOSSARY_SUBJECTS,
  getGlossaryCategoriesForSubject,
  getGlossaryForSubject,
  splitTermSpokenParts,
  SUBJECT_ENGLISH_GLOSSARY,
  SubjectEnglishTerm,
} from '../data/subjectEnglishGlossary';
import { MathFormulaRenderer } from './MathFormulaRenderer';
import { SpotlightTermItem, TermSpotlightModal } from './TermSpotlightModal';
import {
  DelayedTermSpeechPhase,
  speakTermWithDelayedExample,
  stopAllSpeech,
  unlockWebAudio,
  VOICE_TONE_PRESETS,
} from '../utils/aiSpeechService';

interface SubjectGlossaryBankModalProps {
  isOpen: boolean;
  defaultSubject?: string;
  onClose: () => void;
}

export const SubjectGlossaryBankModal: React.FC<SubjectGlossaryBankModalProps> = ({
  isOpen,
  defaultSubject = 'Toán học',
  onClose,
}) => {
  const resolveInitialSubject = (raw?: string) => {
    const clean = (raw || '').trim();
    const matched = ALL_GLOSSARY_SUBJECTS.find(
      (s) => s.toLowerCase() === clean.toLowerCase()
    );
    return matched || 'Toán học';
  };

  const [selectedSubject, setSelectedSubject] = useState<string>(() =>
    resolveInitialSubject(defaultSubject)
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [speakingTermId, setSpeakingTermId] = useState<string | null>(null);
  const [speechPhase, setSpeechPhase] = useState<DelayedTermSpeechPhase | null>(null);
  const [spotlightIndex, setSpotlightIndex] = useState<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedSubject(resolveInitialSubject(defaultSubject));
    } else {
      stopAllSpeech();
      setSpeakingTermId(null);
      setSpeechPhase(null);
      setSpotlightIndex(null);
    }
  }, [isOpen, defaultSubject]);

  useEffect(() => {
    if (!isOpen || spotlightIndex !== null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAllSpeech();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, spotlightIndex, onClose]);

  useEffect(() => {
    setSelectedCategory('Tất cả');
    setSearchQuery('');
  }, [selectedSubject]);

  const subjectTerms = useMemo(
    () => getGlossaryForSubject(selectedSubject),
    [selectedSubject]
  );
  const categories = useMemo(
    () => getGlossaryCategoriesForSubject(selectedSubject),
    [selectedSubject]
  );

  const filteredTerms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjectTerms.filter((t) => {
      if (selectedCategory !== 'Tất cả' && t.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        t.termEn.toLowerCase().includes(q) ||
        t.vietnamese.toLowerCase().includes(q) ||
        t.exampleEn.toLowerCase().includes(q) ||
        (t.symbolOrNotation || '').toLowerCase().includes(q)
      );
    });
  }, [subjectTerms, selectedCategory, searchQuery]);

  const spotlightItems: SpotlightTermItem[] = useMemo(
    () =>
      filteredTerms.map((t) => ({
        id: t.id,
        subjectLabel: t.subject,
        categoryLabel: t.category,
        symbolOrNotation: t.symbolOrNotation,
        termEn: t.termEn,
        ipa: t.ipa,
        vietnamese: t.vietnamese,
        exampleEn: t.exampleEn,
        exampleVi: t.exampleVi,
        spokenEnglish: t.spokenEnglish,
      })),
    [filteredTerms]
  );

  const handleToggleSpeak = (item: SubjectEnglishTerm) => {
    unlockWebAudio();
    if (speakingTermId === item.id) {
      stopAllSpeech();
      setSpeakingTermId(null);
      setSpeechPhase(null);
      return;
    }
    const { termSpeech, exampleSpeech } = splitTermSpokenParts(
      item.spokenEnglish,
      item.termEn,
      item.exampleEn
    );
    setSpeakingTermId(item.id);
    setSpeechPhase('term');
    speakTermWithDelayedExample(termSpeech, exampleSpeech, {
      preset: VOICE_TONE_PRESETS[0],
      pauseMs: 3000,
      onPhaseChange: (phase) => setSpeechPhase(phase),
      onEnd: () => {
        setSpeakingTermId((prev) => (prev === item.id ? null : prev));
        setSpeechPhase(null);
      },
      onError: () => {
        setSpeakingTermId((prev) => (prev === item.id ? null : prev));
        setSpeechPhase(null);
      },
    });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 select-none"
      style={{ fontFamily: "'Plus Jakarta Sans', 'Be Vietnam Pro', sans-serif" }}
    >
      <div className="w-full max-w-6xl h-[92dvh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* HEADER */}
        <header className="px-4 sm:px-5 py-3.5 sm:py-4 bg-slate-900 text-white flex flex-col gap-2.5 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-extrabold uppercase tracking-wider">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  Ngân Hàng Từ Vựng &amp; Ký Hiệu Chuyên Ngành ({SUBJECT_ENGLISH_GLOSSARY.length} thuật ngữ)
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-black text-white truncate">
                {selectedSubject} · {subjectTerms.length} thuật ngữ đa cấp độ (Đọc 2 lần cách 2s · Nghỉ 3s · Example)
              </h2>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative hidden md:block">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm ký hiệu, từ vựng, ví dụ..."
                  className="pl-9 pr-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-sm text-white placeholder:text-slate-400 w-56 lg:w-64 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  stopAllSpeech();
                  onClose();
                }}
                aria-label="Đóng hộp thoại"
                title="Đóng (Esc)"
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
                <span>Đóng</span>
              </button>
            </div>
          </div>

          <div className="relative md:hidden">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm ký hiệu, từ vựng, ví dụ..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-700 bg-slate-800 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </header>

        {/* SUBJECT SWITCHER BAR */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ALL_GLOSSARY_SUBJECTS.map((subj) => {
              const count = getGlossaryForSubject(subj).length;
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {subj} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {['Tất cả', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* TERMS LIST */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 bg-slate-50/50">
          {filteredTerms.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-base font-semibold">
              Không tìm thấy thuật ngữ phù hợp với "{searchQuery}".
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {filteredTerms.map((item, idx) => {
                const isSp = speakingTermId === item.id;
                const phaseText =
                  isSp && speechPhase === 'repeat_waiting'
                    ? 'Nghỉ 2s...'
                    : isSp && speechPhase === 'term_repeat'
                    ? 'Đọc lần 2...'
                    : isSp && speechPhase === 'waiting'
                    ? 'Nghỉ 3s...'
                    : isSp && speechPhase === 'example'
                    ? 'Đang đọc Ví dụ'
                    : isSp
                    ? 'Đọc lần 1...'
                    : 'Nghe AI';

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border bg-white flex items-start justify-between gap-3 transition-colors ${
                      isSp
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-semibold text-slate-500">
                        {item.category}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.symbolOrNotation && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-sm font-bold text-indigo-800">
                            <MathFormulaRenderer content={item.symbolOrNotation} />
                          </span>
                        )}
                        <span className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                          {item.termEn}
                        </span>
                        <span className="text-xs sm:text-sm font-mono text-sky-700">{item.ipa}</span>
                      </div>
                      <div className="text-sm sm:text-base font-bold text-emerald-700">
                        {item.vietnamese}
                      </div>
                      <div
                        className={`mt-1.5 px-3 py-2 rounded-xl border text-sm leading-snug ${
                          isSp
                            ? 'bg-emerald-50 border-emerald-300 text-slate-900 font-medium'
                            : 'bg-slate-50 border-slate-200/80 text-slate-700'
                        }`}
                      >
                        <div>
                          <span className="font-bold text-indigo-700 mr-1.5">Ví dụ:</span>
                          <MathFormulaRenderer content={item.exampleEn} />
                        </div>
                        {item.exampleVi && (
                          <div className="mt-1 text-xs sm:text-sm italic text-slate-500">
                            <MathFormulaRenderer content={item.exampleVi} />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0 w-[112px]">
                      <button
                        type="button"
                        onClick={() => handleToggleSpeak(item)}
                        className={`min-h-[40px] w-full px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                          isSp
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        }`}
                        title="Đọc từ lần 1 → Nghỉ 2s → Đọc từ lần 2 → Nghỉ 3s → Nói Example → Đọc chậm ví dụ"
                      >
                        {isSp ? <VolumeX className="w-4 h-4 shrink-0" /> : <Volume2 className="w-4 h-4 shrink-0" />}
                        <span>{phaseText}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpotlightIndex(idx)}
                        className="min-h-[36px] w-full px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                        title="Trình chiếu phóng to từ này lên màn hình lớp học"
                      >
                        <MonitorPlay className="w-3.5 h-3.5 shrink-0" />
                        <span>Trình chiếu</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ZOOM PRESENTATION MODAL */}
      <TermSpotlightModal
        isOpen={spotlightIndex !== null}
        items={spotlightItems}
        initialIndex={spotlightIndex || 0}
        onClose={() => setSpotlightIndex(null)}
      />
    </div>
  );
};
