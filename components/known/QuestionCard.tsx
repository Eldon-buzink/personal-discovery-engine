'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { blobGradientStops, buildPointMotionProfile, CURATED_HUES, generateAnimatedBlobPath, hashSeed } from '@/lib/blobs'

type Format = 'dot-scale' | 'custom-options' | 'free-text'

export interface QuestionCardProps {
  questionNumber: number
  totalQuestions: number
  question: string
  format: Format
  options?: string[]
  onNext: (answer: string) => void
  centered?: boolean
  scaleLabels?: [string, string]
  // Height of a fixed header above the card. The card fills the rest of the
  // screen, so the page isn't taller than the window and can't drift.
  topOffset?: number
  // Going back: the answer given before, shown selected; and the step back
  // to the previous question (the button shows only when this is passed).
  initialAnswer?: string
  onBack?: () => void
  // Progress shown right above the question, in view while answering: a
  // label (the countdown to the next trait) and how far through (0-100).
  // Without it, only "n of total" shows.
  progress?: { label: ReactNode; percent: number }
  // 'blob': answer dots drawn as small blobs (lab option, see DotScale).
  scaleStyle?: 'dot' | 'blob'
}

export default function QuestionCard({
  questionNumber,
  totalQuestions,
  question,
  format,
  options = [],
  onNext,
  centered = true,
  scaleLabels = ['Strongly disagree', 'Strongly agree'],
  topOffset = 0,
  initialAnswer = '',
  onBack,
  progress,
  scaleStyle = 'dot',
}: QuestionCardProps) {
  const [answer, setAnswer] = useState(initialAnswer)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const hasAnswer = format === 'free-text' ? answer.trim().length > 0 : answer !== ''

  useEffect(() => {
    setAnswer(initialAnswer)
  }, [question, initialAnswer])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [answer])

  function handleNext() {
    onNext(answer)
    setAnswer('')
  }

  return (
    <div
      className="bg-cream flex flex-col items-center px-6 py-12"
      style={{ minHeight: `calc(100vh - ${topOffset}px)` }}
    >
      {progress ? (
        <div className="w-full max-w-md" aria-live="polite">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-sans text-ui text-charcoal">{progress.label}</span>
            <span className="font-sans text-meta text-muted shrink-0">{questionNumber} of {totalQuestions}</span>
          </div>
          <div className="mt-2.5 h-1 rounded-full bg-line overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-charcoal" style={{ width: `${progress.percent}%`, transition: 'width var(--dur-enter) var(--ease)' }} />
          </div>
        </div>
      ) : (
      <div className="relative w-full max-w-md flex items-center justify-center min-h-[44px]">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="absolute left-0 top-0 min-h-[44px] pr-4 font-sans text-[13px] text-muted hover:text-charcoal"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ← Previous
          </button>
        )}
        <span className="font-sans text-[11px] text-muted">
          {questionNumber} of {totalQuestions}
        </span>
      </div>

      )}

      {/* Question + input + button */}
      <div className={`flex-1 flex flex-col items-center w-full max-w-md ${centered ? 'justify-center' : 'justify-start pt-8'}`}>
        <h2 className="font-serif text-[22px] font-medium leading-[1.45] text-charcoal text-center text-balance mb-14">
          {question}
        </h2>

        {format === 'dot-scale' && (
          <DotScale value={answer} onChange={setAnswer} labels={scaleLabels} variant={scaleStyle} />
        )}

        {format === 'custom-options' && (
          <OptionPills options={options} value={answer} onChange={setAnswer} />
        )}

        {format === 'free-text' && (
          <textarea
            ref={textareaRef}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && hasAnswer) {
                e.preventDefault()
                handleNext()
              }
            }}
            placeholder="Type your answer…"
            rows={1}
            className="w-full resize-none overflow-hidden bg-transparent outline-none font-sans text-[15px] text-charcoal placeholder:text-muted border-b border-line pb-2 leading-relaxed"
          />
        )}

        {/* Reserved height so the layout doesn't shift when button appears */}
        <div className="mt-10 h-11 flex items-center justify-center">
          {hasAnswer && (
            <button
              onClick={handleNext}
              className="bg-charcoal text-cream font-sans text-sm px-10 py-3 rounded-full"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function DotScale({
  value,
  onChange,
  labels,
  variant = 'dot',
}: {
  value: string
  onChange: (v: string) => void
  labels: [string, string]
  // 'blob': each answer is a small still blob outline; the chosen one fills
  // with colour and grows a little (200ms, the shared curve).
  variant?: 'dot' | 'blob'
}) {
  const blob = variant === 'blob'
  const size = blob ? 32 : 20
  const labelW = blob ? 'sm:w-8' : 'sm:w-5'
  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Dots with connecting line */}
      <div className="relative flex items-center justify-between w-full">
        <div className="absolute top-1/2 -translate-y-1/2 h-px bg-line" style={{ left: size / 2, right: size / 2 }} />
        {[1, 2, 3, 4, 5].map((n) => {
          const selected = value === String(n)
          return blob ? (
            <button
              key={n}
              onClick={() => onChange(String(n))}
              aria-label={`${n} out of 5`}
              aria-pressed={selected}
              className="relative z-10 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
              style={{ width: 44, height: 44, margin: '-6px', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            >
              <ScaleBlob n={n} selected={selected} size={size} />
            </button>
          ) : (
            <button
              key={n}
              onClick={() => onChange(String(n))}
              aria-label={`${n} out of 5`}
              className="relative z-10 w-5 h-5 rounded-full transition-colors focus:outline-none"
              style={{
                background: selected ? '#262420' : '#F7F4ED',
                border: `2px solid ${selected ? '#262420' : '#8C8A83'}`,
              }}
            />
          )
        })}
      </div>

      {/* Labels */}
      <div className="flex justify-between w-full">
        {/* Phones: labels start and end at the edges. Wider screens: each label is centred under its end dot (sm:w-5 or sm:w-8 = the dot's width; the text overflows evenly both sides). */}
        <span className={`font-sans text-[11px] text-muted ${labelW} sm:flex sm:justify-center sm:whitespace-nowrap`}>{labels[0]}</span>
        <span className={`font-sans text-[11px] text-muted ${labelW} sm:flex sm:justify-center sm:whitespace-nowrap`}>{labels[1]}</span>
      </div>
    </div>
  )
}

// One answer of the blob scale: a still blob shape (seeded per position, so
// the five differ but never change), an outline until chosen, then filled
// with the scale's hue and a little bigger.
function ScaleBlob({ n, selected, size }: { n: number; selected: boolean; size: number }) {
  const d = useMemo(() => generateAnimatedBlobPath(22, 22, 15, buildPointMotionProfile(hashSeed(`scale-${n}`), 8), 0.3, 0), [n])
  const id = `scale-blob-${n}`
  const hue = CURATED_HUES[1]
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      aria-hidden="true"
      style={{ overflow: 'visible', transform: selected ? 'scale(1.25)' : 'none', transition: 'transform var(--dur-ui) var(--ease)' }}
    >
      <defs>
        <radialGradient id={`${id}-g`} cx="45%" cy="40%" r="70%">
          {blobGradientStops(hue, true).map((s, i) => <stop key={i} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity} />)}
        </radialGradient>
      </defs>
      <path d={d} fill="#F7F4ED" stroke="#8C8A83" strokeWidth={2.4} style={{ opacity: selected ? 0 : 1, transition: 'opacity var(--dur-ui) var(--ease)' }} />
      <path d={d} fill={`url(#${id}-g)`} style={{ opacity: selected ? 1 : 0, transition: 'opacity var(--dur-ui) var(--ease)' }} />
    </svg>
  )
}

function OptionPills({
  options,
  value,
  onChange,
}: {
  options: string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-3 w-full">
      {options.map((opt) => {
        const selected = value === opt
        return (
          <button
            key={opt}
            onClick={() => onChange(opt)}
            className="px-6 py-3 rounded-full font-sans text-sm text-center transition-colors focus:outline-none"
            style={{
              background: selected ? '#262420' : '#F7F4ED',
              color: selected ? '#F7F4ED' : '#262420',
              border: `1.5px solid ${selected ? '#262420' : '#E5E1D5'}`,
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
