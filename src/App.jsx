import { useEffect, useMemo, useRef, useState } from 'react'
import TabBar from './components/TabBar.jsx'
import HomeScreen from './components/HomeScreen.jsx'
import PlannerScreen from './components/PlannerScreen.jsx'
import DocsListsScreen from './components/DocsListsScreen.jsx'
import PhotosScreen from './components/PhotosScreen.jsx'
import FamilyScreen from './components/FamilyScreen.jsx'
import SignInScreen from './components/SignInScreen.jsx'
import InviteBanner from './components/InviteBanner.jsx'
import UpdateBanner from './components/UpdateBanner.jsx'
import Wallpaper from './components/Wallpaper.jsx'
import LockScreen from './components/LockScreen.jsx'
import { useAppLock } from './hooks/useAppLock.js'
import { useAuth } from './hooks/useAuth.js'
import { useUpdatePrompt } from './hooks/useUpdatePrompt.js'
import { useFamilyStore } from './hooks/useFamilyStore.js'
import { useExternalCalendars } from './hooks/useExternalCalendars.js'
import { useNativeReminders } from './hooks/useNativeReminders.js'
import { useWidgetSync } from './hooks/useWidgetSync.js'
import { useHousehold } from './hooks/useHousehold.js'
import { useTheme } from './hooks/useTheme.js'
import { captureJoinCodeFromUrl, clearPendingJoinCode } from './lib/household.js'
import { isSupabaseConfigured } from './lib/supabase.js'
import { applyStatusBarTheme, initNativeChrome } from './lib/nativeChrome.js'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'

const LOCAL_ONLY_KEY = 'treehouse:localOnly'
const PLANNER_MODE_KEY = 'treehouse:plannerMode'
const DOCS_MODE_KEY = 'treehouse:docsMode'
const WALLPAPER_KEY = 'treehouse:wallpaper'

