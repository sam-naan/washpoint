import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LogoMark } from '@/components/Logo'

const EASE = [0.16, 1, 0.3, 1] as const
const WASH = 'WASH'.split('')
const POINT = 'POINT'.split('')

/** Intro: the pin drops and lands, ripples spread from its tip, then the name settles in. */
export default function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 900 : 3000)
    return () => clearTimeout(t)
  }, [onDone, reduce])

  const letter = (ch: string, i: number, tone: string) => (
    <motion.span
      key={`${tone}${i}`}
      className={`inline-block ${tone}`}
      initial={reduce ? false : { y: 18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: EASE, delay: 1.45 + (tone === 'text-ink' ? i : i + 4) * 0.045 }}
    >{ch}</motion.span>
  )

  return (
    <motion.div
      role="img"
      aria-label="WASHPOINT. Find. Reach. Travel Comfortably."
      onClick={onDone}
      className="fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center bg-[radial-gradient(90%_60%_at_50%_38%,#FFFFFF_0%,#EEF7F2_62%,#DDEFE6_100%)]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div className="relative grid h-36 w-36 place-items-center">
        {/* ripples centred on where the pin tip lands */}
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute bottom-[8px] h-14 w-14 rounded-full border-2 border-brand/40"
            style={{ scaleY: 0.42 }}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={reduce ? { opacity: 0 } : { scale: [0.4, 3.4], opacity: [0.8, 0] }}
            transition={{ duration: 1.7, ease: 'easeOut', delay: 0.85 + i * 0.28 }}
          />
        ))}
        <motion.div
          className="relative"
          style={{ transformOrigin: '50% 95%' }}
          initial={reduce ? false : { y: -150, opacity: 0, scaleY: 1.08 }}
          animate={{ y: 0, opacity: 1, scaleY: 1 }}
          transition={{ type: 'spring', stiffness: 230, damping: 12, mass: 1, delay: 0.25 }}
        >
          <LogoMark size={128} className="drop-shadow-[0_16px_20px_rgba(6,100,66,0.28)]" />
        </motion.div>
      </div>

      <h1 className="mt-7 flex font-display text-[34px] font-extrabold tracking-tight" aria-hidden>
        {WASH.map((c, i) => letter(c, i, 'text-ink'))}
        {POINT.map((c, i) => letter(c, i, 'text-brand'))}
      </h1>
      <motion.p
        aria-hidden
        className="mt-2 text-[15px] font-medium text-muted"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 2.05 }}
      >
        Find. Reach. Travel Comfortably.
      </motion.p>
    </motion.div>
  )
}
