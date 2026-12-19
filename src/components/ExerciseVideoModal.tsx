import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Lightbulb, Play, Video, X } from 'lucide-react';
import {
  getExercisePhotoUrl,
  getExerciseVideoId,
  getExerciseVideoUrl,
  getYouTubeEmbedUrl,
} from '../data/exercises';
import { useI18n } from '../lib/i18n';
import type { ExerciseDefinition, MuscleGroup } from '../types/gymmate';
import { ExercisePhoto } from './BrandMark';

export interface VideoModalItem {
  exerciseId: string;
  exerciseName: string;
  muscleGroup?: MuscleGroup;
  videoSearchQuery?: string;
  customPhotoUrl?: string;
  instructions?: string[];
  tips?: string;
}

interface ExerciseVideoModalProps {
  title?: string;
  items: VideoModalItem[];
  initialIndex?: number;
  allExercises: ExerciseDefinition[];
  onClose: () => void;
}

export function ExerciseVideoModal({
  title,
  items,
  initialIndex = 0,
  allExercises,
  onClose,
}: ExerciseVideoModalProps) {
  const { t, tm, td, tx } = useI18n();
  const [activeIndex, setActiveIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1))
  );

  const itemsSignature = items.map((item) => item.exerciseId).join('|');
  const maxIndex = Math.max(0, items.length - 1);

  useEffect(() => {
    setActiveIndex(Math.min(Math.max(0, initialIndex), maxIndex));
  }, [initialIndex, itemsSignature, maxIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  if (items.length === 0) return null;

  const currentItem = items[activeIndex] || items[0];
  const fullExercise = allExercises.find((e) => e.id === currentItem.exerciseId);
  const displayName = fullExercise
    ? tx(currentItem.exerciseId, fullExercise.name)
    : currentItem.exerciseName;
  const muscleGroup = fullExercise?.muscleGroup || currentItem.muscleGroup;
  const photoUrl =
    currentItem.customPhotoUrl || getExercisePhotoUrl(currentItem.exerciseId, muscleGroup, allExercises);
  const videoId = getExerciseVideoId(currentItem.exerciseId, allExercises);
  const externalUrl = currentItem.videoSearchQuery && !videoId
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(currentItem.videoSearchQuery)}`
    : getExerciseVideoUrl(
        currentItem.exerciseId,
        fullExercise?.name || currentItem.exerciseName,
        allExercises
      );
  const displayInstructions = fullExercise?.instructions || currentItem.instructions || [];
  const displayTip = fullExercise?.tips || currentItem.tips || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={displayName}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl liquid-glass-elevated shadow-2xl shadow-black/70 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/12 sticky top-0 z-10 bg-black/35 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <ExercisePhoto
              src={photoUrl}
              alt={displayName}
              className="w-11 h-11 rounded-xl border border-white/12 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#8CE62E]">
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{title || t('videoTutorial')}</span>
                {muscleGroup && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300">{tm(muscleGroup)}</span>
                  </>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-bold font-display text-white truncate">
                {displayName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeVideo')}
            className="w-9 h-9 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Embedded Video Stage */}
        <div className="relative w-full aspect-video bg-black overflow-hidden shrink-0">
          {videoId ? (
            <iframe
              key={videoId}
              src={getYouTubeEmbedUrl(videoId)}
              title={`${displayName} — ${t('videoTutorial')}`}
              className="absolute inset-0 w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
              <ExercisePhoto
                src={photoUrl}
                alt={displayName}
                className="absolute inset-0 w-full h-full opacity-35"
              />
              <div className="relative z-10 max-w-md space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#8CE62E]/20 border border-[#8CE62E]/50 flex items-center justify-center text-[#8CE62E]">
                  <Play className="w-7 h-7 fill-current" />
                </div>
                <p className="text-sm text-slate-200">{t('noDirectVideoFallback')}</p>
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl liquid-cta text-[#060A08] text-sm font-bold transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  {t('watchOnYouTubeSearch')}
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Playlist Switcher (for multi-exercise workouts / programs) */}
        {items.length > 1 && (
          <div className="px-5 py-3.5 border-b border-white/12 bg-white/[0.04] backdrop-blur-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              {t('workoutExercisesPlaylist')} ({items.length})
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {items.map((item, idx) => {
                const isSelected = idx === activeIndex;
                const itemName = tx(item.exerciseId, item.exerciseName);
                const itemPhoto = getExercisePhotoUrl(item.exerciseId, item.muscleGroup, allExercises);
                return (
                  <button
                    key={`${item.exerciseId}_${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`shrink-0 flex items-center gap-2.5 p-2 pe-3 rounded-xl border text-start transition-all ${
                      isSelected
                        ? 'bg-[#8CE62E]/15 border-[#8CE62E] text-white'
                        : 'liquid-glass-subtle text-slate-300 hover:border-[#8CE62E]/50'
                    }`}
                  >
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/12">
                      <ExercisePhoto src={itemPhoto} alt={itemName} className="w-full h-full" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                          <Play className="w-4 h-4 text-[#8CE62E] fill-current" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 max-w-[140px]">
                      <span className="text-[10px] font-mono-tabular text-[#8CE62E] block">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold truncate block">{itemName}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Form Instructions & Pro Tip */}
        {(fullExercise || displayInstructions.length > 0 || displayTip) && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
            {displayInstructions.length > 0 && (
              <div className={displayTip ? 'md:col-span-8 space-y-2.5' : 'md:col-span-12 space-y-2.5'}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold font-display text-white">
                    {t('formInstructions')}
                  </h3>
                  {fullExercise?.equipment && (
                    <span className="px-2 py-0.5 rounded-md liquid-glass-subtle text-[10px] font-semibold text-slate-300">
                      {fullExercise.equipment}
                    </span>
                  )}
                  {fullExercise?.difficulty && (
                    <span className="px-2 py-0.5 rounded-md bg-[#8CE62E]/10 border border-[#8CE62E]/30 text-[10px] font-semibold text-[#8CE62E]">
                      {td(fullExercise.difficulty)}
                    </span>
                  )}
                </div>
                <ol className="space-y-1.5">
                  {displayInstructions.map((step, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#8CE62E] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {displayTip && (
              <div
                className={`${
                  displayInstructions.length > 0 ? 'md:col-span-4' : 'md:col-span-12'
                } rounded-2xl bg-[#8CE62E]/8 border border-[#8CE62E]/25 p-4 space-y-1.5 self-start`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#8CE62E]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{t('proTip')}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{displayTip}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-white/12 flex flex-wrap items-center justify-between gap-3 bg-white/[0.04] backdrop-blur-md">
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-subtle hover:bg-white/12 transition-colors text-xs font-semibold text-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#8CE62E]" />
            {t('openOnYouTube')}
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl liquid-cta text-[#060A08] text-xs font-bold transition-colors"
          >
            {t('closeVideo')}
          </button>
        </div>
      </div>
    </div>
  );
}