export default function App() {
  const [tab, setTab] = useState('home')
  // Which view of the Calendar tab (week | calendar) is active. Lives here so
  // Home's shortcut links can deep-link straight to a view, and is remembered
  // per device so the tab reopens where you left it.
  const [plannerMode, setPlannerModeState] = useState(() => {
    const saved = localStorage.getItem(PLANNER_MODE_KEY)
    return saved === 'calendar' ? 'calendar' : 'week'
  })
  const setPlannerMode = (mode) => {
    localStorage.setItem(PLANNER_MODE_KEY, mode)
    setPlannerModeState(mode)
  }

  // Which view of the Docs & Lists tab (documents | todos | lists) is active.
  const [docsMode, setDocsModeState] = useState(() => {
    const saved = localStorage.getItem(DOCS_MODE_KEY)
    return saved === 'todos' || saved === 'lists' ? saved : 'documents'
  })
  const setDocsMode = (mode) => {
    localStorage.setItem(DOCS_MODE_KEY, mode)
    setDocsModeState(mode)
  }

  // A specific Planner item to open when we land there, set by Home's
  // deep-links: { kind: 'event' | 'todo' | 'date', id?, date? }. Cleared once
  // the target screen has opened it.
  const [plannerFocus, setPlannerFocus] = useState(null)

  // Navigation targets are bottom-bar tabs, plus the virtual 'week' /
  // 'calendar' / 'todos' ids used by Home's shortcuts, which land on the
  // Planner tab.
  const navigate = (target) => {
    setPlannerFocus(null)
    if (target === 'week' || target === 'calendar') {
      setPlannerMode(target)
      setTab('planner')
      return
    }
    if (target === 'todos' || target === 'lists' || target === 'documents') {
      setDocsMode(target)
      setTab('documents')
      return
    }
    setTab(target)
  }

  // Open a specific event, to-do or calendar date — used by Home's clickable
  // items. Events/dates land on the Calendar tab; to-dos on the Docs & Lists tab.
  const openItem = (target) => {
    if (target.type === 'todo') {
      setDocsMode('todos')
      setPlannerFocus({ kind: 'todo', id: target.id })
      setTab('documents')
      return
    }
    if (target.type === 'event') {
      setPlannerFocus({ kind: 'event', id: target.id, date: target.date })
    } else {
      setPlannerFocus({ kind: 'date', date: target.date })
    }
    setPlannerMode('calendar')
    setTab('planner')
  }
  const auth = useAuth()
  const household = useHousehold(auth.user)
  // Cloud data owner: resolved household owner. Null until resolution
  // finishes, which pauses cloud sync rather than loading the wrong row.
  const ownerId = household.loading ? null : household.ownerId
  const store = useFamilyStore(auth.user, ownerId)
  const externalCalendars = useExternalCalendars(store.data.externalCalendars)
  // Native Android shell only: arm on-device alarms from the events/to-dos.
  useNativeReminders(store.data)
  // Native Android shell only: feed today's items to the home-screen widget.
  useWidgetSync(store.data)
  const appLock = useAppLock()
  // Invite code captured from a ?join=CODE link (survives the sign-in
  // redirect in sessionStorage).
  const [pendingJoinCode, setPendingJoinCode] = useState(() => captureJoinCodeFromUrl())
  // "Use on this device only": remembered so the sign-in screen doesn't come
  // back on every load. Signing in later clears it (Family tab).
  const [localOnly, setLocalOnly] = useState(
    () => localStorage.getItem(LOCAL_ONLY_KEY) === '1',
  )
  const updateReady = useUpdatePrompt()
  const { theme, setTheme } = useTheme()
  // Native shell only: hide the launch splash and keep the status bar in step
  // with the theme.
  useEffect(() => {
    initNativeChrome()
  }, [])
  useEffect(() => {
    applyStatusBarTheme()
  }, [theme])
  // Native shell only: home-screen shortcuts open app.nest.family://go/<view>.
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined
    const go = (url) => {
      const target = /^app\.nest\.family:\/\/go\/(calendar|todos|home)/.exec(url || '')?.[1]
      setPlannerFocus(null)
      if (target === 'calendar') {
        setPlannerMode('calendar')
        setTab('planner')
      } else if (target === 'todos') {
        setDocsMode('todos')
        setTab('documents')
      } else if (target === 'home') {
        setTab('home')
      }
    }
    CapacitorApp.getLaunchUrl()
      .then((res) => go(res?.url))
      .catch(() => {})
    let handle
    CapacitorApp.addListener('appUrlOpen', (event) => go(event.url)).then((h) => {
      handle = h
    })
    return () => handle?.remove()
  }, [])
  const [wallpaper, setWallpaperState] = useState(
    () => localStorage.getItem(WALLPAPER_KEY) !== '0',
  )
  const setWallpaper = (on) => {
    localStorage.setItem(WALLPAPER_KEY, on ? '1' : '0')
    setWallpaperState(on)
  }

  // Undo for deletes: mutate immediately, keep a snapshot for a few seconds.
  // File blobs are only purged when the undo window closes, so undo restores
  // documents/photos completely.
  const [undoMessage, setUndoMessage] = useState(null)
  const undoRef = useRef(null) // { snapshot, fileIds } for the pending delete
  const undoTimerRef = useRef(null)

  const finalizeUndo = () => {
    clearTimeout(undoTimerRef.current)
    const pending = undoRef.current
    if (pending?.fileIds.length) store.purgeFiles(pending.fileIds)
    undoRef.current = null
    setUndoMessage(null)
  }

  const deleteWithUndo = (message, mutate, fileIds = []) => {
    // A new delete finalizes any previous pending one first.
    finalizeUndo()
    undoRef.current = { snapshot: store.data, fileIds }
    mutate()
    setUndoMessage(message)
    undoTimerRef.current = setTimeout(finalizeUndo, 6000)
  }

  const undo = () => {
    clearTimeout(undoTimerRef.current)
    if (undoRef.current) store.restore(undoRef.current.snapshot)
    undoRef.current = null
    setUndoMessage(null)
  }

  // The store, with destructive actions routed through the undo machinery.
  const actions = useMemo(
    () => ({
      ...store,
      removeEvent: (id) => {
        const event = store.data.events.find((e) => e.id === id)
        deleteWithUndo(
          event?.repeat !== 'none' ? 'Series deleted' : 'Event deleted',
          () => store.removeEvent(id),
        )
      },
      skipEventOccurrence: (id, dateKey) =>
        deleteWithUndo('Day removed from series', () => store.skipEventOccurrence(id, dateKey)),
      removeTodo: (id) => deleteWithUndo('To-do deleted', () => store.removeTodo(id)),
      clearDoneTodos: () =>
        deleteWithUndo('Completed to-dos cleared', () => store.clearDoneTodos()),
      removeDocument: (id) => {
        const doc = store.data.documents.find((x) => x.id === id)
        deleteWithUndo('Document deleted', () => store.removeDocument(id), doc ? [doc.fileId] : [])
      },
      removePhoto: (id) => {
        const photo = store.data.photos.find((x) => x.id === id)
        deleteWithUndo('Photo deleted', () => store.removePhoto(id), photo ? [photo.fileId] : [])
      },
      removeChild: (id) => {
        const member = store.data.children.find((c) => c.id === id)
        deleteWithUndo(
          member ? `${member.name} removed` : 'Member removed',
          () => store.removeChild(id),
          member?.avatarFileId ? [member.avatarFileId] : [],
        )
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.data],
  )

  const dismissInvite = () => {
    clearPendingJoinCode()
    setPendingJoinCode(null)
  }

  if (appLock.locked) {
    return <LockScreen onUnlock={appLock.unlock} />
  }

  if (auth.loading) {
    return <div className="app-loading" aria-label="Loading" />
  }

  if (isSupabaseConfigured && !auth.user && !localOnly) {
    return (
      <SignInScreen
        onGoogle={auth.signInWithGoogle}
        onSkip={() => {
          localStorage.setItem(LOCAL_ONLY_KEY, '1')
          setLocalOnly(true)
        }}
      />
    )
  }

  return (
    <div className="app">
      <Wallpaper photos={store.data.photos} enabled={wallpaper} />
      <main className="app-main">
        {pendingJoinCode && auth.user && (
          <InviteBanner
            code={pendingJoinCode}
            onJoined={() => {
              dismissInvite()
              household.refresh()
              setTab('family')
            }}
            onDismiss={dismissInvite}
          />
        )}
        {tab === 'home' && (
          <HomeScreen
            data={store.data}
            onNavigate={navigate}
            onOpen={openItem}
            addPlanItem={store.addPlanItem}
            updatePlanItem={store.updatePlanItem}
            removePlanItem={store.removePlanItem}
            externalOccurrences={externalCalendars.occurrencesInRange}
          />
        )}
        {tab === 'planner' && (
          <PlannerScreen
            mode={plannerMode}
            onModeChange={(mode) => {
              // Switching pills is a fresh navigation — drop any deep-link
              // focus so it doesn't re-open when the view remounts.
              setPlannerFocus(null)
              setPlannerMode(mode)
            }}
            store={actions}
            externalOccurrences={externalCalendars.occurrencesInRange}
            focus={plannerFocus}
          />
        )}
        {tab === 'documents' && (
          <DocsListsScreen
            mode={docsMode}
            onModeChange={(mode) => {
              setPlannerFocus(null)
              setDocsMode(mode)
            }}
            store={actions}
            focus={plannerFocus}
          />
        )}
        {tab === 'photos' && (
          <PhotosScreen
            data={store.data}
            addPhotos={store.addPhotos}
            updatePhoto={store.updatePhoto}
            removePhoto={actions.removePhoto}
          />
        )}
        {tab === 'family' && (
          <FamilyScreen
            data={store.data}
            addChild={store.addChild}
            updateChild={store.updateChild}
            removeChild={actions.removeChild}
            addExternalCalendar={store.addExternalCalendar}
            updateExternalCalendar={store.updateExternalCalendar}
            removeExternalCalendar={store.removeExternalCalendar}
            externalCalendars={externalCalendars}
            syncState={store.syncState}
            user={auth.user}
            household={household}
            theme={theme}
            onThemeChange={setTheme}
            wallpaper={wallpaper}
            onWallpaperChange={setWallpaper}
            onSignIn={() => {
              localStorage.removeItem(LOCAL_ONLY_KEY)
              if (auth.user) return
              if (isSupabaseConfigured) auth.signInWithGoogle()
              else setLocalOnly(false)
            }}
            onSignOut={auth.signOut}
          />
        )}
      </main>
      <TabBar tab={tab} onChange={navigate} />
      {undoMessage && (
        <div className="undo-snackbar" role="status">
          <span>{undoMessage}</span>
          <button type="button" className="undo-button" onClick={undo}>
            Undo
          </button>
        </div>
      )}
      {updateReady && <UpdateBanner onReload={() => window.location.reload()} />}
    </div>
  )
}
