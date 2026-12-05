import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { AuthProvider } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { Skeleton } from '@/components/ui'
import Home from '@/pages/home/Home'
import Splash from '@/pages/splash/Splash'
import { BottomNav } from '@/components/layout/BottomNav'
import { Forgot, ResetPassword } from '@/pages/auth/Auth'
import Welcome from '@/pages/welcome/Welcome'
import AccountAccess from '@/pages/welcome/AccountAccess'
import { About, Contact, NotFound, Privacy, Terms } from '@/pages/Static'

const Discover = lazy(() => import('@/pages/discover/Discover'))
const RoutePlanner = lazy(() => import('@/pages/route-planner/RoutePlanner'))
const WashroomPage = lazy(() => import('@/pages/washroom/WashroomPage'))
const Emergency = lazy(() => import('@/pages/emergency/Emergency'))
const Profile = lazy(() => import('@/pages/profile/Profile'))
const Suggest = lazy(() => import('@/pages/profile/Suggest'))
const profileMod = () => import('@/pages/profile/Profile')
const SavedPage = lazy(() => profileMod().then((m) => ({ default: m.SavedPage })))
const MyReviews = lazy(() => profileMod().then((m) => ({ default: m.MyReviews })))
const biz = () => import('@/pages/business/Business')
const adm = () => import('@/pages/admin/Admin')
const B = (k: string) => lazy(() => biz().then((m) => ({ default: (m as unknown as Record<string, React.ComponentType>)[k] })))
const A = (k: string) => lazy(() => adm().then((m) => ({ default: (m as unknown as Record<string, React.ComponentType>)[k] })))
const BizShell = B('BusinessShell'), BizLanding = B('BusinessLanding'), BizRegister = B('BusinessRegister'), BizDashboard = B('BizDashboard'), BizWashrooms = B('BizWashrooms'), BizAdd = B('BizAdd'), BizAvail = B('BizAvailability'), BizReviews = B('BizReviews'), BizProfile = B('BizProfile'), BizSettings = B('BizSettings')
const AdmShell = A('AdminShell'), AdmDash = A('AdminDashboard'), AdmW = A('AdminWashrooms'), AdmApp = A('AdminApprovals'), AdmRep = A('AdminReports'), AdmUsers = A('AdminUsers'), AdmBiz = A('AdminBusinesses'), AdmRev = A('AdminReviews'), AdmAn = A('AdminAnalytics'), AdmSet = A('AdminSettings')

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } } })
const Fallback = () => <div className="p-8"><Skeleton className="h-8 w-56" /><Skeleton className="mt-4 h-72 w-full" /></div>

/** The scrolling area inside the phone-width frame; each new screen starts at the top. */
function Screen({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  useEffect(() => { ref.current?.scrollTo(0, 0) }, [pathname])
  return <div ref={ref} className="phone-scroll">{children}</div>
}

export default function App() {
  // The logo animation plays on every app open (each fresh load), not on in-app navigation.
  const [intro, setIntro] = useState(true)
  const endIntro = useCallback(() => setIntro(false), [])
  return (
    <MotionConfig reducedMotion="user">
    <div className="phone">
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <AnimatePresence>{intro && <Splash key="splash" onDone={endIntro} />}</AnimatePresence>
        {!intro && <BrowserRouter>
          <Screen>
          <Suspense fallback={<Fallback />}>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/home" element={<Home />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/route-planner" element={<RoutePlanner />} />
              <Route path="/washroom/:id" element={<WashroomPage />} />
              <Route path="/emergency" element={<Emergency />} />
              <Route path="/login/:kind?" element={<AccountAccess />} />
              <Route path="/register" element={<Navigate to="/login/traveller?mode=signup" replace />} />
              <Route path="/forgot-password" element={<Forgot />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/about" element={<About />} /><Route path="/contact" element={<Contact />} /><Route path="/privacy" element={<Privacy />} /><Route path="/terms" element={<Terms />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/saved" element={<SavedPage />} /><Route path="/reviews" element={<MyReviews />} />
                <Route path="/profile" element={<Profile />} /><Route path="/suggest" element={<Suggest />} />
              </Route>

              <Route path="/business" element={<BizLanding />} />
              <Route path="/business/register" element={<BizRegister />} />
              <Route element={<ProtectedRoute roles={['BUSINESS_OWNER', 'ADMIN']} />}>
                <Route element={<BizShell />}>
                  <Route path="/business/dashboard" element={<BizDashboard />} /><Route path="/business/washrooms" element={<BizWashrooms />} />
                  <Route path="/business/add-washroom" element={<BizAdd />} /><Route path="/business/availability" element={<BizAvail />} />
                  <Route path="/business/reviews" element={<BizReviews />} /><Route path="/business/profile" element={<BizProfile />} /><Route path="/business/settings" element={<BizSettings />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute roles={['ADMIN']} />}>
                <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                <Route element={<AdmShell />}>
                  <Route path="/admin/dashboard" element={<AdmDash />} /><Route path="/admin/washrooms" element={<AdmW />} /><Route path="/admin/approvals" element={<AdmApp />} />
                  <Route path="/admin/reports" element={<AdmRep />} /><Route path="/admin/users" element={<AdmUsers />} /><Route path="/admin/businesses" element={<AdmBiz />} />
                  <Route path="/admin/reviews" element={<AdmRev />} /><Route path="/admin/analytics" element={<AdmAn />} /><Route path="/admin/settings" element={<AdmSet />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <BottomNav />
          </Screen>
        </BrowserRouter>}
        <Toaster position="top-center" richColors closeButton />
      </AuthProvider>
    </QueryClientProvider>
    </div>
    </MotionConfig>
  )
}
