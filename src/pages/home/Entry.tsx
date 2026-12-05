import { useCallback, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import Splash from '@/pages/splash/Splash'
import Home from '@/pages/home/Home'

const KEY = 'wp-splash-seen'

/** First open of a session shows the animated intro, then the home screen. */
export default function Entry() {
  const [seen, setSeen] = useState(() => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } })
  const done = useCallback(() => {
    try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ }
    setSeen(true)
  }, [])
  return (
    <AnimatePresence mode="wait">
      {seen ? <Home key="home" /> : <Splash key="splash" onDone={done} />}
    </AnimatePresence>
  )
}
