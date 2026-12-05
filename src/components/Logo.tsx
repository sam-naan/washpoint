import { Link } from 'react-router-dom'

export function LogoMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="8" fill="#087F5B" />
      <path d="M16 5.5c-4.1 0-7.2 3-7.2 7 0 5 7.2 14 7.2 14s7.2-9 7.2-14c0-4-3.1-7-7.2-7Z" fill="#fff" />
      <circle cx="16" cy="12.5" r="2.8" fill="#087F5B" />
    </svg>
  )
}

export function Logo({ className = '', to = '/' }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2 ${className}`} aria-label="WASHPOINT home">
      <LogoMark />
      <span className="font-display text-[17px] font-extrabold tracking-[0.04em] text-ink">WASHPOINT</span>
    </Link>
  )
}
