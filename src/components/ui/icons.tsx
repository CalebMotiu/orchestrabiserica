import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function base({ size = 24, ...rest }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
    ...rest,
  }
}

export const BookIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
    <path d="M12 6.5v13" />
  </svg>
)
export const ScoreIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="5" y="3" width="14" height="18" rx="2.5" />
    <path d="M12 8v6.5" />
    <circle cx="10.5" cy="15" r="1.8" />
    <path d="M12 8l3 1.2" />
  </svg>
)
export const TunerIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 17a8 8 0 0 1 16 0" />
    <path d="M12 17l3.5-5" />
    <path d="M6.5 10.5l1 1M12 7.5V9M17.5 10.5l-1 1" />
  </svg>
)
export const SlidersIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </svg>
)
export const ChevronRightIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 5l7 7-7 7" />
  </svg>
)
export const CloseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)
export const InfoIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 11v6M12 7.5v.01" />
  </svg>
)
export const StarIcon = ({ filled = true, ...p }: IconProps & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? 'currentColor' : 'none'} strokeWidth={1.8}>
    <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8L12 3.2Z" />
  </svg>
)
export const BoltIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M13.5 2L5 13.5h6L10 22l9-12h-6.2L13.5 2Z" />
  </svg>
)
export const FlameIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M12.5 2c.6 3.6-1.6 5.3-3.2 7.4C7.9 11.2 7 13 7 15a5 5 0 0 0 10 0c0-2.3-1-4.2-2.2-5.6-.2 1.3-.9 2.3-2 2.8.6-3.4.3-7.1-.3-10.2Z" />
  </svg>
)
export const MandolinIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M18.6 2.6l2.8 2.8-1.4 1.4-.7-.2-4.2 4.2c1.6 2.8 1.1 6.4-1.3 8.8-2.9 2.9-7.4 3-9.9.5s-2.4-7 .5-9.9c2.4-2.4 6-2.9 8.8-1.3l4.2-4.2-.2-.7 1.4-1.4ZM9.5 12a2 2 0 1 0 2.5 2.5A2 2 0 0 0 9.5 12Z" />
  </svg>
)
export const GuitarIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M19.2 2.2l2.6 2.6-1.3 1.3-.8-.1-3.4 3.4.4.4-1.4 1.4-.3-.3c1.1 1.9.6 3.9-.6 4.4-.6.3-.8.7-.8 1.4.1 1.3-.4 2.6-1.4 3.5-2.2 2.1-6 1.8-8.4-.6s-2.7-6.2-.6-8.4c.9-1 2.2-1.5 3.5-1.4.7 0 1.1-.2 1.4-.8.5-1.2 2.5-1.7 4.4-.6l-.3-.3 1.4-1.4.4.4 3.4-3.4-.1-.8 1.3-1.3ZM9 12.5a2.2 2.2 0 1 0 2.5 2.5A2.2 2.2 0 0 0 9 12.5Z" />
  </svg>
)
export const PianoIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M8 5v14M12 5v14M16 5v14" />
    <path d="M6.5 5v7h3V5M14.5 5v7h3V5" fill="currentColor" />
  </svg>
)

export const MetronomeIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 3h6l4 18H5L9 3Z" />
    <path d="M7 15h10" />
    <path d="M12 15l5-9" />
  </svg>
)

export const MinusIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 12h14" />
  </svg>
)

export const PlusIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const TargetIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
)
export const TrophyIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M7 3h10v2h3v2a5 5 0 0 1-4.4 5A5 5 0 0 1 13 15v3h3v3H8v-3h3v-3a5 5 0 0 1-2.6-3A5 5 0 0 1 4 7V5h3V3Zm0 4H6a3 3 0 0 0 1.2 2.4C7.1 8.6 7 7.8 7 7Zm10 0c0 .8-.1 1.6-.2 2.4A3 3 0 0 0 18 7h-1Z" />
  </svg>
)
/** Treasure chest for recap lessons, in the gold of the stars. */
export const ChestIcon = ({ size = 24, ...p }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden focusable={false} {...p}>
    <g className="fill-secondary stroke-secondary-strong" strokeWidth="3" strokeLinejoin="round">
      <path d="M8 26c0-11 8-18 24-18s24 7 24 18v4H8v-4Z" />
      <rect x="8" y="30" width="48" height="26" rx="4" />
    </g>
    <path d="M20 10v46M44 10v46" className="stroke-secondary-strong" strokeWidth="3" />
    <rect x="25" y="24" width="14" height="16" rx="3" className="fill-ink" />
    <circle cx="32" cy="31" r="2.5" className="fill-secondary" />
  </svg>
)
export const SpeakerIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
)
export const StopIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
  </svg>
)
export const TurtleIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 15.5a7 6 0 0 1 14 0z" fill="currentColor" fillOpacity={0.15} />
    <path d="M18 14.5h1.5a2 2 0 0 0 0-4H18" />
    <path d="M6.5 15.5l-.5 2.5M15.5 15.5l.5 2.5" />
    <path d="M8.5 10.5l2.5 5M13.5 10.5l-2.5 5" />
  </svg>
)
export const ChevronLeftIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
)
export const NoteIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 18V5l10-2v12" />
    <circle cx="6.5" cy="18" r="2.5" fill="currentColor" />
    <circle cx="16.5" cy="15" r="2.5" fill="currentColor" />
  </svg>
)
export const ChordIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M9.5 3v18M14.5 3v18M5 9h14M5 15h14" />
    <circle cx="9.5" cy="12" r="1.6" fill="currentColor" />
    <circle cx="14.5" cy="6" r="1.6" fill="currentColor" />
  </svg>
)
export const WaveIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2 12c1.5-4 3-4 4.5 0s3 4 4.5 0 3-4 4.5 0 3 4 4.5 0 1.5-2 2-2" />
  </svg>
)
export const LockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)
export const DownloadIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </svg>
)
export const UploadIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 16V5M7 9.5l5-5 5 5M5 20h14" />
  </svg>
)
export const TrashIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </svg>
)
export const MicIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" />
  </svg>
)
export const HandTapIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.6-2.2L4 15.5a1.6 1.6 0 0 1 2.4-2.1L9 15" />
  </svg>
)
export const PauseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 5v14M15 5v14" />
  </svg>
)
export const PlayIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7 5l12 7-12 7z" fill="currentColor" />
  </svg>
)

/** iOS "Share" button: a box with an arrow leaving the top. */
export const ShareIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 15V4M8.5 7.5 12 4l3.5 3.5" />
    <path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1" />
  </svg>
)
/** iOS "Add to Home Screen": a square with a plus. */
export const AddSquareIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3.5" />
    <path d="M12 8.5v7M8.5 12h7" />
  </svg>
)
/** Browser overflow menu (three dots). */
export const MoreIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="5.5" r="1.2" />
    <circle cx="12" cy="12" r="1.2" />
    <circle cx="12" cy="18.5" r="1.2" />
  </svg>
)
