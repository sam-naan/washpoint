import { useId } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

/* The WASHPOINT logo, drawn entirely in code: a map pin holding a toilet, then a two-tone wordmark. */
const PIN = 'M40 0C18 0 0 17.5 0 39.5C0 54 8 65 20 79C29 89.5 35 96 38 100C39 101.3 41 101.3 42 100C45 96 51 89.5 60 79C72 65 80 54 80 39.5C80 17.5 62 0 40 0Z'
const TANK = 'M30.5 18H49.5Q52.5 18 52.5 21V40Q52.5 42 50.5 42H29.5Q27.5 42 27.5 40V21Q27.5 18 30.5 18Z'
const BOWL = 'M25.5 46H54.5Q56 46 56 47.5V52Q56 53.5 54.3 53.6C52.8 58 50 61 46.5 62.6L48.4 69Q49 71 47 71H33Q31 71 31.6 69L33.5 62.6C30 61 27.2 58 25.7 53.6Q24 53.5 24 52V47.5Q24 46 25.5 46Z'
const GREEN = '#0A8A5E'

/** Pin mark. `size` is its height. With `animated`, the toilet assembles piece by piece inside the pin. */
export function LogoMark({ size = 32, animated = false, className = '' }: { size?: number; animated?: boolean; className?: string }) {
  const id = useId()
  const from = <T,>(v: T) => (animated ? v : false)
  return (
    <svg width={size * 0.8} height={size} viewBox="0 0 80 101" aria-hidden className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#119E6C" /><stop offset="1" stopColor="#067F54" /></linearGradient>
      </defs>
      <path d={PIN} fill={`url(#${id})`} />
      <motion.g initial={from({ y: -14, opacity: 0 })} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.6 }}>
        <path d={TANK} fill="#fff" />
        <motion.circle cx="40" cy="27" r="2.2" fill={GREEN} initial={from({ scale: 0 })} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 1.05 }} />
      </motion.g>
      <motion.path d={BOWL} fill="#fff" initial={from({ scale: 0.3, opacity: 0 })} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 17, delay: 0.8 }} />
    </svg>
  )
}

/** "WASH" in near-black, "POINT" in green. */
export function Wordmark({ size }: { size: number }) {
  return (
    <span className="whitespace-nowrap font-sans font-extrabold leading-none tracking-[-0.04em]" style={{ fontSize: size }}>
      <span className="text-[#0B151E]">WASH</span><span style={{ color: GREEN }}>POINT</span>
    </span>
  )
}

/** Mark and wordmark side by side. `height` is the pin height; the text scales with it. */
export function LogoLockup({ height = 32, className = '' }: { height?: number; className?: string }) {
  return (
    <span role="img" aria-label="WASHPOINT" className={`inline-flex items-center ${className}`} style={{ gap: height * 0.2 }}>
      <LogoMark size={height} />
      <span aria-hidden><Wordmark size={height * 0.5} /></span>
    </span>
  )
}

export function Logo({ className = '', to = '/', height = 32 }: { className?: string; to?: string; height?: number }) {
  return (
    <Link to={to} className={`inline-flex items-center ${className}`} aria-label="WASHPOINT home">
      <LogoLockup height={height} />
    </Link>
  )
}
