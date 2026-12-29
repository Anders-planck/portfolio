import { type RouterHistory, useRouter } from '@tanstack/react-router'
import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { ConfirmDialog } from '../../shared/ui/confirm-dialog'

const COPY = CMS_MESSAGES.leave

/**
 * How long leaving waits for the saves: online without internet the server
 * never answers, and the question comes after this instead of never.
 */
export const LEAVE_SAVE_WAIT_MS = 5000

const giveUpAfter = (ms: number) =>
  new Promise<false>((resolve) => {
    setTimeout(() => {
      resolve(false)
    }, ms)
  })

/** What a mounted draft has that leaving would drop. */
export interface DraftProgress {
  /** Typed and not saved yet, or on its way to the server. */
  isWaiting: boolean
  /** Kept out of the saves, for a choice the owner has not made. */
  isHeldBack: boolean
}

interface GuardedDraft {
  saveNow: () => Promise<boolean>
  read: () => DraftProgress
}

const LeaveGuardContext = createContext<{
  register: (draft: GuardedDraft) => () => void
  leave: () => Promise<boolean>
} | null>(null)

const isUnsaved = ({ read }: GuardedDraft) => {
  const { isWaiting, isHeldBack } = read()
  return isWaiting || isHeldBack
}

/**
 * The CMS's way out of what is not saved. Leaving a page, or «Esci», first
 * saves every unsaved draft; if a save fails, a text waits for a choice, or
 * there is no network (then at once, without waiting on a save that may
 * hang), «Uscire senza salvare?» asks; so it does when the saves take longer
 * than `LEAVE_SAVE_WAIT_MS`, and a save that lands later leaves the question
 * open. A save that goes through shows nothing. Closing or reloading the tab
 * with something unsaved asks the browser's question.
 */
export function LeaveGuardProvider({ children }: { children: ReactNode }) {
  const drafts = useRef(new Set<GuardedDraft>())
  const [answer, setAnswer] = useState<((mayLeave: boolean) => void) | null>(
    null,
  )
  const ask = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        setAnswer(() => (mayLeave: boolean) => {
          setAnswer(null)
          // Chosen once: the way out (a redirect after «Esci») asks no more.
          if (mayLeave) {
            drafts.current.clear()
          }
          resolve(mayLeave)
        })
      }),
    [],
  )
  const leave = useCallback(async () => {
    const unsavedDrafts = [...drafts.current].filter(isUnsaved)
    if (unsavedDrafts.length === 0) {
      return true
    }
    if (!navigator.onLine) {
      return ask()
    }
    const isSaved = await Promise.race([
      Promise.all(unsavedDrafts.map((draft) => draft.saveNow())).then(
        // Every draft again: a save may answer with a text paused elsewhere.
        (saved) => saved.every(Boolean) && ![...drafts.current].some(isUnsaved),
      ),
      giveUpAfter(LEAVE_SAVE_WAIT_MS),
    ])
    return isSaved || ask()
  }, [ask])
  useLeaveBlocker(leave, drafts)
  const guard = useMemo(
    () => ({
      register: (draft: GuardedDraft) => {
        drafts.current.add(draft)
        return () => {
          drafts.current.delete(draft)
        }
      },
      leave,
    }),
    [leave],
  )
  return (
    <LeaveGuardContext value={guard}>
      {children}
      {answer !== null && (
        <ConfirmDialog
          title={COPY.title}
          description={COPY.description}
          cancelLabel={COPY.stay}
          confirmLabel={COPY.leaveAnyway}
          isDestructive
          onConfirm={() => {
            answer(true)
            return Promise.resolve()
          }}
          onClose={() => {
            answer(false)
          }}
        />
      )}
    </LeaveGuardContext>
  )
}

/** Another page of the CMS, or a closed tab, goes through `leave` first. */
function useLeaveBlocker(
  leave: () => Promise<boolean>,
  drafts: RefObject<Set<GuardedDraft>>,
) {
  // Absent where the guard is rendered without a router.
  const router = useRouter({ warn: false }) as {
    history: RouterHistory
  } | null
  useEffect(
    () =>
      router?.history.block({
        blockerFn: async ({ currentLocation, nextLocation }) =>
          currentLocation.pathname !== nextLocation.pathname &&
          !(await leave()),
        enableBeforeUnload: () => {
          const unsavedDrafts = [...drafts.current].filter(isUnsaved)
          for (const draft of unsavedDrafts) {
            void draft.saveNow()
          }
          return unsavedDrafts.length > 0
        },
      }),
    [router, leave, drafts],
  )
}

/**
 * Keeps a draft's autosave in the guard while it is mounted. `read` is read
 * at the moment of leaving, so it may change between renders.
 */
export function useGuardedDraft(
  saveNow: () => Promise<boolean>,
  read: () => DraftProgress,
) {
  const guard = useContext(LeaveGuardContext)
  const latestRead = useRef(read)
  useEffect(() => {
    latestRead.current = read
  })
  useEffect(
    () => guard?.register({ saveNow, read: () => latestRead.current() }),
    [guard, saveNow],
  )
}

const leaveFreely = () => Promise.resolve(true)

/**
 * Resolves true when the owner may go: everything saved, or «Esci senza
 * salvare» chosen. Outside the CMS’s guard nothing waits.
 */
export function useLeave(): () => Promise<boolean> {
  return useContext(LeaveGuardContext)?.leave ?? leaveFreely
}
