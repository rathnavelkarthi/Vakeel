import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider, useAuthIdentity } from './lib/auth'
import { CommandPalette } from './components/CommandPalette'
import { LandingPage } from './pages/LandingPage'

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
)
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
)
const ProfileSetupPage = lazy(() =>
  import('./pages/ProfileSetupPage').then((m) => ({ default: m.ProfileSetupPage }))
)
const AskPage = lazy(() =>
  import('./pages/AskPage').then((m) => ({ default: m.AskPage }))
)
const ChatPage = lazy(() =>
  import('./pages/ChatPage').then((m) => ({ default: m.ChatPage }))
)
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
)
const SearchLawPage = lazy(() =>
  import('./pages/SearchLawPage').then((m) => ({ default: m.SearchLawPage }))
)
const AdvocatesPage = lazy(() =>
  import('./pages/AdvocatesPage').then((m) => ({ default: m.AdvocatesPage }))
)
const LawyerSignupPage = lazy(() =>
  import('./pages/LawyerSignupPage').then((m) => ({
    default: m.LawyerSignupPage,
  }))
)

function PageFallback() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
        color: 'var(--muted)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        gap: 10,
      }}
    >
      <span
        className="streaming-dot"
        aria-hidden="true"
        style={{ background: 'var(--lime)' }}
      />
      <span>Loading Vakeelapp…</span>
    </div>
  )
}

interface ErrorBoundaryState {
  hasError: boolean
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Vakeelapp view error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: '100dvh',
            background: 'var(--bg)',
            color: 'var(--ink)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              background: 'var(--surface-card)',
              border: '1px solid var(--line)',
              borderRadius: 16,
              padding: 28,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 24,
                lineHeight: 1.2,
                color: 'var(--ink)',
              }}
            >
              Something went wrong loading this view.
            </div>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'var(--muted-dim)',
              }}
            >
              Please reload the page or return home to continue your session.
            </p>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                flexWrap: 'wrap',
                marginTop: 6,
              }}
            >
              <button
                type="button"
                className="pressable"
                onClick={() => window.location.reload()}
                style={{
                  minHeight: 40,
                  padding: '0 18px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'var(--lime)',
                  color: 'var(--lime-ink)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Reload page
              </button>
              <Link
                to="/"
                className="pressable"
                onClick={() => this.setState({ hasError: false })}
                style={{
                  minHeight: 40,
                  padding: '0 18px',
                  borderRadius: 999,
                  border: '1px solid var(--line)',
                  background: 'var(--surface-hover)',
                  color: 'var(--ink)',
                  fontSize: 13,
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                Back to home
              </Link>
            </div>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

function AdminRoute() {
  const { isAdmin } = useAuthIdentity()
  if (!isAdmin) return <Navigate to="/login?next=/admin" replace />
  return <AdminPage />
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <CommandPalette />
        <Toaster
          theme="dark"
          position="top-center"
          toastOptions={{
            style: {
              background: 'var(--surface-card)',
              border: '1px solid var(--line-lime)',
              color: 'var(--ink)',
              borderRadius: '999px',
              fontSize: '12.5px',
            },
          }}
        />
        <Suspense fallback={<PageFallback />}>
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<AuthPage initialMode="login" />} />
              <Route path="/signup" element={<AuthPage initialMode="signup" />} />
              <Route path="/forgot-password" element={<AuthPage initialMode="recover" />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/profile-setup" element={<ProfileSetupPage />} />
              <Route path="/app" element={<AskPage />} />
              <Route path="/ask" element={<AskPage />} />
              <Route path="/app/chat" element={<ChatPage />} />
              <Route path="/app/chat/:caseId" element={<ChatPage />} />
              <Route path="/chat" element={<Navigate to="/app/chat" replace />} />
              <Route path="/app/search-law" element={<SearchLawPage />} />
              <Route path="/search-law" element={<Navigate to="/app/search-law" replace />} />
              <Route path="/app/advocates" element={<AdvocatesPage />} />
              <Route path="/advocates" element={<Navigate to="/app/advocates" replace />} />
              <Route path="/advocates/join" element={<LawyerSignupPage />} />
              <Route
                path="/lawyer-signup"
                element={<Navigate to="/advocates/join" replace />}
              />
              <Route path="/admin" element={<AdminRoute />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ErrorBoundary>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
