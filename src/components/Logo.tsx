import { useId } from 'react'
import { Link } from 'react-router-dom'

/** Pin-and-toilet mark, redrawn as vector from the WASHPOINT logo so it stays sharp at any size. */
export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#14A06F" /><stop offset="1" stopColor="#067A50" /></linearGradient>
      </defs>
      <path d="M16 1.5C9.9 1.5 5 6.2 5 12.1c0 7.9 9.3 17 10.4 18.1.4.4.8.4 1.2 0C17.7 29.1 27 20 27 12.1 27 6.2 22.1 1.5 16 1.5Z" fill={`url(#${id})`} />
      <rect x="11.6" y="5.4" width="8.8" height="6" rx="1.6" fill="#fff" />
      <rect x="14.6" y="7" width="2.8" height="1" rx=".5" fill="#0A8A5E" />
      <rect x="10" y="12.4" width="12" height="2.2" rx="1.1" fill="#fff" />
      <path d="M11.2 15.4h9.6c0 3-1.2 4.9-2.8 5.7V23h-4v-1.9c-1.6-.8-2.8-2.7-2.8-5.7Z" fill="#fff" />
    </svg>
  )
}

/** The supplied logo image (background removed so it sits on any light surface). */
export function LogoImage({ className = 'h-8' }: { className?: string }) {
  return <img src="/logo.png" alt="WASHPOINT" width={132} height={37} className={`w-auto ${className}`} />
}

export function Logo({ className = '', to = '/', imgClass = 'h-8' }: { className?: string; to?: string; imgClass?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center ${className}`} aria-label="WASHPOINT home">
      <LogoImage className={imgClass} />
    </Link>
  )
}
