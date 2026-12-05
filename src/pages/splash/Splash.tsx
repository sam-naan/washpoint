import { useEffect } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LogoMark, Wordmark } from '@/components/Logo'

const EASE = [0.16, 1, 0.3, 1] as const
const PIN_HEIGHT = 76

/** Shown each time the app opens: the pin drops, the toilet assembles, then the pin slides aside as the name opens out. */
export default function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setTimeout(onDone, reduce ? 900 : 3100)
    return () => clearTimeout(t)
  }, [onDone, reduce])

  return (
    <motion.div
      role="status"
      aria-label="WASHPOINT. Find. Reach. Travel Comfortably."
      onClick={onDone}
      className="fixed inset-0 z-[70] flex cursor-pointer flex-col items-center justify-center bg-[radial-gradient(90%_60%_at_50%_42%,#FFFFFF_0%,#F1F9F5_62%,#E2F1E9_100%)]"
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div aria-hidden className="flex items-center">
        <div className="relative">
          {/* ripples spread from where the pin tip lands */}
          {!reduce && [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute -bottom-2 left-1/2 -ml-7 h-5 w-14 rounded-[50%] border-2 border-brand/40"
              initial={{ scale: 0.3, opacity: 0 }}
              animate={{ scale: [0.3, 3], opacity: [0.8, 0] }}
              transition={{ duration: 1.4, ease: 'easeOut', delay: 0.6 + i * 0.22 }}
            />
          ))}
          <motion.div
            style={{ transformOrigin: '50% 100%' }}
            initial={reduce ? false : { y: -170, opacity: 0, scaleY: 1.1 }}
            animate={{ y: 0, opacity: 1, scaleY: 1 }}
            transition={{ type: 'spring', stiffness: 240, damping: 13, delay: 0.15 }}
          >
            <LogoMark size={PIN_HEIGHT} animated={!reduce} className="relative drop-shadow-[0_12px_16px_rgba(6,100,66,0.25)]" />
          </motion.div>
        </div>
        <motion.div
          className="overflow-hidden"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: 'auto' }}
          transition={{ duration: 0.7, ease: EASE, delay: 1.35 }}
        >
          <motion.div
            className="py-2 pr-1"
            style={{ paddingLeft: PIN_HEIGHT * 0.2 }}
            initial={reduce ? false : { x: -36, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.7, ease: EASE, delay: 1.45 }}
          >
            <Wordmark size={PIN_HEIGHT * 0.5} />
          </motion.div>
        </motion.div>
      </div>
      <motion.p
        aria-hidden
        className="mt-6 text-[15px] font-medium text-muted"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 2.05 }}
      >
        Find. Reach. Travel Comfortably.
      </motion.p>
    </motion.div>
  )
}
