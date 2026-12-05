import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

const WORD = 'WASHPOINT'.split('')
const EASE = [0.16, 1, 0.3, 1] as const

/** Intro screen: the pin drops onto the tile, ripples spread from where it lands, then the name settles in. */
export default function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 900 : 3000)
    return () => clearTimeout(t)
  }, [onDone, reduce])

  return (
    <motion.div
      role="img"
      aria-label="WASHPOINT. Find. Reach. Travel Comfortably."
      onClick={onDone}
      className="fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center bg-brand-600 bg-[radial-gradient(120%_80%_at_50%_30%,#16A36A_0%,#087F5B_55%,#066847_100%)]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div className="relative grid h-32 w-32 place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute h-32 w-32 rounded-full border-2 border-white/50"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={reduce ? { opacity: 0 } : { scale: [0.7, 2.6], opacity: [0.7, 0] }}
            transition={{ duration: 1.6, ease: 'easeOut', delay: 0.95 + i * 0.3 }}
          />
        ))}
        <motion.svg
          width="128" height="128" viewBox="0 0 32 32" aria-hidden
          className="relative drop-shadow-[0_18px_30px_rgba(6,40,28,0.35)]"
          initial={reduce ? false : { scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
        >
          <rect width="32" height="32" rx="8" fill="#FFFFFF" />
          <motion.g
            style={{ transformOrigin: '16px 26px' }}
            initial={reduce ? false : { y: -26, opacity: 0, scaleY: 1.15 }}
            animate={{ y: 0, opacity: 1, scaleY: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 11, mass: 0.9, delay: 0.5 }}
          >
            <path d="M16 5.5c-4.1 0-7.2 3-7.2 7 0 5 7.2 14 7.2 14s7.2-9 7.2-14c0-4-3.1-7-7.2-7Z" fill="#087F5B" />
            <motion.circle
              cx="16" cy="12.5" r="2.8" fill="#FFFFFF"
              style={{ transformOrigin: '16px 12.5px' }}
              initial={reduce ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.95 }}
            />
          </motion.g>
        </motion.svg>
      </div>

      <h1 className="mt-9 flex font-display text-[30px] font-extrabold tracking-[0.14em] text-white" aria-hidden>
        {WORD.map((ch, i) => (
          <motion.span
            key={i}
            className="inline-block"
            initial={reduce ? false : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, ease: EASE, delay: 1.35 + i * 0.045 }}
          >
            {ch}
          </motion.span>
        ))}
      </h1>
      <motion.p
        aria-hidden
        className="mt-3 text-[15px] font-medium text-white/90"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 2.0 }}
      >
        Find. Reach. Travel Comfortably.
      </motion.p>
    </motion.div>
  )
}
