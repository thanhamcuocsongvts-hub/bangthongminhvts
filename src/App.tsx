import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { DEFAULT_LESSONS } from './data/defaultLessons';
import { DEFAULT_TEACHERS, ADMIN_TEACHER } from './data/defaultTeachers';
import {
  LessonDoc,
  RoomState,
  SlideItem,
  TextScale,
  ChatMessage,
  QuizQuestion,
  TeacherProfile,
  ClassRoom,
} from './types';
import { HeaderBar, ActiveTab } from './components/HeaderBar';
import { SidebarNav } from './components/SidebarNav';
import { AppThemeId, APP_THEMES, loadSavedAppTheme, saveAppTheme } from './utils/appTheme';
import { ClassroomBlackboardView } from './components/ClassroomBlackboardView';
import { PresentationView } from './components/PresentationView';
import { PPTPresentationMode } from './components/PPTPresentationMode';
import { DocumentReaderView } from './components/DocumentReaderView';
import { TouchWhiteboard } from './components/TouchWhiteboard';
import { LiveQuizHub } from './components/LiveQuizHub';
import { TeachingMethodHub } from './components/TeachingMethodHub';
import { EnglishTeachingHub } from './components/EnglishTeachingHub';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ClassGradebook } from './components/ClassGradebook';
import { DocumentLibrary } from './components/DocumentLibrary';
import { StorageManagementView } from './components/StorageManagementView';
import { ExamRoom } from './components/ExamRoom';
import { AITeacherAssistant } from './components/AITeacherAssistant';
import { ExportModal } from './components/ExportModal';
import { EducationalAuthScreen } from './components/EducationalAuthScreen';
import { EducationalGamesHub } from './components/EducationalGamesHub';
import { ExternalContentEmbedder } from './components/ExternalContentEmbedder';
import { AIQuizCreatorModal } from './components/AIQuizCreatorModal';
import { RandomStudentPickerModal } from './components/RandomStudentPickerModal';
import { TeacherProfileModal } from './components/TeacherProfileModal';
import { AIConfigModal } from './components/AIConfigModal';
import { AdminManagementModal } from './components/AdminManagementModal';
import { CasioCalculatorModal, CasioDisplayMode } from './components/CasioCalculatorModal';
import { StepByStepConstructionModal } from './components/StepByStepConstructionModal';
import { SubjectGlossaryBankModal } from './components/SubjectGlossaryBankModal';
import { cleanStudentList } from './utils/studentFilter';
import { StudentMobilePortal } from './components/StudentMobilePortal';
import { StudentHomeworkPortal } from './components/StudentHomeworkPortal';
import { QRCodeSVG } from 'qrcode.react';
import { loadLessonsFromDB, saveLessonsToDB, forceSyncLessonsToCloud, forcePullLessonsFromCloud, deleteLessonFromStorage } from './utils/storageUtils';
import { getTeacherRoomPin, getLiveExamStorageKeys, normalizeTeacherOwnerId } from './utils/teacherPrivacy';
import { pullSavedQuizzesFromCloud } from './utils/savedQuizzesService';
import { db, auth } from './lib/firebase';
import { signInAnonymously } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  safeSetDoc,
  getDocServerFirst,
  testFirestoreConnection,
  logFirestoreError,
  OperationType,
} from './utils/firebaseSafe';
import { useDeviceDetection } from './hooks/useDeviceDetection';
import { PenTool, FolderOpen, Users, CheckSquare, Trophy, LogOut, Lock, Clock, User, ShieldCheck, Mail, Phone, School, Sparkles, AlertCircle, CheckCircle2, LayoutGrid, X, BookOpen, Compass, Globe, Languages } from 'lucide-react';
import { TextToSpeechFloatingTooltip } from './components/TextToSpeechFloatingTooltip';

const DELETED_TEACHERS_KEY = 'smartboard_deleted_teachers';
const TEACHER_PREFS_PREFIX = 'smartboard_teacher_prefs_v1_';

function getEntityTimestampMs(iso?: string | null): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

function sanitizeTeacherRecord(t: TeacherProfile): TeacherProfile {
  return {
    ...t,
    classes: (t.classes || []).map((c: any) => ({
      ...c,
      students: cleanStudentList(c.students || []),
    })),
  };
}

function readDeletedTeacherIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_TEACHERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string' && id.length > 0) : [];
  } catch {
    return [];
  }
}

function saveDeletedTeacherIds(ids: string[]): void {
  try {
    const unique = Array.from(new Set(ids.filter((id) => typeof id === 'string' && id.length > 0 && id !== 'teacher_admin_root')));
    localStorage.setItem(DELETED_TEACHERS_KEY, JSON.stringify(unique.slice(-200)));
  } catch {}
}

function mergeTeacherLists(
  localList: TeacherProfile[],
  cloudList: TeacherProfile[],
  deletedIds: Set<string>
): TeacherProfile[] {
  const map = new Map<string, TeacherProfile>();

  const upsert = (incomingRaw: TeacherProfile, isCloudSource: boolean) => {
    if (!incomingRaw || !incomingRaw.id) return;
    if (incomingRaw.id !== 'teacher_admin_root' && deletedIds.has(incomingRaw.id)) return;
    const incoming = sanitizeTeacherRecord(incomingRaw);
    const existing = map.get(incoming.id);
    if (!existing) {
      map.set(incoming.id, incoming);
      return;
    }
    const existingTs = getEntityTimestampMs(existing.updatedAt || existing.createdAt);
    const incomingTs = getEntityTimestampMs(incoming.updatedAt || incoming.createdAt);
    if (incomingTs > existingTs || (incomingTs === existingTs && isCloudSource)) {
      const mergedClasses =
        incoming.classes && incoming.classes.length > 0
          ? incoming.classes
          : incomingTs === existingTs
          ? existing.classes
          : incoming.classes || [];
      map.set(incoming.id, {
        ...existing,
        ...incoming,
        classes: mergedClasses,
      });
    }
  };

  (localList || []).forEach((t) => upsert(t, false));
  (cloudList || []).forEach((t) => upsert(t, true));

  if (!map.has('teacher_admin_root') && !Array.from(map.values()).some((t) => t.username === 'admin')) {
    map.set(ADMIN_TEACHER.id, sanitizeTeacherRecord(ADMIN_TEACHER));
  }

  return Array.from(map.values());
}

export default function App() {
  const { isMobile } = useDeviceDetection();
  // Check URL mode for student mobile access
  const [isStudentMode, setIsStudentMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'student';
  });

  const [studentRoomPin, setStudentRoomPin] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || '758899';
  });

  const [homeworkIdParam, setHomeworkIdParam] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('homework') || params.get('hw') || '';
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smartboard_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [appTheme, setAppTheme] = useState<AppThemeId>(() => loadSavedAppTheme());

  const handleAppThemeChange = useCallback((nextTheme: AppThemeId) => {
    setAppTheme(nextTheme);
    saveAppTheme(nextTheme);
  }, []);

  const currentThemeConfig = APP_THEMES[appTheme] || APP_THEMES['light-sky'];

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('smartboard_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  const pendingTeachersSyncRef = useRef<{
    teachers: TeacherProfile[];
    changedTeacher?: TeacherProfile;
    deletedIds?: string[];
  } | null>(null);
  const pendingLessonsSyncRef = useRef<LessonDoc[] | null>(null);
  const pendingPrefsSyncRef = useRef<{ ownerId: string; prefs: Record<string, any> } | null>(null);
  const isRestoringPrefsRef = useRef<boolean>(false);

  const flushTeacherSyncNow = useCallback(
    async (payload: { teachers: TeacherProfile[]; changedTeacher?: TeacherProfile; deletedIds?: string[] }) => {
      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      try {
        const sanitizedTeachers = JSON.parse(JSON.stringify(payload.teachers || []));
        const deletedTeacherIds = payload.deletedIds ?? readDeletedTeacherIds();
        const nowIso = new Date().toISOString();

        const writes: Promise<any>[] = [];

        if (payload.changedTeacher && payload.changedTeacher.id && payload.changedTeacher.id !== 'guest') {
          const ownerId = normalizeTeacherOwnerId(payload.changedTeacher.id);
          const sanitizedChanged = JSON.parse(JSON.stringify(payload.changedTeacher));
          writes.push(
            safeSetDoc(
              doc(db, 'global_store', `teacher_profile_${ownerId}`),
              {
                teacher: sanitizedChanged,
                updatedAt: sanitizedChanged.updatedAt || nowIso,
              },
              { merge: true, forceBypassQuotaCooldown: true }
            )
          );
        }

        writes.push(
          safeSetDoc(
            doc(db, 'global_store', 'smartboard_data'),
            {
              teachers: sanitizedTeachers,
              deletedTeacherIds,
              updatedAt: nowIso,
            },
            { merge: true, forceBypassQuotaCooldown: true }
          )
        );

        fetch('/api/teachers/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teachers: sanitizedTeachers }),
          keepalive: true,
        }).catch(() => {});

        const results = await Promise.all(writes);
        const anyOk = results.some((r) => r?.ok);
        setSyncStatus(anyOk ? 'synced' : 'error');
      } catch (e) {
        logFirestoreError(e, OperationType.WRITE, 'global_store/smartboard_data');
        setSyncStatus('error');
      }
    },
    []
  );

  const syncTeachersToCloud = async (
    newTeachers: TeacherProfile[],
    immediate: boolean = false,
    changedTeacher?: TeacherProfile,
    overrideDeletedIds?: string[]
  ) => {
    setSyncStatus('syncing');
    if ((window as any).teacherSyncTimeout) clearTimeout((window as any).teacherSyncTimeout);

    const payload = {
      teachers: newTeachers,
      changedTeacher,
      deletedIds: overrideDeletedIds ?? readDeletedTeacherIds(),
    };
    pendingTeachersSyncRef.current = payload;

    const runSync = async () => {
      const currentPayload = pendingTeachersSyncRef.current;
      pendingTeachersSyncRef.current = null;
      if (currentPayload) {
        await flushTeacherSyncNow(currentPayload);
      }
    };

    if (immediate) {
      await runSync();
    } else {
      (window as any).teacherSyncTimeout = setTimeout(runSync, 400);
    }
  };

  const scheduleLessonsCloudSync = useCallback((nextLessons: LessonDoc[], immediate: boolean = false) => {
    pendingLessonsSyncRef.current = nextLessons;
    if ((window as any).lessonCloudSyncTimeout) clearTimeout((window as any).lessonCloudSyncTimeout);

    const runSync = async () => {
      const target = pendingLessonsSyncRef.current;
      pendingLessonsSyncRef.current = null;
      if (target) {
        await forceSyncLessonsToCloud(target).catch(() => {});
      }
    };

    if (immediate) {
      void runSync();
    } else {
      (window as any).lessonCloudSyncTimeout = setTimeout(runSync, 600);
    }
  }, []);

  const saveTeacherPrefsToCloud = useCallback(
    (teacherId: string | undefined | null, prefsPatch: Record<string, any>, immediate: boolean = false) => {
      if (!teacherId || teacherId === 'guest' || isRestoringPrefsRef.current) return;
      const ownerId = normalizeTeacherOwnerId(teacherId);
      const lsKey = `${TEACHER_PREFS_PREFIX}${ownerId}`;
      let mergedPrefs: Record<string, any> = {};
      try {
        const raw = localStorage.getItem(lsKey);
        if (raw) mergedPrefs = JSON.parse(raw) || {};
      } catch {}
      mergedPrefs = {
        ...mergedPrefs,
        ...prefsPatch,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(lsKey, JSON.stringify(mergedPrefs));
      } catch {}

      pendingPrefsSyncRef.current = { ownerId, prefs: mergedPrefs };
      if ((window as any).teacherPrefsSyncTimeout) clearTimeout((window as any).teacherPrefsSyncTimeout);

      const runWrite = async () => {
        const pending = pendingPrefsSyncRef.current;
        pendingPrefsSyncRef.current = null;
        if (!pending) return;
        await safeSetDoc(
          doc(db, 'global_store', `teacher_prefs_${pending.ownerId}`),
          pending.prefs,
          { merge: true }
        );
      };

      if (immediate) {
        void runWrite();
      } else {
        (window as any).teacherPrefsSyncTimeout = setTimeout(runWrite, 450);
      }
    },
    []
  );

  const flushAllPendingCloudSyncs = useCallback(async () => {
    const tasks: Promise<any>[] = [];

    if ((window as any).teacherSyncTimeout) {
      clearTimeout((window as any).teacherSyncTimeout);
      (window as any).teacherSyncTimeout = null;
    }
    if (pendingTeachersSyncRef.current) {
      const payload = pendingTeachersSyncRef.current;
      pendingTeachersSyncRef.current = null;
      tasks.push(flushTeacherSyncNow(payload));
    }

    if ((window as any).lessonCloudSyncTimeout) {
      clearTimeout((window as any).lessonCloudSyncTimeout);
      (window as any).lessonCloudSyncTimeout = null;
    }
    if (pendingLessonsSyncRef.current) {
      const lessonsToFlush = pendingLessonsSyncRef.current;
      pendingLessonsSyncRef.current = null;
      tasks.push(forceSyncLessonsToCloud(lessonsToFlush).catch(() => {}));
    }

    if ((window as any).teacherPrefsSyncTimeout) {
      clearTimeout((window as any).teacherPrefsSyncTimeout);
      (window as any).teacherPrefsSyncTimeout = null;
    }
    if (pendingPrefsSyncRef.current) {
      const prefPending = pendingPrefsSyncRef.current;
      pendingPrefsSyncRef.current = null;
      tasks.push(
        safeSetDoc(
          doc(db, 'global_store', `teacher_prefs_${prefPending.ownerId}`),
          prefPending.prefs,
          { merge: true, forceBypassQuotaCooldown: true }
        ).catch(() => {})
      );
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  }, [flushTeacherSyncNow]);

  const pullTeachersFromCloud = useCallback(async (targetTeacherId?: string): Promise<TeacherProfile[]> => {
    setSyncStatus('syncing');
    try {
      const cloudCandidates: TeacherProfile[] = [];
      let cloudDeletedIds = readDeletedTeacherIds();

      const [mainSnapResult, profileSnapResult] = await Promise.allSettled([
        getDocServerFirst(doc(db, 'global_store', 'smartboard_data'), 'global_store/smartboard_data'),
        targetTeacherId && targetTeacherId !== 'guest'
          ? getDocServerFirst(
              doc(db, 'global_store', `teacher_profile_${normalizeTeacherOwnerId(targetTeacherId)}`),
              `global_store/teacher_profile_${normalizeTeacherOwnerId(targetTeacherId)}`
            )
          : Promise.resolve(null),
      ]);

      if (mainSnapResult.status === 'fulfilled' && mainSnapResult.value?.exists()) {
        const data = mainSnapResult.value.data();
        if (Array.isArray(data?.deletedTeacherIds)) {
          cloudDeletedIds = Array.from(new Set([...cloudDeletedIds, ...data.deletedTeacherIds]));
          saveDeletedTeacherIds(cloudDeletedIds);
        }
        if (Array.isArray(data?.teachers)) {
          cloudCandidates.push(...data.teachers);
        }
      }

      if (profileSnapResult.status === 'fulfilled' && profileSnapResult.value && profileSnapResult.value.exists()) {
        const pData = profileSnapResult.value.data();
        if (pData?.teacher && pData.teacher.id) {
          cloudCandidates.push({
            ...pData.teacher,
            updatedAt: pData.teacher.updatedAt || pData.updatedAt,
          });
        }
      }

      if (cloudCandidates.length === 0) {
        try {
          const res = await fetch('/api/teachers/sync');
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.teachers)) cloudCandidates.push(...data.teachers);
          }
        } catch {}
      }

      if (cloudCandidates.length === 0) {
        try {
          const fallbackRes = await fetch('/api/teachers');
          if (fallbackRes.ok) {
            const data = await fallbackRes.json();
            if (Array.isArray(data?.teachers)) cloudCandidates.push(...data.teachers);
          }
        } catch {}
      }

      const deletedSet = new Set<string>(cloudDeletedIds);
      const merged = mergeTeacherLists(teachersRef.current, cloudCandidates, deletedSet);
      teachersRef.current = merged;
      setTeachers(merged);
      try {
        localStorage.setItem('smartboard_teachers', JSON.stringify(merged));
      } catch {}
      setSyncStatus('synced');
      return merged;
    } catch (e) {
      logFirestoreError(e, OperationType.GET, 'global_store/smartboard_data');
      setSyncStatus('error');
      return teachersRef.current;
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection(db, auth);
    // Auto anonymous login to enable Firebase Storage uploads
    if (auth) {
      signInAnonymously(auth).catch((e) => console.warn('Anon auth failed:', e));
    }
  }, []);
  
  // Teachers State & Persistence
  const [teachers, setTeachers] = useState<TeacherProfile[]>(() => {
    const saved = localStorage.getItem('smartboard_teachers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sanitized = parsed.map((t) => ({
            ...t,
            classes: (t.classes || []).map((c: any) => ({
              ...c,
              students: cleanStudentList(c.students || []),
            })),
          }));
          if (!sanitized.some((t: TeacherProfile) => t.id === 'teacher_admin_root' || t.username === 'admin')) {
            sanitized.unshift(ADMIN_TEACHER);
          }
          return sanitized;
        }
      } catch (e) {
        console.error('Failed to parse saved teachers', e);
      }
    }
    return DEFAULT_TEACHERS;
  });

  const teachersRef = useRef<TeacherProfile[]>(teachers);
  useEffect(() => {
    teachersRef.current = teachers;
  }, [teachers]);

  const [activeTeacherId, setActiveTeacherId] = useState<string>(() => {
    return localStorage.getItem('smartboard_active_teacher') || '';
  });

  const [isGuestMode, setIsGuestMode] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'error'>('synced');
  const [guestTeacherData, setGuestTeacherData] = useState<TeacherProfile | null>(null);

  const activeTeacher = isGuestMode 
    ? guestTeacherData 
    : (teachers || []).find((t) => t.id === activeTeacherId) || null;

  const availablePickerClasses = useMemo<ClassRoom[]>(() => {
    const ownClasses = activeTeacher?.classes || [];
    if (ownClasses.length > 0) return ownClasses;
    if (activeTeacher?.role === 'admin') {
      const otherClasses = (teachers || []).flatMap((t) => t.classes || []);
      if (otherClasses.length > 0) return otherClasses;
      if (ADMIN_TEACHER.classes && ADMIN_TEACHER.classes.length > 0) return ADMIN_TEACHER.classes;
    }
    return [];
  }, [activeTeacher, teachers]);

  const fallbackPickerClassroom: ClassRoom = useMemo(
    () => ({
      id: 'default_sample_class',
      name: 'Lớp Mẫu (Mặc định)',
      grade: 'Lớp 12',
      academicYear: '2026 - 2027',
      subject: activeTeacher?.subject || 'Toán học',
      students: [],
    }),
    [activeTeacher?.subject]
  );

  const teacherRoomPin = useMemo(() => getTeacherRoomPin(activeTeacher?.id), [activeTeacher?.id]);
  const teacherLiveStorageKeys = useMemo(() => getLiveExamStorageKeys(activeTeacher?.id), [activeTeacher?.id]);

  const pendingTeachersCount = useMemo(() => {
    return (teachers || []).filter((t) => t.status === 'pending').length;
  }, [teachers]);

  const activeTeacherIdRef = useRef<string>(activeTeacherId);
  useEffect(() => {
    activeTeacherIdRef.current = activeTeacherId;
  }, [activeTeacherId]);

  // Flush any pending cloud writes on page hide / tab switch / close
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isGuestMode) {
        void flushAllPendingCloudSyncs();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !isGuestMode) {
        void flushAllPendingCloudSyncs();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isGuestMode, flushAllPendingCloudSyncs]);

  // Sync teachers across devices (PC <-> Mobile)
  useEffect(() => {
    const handleOnline = () => setSyncStatus('synced');
    const handleOffline = () => setSyncStatus('offline');
    const handleSyncStatus = (e: any) => setSyncStatus(e.detail);
    const handleLessonCloudSynced = (e: any) => {
      const detail = e.detail;
      if (detail && detail.lessonId && detail.fileUrl) {
        setLessons((prev) => {
          const next = prev.map((l) =>
            l.id === detail.lessonId ? { ...l, fileUrl: detail.fileUrl, syncedToCloud: true } : l
          );
          try {
            localStorage.setItem('smartboard_lessons', JSON.stringify(next));
          } catch {}
          saveLessonsToDB(next).catch(() => {});
          return next;
        });

        setActiveOpenedLesson((curr) => {
          if (curr && curr.id === detail.lessonId) {
            return { ...curr, fileUrl: detail.fileUrl, syncedToCloud: true };
          }
          return curr;
        });
      }
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('sync-status', handleSyncStatus);
    window.addEventListener('lesson-cloud-synced', handleLessonCloudSynced);
    
    if (!navigator.onLine) setSyncStatus('offline');
    // Pull authoritative cloud teachers on boot so login screen & active session have latest data
    void pullTeachersFromCloud(activeTeacherIdRef.current || undefined);

    // Subscribe to realtime updates (merge by updatedAt, never clobber newer local edits)
    const unsub = onSnapshot(doc(db, 'global_store', 'smartboard_data'), (docSnap) => {
       if (docSnap.exists()) {
          const d = docSnap.data();
          if (Array.isArray(d.deletedTeacherIds)) {
            const combinedDel = Array.from(new Set([...readDeletedTeacherIds(), ...d.deletedTeacherIds]));
            saveDeletedTeacherIds(combinedDel);
          }
          if (Array.isArray(d.teachers)) {
            const deletedSet = new Set<string>(readDeletedTeacherIds());
            const merged = mergeTeacherLists(teachersRef.current, d.teachers, deletedSet);
            teachersRef.current = merged;
            setTeachers(merged);
            try {
              localStorage.setItem('smartboard_teachers', JSON.stringify(merged));
            } catch (_) {}
          }
          if (d.savedEmbedLinks && Array.isArray(d.savedEmbedLinks)) {
            try {
              localStorage.setItem('smartboard_saved_embed_links', JSON.stringify(d.savedEmbedLinks));
              window.dispatchEvent(new CustomEvent('saved-embed-links-updated', { detail: d.savedEmbedLinks }));
            } catch (_) {}
          }
       }
    }, (err) => {
       logFirestoreError(err, OperationType.GET, 'global_store/smartboard_data');
    });

    // Subscribe to realtime updates for embed links
    const unsubEmbedLinks = onSnapshot(doc(db, 'global_store', 'embedded_links'), (docSnap) => {
      if (docSnap.exists() && docSnap.data().links && Array.isArray(docSnap.data().links)) {
        try {
          localStorage.setItem('smartboard_saved_embed_links', JSON.stringify(docSnap.data().links));
          window.dispatchEvent(new CustomEvent('saved-embed-links-updated', { detail: docSnap.data().links }));
        } catch (_) {}
      }
    }, () => {});

    // Initial background bidirectional sync for embed links across PC & Mobile (server-first)
    (async () => {
      try {
        const snap = await getDocServerFirst(doc(db, 'global_store', 'embedded_links'), 'global_store/embedded_links');
        const stored = localStorage.getItem('smartboard_saved_embed_links');
        const local = stored ? JSON.parse(stored) : null;
        if (snap.exists() && snap.data()?.links && Array.isArray(snap.data()?.links) && snap.data()?.links.length > 0) {
          const cloud = snap.data().links;
          if (Array.isArray(local) && local.length > 0) {
            const norm = (u: string) => (u || '').trim().toLowerCase().replace(/\/+$/, '');
            const map = new Map<string, any>();
            cloud.forEach((l: any) => map.set(norm(l.url) || l.id, l));
            let added = false;
            local.forEach((l: any) => {
              const k = norm(l.url) || l.id;
              if (!map.has(k)) {
                map.set(k, l);
                added = true;
              }
            });
            const merged = Array.from(map.values());
            localStorage.setItem('smartboard_saved_embed_links', JSON.stringify(merged));
            window.dispatchEvent(new CustomEvent('saved-embed-links-updated', { detail: merged }));
            if (added) {
              safeSetDoc(doc(db, 'global_store', 'embedded_links'), { links: merged, updatedAt: new Date().toISOString() }, { merge: true });
            }
          } else {
            localStorage.setItem('smartboard_saved_embed_links', JSON.stringify(cloud));
            window.dispatchEvent(new CustomEvent('saved-embed-links-updated', { detail: cloud }));
          }
        } else if (Array.isArray(local) && local.length > 0) {
          safeSetDoc(doc(db, 'global_store', 'embedded_links'), { links: local, updatedAt: new Date().toISOString() }, { merge: true });
          safeSetDoc(doc(db, 'global_store', 'smartboard_data'), { savedEmbedLinks: local, updatedAt: new Date().toISOString() }, { merge: true });
        }
      } catch (_) {}
    })();

    // 1. Listen for real-time Deletion Tombstones across all devices (Mobile & Web)
    let globalDeletedIds = new Set<string>();
    let globalDeletedTitles = new Set<string>();
    let globalDeletedFiles = new Set<string>();

    const unsubDeletions = onSnapshot(doc(db, 'global_store', 'smartboard_deletions'), (docSnap) => {
      if (docSnap.exists()) {
        const d = docSnap.data();
        if (d.wipeVersion) {
          // Total wipe command across all devices
          setLessons([]);
          setActiveOpenedLesson(null);
          setActiveLessonId('');
          try {
            localStorage.removeItem('smartboard_lessons');
            localStorage.removeItem('smartboard_active_lesson');
            localStorage.removeItem('smartboard_active_lesson_obj');
          } catch {}
          return;
        }

        const ids = Array.isArray(d.deletedIds) ? d.deletedIds : [];
        const files = Array.isArray(d.deletedFiles) ? d.deletedFiles.map((f: string) => f.toLowerCase().trim()) : [];
        const titles = Array.isArray(d.deletedTitles) ? d.deletedTitles.map((t: string) => t.toLowerCase().trim()) : [];

        globalDeletedIds = new Set(ids);
        globalDeletedFiles = new Set(files);
        globalDeletedTitles = new Set(titles);

        // Immediately purge tombstoned items from React state, LocalStorage and cache in 0ms!
        setLessons((prev) => {
          const filtered = prev.filter((l) => {
            if (!l || !l.id) return false;
            if (globalDeletedIds.has(l.id)) return false;
            const t = l.title?.trim().toLowerCase();
            if (t && globalDeletedTitles.has(t)) return false;
            const f = l.fileName?.trim().toLowerCase();
            if (f && globalDeletedFiles.has(f)) return false;
            return true;
          });
          try {
            localStorage.setItem('smartboard_lessons', JSON.stringify(filtered));
          } catch {}
          return filtered;
        });
      }
    }, (err) => {
      console.warn('[Smartboard] Deletions onSnapshot notice:', err?.message);
    });

    // 2. Listen for real-time Lessons Updates across all devices
    const unsubLessons = onSnapshot(doc(db, 'global_store', 'smartboard_lessons'), (docSnap) => {
       if (docSnap.exists() && docSnap.data().lessons) {
          const cloudLessons = docSnap.data().lessons;
          if (Array.isArray(cloudLessons)) {
            // Read fresh set of local and global deleted lessons
            let delIds = new Set<string>(globalDeletedIds);
            let delTitles = new Set<string>(globalDeletedTitles);
            let delFiles = new Set<string>(globalDeletedFiles);
            try {
              const savedDel = localStorage.getItem('smartboard_deleted_lessons');
              if (savedDel) {
                const p = JSON.parse(savedDel);
                if (Array.isArray(p.ids)) p.ids.forEach((id: string) => delIds.add(id));
                if (Array.isArray(p.titles)) p.titles.forEach((t: string) => delTitles.add(t.toLowerCase().trim()));
              }
            } catch {}

            // If cloud has 0 lessons, and docSnap exists, the user cleared lessons on web -> sync to mobile!
            if (cloudLessons.length === 0) {
              setLessons([]);
              try {
                localStorage.setItem('smartboard_lessons', JSON.stringify([]));
              } catch {}
              setIsLessonsLoaded(true);
              return;
            }

            const nonDeletedCloud = cloudLessons.filter((c: any) => {
              if (!c || !c.id) return false;
              if (delIds.has(c.id)) return false;
              const titleKey = c.title?.trim().toLowerCase();
              if (titleKey && delTitles.has(titleKey)) return false;
              const fileKey = c.fileName?.trim().toLowerCase();
              if (fileKey && (delFiles.has(fileKey) || delTitles.has(fileKey))) return false;
              return true;
            });

            setLessons((prev) => {
              const localMap = new Map<string, any>();
              prev.forEach((l) => localMap.set(l.id, l));

              const cloudIds = new Set(nonDeletedCloud.map((c: any) => c.id));

              // 1. Merge cloud lessons, preserving local rich data (dataUrls, rawText, slides)
              const mergedCloud = nonDeletedCloud.map((cloudL: any) => {
                if (localMap.has(cloudL.id)) {
                  const localL = localMap.get(cloudL.id);
                  return {
                    ...cloudL,
                    fileUrl: localL.fileUrl || cloudL.fileUrl,
                    rawText: localL.rawText || cloudL.rawText,
                    slides: (localL.slides && localL.slides.length > 0) ? localL.slides : cloudL.slides,
                  };
                }
                return cloudL;
              });

              // 2. Only preserve genuine local drafts that have not been tombstoned
              const localOnly = prev.filter(
                (l) =>
                  (l as any).isLocalDraft &&
                  !cloudIds.has(l.id) &&
                  !delIds.has(l.id) &&
                  (!l.title || !delTitles.has(l.title.trim().toLowerCase())) &&
                  (!l.fileName || !delFiles.has(l.fileName.trim().toLowerCase()))
              );
              const allLessons = [...localOnly, ...mergedCloud];

              try {
                localStorage.setItem('smartboard_lessons', JSON.stringify(allLessons));
              } catch {}
              return allLessons;
            });
          }
       }
       setIsLessonsLoaded(true);
    }, (err) => {
       console.warn('[Smartboard] Lessons onSnapshot notice:', err?.message);
       setIsLessonsLoaded(true);
    });

    return () => {
      unsub();
      unsubEmbedLinks();
      unsubDeletions();
      unsubLessons();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sync-status', handleSyncStatus);
      window.removeEventListener('lesson-cloud-synced', handleLessonCloudSynced);
    };
  }, []);

  // Lessons State & Persistence
  const [lessons, setLessons] = useState<LessonDoc[]>(() => {
    const saved = localStorage.getItem('smartboard_lessons');
    if (saved) {
      try {
        const parsed: any[] = JSON.parse(saved);
        // Automatically sanitize any binary artifacts or invalid entries from prior uploads
        return parsed
          .filter((les) => les && les.id && typeof les.title === 'string' && les.title.trim().length > 0 && !('username' in les) && !('classes' in les))
          .map((les: LessonDoc) => {
            let cleanRaw = les.rawText || '';
            if (
              cleanRaw.startsWith('%PDF-') ||
              cleanRaw.includes('/Filter/FlateDecode') ||
              cleanRaw.includes('obj\n<<') ||
              cleanRaw.includes('/Type/XObject')
            ) {
              cleanRaw = `Tài liệu: ${les.title}\nĐịnh dạng: Tệp PDF (${les.fileSize || 'Tệp đính kèm'})\n• Tệp đã sẵn sàng hiển thị trên SmartBoard 75 Pro.\n• Thầy/Cô có thể xem trực tiếp tệp gốc hoặc bật Chế Độ Chia Đôi Bảng (Split View).`;
            }
            const cleanSlides = (les.slides || []).filter((s) => {
              const c = s.content || '';
              return !c.startsWith('%PDF-') && !c.includes('/Filter/FlateDecode') && !c.includes('obj\n<<');
            });
            return {
              ...les,
              rawText: cleanRaw,
              slides: cleanSlides,
            };
          });
      } catch (e) {
        console.error('Failed to parse saved lessons', e);
      }
    }
    return DEFAULT_LESSONS;
  });

  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    return localStorage.getItem('smartboard_active_lesson') || (DEFAULT_LESSONS[0]?.id || '');
  });

  const [activeOpenedLesson, setActiveOpenedLesson] = useState<LessonDoc | null>(() => {
    const saved = localStorage.getItem('smartboard_active_lesson_obj');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return null;
  });

  const emptyFallbackLesson: LessonDoc = {
    id: 'empty_lesson',
    title: 'Chưa có tài liệu bài giảng',
    subject: activeTeacher?.subject || 'Khác',
    grade: 'Lớp 10',
    lastModified: new Date().toISOString(),
    syncedToCloud: true,
    author: activeTeacher?.name || 'Giáo viên',
    rawText: 'Chưa có tài liệu nào được mở. Thầy/Cô hãy tải lên tài liệu (Word, Excel, PDF, JSON) hoặc chọn từ danh sách để bắt đầu bài giảng.',
    slides: [],
    quizzes: [],
  };

  const currentLesson = useMemo(() => {
    const isOwned = (l?: LessonDoc | null) =>
      Boolean(l && (!l.author || !activeTeacher?.name || l.author === activeTeacher.name));
    if (activeOpenedLesson && isOwned(activeOpenedLesson)) {
      const found = (lessons || []).find((l) => l.id === activeOpenedLesson.id);
      return found && isOwned(found) ? { ...found, ...activeOpenedLesson } : activeOpenedLesson;
    }
    const found = (lessons || []).find((l) => l.id === activeLessonId && isOwned(l));
    if (found) return found;
    const ownedLesson = (lessons || []).find((l) => isOwned(l));
    if (ownedLesson) return ownedLesson;
    return emptyFallbackLesson;
  }, [activeOpenedLesson, lessons, activeLessonId, activeTeacher?.name]);

  // Active Tab & Display Settings (Defaults to Classroom Blackboard on TV, PC and Mobile)
  const [activeTab, setActiveTab] = useState<ActiveTab>('whiteboard');
  const [textScale, setTextScale] = useState<TextScale>(() => {
    try {
      const saved = localStorage.getItem('smartboard_ui_text_scale');
      if (saved === 'normal' || saved === 'large' || saved === 'huge') return saved;
    } catch {}
    return 'large';
  });

  useEffect(() => {
    document.documentElement.dataset.textScale = textScale;
    try {
      localStorage.setItem('smartboard_ui_text_scale', textScale);
    } catch {}
    if (!isGuestMode && activeTeacherId) {
      saveTeacherPrefsToCloud(activeTeacherId, { textScale });
    }
  }, [textScale, activeTeacherId, isGuestMode, saveTeacherPrefsToCloud]);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const lastRoomMutationAtRef = useRef<number>(0);
  const prevSyncedLessonIdRef = useRef<string>('');
  const hasRecoveredLocalQuizRef = useRef<boolean>(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showQRModal, setShowQRModal] = useState<boolean>(false);
  const [showTeacherAuthModal, setShowTeacherAuthModal] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [showRandomPickerModal, setShowRandomPickerModal] = useState<boolean>(false);
  const [pickerClassroom, setPickerClassroom] = useState<ClassRoom | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isFeatureFullscreen, setIsFeatureFullscreen] = useState<boolean>(false);
  const [isGeneratingAIQuiz, setIsGeneratingAIQuiz] = useState<boolean>(false);
  const [showAIQuizModal, setShowAIQuizModal] = useState<boolean>(false);
  const [showAIConfigModal, setShowAIConfigModal] = useState<boolean>(false);
  const [showCasioModal, setShowCasioModal] = useState<boolean>(false);
  const [casioDisplayMode, setCasioDisplayMode] = useState<CasioDisplayMode>('standalone');
  const [isCasioDockedOpen, setIsCasioDockedOpen] = useState<boolean>(false);
  const [casioDockPosition, setCasioDockPosition] = useState<'left' | 'right'>('right');
  const [showStepByStepModal, setShowStepByStepModal] = useState<boolean>(false);
  const [showGlossaryBankModal, setShowGlossaryBankModal] = useState<boolean>(false);

  const handleChangeCasioDisplayMode = (mode: CasioDisplayMode) => {
    setCasioDisplayMode(mode);
    if (!isGuestMode && activeTeacherId) {
      saveTeacherPrefsToCloud(activeTeacherId, { casioDisplayMode: mode });
    }
    if (mode === 'with_blackboard') {
      setShowCasioModal(false);
      setIsCasioDockedOpen(true);
    } else {
      setIsCasioDockedOpen(false);
      setShowCasioModal(true);
    }
  };

  const handleOpenCasioButton = () => {
    if (casioDisplayMode === 'with_blackboard') {
      setIsCasioDockedOpen((prev) => !prev);
    } else {
      setShowCasioModal((prev) => !prev);
    }
  };

  const isCasioDockedActive = casioDisplayMode === 'with_blackboard' && isCasioDockedOpen;
  const isCasioAnyOpen = showCasioModal || isCasioDockedActive;

  useEffect(() => {
    document.documentElement.dataset.casioDocked = isCasioDockedActive ? 'true' : 'false';
    document.documentElement.dataset.casioOpen = isCasioAnyOpen ? 'true' : 'false';
    window.dispatchEvent(
      new CustomEvent('casio-state-changed', {
        detail: {
          isOpen: isCasioAnyOpen,
          isDocked: isCasioDockedActive,
        },
      })
    );
  }, [isCasioDockedActive, isCasioAnyOpen]);

  useEffect(() => {
    const handleToggleCasio = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: 'side_by_side' | 'standalone' | 'auto' }>).detail;
      const requestedMode = detail?.mode;
      if (requestedMode === 'side_by_side') {
        setCasioDisplayMode((prevMode) => {
          if (prevMode === 'with_blackboard') {
            setIsCasioDockedOpen((prevOpen) => !prevOpen);
          } else {
            setShowCasioModal(false);
            setIsCasioDockedOpen(true);
          }
          return 'with_blackboard';
        });
      } else if (requestedMode === 'standalone') {
        setCasioDisplayMode('standalone');
        setIsCasioDockedOpen(false);
        setShowCasioModal((prev) => !prev);
      } else {
        setCasioDisplayMode((prevMode) => {
          if (prevMode === 'with_blackboard') {
            setIsCasioDockedOpen((prevOpen) => !prevOpen);
          } else {
            setShowCasioModal((prevOpen) => !prevOpen);
          }
          return prevMode;
        });
      }
    };
    window.addEventListener('toggle-casio-calculator', handleToggleCasio);
    return () => window.removeEventListener('toggle-casio-calculator', handleToggleCasio);
  }, []);

  // AI Chat Messages
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: 'Xin chào Thầy/Cô! Tôi là Trợ Lý AI trên SmartBoard 75 Pro. Tôi đã nạp toàn bộ tài liệu bài giảng hiện tại và sẵn sàng hỗ trợ giải đáp thắc mắc, trích xuất định lý trọng tâm hoặc tạo nhanh câu hỏi trắc nghiệm tức thì ngay trong giờ dạy.',
      timestamp: 'Vừa xong',
    },
  ]);
  const [isAILoading, setIsAILoading] = useState<boolean>(false);
  const [isLessonsLoaded, setIsLessonsLoaded] = useState<boolean>(false);

  // Load lessons from Cloud Server & high-capacity IndexedDB on mount
  useEffect(() => {
    loadLessonsFromDB()
      .then((dbLessons) => {
        if (dbLessons && dbLessons.length > 0) {
          setLessons((prev) => {
            const validDb = dbLessons.filter(
              (l: any) => l && l.id && typeof l.title === 'string' && l.title.trim().length > 0 && !('username' in l) && !('classes' in l)
            );
            const dbIds = new Set(validDb.map((d: any) => d.id));
            const freshLocal = prev.filter((p) => !dbIds.has(p.id) && p && p.id && !('username' in p));
            return [...freshLocal, ...validDb];
          });
        }
      })
      .catch((err) => {
        console.warn('IndexedDB initial load note:', err);
      })
      .finally(() => setIsLessonsLoaded(true));
  }, []);

    // Save to LocalStorage & IndexedDB (Bypassing browser 5MB quota with IndexedDB)
  useEffect(() => {
    if (isGuestMode || !isLessonsLoaded) return;
    try {
      localStorage.setItem('smartboard_lessons', JSON.stringify(lessons));
    } catch (e) {
      console.warn('localStorage quota exceeded, stored in IndexedDB capacity storage', e);
    }
    saveLessonsToDB(lessons).catch((err) => {
      console.error('Failed to sync to IndexedDB:', err);
    });
  }, [lessons, isGuestMode, isLessonsLoaded]);

  useEffect(() => {
    if (isGuestMode) return;
    localStorage.setItem('smartboard_active_lesson', activeLessonId);
    if (activeTeacherId && activeLessonId) {
      saveTeacherPrefsToCloud(activeTeacherId, { activeLessonId });
    }
  }, [activeLessonId, isGuestMode, activeTeacherId, saveTeacherPrefsToCloud]);

  // Open temporary lesson for presentation without saving to Document Library
  const handleOpenTemporaryLesson = useCallback((lesson: LessonDoc) => {
    setActiveOpenedLesson(lesson);
    setActiveLessonId(lesson.id);
    try {
      localStorage.setItem('smartboard_active_lesson', lesson.id);
      localStorage.setItem('smartboard_active_lesson_obj', JSON.stringify({
        id: lesson.id,
        title: lesson.title,
        fileName: lesson.fileName,
        fileUrl: lesson.fileUrl,
        fileType: lesson.fileType,
        subject: lesson.subject,
        grade: lesson.grade,
        slides: lesson.slides,
        rawText: lesson.rawText,
        quizzes: lesson.quizzes,
      }));
    } catch {}
  }, []);

  // Explicitly Save Lesson to Document Library (Kho bài giảng)
  const handleSaveToLibrary = useCallback((lessonToSave: LessonDoc) => {
    const ownerId = normalizeTeacherOwnerId(activeTeacher?.id || activeTeacher?.username || 'guest');
    const docWithAuthor: LessonDoc = {
      ...lessonToSave,
      author: activeTeacher?.name || lessonToSave.author || 'Giáo viên',
      ownerId: lessonToSave.ownerId || ownerId,
      teacherId: lessonToSave.teacherId || ownerId,
      lastModified: new Date().toISOString(),
    };
    setActiveOpenedLesson(docWithAuthor);
    setActiveLessonId(docWithAuthor.id);
    try {
      localStorage.setItem('smartboard_active_lesson', docWithAuthor.id);
      localStorage.setItem('smartboard_active_lesson_obj', JSON.stringify({
        id: docWithAuthor.id,
        title: docWithAuthor.title,
        fileName: docWithAuthor.fileName,
        fileUrl: docWithAuthor.fileUrl,
        fileType: docWithAuthor.fileType,
        subject: docWithAuthor.subject,
        grade: docWithAuthor.grade,
        slides: docWithAuthor.slides,
        rawText: docWithAuthor.rawText,
        quizzes: docWithAuthor.quizzes,
      }));
    } catch {}
    setLessons((prev) => {
      const idx = prev.findIndex((l) => l.id === docWithAuthor.id);
      let next: LessonDoc[];
      if (idx >= 0) {
        next = prev.map((l) => (l.id === docWithAuthor.id ? { ...l, ...docWithAuthor } : l));
      } else {
        next = [docWithAuthor, ...prev];
      }
      try {
        localStorage.setItem('smartboard_lessons', JSON.stringify(next));
      } catch {}
      saveLessonsToDB(next).catch(() => {});
      scheduleLessonsCloudSync(next, true);
      return next;
    });
  }, [activeTeacher, scheduleLessonsCloudSync]);

  // Clean library from corrupted or redundant items
  const handleCleanLibrary = useCallback(() => {
    setLessons((prev) => {
      const valid = (prev || []).filter(
        (l) => l && l.id && typeof l.title === 'string' && l.title.trim().length > 0 && !('username' in l) && !('classes' in l)
      );
      const seen = new Set<string>();
      const deduped: LessonDoc[] = [];
      for (const item of valid) {
        const key = item.title.trim().toLowerCase();
        if (key === 'tài liệu bài giảng đính kèm.' && (!item.slides || item.slides.length === 0) && !item.fileUrl) {
          continue;
        }
        if (!seen.has(key)) {
          seen.add(key);
          deduped.push(item);
        }
      }
      try {
        localStorage.setItem('smartboard_lessons', JSON.stringify(deduped));
      } catch {}
      saveLessonsToDB(deduped).catch(() => {});
      scheduleLessonsCloudSync(deduped, true);
      return deduped;
    });
  }, [scheduleLessonsCloudSync]);

  // Centralized Lesson Delete Handler: Permanently cleans from memory, storage, backend & cloud
  const handleDeleteLesson = useCallback(async (id: string, lessonTitle?: string) => {
    // 1. Resolve lesson being deleted
    const target = lessons.find((l) => l.id === id);
    const titleKey = (lessonTitle || target?.title || '').trim().toLowerCase();
    const fileKey = (target?.fileName || '').trim().toLowerCase();

    // 2. Persistently record in smartboard_deleted_lessons so onSnapshot will never bring it back
    try {
      let delIds: string[] = [];
      let delTitles: string[] = [];
      const saved = localStorage.getItem('smartboard_deleted_lessons');
      if (saved) {
        const p = JSON.parse(saved);
        delIds = p.ids || [];
        delTitles = p.titles || [];
      }
      if (!delIds.includes(id)) delIds.push(id);
      if (titleKey && !delTitles.includes(titleKey)) delTitles.push(titleKey);
      if (fileKey && !delTitles.includes(fileKey)) delTitles.push(fileKey);
      localStorage.setItem('smartboard_deleted_lessons', JSON.stringify({ ids: delIds, titles: delTitles }));
    } catch {}

    // 3. Clear active opened lesson if matching
    if (activeOpenedLesson && (activeOpenedLesson.id === id || (titleKey && activeOpenedLesson.title?.trim().toLowerCase() === titleKey))) {
      setActiveOpenedLesson(null);
      try {
        localStorage.removeItem('smartboard_active_lesson_obj');
      } catch {}
    }

    // 4. Update local lessons state
    let remainingLessons: LessonDoc[] = [];
    setLessons((prev) => {
      const next = prev.filter(
        (l) =>
          l.id !== id &&
          (!titleKey || l.title?.trim().toLowerCase() !== titleKey) &&
          (!fileKey || l.fileName?.trim().toLowerCase() !== fileKey)
      );
      remainingLessons = next;
      if (activeLessonId === id) {
        const nextId = next.length > 0 ? next[0].id : '';
        setActiveLessonId(nextId);
        try {
          localStorage.setItem('smartboard_active_lesson', nextId);
        } catch {}
      }
      try {
        localStorage.setItem('smartboard_lessons', JSON.stringify(next));
      } catch {}
      return next;
    });

    // 5. Permanently remove from IndexedDB, server API, and Firestore global_store immediately
    try {
      await deleteLessonFromStorage(id, remainingLessons, lessonTitle || target?.title, target?.fileName);
    } catch (storageErr) {
      console.warn('Permanent lesson storage cleanup notice:', storageErr);
    }
  }, [lessons, activeOpenedLesson, activeLessonId]);

  // Centralized Lesson Selector (Selects active lesson without auto-saving foreign files into library)
  const handleSelectLesson = useCallback((lesson: LessonDoc) => {
    setActiveOpenedLesson(lesson);
    setActiveLessonId(lesson.id);
    try {
      localStorage.setItem('smartboard_active_lesson', lesson.id);
      localStorage.setItem('smartboard_active_lesson_obj', JSON.stringify({
        id: lesson.id,
        title: lesson.title,
        fileName: lesson.fileName,
        fileUrl: lesson.fileUrl,
        fileType: lesson.fileType,
        subject: lesson.subject,
        grade: lesson.grade,
        slides: lesson.slides,
        rawText: lesson.rawText,
        sheetData: lesson.sheetData,
        htmlContent: lesson.htmlContent,
        extractedSummary: lesson.extractedSummary,
        quizzes: lesson.quizzes,
      }));
    } catch {}
  }, []);

  // Check if current lesson is saved in library
  const isCurrentLessonSavedInLibrary = useMemo(() => {
    return Boolean(currentLesson && lessons.some((l) => l.id === currentLesson.id));
  }, [currentLesson, lessons]);

  useEffect(() => {
    if (isGuestMode) return;
    localStorage.setItem('smartboard_teachers', JSON.stringify(teachers));
  }, [teachers, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    localStorage.setItem('smartboard_active_teacher', activeTeacherId);
  }, [activeTeacherId, isGuestMode]);

  // Fetch Room State from Express server or Firestore fallback (works on both local server and Vercel)
  const fetchRoom = useCallback(async (pin: string) => {
    const targetPin = pin || teacherRoomPin;
    const storageKeys = getLiveExamStorageKeys(activeTeacherIdRef.current || activeTeacher?.id);
    const startedAt = Date.now();
    try {
      let data: any = null;
      try {
        const res = await fetch(`/api/rooms/${targetPin}`);
        if (res.ok) {
          data = await res.json();
        }
      } catch {}

      if (!data) {
        try {
          const roomSnap = await getDocServerFirst(doc(db, 'rooms', targetPin), `rooms/${targetPin}`);
          if (roomSnap.exists()) {
            const fsRoom = roomSnap.data();
            if (fsRoom && Array.isArray(fsRoom.questions) && fsRoom.questions.length > 0) {
              data = {
                pin: targetPin,
                title: fsRoom.title || 'Bài tập đã lưu',
                activeQuestionIndex: fsRoom.activeQuestionIndex ?? 0,
                isLive: fsRoom.isLive ?? true,
                startedAt: fsRoom.startedAt || fsRoom.updatedAt || new Date().toISOString(),
                questions: fsRoom.questions,
                submissions: fsRoom.submissions || {},
                activeStudents: fsRoom.activeStudents || [],
                examSettings: fsRoom.examSettings,
              };
            }
          }
        } catch {}
      }

      if (lastRoomMutationAtRef.current > startedAt - 200) {
        return;
      }

      if (!data) {
        try {
          const savedQsRaw = localStorage.getItem(storageKeys.questionsKey);
          const savedTitle = localStorage.getItem(storageKeys.titleKey) || '';
          if (savedQsRaw) {
            const parsedQs = JSON.parse(savedQsRaw);
            if (Array.isArray(parsedQs) && parsedQs.length > 0) {
              setRoomState({
                pin: targetPin,
                title: savedTitle || 'Bài tập đã chọn',
                activeQuestionIndex: 0,
                isLive: true,
                startedAt: new Date().toISOString(),
                questions: parsedQs,
                submissions: {},
                activeStudents: [],
              });
            }
          }
        } catch {}
        return;
      }

      const isServerDefaultSample =
        Array.isArray(data?.questions) &&
        data.questions.length === 4 &&
        data.questions[0]?.id === 'q_sample_1';

      if (!hasRecoveredLocalQuizRef.current) {
        hasRecoveredLocalQuizRef.current = true;
        if (isServerDefaultSample) {
          try {
            const savedQsRaw = localStorage.getItem(storageKeys.questionsKey);
            const savedTitle = localStorage.getItem(storageKeys.titleKey) || '';
            if (savedQsRaw) {
              const parsedQs = JSON.parse(savedQsRaw);
              if (
                Array.isArray(parsedQs) &&
                parsedQs.length > 0 &&
                parsedQs[0]?.id !== 'q_sample_1'
              ) {
                lastRoomMutationAtRef.current = Date.now();
                const syncRes = await fetch('/api/rooms', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    pin: targetPin,
                    title: savedTitle || data.title || 'Bài tập đã chọn',
                    questions: parsedQs,
                  }),
                });
                if (syncRes.ok) {
                  const synced = await syncRes.json();
                  if (synced?.room) {
                    setRoomState(synced.room);
                    return;
                  }
                }
              }
            }
          } catch (_) {}
        }
      }

      if (Array.isArray(data?.questions) && data.questions.length > 0 && data.questions[0]?.id !== 'q_sample_1') {
        try {
          localStorage.setItem(storageKeys.questionsKey, JSON.stringify(data.questions));
          if (data.title) localStorage.setItem(storageKeys.titleKey, data.title);
        } catch {}
      }

      setRoomState(data);
    } catch (e) {
      console.warn('Could not fetch room', e);
    }
  }, [teacherRoomPin, activeTeacher?.id]);

  // Restore UI & session preferences for the logged-in teacher from Firestore server
  const restoreTeacherPrefsFromCloud = useCallback(async (teacherId: string) => {
    if (!teacherId || teacherId === 'guest') return;
    const ownerId = normalizeTeacherOwnerId(teacherId);
    const lsKey = `${TEACHER_PREFS_PREFIX}${ownerId}`;
    try {
      let localPrefs: any = null;
      try {
        const raw = localStorage.getItem(lsKey);
        if (raw) localPrefs = JSON.parse(raw);
      } catch {}

      const snap = await getDocServerFirst(
        doc(db, 'global_store', `teacher_prefs_${ownerId}`),
        `global_store/teacher_prefs_${ownerId}`
      );
      const cloudPrefs = snap.exists() ? snap.data() : null;
      const localTs = getEntityTimestampMs(localPrefs?.updatedAt);
      const cloudTs = getEntityTimestampMs(cloudPrefs?.updatedAt);
      const chosen = cloudPrefs && cloudTs >= localTs ? cloudPrefs : localPrefs;
      if (!chosen) return;

      try {
        localStorage.setItem(lsKey, JSON.stringify(chosen));
      } catch {}

      isRestoringPrefsRef.current = true;
      if (chosen.textScale === 'normal' || chosen.textScale === 'large' || chosen.textScale === 'huge') {
        setTextScale(chosen.textScale);
      }
      if (chosen.casioDisplayMode === 'standalone' || chosen.casioDisplayMode === 'with_blackboard') {
        setCasioDisplayMode(chosen.casioDisplayMode);
      }
      if (chosen.casioDockPosition === 'left' || chosen.casioDockPosition === 'right') {
        setCasioDockPosition(chosen.casioDockPosition);
      }
      if (typeof chosen.activeLessonId === 'string' && chosen.activeLessonId) {
        setActiveLessonId(chosen.activeLessonId);
        localStorage.setItem('smartboard_active_lesson', chosen.activeLessonId);
      }
      if (typeof chosen.activeClassId === 'string' && chosen.activeClassId) {
        localStorage.setItem('smartboard_active_class_id', chosen.activeClassId);
      }
      setTimeout(() => {
        isRestoringPrefsRef.current = false;
      }, 100);
    } catch {
      isRestoringPrefsRef.current = false;
    }
  }, []);

  // Unified login / account switch completion that immediately pulls latest server state for that teacher
  const handleCompleteTeacherLogin = useCallback(
    async (
      selectedTeacher: TeacherProfile,
      options?: { initialTab?: ActiveTab; closeAuthModal?: boolean; closeAdminModal?: boolean }
    ) => {
      setIsGuestMode(false);
      setGuestTeacherData(null);
      setActiveTeacherId(selectedTeacher.id);
      activeTeacherIdRef.current = selectedTeacher.id;
      localStorage.setItem('smartboard_active_teacher', selectedTeacher.id);
      if (options?.initialTab) setActiveTab(options.initialTab);
      if (options?.closeAuthModal) setShowTeacherAuthModal(false);
      if (options?.closeAdminModal) setShowAdminModal(false);

      // Clean foreign lesson cache
      if (activeOpenedLesson?.author && selectedTeacher.name && activeOpenedLesson.author !== selectedTeacher.name) {
        setActiveOpenedLesson(null);
        try {
          localStorage.removeItem('smartboard_active_lesson_obj');
        } catch {}
      }

      // Immediately pull fresh cloud data from Firestore server (bypassing stale cache)
      const ownerPin = getTeacherRoomPin(selectedTeacher.id);
      const pulls = await Promise.allSettled([
        pullTeachersFromCloud(selectedTeacher.id),
        forcePullLessonsFromCloud(),
        pullSavedQuizzesFromCloud(selectedTeacher.id, selectedTeacher.name),
        restoreTeacherPrefsFromCloud(selectedTeacher.id),
        fetchRoom(ownerPin),
      ]);

      const pulledLessonsRes = pulls[1];
      if (pulledLessonsRes.status === 'fulfilled' && Array.isArray(pulledLessonsRes.value)) {
        const validDb = pulledLessonsRes.value.filter(
          (l: any) => l && l.id && typeof l.title === 'string' && l.title.trim().length > 0 && !('username' in l) && !('classes' in l)
        );
        if (validDb.length > 0 || pulledLessonsRes.value.length === 0) {
          setLessons(validDb);
          try {
            localStorage.setItem('smartboard_lessons', JSON.stringify(validDb));
          } catch {}
        }
      }
    },
    [activeOpenedLesson?.author, pullTeachersFromCloud, restoreTeacherPrefsFromCloud, fetchRoom]
  );

  // Also subscribe to per-teacher profile document & sync on initial session if already logged in
  useEffect(() => {
    if (!activeTeacherId || isGuestMode) return;
    const ownerId = normalizeTeacherOwnerId(activeTeacherId);
    const profilePath = `global_store/teacher_profile_${ownerId}`;
    const unsubProfile = onSnapshot(
      doc(db, 'global_store', `teacher_profile_${ownerId}`),
      (snap) => {
        if (snap.exists() && snap.data()?.teacher?.id) {
          const cloudProfile: TeacherProfile = {
            ...snap.data().teacher,
            updatedAt: snap.data().teacher.updatedAt || snap.data().updatedAt,
          };
          const deletedSet = new Set<string>(readDeletedTeacherIds());
          const merged = mergeTeacherLists(teachersRef.current, [cloudProfile], deletedSet);
          teachersRef.current = merged;
          setTeachers(merged);
          try {
            localStorage.setItem('smartboard_teachers', JSON.stringify(merged));
          } catch {}
        }
      },
      (err) => {
        logFirestoreError(err, OperationType.GET, profilePath);
      }
    );

    const tFound = teachersRef.current.find((t) => t.id === activeTeacherId);
    void restoreTeacherPrefsFromCloud(activeTeacherId);
    void pullSavedQuizzesFromCloud(activeTeacherId, tFound?.name);

    return () => unsubProfile();
  }, [activeTeacherId, isGuestMode, restoreTeacherPrefsFromCloud]);

  // Reset room & opened foreign lesson state cleanly when switching teacher accounts
  useEffect(() => {
    setRoomState(null);
    hasRecoveredLocalQuizRef.current = false;
    prevSyncedLessonIdRef.current = '';
    lastRoomMutationAtRef.current = 0;
    if (
      activeOpenedLesson?.author &&
      activeTeacher?.name &&
      activeOpenedLesson.author !== activeTeacher.name
    ) {
      setActiveOpenedLesson(null);
      try {
        localStorage.removeItem('smartboard_active_lesson_obj');
      } catch {}
    }
  }, [activeTeacher?.id, activeTeacher?.name, teacherRoomPin]);

  useEffect(() => {
    if (!activeTeacher || isStudentMode || homeworkIdParam) return;
    fetchRoom(teacherRoomPin);
    const interval = setInterval(() => fetchRoom(teacherRoomPin), 2500);
    return () => clearInterval(interval);
  }, [activeTeacher, isStudentMode, homeworkIdParam, teacherRoomPin, fetchRoom]);

  // Fullscreen toggle & Listener
  useEffect(() => {
    const handleFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
    };
  }, []);

  useEffect(() => {
    const handleToggle = () => handleToggleFullscreen();
    const handleFeatureFS = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      setIsFeatureFullscreen(Boolean(detail?.active));
    };
    window.addEventListener('toggle-app-fullscreen', handleToggle);
    window.addEventListener('set-feature-fullscreen', handleFeatureFS);
    return () => {
      window.removeEventListener('toggle-app-fullscreen', handleToggle);
      window.removeEventListener('set-feature-fullscreen', handleFeatureFS);
    };
  }, []);

  useEffect(() => {
    setIsFeatureFullscreen(false);
  }, [activeTab]);

  // Đóng mục đang mở toàn màn hình khi bấm phím Esc (trừ khi có modal con đang mở)
  useEffect(() => {
    if (isStudentMode || activeTab === 'whiteboard' || activeTab === 'games' || isFeatureFullscreen) return;
    const anyGlobalModalOpen =
      showTeacherAuthModal ||
      showProfileModal ||
      showAdminModal ||
      showRandomPickerModal ||
      showAIQuizModal ||
      showExportModal ||
      showAIConfigModal ||
      showCasioModal ||
      showStepByStepModal ||
      showGlossaryBankModal ||
      showQRModal;
    if (anyGlobalModalOpen) return;

    const handleEscCloseTab = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTab('whiteboard');
      }
    };
    window.addEventListener('keydown', handleEscCloseTab);
    return () => window.removeEventListener('keydown', handleEscCloseTab);
  }, [
    isStudentMode,
    activeTab,
    isFeatureFullscreen,
    showTeacherAuthModal,
    showProfileModal,
    showAdminModal,
    showRandomPickerModal,
    showAIQuizModal,
    showExportModal,
    showAIConfigModal,
    showCasioModal,
    showStepByStepModal,
    showGlossaryBankModal,
    showQRModal,
  ]);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  // Sync Room with active owned lesson questions ONLY when switching to a genuinely different lesson that has quizzes
  useEffect(() => {
    const lessonId = currentLesson?.id || '';
    if (!lessonId || lessonId === 'empty_lesson' || lessonId === prevSyncedLessonIdRef.current) return;
    if (currentLesson.author && activeTeacher?.name && currentLesson.author !== activeTeacher.name) return;
    prevSyncedLessonIdRef.current = lessonId;

    if (currentLesson && currentLesson.quizzes?.length > 0) {
      lastRoomMutationAtRef.current = Date.now();
      try {
        localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(currentLesson.quizzes));
        localStorage.setItem(teacherLiveStorageKeys.titleKey, currentLesson.title || '');
      } catch (_) {}

      fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: teacherRoomPin,
          title: currentLesson.title,
          questions: currentLesson.quizzes,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.room) setRoomState(data.room);
        })
        .catch((e) => console.warn('Sync room error', e));
    }
  }, [activeLessonId, currentLesson, activeTeacher?.name, teacherRoomPin, teacherLiveStorageKeys]);

  // Real Cloud Sync to Server & Firestore
  const handleSyncToCloud = async () => {
    setIsSyncingCloud(true);
    try {
      await forceSyncLessonsToCloud(lessons);
      setSyncStatus('synced');
    } catch (err) {
      console.error('Cloud sync error:', err);
      setSyncStatus('error');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handlePullLessonsFromCloud = async () => {
    setIsSyncingCloud(true);
    try {
      const pulled = await forcePullLessonsFromCloud();
      if (pulled && pulled.length > 0) {
        setLessons(pulled);
      }
      setSyncStatus('synced');
    } catch (err) {
      console.error('Cloud pull error:', err);
      setSyncStatus('error');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Send message to AI Backend with specific Scope (Page, Slide, Chapter, or Full Document)
  const handleSendAIMessage = async (text: string, customContext?: string, scopeTitle?: string) => {
    const userMsg: ChatMessage = {
      id: 'msg_' + Date.now(),
      sender: 'user',
      text: scopeTitle ? `[Phạm vi: ${scopeTitle}]\n${text}` : text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setIsAILoading(true);

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          contextText: customContext || currentLesson.rawText,
          topic: scopeTitle ? `${currentLesson.title} (${scopeTitle})` : currentLesson.title,
        }),
      });

      const data = await res.json();
      const aiReply = data.reply || 'Không nhận được câu trả lời từ máy chủ AI.';

      const botMsg: ChatMessage = {
        id: 'msg_ai_' + Date.now(),
        sender: 'assistant',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, botMsg]);
    } catch (e: any) {
      const errorMsg: ChatMessage = {
        id: 'msg_err_' + Date.now(),
        sender: 'assistant',
        text: 'Lỗi kết nối AI: ' + (e.message || 'Vui lòng kiểm tra lại mạng.'),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsAILoading(false);
    }
  };

  // Generate instant quiz from active lesson content using AI
  const handleCreateAIQuiz = async () => {
    try {
      setIsGeneratingAIQuiz(true);
      const res = await fetch('/api/ai/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: currentLesson.rawText,
          count: 3,
          subject: currentLesson.subject,
        }),
      });

      const data = await res.json();
      const generatedQuestions: QuizQuestion[] = data.questions || [];

      if (generatedQuestions.length > 0) {
        const updatedQuizzes = [...(currentLesson.quizzes || []), ...generatedQuestions];
        const updatedLessons = lessons.map((l) =>
          l.id === currentLesson.id ? { ...l, quizzes: updatedQuizzes, lastModified: new Date().toISOString() } : l
        );
        setLessons(updatedLessons);
        scheduleLessonsCloudSync(updatedLessons, true);

        try {
          localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(updatedQuizzes));
          localStorage.setItem(teacherLiveStorageKeys.titleKey, currentLesson.title || '');
        } catch {}

        safeSetDoc(
          doc(db, 'rooms', teacherRoomPin),
          {
            pin: teacherRoomPin,
            teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
            title: currentLesson.title,
            questions: updatedQuizzes,
            activeQuestionIndex: 0,
            isLive: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch(() => {});

        await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pin: teacherRoomPin,
            title: currentLesson.title,
            questions: updatedQuizzes,
          }),
        }).catch(() => {});

        fetchRoom(teacherRoomPin);
        setActiveTab('quiz');
      }
    } catch (e) {
      console.error('Create AI Quiz error:', e);
      alert('Không thể tạo câu hỏi trắc nghiệm tự động. Vui lòng thử lại.');
    } finally {
      setIsGeneratingAIQuiz(false);
    }
  };

  // Update teacher data (e.g. from Gradebook, Profile Modal, or Random Picker)
  const handleUpdateActiveTeacher = async (updatedTeacher: TeacherProfile): Promise<void> => {
    if (isGuestMode) {
      setGuestTeacherData(updatedTeacher);
      return;
    }
    const stampedTeacher: TeacherProfile = sanitizeTeacherRecord({
      ...updatedTeacher,
      updatedAt: new Date().toISOString(),
    });
    const prevList = teachersRef.current;
    const exists = prevList.some((t) => t.id === stampedTeacher.id);
    const next = exists
      ? prevList.map((t) => (t.id === stampedTeacher.id ? stampedTeacher : t))
      : [...prevList, stampedTeacher];

    teachersRef.current = next;
    setTeachers(next);
    try {
      localStorage.setItem('smartboard_teachers', JSON.stringify(next));
      if (stampedTeacher.classes) {
        localStorage.setItem('smartboard_active_classroom_list', JSON.stringify(stampedTeacher.classes));
        window.dispatchEvent(new CustomEvent('smartboard_classes_updated', { detail: stampedTeacher.classes }));
      }
    } catch {}

    if (stampedTeacher.id) {
      fetch(`/api/teachers/${stampedTeacher.id}/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classes: stampedTeacher.classes || [] }),
        keepalive: true,
      }).catch(() => {});
    }

    await syncTeachersToCloud(next, true, stampedTeacher);
  };

  // Delete Teacher (Admin)
  const handleDeleteTeacher = async (teacherId: string) => {
    const nextDeletedIds = Array.from(new Set([...readDeletedTeacherIds(), teacherId]));
    saveDeletedTeacherIds(nextDeletedIds);

    const next = teachersRef.current.filter((t) => t.id !== teacherId);
    teachersRef.current = next;
    setTeachers(next);
    localStorage.setItem('smartboard_teachers', JSON.stringify(next));

    if (activeTeacherId === teacherId) {
      setActiveTeacherId('');
      localStorage.removeItem('smartboard_active_teacher');
    }
    await syncTeachersToCloud(next, true, undefined, nextDeletedIds);
  };

  // Reset Password for Teacher (Admin)
  const handleResetPassword = async (teacherId: string, newPassword: string = '123456') => {
    const nowIso = new Date().toISOString();
    let changed: TeacherProfile | undefined;
    const next = teachersRef.current.map((t) => {
      if (t.id === teacherId) {
        changed = { ...t, password: newPassword, updatedAt: nowIso };
        return changed;
      }
      return t;
    });
    teachersRef.current = next;
    setTeachers(next);
    localStorage.setItem('smartboard_teachers', JSON.stringify(next));
    await syncTeachersToCloud(next, true, changed);
  };

  // Logout Teacher (flushes any pending edits to Firestore before clearing session)
  const handleLogout = async () => {
    if (!isGuestMode) {
      if (activeTeacherIdRef.current) {
        try {
          const activeClsId = localStorage.getItem('smartboard_active_class_id');
          if (activeClsId) {
            saveTeacherPrefsToCloud(activeTeacherIdRef.current, { activeClassId: activeClsId }, true);
          }
        } catch {}
      }
      await flushAllPendingCloudSyncs();
    }
    if (isGuestMode) {
      setIsGuestMode(false);
      setGuestTeacherData(null);
    }
    setActiveTeacherId('');
    activeTeacherIdRef.current = '';
    setRoomState(null);
    setActiveOpenedLesson(null);
    hasRecoveredLocalQuizRef.current = false;
    prevSyncedLessonIdRef.current = '';
    lastRoomMutationAtRef.current = 0;
    localStorage.removeItem('smartboard_active_teacher');
    localStorage.removeItem('smartboard_active_lesson_obj');
    setShowTeacherAuthModal(false);
  };

  // Add bonus points or oral score from Random Student Picker
  const handleAddBonusPointFromPicker = (studentId: string, amount: number) => {
    if (!activeTeacher) return;
    const targetClass =
      pickerClassroom ||
      availablePickerClasses[0] ||
      activeTeacher.classes?.[0];
    if (!targetClass || targetClass.id === 'default_sample_class') return;

    const ownsTargetClass = (activeTeacher.classes || []).some((c) => c.id === targetClass.id);
    if (!ownsTargetClass) return;

    const updatedStudents = (targetClass.students || []).map((st) =>
      st.id === studentId
        ? {
            ...st,
            bonusPoints: (st.bonusPoints || 0) + amount,
            isCalled: true,
          }
        : st
    );

    const updatedClasses = (activeTeacher.classes || []).map((c) =>
      c.id === targetClass.id ? { ...c, students: updatedStudents } : c
    );

    handleUpdateActiveTeacher({
      ...activeTeacher,
      classes: updatedClasses,
    });
  };

  const handleSetOralScoreFromPicker = (studentId: string, score: number) => {
    if (!activeTeacher) return;
    const targetClass =
      pickerClassroom ||
      availablePickerClasses[0] ||
      activeTeacher.classes?.[0];
    if (!targetClass || targetClass.id === 'default_sample_class') return;

    const ownsTargetClass = (activeTeacher.classes || []).some((c) => c.id === targetClass.id);
    if (!ownsTargetClass) return;

    const updatedStudents = (targetClass.students || []).map((st) =>
      st.id === studentId
        ? {
            ...st,
            oralScore: score,
            isCalled: true,
          }
        : st
    );

    const updatedClasses = (activeTeacher.classes || []).map((c) =>
      c.id === targetClass.id ? { ...c, students: updatedStudents } : c
    );

    handleUpdateActiveTeacher({
      ...activeTeacher,
      classes: updatedClasses,
    });
  };

  // Direct link access to Student Homework Portal (?homework=<assignmentId>)
  if (homeworkIdParam) {
    return (
      <StudentHomeworkPortal
        assignmentId={homeworkIdParam}
        onExit={() => {
          setHomeworkIdParam('');
          const url = new URL(window.location.href);
          url.searchParams.delete('homework');
          url.searchParams.delete('hw');
          window.history.pushState({}, '', url.toString());
        }}
      />
    );
  }

  // Switch to student mobile portal
  if (isStudentMode) {
    return (
      <StudentMobilePortal
        initialPin={studentRoomPin}
        onExitStudentMode={() => {
          setIsStudentMode(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          url.searchParams.delete('room');
          window.history.pushState({}, '', url.toString());
        }}
      />
    );
  }

  // If not logged in, show educational login/register portal
  if (!activeTeacher) {
    return (
      <EducationalAuthScreen
        isModal={false}
        teachers={teachers}
        activeTeacher={null}
        onRefreshTeachers={() => pullTeachersFromCloud()}
        onSelectTeacher={(t) => {
          void handleCompleteTeacherLogin(t, { initialTab: 'whiteboard' });
        }}
        onAddNewTeacher={(newT) => {
          const nowIso = new Date().toISOString();
          const stampedNewT: TeacherProfile = {
            ...newT,
            createdAt: newT.createdAt || nowIso,
            updatedAt: nowIso,
          };
          const filteredDeleted = readDeletedTeacherIds().filter((id) => id !== stampedNewT.id);
          saveDeletedTeacherIds(filteredDeleted);
          const next = [...teachersRef.current, stampedNewT];
          teachersRef.current = next;
          setTeachers(next);
          localStorage.setItem('smartboard_teachers', JSON.stringify(next));
          void syncTeachersToCloud(next, true, stampedNewT, filteredDeleted);
        }}
        onLogout={handleLogout}
      />
    );
  }

  // YÊU CẦU NGƯỜI DÙNG: "Chổ tài khoản bị khóa không bấm vào được. hãy mở để có thể bấm đăng xuất và xem thông tin"
  // Khi tài khoản ở trạng thái 'pending' (chờ duyệt) hoặc 'locked' (tạm khóa):
  // Hiển thị giao diện thông báo trạng thái tài khoản trang trọng, ĐẦY ĐỦ các nút bấm để ĐĂNG XUẤT, XEM THÔNG TIN, HOẶC ĐĂNG NHẬP ADMIN ĐỂ DUYỆT!
  if (!isGuestMode && activeTeacher && activeTeacher.role !== 'admin' && (activeTeacher.status === 'pending' || activeTeacher.status === 'locked')) {
    const isPending = activeTeacher.status === 'pending';
    return (
      <div className="w-screen min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white flex flex-col justify-between p-4 sm:p-6 md:p-10 select-none overflow-y-auto">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-6 border-b border-white/10 max-w-4xl mx-auto w-full">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-white shadow-md">
              <School className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <div className="text-[10px] font-black tracking-widest text-indigo-400 uppercase">
                SMARTBOARD 75 PRO
              </div>
              <div className="text-base font-black text-white">
                Cổng Quản Lý Hồ Sơ Giáo Viên
              </div>
            </div>
          </div>

          {/* Teacher Badge & Quick Logout */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs transition-all cursor-pointer shadow-xs active:scale-95"
              title="Bấm để xem hồ sơ giáo viên"
            >
              <span className="text-base">{activeTeacher.avatar || '👨‍🏫'}</span>
              <span className="truncate max-w-[120px] font-black">{activeTeacher.name}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs transition-all cursor-pointer shadow-md shadow-rose-600/30 active:scale-95"
              title="Đăng xuất khỏi tài khoản này ngay"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng Xuất</span>
            </button>
          </div>
        </div>

        {/* Central Status Card */}
        <div className="max-w-2xl mx-auto w-full my-auto py-8">
          <div className="bg-white text-slate-800 rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            {/* Status Header Badge */}
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-md ${
                isPending ? 'bg-amber-100 text-amber-600 border border-amber-300 ring-4 ring-amber-400/20' : 'bg-rose-100 text-rose-600 border border-rose-300 ring-4 ring-rose-400/20'
              }`}>
                {isPending ? <Clock className="w-8 h-8 text-amber-600 animate-pulse" /> : <Lock className="w-8 h-8 text-rose-600" />}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {isPending ? 'Tài Khoản Đang Chờ Phê Duyệt' : 'Tài Khoản Đang Bị Tạm Khóa'}
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    isPending ? 'bg-amber-100 text-amber-900 border border-amber-300' : 'bg-rose-100 text-rose-900 border border-rose-300'
                  }`}>
                    {isPending ? 'CHỜ ADMIN DUYỆT' : 'TẠM KHÓA'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  {isPending
                    ? 'Hồ sơ giáo viên của Thầy/Cô đã được ghi nhận trên SmartBoard và đang chờ Quản trị viên (Admin) xét duyệt để kích hoạt giảng dạy.'
                    : 'Tài khoản của Thầy/Cô đang trong trạng thái tạm khóa. Vui lòng liên hệ Quản trị viên hoặc quản lý nhà trường để mở khóa.'}
                </p>
              </div>
            </div>

            {/* Profile Information Box (Xem thông tin) */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="flex items-center gap-1.5 text-indigo-700">
                  <User className="w-4 h-4" />
                  THÔNG TIN TÀI KHOẢN GIÁO VIÊN
                </span>
                <span className="text-[11px] text-slate-400 font-normal">
                  Mã: {activeTeacher.id}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div
                  onClick={() => setShowProfileModal(true)}
                  className="p-2 -m-1 rounded-xl hover:bg-indigo-50/80 transition-all cursor-pointer group border border-transparent hover:border-indigo-200"
                  title="Bấm để xem & chỉnh sửa hồ sơ giáo viên"
                >
                  <span className="text-slate-400 group-hover:text-indigo-600 font-medium flex items-center justify-between">
                    <span>Họ và Tên:</span>
                    <span className="text-[10px] text-indigo-500 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">Xem hồ sơ &rarr;</span>
                  </span>
                  <div className="font-bold text-slate-900 group-hover:text-indigo-700 text-sm mt-0.5">{activeTeacher.name}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Tên đăng nhập (Username):</span>
                  <div className="font-bold text-indigo-700 font-mono mt-0.5">{activeTeacher.username || activeTeacher.id}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Bộ môn giảng dạy:</span>
                  <div className="font-bold text-slate-800 mt-0.5">{activeTeacher.subject}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Đơn vị trường học:</span>
                  <div className="font-bold text-slate-800 mt-0.5">{activeTeacher.school || 'Trường THPT'}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Địa chỉ Email:</span>
                  <div className="font-bold text-slate-800 mt-0.5">{activeTeacher.email}</div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Số điện thoại:</span>
                  <div className="font-bold text-slate-800 mt-0.5">{activeTeacher.phone || 'Chưa cập nhật'}</div>
                </div>
              </div>
            </div>

            {/* Action Buttons Section */}
            <div className="space-y-2.5 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Button 1: Xem & Sửa Thông Tin */}
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="w-full py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-indigo-600/25 active:scale-98 transition-all cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Xem & Cập Nhật Hồ Sơ</span>
                </button>

                {/* Button 2: Đăng Xuất */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-3 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng Xuất Tài Khoản</span>
                </button>
              </div>

              {/* Button 3: Chuyển sang tài khoản Quản trị viên để duyệt ngay */}
              <button
                type="button"
                onClick={() => {
                  const adminObj = teachersRef.current.find((t) => t.id === 'teacher_admin_root') || ADMIN_TEACHER;
                  void handleCompleteTeacherLogin(adminObj);
                  setShowAdminModal(true);
                }}
                className="w-full py-3 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 active:scale-98 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Đăng Nhập Quản Trị Viên (Admin) Để Phê Duyệt Ngay</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-indigo-200/60 pb-2">
          Hệ Thống Bảng Tương Tác Giảng Dạy & Sổ Điểm Sư Phạm 75 Inch • Phát triển bởi Thầy Trịnh Tuấn Kiệt
        </div>

        {/* Include modals if triggered */}
        {showProfileModal && (
          <TeacherProfileModal
            isOpen={showProfileModal}
            onClose={() => setShowProfileModal(false)}
            teacher={activeTeacher}
            onUpdateTeacher={handleUpdateActiveTeacher}
            onLogout={handleLogout}
            onOpenAccountSwitcher={() => {
              setShowProfileModal(false);
              setShowTeacherAuthModal(true);
            }}
            onOpenAdminPanel={() => {
              setShowProfileModal(false);
              setShowAdminModal(true);
            }}
          />
        )}

        {showAdminModal && (
          <AdminManagementModal
            isOpen={showAdminModal}
            onClose={() => setShowAdminModal(false)}
            teachers={teachers}
            activeTeacher={activeTeacher}
            onDeleteTeacher={(id) => {
              void handleDeleteTeacher(id);
            }}
            onResetPassword={(id, newPassword) => {
              void handleResetPassword(id, newPassword || '123456');
            }}
            onUpdateTeacher={(updated) => {
              const stampedUpdated: TeacherProfile = {
                ...updated,
                updatedAt: new Date().toISOString(),
              };
              const next = teachersRef.current.map((t) => (t.id === stampedUpdated.id ? stampedUpdated : t));
              teachersRef.current = next;
              setTeachers(next);
              localStorage.setItem('smartboard_teachers', JSON.stringify(next));
              void syncTeachersToCloud(next, true, stampedUpdated);
            }}
            onAddNewTeacher={(newT) => {
              const nowIso = new Date().toISOString();
              const stampedNewT: TeacherProfile = {
                ...newT,
                createdAt: newT.createdAt || nowIso,
                updatedAt: nowIso,
              };
              const filteredDeleted = readDeletedTeacherIds().filter((id) => id !== stampedNewT.id);
              saveDeletedTeacherIds(filteredDeleted);
              const next = [...teachersRef.current, stampedNewT];
              teachersRef.current = next;
              setTeachers(next);
              localStorage.setItem('smartboard_teachers', JSON.stringify(next));
              void syncTeachersToCloud(next, true, stampedNewT, filteredDeleted);
            }}
            onSelectTeacher={(t) => {
              void handleCompleteTeacherLogin(t, { closeAdminModal: true });
            }}
          />
        )}
      </div>
    );
  }

  const joinUrl = `${window.location.origin}/?mode=student&room=${teacherRoomPin}`;
  const isImmersiveTab = activeTab !== 'whiteboard';

  const immersiveTabInfo: Record<string, { label: string; icon: React.ReactNode }> = {
    quiz: { label: 'Tạo Đề & Trình Chiếu', icon: <CheckSquare className="w-4 h-4 text-emerald-600" /> },
    english_teaching: { label: 'Dạy Học Tiếng Anh', icon: <Languages className="w-4 h-4 text-cyan-600" /> },
    documents: { label: 'Kho Lưu Trữ', icon: <FolderOpen className="w-4 h-4 text-amber-600" /> },
    reader: { label: 'Đọc Tài Liệu', icon: <BookOpen className="w-4 h-4 text-sky-600" /> },
    methods: { label: 'Phương Pháp Giảng Dạy', icon: <Compass className="w-4 h-4 text-teal-600" /> },
    gradebook: { label: 'Quản Lý Lớp Học', icon: <Users className="w-4 h-4 text-blue-600" /> },
    embed: { label: 'Nhúng Web & Mô Phỏng', icon: <Globe className="w-4 h-4 text-purple-600" /> },
  };
  const activeFeatureMeta = immersiveTabInfo[activeTab];

  const handleCloseImmersiveTab = () => {
    window.dispatchEvent(new CustomEvent('set-feature-fullscreen', { detail: { active: false } }));
    setActiveTab('whiteboard');
  };

  const teacherScopedLessons = useMemo(() => {
    if (!activeTeacher) return [];
    const ownerId = normalizeTeacherOwnerId(activeTeacher.id || activeTeacher.username || 'guest');
    const nameNorm = (activeTeacher.name || '').trim().toLowerCase();
    const userNorm = (activeTeacher.username || '').trim().toLowerCase();
    return lessons.filter((l) => {
      if (!l) return false;
      const itemOwner = l.ownerId || l.teacherId;
      if (itemOwner) {
        return normalizeTeacherOwnerId(String(itemOwner)) === ownerId;
      }
      const authorNorm = String(l.author || '').trim().toLowerCase();
      if (!authorNorm || authorNorm === 'đồng bộ cloud' || authorNorm === 'giáo viên') return false;
      return (nameNorm.length > 0 && authorNorm === nameNorm) || (userNorm.length > 0 && authorNorm === userNorm);
    });
  }, [lessons, activeTeacher]);

  return (
    <div className={`w-screen h-dvh flex flex-col overflow-hidden select-none transition-colors ${currentThemeConfig.appBg}`}>
      {/* Top Compact Header Bar (Luôn hiển thị trừ khi đang ở Toàn màn hình tính năng hoặc Đấu trường Trò Chơi) */}
      {!isFeatureFullscreen && activeTab !== 'games' && (
        <HeaderBar
          syncStatus={syncStatus}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          textScale={textScale}
          onTextScaleChange={setTextScale}
          roomPin={teacherRoomPin}
          onOpenQR={() => setShowQRModal(true)}
          onOpenExport={() => setShowExportModal(true)}
          onOpenTeacherAuth={() => setShowTeacherAuthModal(true)}
          onOpenProfile={() => setShowProfileModal(true)}
          onOpenAdmin={() => setShowAdminModal(true)}
          onOpenRandomPicker={() => {
            setPickerClassroom(availablePickerClasses[0] || fallbackPickerClassroom);
            setShowRandomPickerModal(true);
          }}
          onSwitchToStudentView={() => {
            setStudentRoomPin(teacherRoomPin);
            setIsStudentMode(true);
          }}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          activeLessonTitle={currentLesson.title}
          activeTeacher={activeTeacher || null}
          onLogout={handleLogout}
          onOpenAIConfig={() => setShowAIConfigModal(true)}
          pendingTeachersCount={pendingTeachersCount}
          onOpenCasioCalculator={handleOpenCasioButton}
          isCasioActive={showCasioModal || (casioDisplayMode === 'with_blackboard' && isCasioDockedOpen)}
          casioDisplayMode={casioDisplayMode}
          onOpenStepByStepSimulation={() => setShowStepByStepModal(true)}
          onOpenGlossaryBank={() => setShowGlossaryBankModal(true)}
          sidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          appTheme={appTheme}
          onAppThemeChange={handleAppThemeChange}
        />
      )}

      {/* Thân ứng dụng: Thanh Menu Dọc theo nhóm chủ đề (bên trái) + Không gian làm việc chính */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!isFeatureFullscreen && activeTab !== 'games' && (
          <SidebarNav
            activeTab={activeTab}
            onTabChange={setActiveTab}
            collapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            appTheme={appTheme}
            isCasioActive={showCasioModal || (casioDisplayMode === 'with_blackboard' && isCasioDockedOpen)}
            onOpenCasioCalculator={handleOpenCasioButton}
            onOpenStepByStepSimulation={() => setShowStepByStepModal(true)}
            onOpenRandomPicker={() => {
              setPickerClassroom(availablePickerClasses[0] || fallbackPickerClassroom);
              setShowRandomPickerModal(true);
            }}
            onOpenGlossaryBank={() => setShowGlossaryBankModal(true)}
          />
        )}

      {/* Main Interactive Screen Content */}
      <main className={`flex-1 min-w-0 min-h-0 ${
        isFeatureFullscreen || activeTab === 'games'
          ? isCasioDockedActive
            ? 'p-1.5 sm:p-2 overflow-hidden bg-slate-950'
            : 'p-0 overflow-hidden bg-slate-950'
          : activeTab === 'whiteboard'
          ? `p-1.5 sm:p-2.5 md:p-3 overflow-hidden ${currentThemeConfig.mainBg}`
          : isMobile
          ? `p-1.5 overflow-hidden ${currentThemeConfig.mainBg}`
          : `p-2 sm:p-3 overflow-hidden ${currentThemeConfig.mainBg}`
      } relative`}>
        <div
          className={`w-full h-full flex flex-col ${
            casioDockPosition === 'left' ? 'lg:flex-row-reverse' : 'lg:flex-row'
          } gap-2 sm:gap-3 overflow-hidden`}
        >
          <div
            style={isFeatureFullscreen && isCasioDockedActive ? { transform: 'translateZ(0)' } : undefined}
            className={`flex-1 min-w-0 min-h-0 h-full relative ${
              activeTab === 'whiteboard' || activeTab === 'reader' || activeTab === 'quiz' || activeTab === 'methods' || activeTab === 'games'
                ? 'overflow-hidden'
                : 'overflow-y-auto smooth-touch-scroll touch-pan-y'
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="w-full h-full min-h-0"
              >
                {/* Tab 2: Document Reader View (Open Doc directly & AI Key Points) */}
                {activeTab === 'reader' && (
                  <DocumentReaderView
                    lesson={currentLesson}
                    textScale={textScale}
                    allLessons={teacherScopedLessons}
                    onSelectLesson={handleSelectLesson}
                    onAddNewLesson={handleSaveToLibrary}
                    onOpenTemporaryLesson={handleOpenTemporaryLesson}
                    onSaveToLibrary={handleSaveToLibrary}
                    isSavedInLibrary={isCurrentLessonSavedInLibrary}
                    onUpdateLesson={(updatedDoc) => {
                      const stampedDoc = { ...updatedDoc, lastModified: new Date().toISOString() };
                      setActiveOpenedLesson(stampedDoc);
                      if (lessons.some((l) => l.id === stampedDoc.id)) {
                        setLessons((prev) => {
                          const next = prev.map((l) => (l.id === stampedDoc.id ? stampedDoc : l));
                          scheduleLessonsCloudSync(next);
                          return next;
                        });
                      }
                    }}
                    onDeleteLesson={(id) => {
                      handleDeleteLesson(id);
                      setActiveTab('whiteboard');
                    }}
                    onLaunchSlides={() => setActiveTab('whiteboard')}
                    onLaunchQuiz={() => setActiveTab('quiz')}
                    onSendToAIChat={() => {}}
                  />
                )}

                {/* Tab 3: Authentic Classroom Blackboard (Bảng Xanh Sư Phạm 75 Pro) */}
                {activeTab === 'whiteboard' && (
                  <ClassroomBlackboardView
                    classroom={activeTeacher?.classes?.[0] || null}
                    activeTeacher={activeTeacher || null}
                    lessons={teacherScopedLessons}
                    activeLessonId={activeLessonId}
                    onSelectLesson={(id) => {
                      const target = lessons.find((l) => l.id === id);
                      if (target) {
                        handleSelectLesson(target);
                      } else {
                        setActiveLessonId(id);
                      }
                    }}
                    onAddLesson={handleSaveToLibrary}
                    onOpenTemporaryLesson={handleOpenTemporaryLesson}
                    onSaveToLibrary={handleSaveToLibrary}
                    isSavedInLibrary={isCurrentLessonSavedInLibrary}
                    onUpdateLesson={(updatedDoc) => {
                      const stampedDoc = { ...updatedDoc, lastModified: new Date().toISOString() };
                      setActiveOpenedLesson(stampedDoc);
                      if (lessons.some((l) => l.id === stampedDoc.id)) {
                        setLessons((prev) => {
                          const next = prev.map((l) => (l.id === stampedDoc.id ? stampedDoc : l));
                          scheduleLessonsCloudSync(next);
                          return next;
                        });
                      }
                    }}
                    onDeleteLesson={(id) => {
                      handleDeleteLesson(id);
                    }}
                    onSwitchToPresentation={() => setActiveTab('whiteboard')}
                    onSwitchToReader={() => setActiveTab('reader')}
                    onOpenRandomPicker={() => {
                      setPickerClassroom(availablePickerClasses[0] || fallbackPickerClassroom);
                      setShowRandomPickerModal(true);
                    }}
                    hasExternalSidePanel={isCasioDockedActive}
                  />
                )}

                {/* Tab 4: Live Quiz Hub & Classroom Submission (with embedded Analytics) */}
                {activeTab === 'quiz' && (
                  <LiveQuizHub
                    roomState={roomState}
                    textScale={textScale}
                    onRefreshRoom={() => fetchRoom(teacherRoomPin)}
                    onOpenExportModal={() => setShowExportModal(true)}
                    classroom={activeTeacher?.classes?.[0]}
                    teacher={activeTeacher}
                    hasExternalSidePanel={isCasioDockedActive}
                onControlRoom={async (idx, isLive) => {
                  lastRoomMutationAtRef.current = Date.now();
                  setRoomState((prev) => {
                    if (!prev) {
                      return {
                        pin: teacherRoomPin,
                        activeQuestionIndex: idx,
                        isLive,
                        submissions: {},
                        participants: [],
                      } as any;
                    }
                    return { ...prev, pin: teacherRoomPin, activeQuestionIndex: idx, isLive };
                  });
                  try {
                    await fetch(`/api/rooms/${teacherRoomPin}/control`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ activeQuestionIndex: idx, isLive }),
                    });
                    lastRoomMutationAtRef.current = Date.now();
                  } catch (e) {
                    console.warn('Room control fetch notice:', e);
                  }
                }}
                onResetRoom={async () => {
                  lastRoomMutationAtRef.current = Date.now();
                  await fetch(`/api/rooms/${teacherRoomPin}/reset`, {
                    method: 'POST',
                  });
                  fetchRoom(teacherRoomPin);
                }}
                onCreateAIQuiz={() => setShowAIQuizModal(true)}
                isLoadingAIQuiz={isGeneratingAIQuiz}
                currentLesson={currentLesson}
                onApplyQuestions={async (newQuestions, quizTitle) => {
                  lastRoomMutationAtRef.current = Date.now();
                  const resolvedTitle = quizTitle || currentLesson.title;

                  if (
                    currentLesson.id !== 'empty_lesson' &&
                    (!currentLesson.author || !activeTeacher?.name || currentLesson.author === activeTeacher.name)
                  ) {
                    const updatedLessons = lessons.map((l) =>
                      l.id === currentLesson.id
                        ? {
                            ...l,
                            title: resolvedTitle,
                            quizzes: newQuestions,
                            lastModified: new Date().toISOString(),
                          }
                        : l
                    );
                    setLessons(updatedLessons);

                    if (activeOpenedLesson && activeOpenedLesson.id === currentLesson.id) {
                      const updatedActive = {
                        ...activeOpenedLesson,
                        title: resolvedTitle,
                        quizzes: newQuestions,
                        lastModified: new Date().toISOString(),
                      };
                      setActiveOpenedLesson(updatedActive);
                      try {
                        localStorage.setItem('smartboard_active_lesson_obj', JSON.stringify(updatedActive));
                      } catch (_) {}
                    }
                  }

                  // Cập nhật ngay lập tức vào roomState React state không có độ trễ
                  setRoomState((prev) => ({
                    ...(prev || {
                      pin: teacherRoomPin,
                      title: resolvedTitle,
                      submissions: {},
                      isLive: true,
                      activeQuestionIndex: 0,
                      startedAt: new Date().toISOString(),
                      activeStudents: [],
                      questions: [],
                    }),
                    pin: teacherRoomPin,
                    title: resolvedTitle,
                    questions: newQuestions,
                    activeQuestionIndex: 0,
                    isLive: true,
                  }));

                  // Lưu ngay vào localStorage riêng của tài khoản giáo viên
                  try {
                    localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(newQuestions));
                    localStorage.setItem(teacherLiveStorageKeys.titleKey, resolvedTitle);
                  } catch (_) {}

                  // Đồng bộ an toàn vào Firestore theo mã phòng riêng của tài khoản
                  try {
                    const roomPin = teacherRoomPin;
                    const roomRef = doc(db, 'rooms', roomPin);
                    safeSetDoc(roomRef, {
                      pin: roomPin,
                      teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
                      title: resolvedTitle,
                      questions: newQuestions,
                      activeQuestionIndex: 0,
                      isLive: true,
                      updatedAt: new Date().toISOString(),
                    }, { merge: true }).catch(() => {});
                  } catch (_) {}

                  try {
                    const postRes = await fetch('/api/rooms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        pin: teacherRoomPin,
                        title: resolvedTitle,
                        questions: newQuestions,
                      }),
                    });
                    if (postRes.ok) {
                      const postData = await postRes.json();
                      if (postData?.room) {
                        lastRoomMutationAtRef.current = Date.now();
                        setRoomState(postData.room);
                      }
                    }
                  } catch (e) {
                    console.warn('Sync room error', e);
                  }
                }}
              />
            )}

            {/* Tab: Phương Pháp Giảng Dạy & Giải Bài Toán */}
            {activeTab === 'methods' && (
              <TeachingMethodHub
                teacher={activeTeacher || null}
                currentLesson={currentLesson}
                hasExternalSidePanel={isCasioDockedActive}
                onOpenCasioCalculator={handleOpenCasioButton}
                onSendExercisesToQuiz={async (newQuestions, quizTitle) => {
                  lastRoomMutationAtRef.current = Date.now();
                  const resolvedTitle = quizTitle || currentLesson.title;
                  setRoomState((prev) => ({
                    ...(prev || {
                      pin: teacherRoomPin,
                      title: resolvedTitle,
                      submissions: {},
                      isLive: true,
                      activeQuestionIndex: 0,
                      startedAt: new Date().toISOString(),
                      activeStudents: [],
                      questions: [],
                    }),
                    pin: teacherRoomPin,
                    title: resolvedTitle,
                    questions: newQuestions,
                    activeQuestionIndex: 0,
                    isLive: true,
                  }));
                  try {
                    localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(newQuestions));
                    localStorage.setItem(teacherLiveStorageKeys.titleKey, resolvedTitle);
                  } catch (_) {}
                  try {
                    const roomRef = doc(db, 'rooms', teacherRoomPin);
                    safeSetDoc(roomRef, {
                      pin: teacherRoomPin,
                      teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
                      title: resolvedTitle,
                      questions: newQuestions,
                      activeQuestionIndex: 0,
                      isLive: true,
                      updatedAt: new Date().toISOString(),
                    }, { merge: true }).catch(() => {});
                  } catch (_) {}
                  try {
                    const postRes = await fetch('/api/rooms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        pin: teacherRoomPin,
                        title: resolvedTitle,
                        questions: newQuestions,
                      }),
                    });
                    if (postRes.ok) {
                      const postData = await postRes.json();
                      if (postData?.room) {
                        lastRoomMutationAtRef.current = Date.now();
                        setRoomState(postData.room);
                      }
                    }
                  } catch (e) {
                    console.warn('Sync room error', e);
                  }
                  setActiveTab('quiz');
                }}
              />
            )}

            {/* Tab: Dạy Học Tiếng Anh (CLIL Bilingual Studio + Slides + Infographic + Worksheet + Registry 35/THPTVTS) */}
            {activeTab === 'english_teaching' && (
              <EnglishTeachingHub
                teacher={activeTeacher || null}
                currentLesson={currentLesson}
                hasExternalSidePanel={isCasioDockedActive}
                onOpenCasioCalculator={handleOpenCasioButton}
                onOpenGlossaryBank={() => setShowGlossaryBankModal(true)}
                onSendExercisesToQuiz={async (newQuestions, quizTitle) => {
                  lastRoomMutationAtRef.current = Date.now();
                  const resolvedTitle = quizTitle || currentLesson.title;
                  setRoomState((prev) => ({
                    ...(prev || {
                      pin: teacherRoomPin,
                      title: resolvedTitle,
                      submissions: {},
                      isLive: true,
                      activeQuestionIndex: 0,
                      startedAt: new Date().toISOString(),
                      activeStudents: [],
                      questions: [],
                    }),
                    pin: teacherRoomPin,
                    title: resolvedTitle,
                    questions: newQuestions,
                    activeQuestionIndex: 0,
                    isLive: true,
                  }));
                  try {
                    localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(newQuestions));
                    localStorage.setItem(teacherLiveStorageKeys.titleKey, resolvedTitle);
                  } catch (_) {}
                  try {
                    const roomRef = doc(db, 'rooms', teacherRoomPin);
                    safeSetDoc(
                      roomRef,
                      {
                        pin: teacherRoomPin,
                        teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
                        title: resolvedTitle,
                        questions: newQuestions,
                        activeQuestionIndex: 0,
                        isLive: true,
                        updatedAt: new Date().toISOString(),
                      },
                      { merge: true }
                    ).catch(() => {});
                  } catch (_) {}
                  try {
                    const postRes = await fetch('/api/rooms', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        pin: teacherRoomPin,
                        title: resolvedTitle,
                        questions: newQuestions,
                      }),
                    });
                    if (postRes.ok) {
                      const postData = await postRes.json();
                      if (postData?.room) {
                        lastRoomMutationAtRef.current = Date.now();
                        setRoomState(postData.room);
                      }
                    }
                  } catch (e) {
                    console.warn('Sync room error', e);
                  }
                  setActiveTab('quiz');
                }}
              />
            )}

            {/* Tab: Educational Games Arena (Gamification 4-in-1: Grand Prix, Lucky Wheel, Mystery Puzzle, Millionaire) */}
            {activeTab === 'games' && (
              <EducationalGamesHub
                questions={currentLesson.quizzes}
                lessonTitle={currentLesson.title}
                lessonSubject={currentLesson.subject}
                teacher={activeTeacher}
                classroom={pickerClassroom || activeTeacher?.classes?.[0] || null}
                allClasses={activeTeacher?.classes || []}
                onSelectClassroom={(cls) => setPickerClassroom(cls)}
                onOpenAIQuizCreator={() => setShowAIQuizModal(true)}
                onCloseHub={handleCloseImmersiveTab}
                onUpdateQuestions={(newQuestions) => {
                  if (
                    currentLesson.id !== 'empty_lesson' &&
                    (!currentLesson.author || !activeTeacher?.name || currentLesson.author === activeTeacher.name)
                  ) {
                    const updatedLessons = lessons.map((l) =>
                      l.id === currentLesson.id ? { ...l, quizzes: newQuestions, lastModified: new Date().toISOString() } : l
                    );
                    setLessons(updatedLessons);
                    scheduleLessonsCloudSync(updatedLessons);
                  }
                  try {
                    localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(newQuestions));
                  } catch {}
                  safeSetDoc(
                    doc(db, 'rooms', teacherRoomPin),
                    {
                      pin: teacherRoomPin,
                      teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
                      title: currentLesson.title,
                      questions: newQuestions,
                      updatedAt: new Date().toISOString(),
                    },
                    { merge: true }
                  ).catch(() => {});
                  fetch('/api/rooms', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      pin: teacherRoomPin,
                      title: currentLesson.title,
                      questions: newQuestions,
                    }),
                  }).catch((e) => console.warn('Sync room error', e));
                }}
              />
            )}

            {/* Tab: Educational Simulation / External Embed (GeoGebra 3D, PhET, YouTube) */}
            {activeTab === 'embed' && (
              <ExternalContentEmbedder />
            )}

            {/* Tab 6: Class Gradebook & Student Management */}
            {activeTab === 'gradebook' && (
              <ClassGradebook
                teacher={activeTeacher}
                onUpdateTeacher={handleUpdateActiveTeacher}
                onLaunchRandomPicker={(cls) => {
                  setPickerClassroom(cls);
                  setShowRandomPickerModal(true);
                }}
                onForceSyncToCloud={() => syncTeachersToCloud(teachersRef.current, true)}
                onForcePullFromCloud={async () => {
                  await pullTeachersFromCloud(activeTeacher?.id);
                }}
                isCloudSyncing={syncStatus === 'syncing'}
                syncStatus={syncStatus}
              />
            )}

            {/* Tab 7: Kho Lưu Trữ & Đồng Bộ Cloud Đa Thiết Bị (Cô lập tuyệt đối theo tài khoản) */}
            {activeTab === 'documents' && (
              <StorageManagementView
                activeTeacher={activeTeacher}
                lessons={teacherScopedLessons}
                activeLessonId={activeLessonId}
                appTheme={appTheme}
                onSelectLesson={(id) => {
                  const sel = lessons.find((l) => l.id === id);
                  if (sel) {
                    handleSelectLesson(sel);
                  } else {
                    setActiveLessonId(id);
                  }
                  setActiveTab('reader');
                }}
                onAddLesson={(newDoc) => {
                  handleSaveToLibrary(newDoc);
                }}
                onCleanLibrary={handleCleanLibrary}
                onSyncToCloud={handleSyncToCloud}
                onPullFromCloud={handlePullLessonsFromCloud}
                isSyncing={isSyncingCloud}
                onDeleteLesson={handleDeleteLesson}
              />
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {isCasioDockedActive && (
            <div className="w-full h-[46dvh] lg:h-full lg:w-[410px] xl:w-[440px] shrink-0 min-h-0">
              <CasioCalculatorModal
                isOpen={true}
                displayMode="with_blackboard"
                onChangeDisplayMode={handleChangeCasioDisplayMode}
                dockPosition={casioDockPosition}
                onToggleDockPosition={() =>
                  setCasioDockPosition((prev) => {
                    const nextPos = prev === 'right' ? 'left' : 'right';
                    if (!isGuestMode && activeTeacherId) {
                      saveTeacherPrefsToCloud(activeTeacherId, { casioDockPosition: nextPos });
                    }
                    return nextPos;
                  })
                }
                onClose={() => setIsCasioDockedOpen(false)}
              />
            </div>
          )}
        </div>
      </main>
      </div>

      {/* Teacher Authentication / Profile Switcher Modal */}
      {showTeacherAuthModal && (
        <EducationalAuthScreen
          isModal={true}
          onClose={() => setShowTeacherAuthModal(false)}
          teachers={teachers}
          activeTeacher={activeTeacher}
          onRefreshTeachers={() => pullTeachersFromCloud()}
          onSelectTeacher={(t) => {
            void handleCompleteTeacherLogin(t, { closeAuthModal: true });
          }}
          onAddNewTeacher={(newT) => {
            const nowIso = new Date().toISOString();
            const stampedNewT: TeacherProfile = {
              ...newT,
              createdAt: newT.createdAt || nowIso,
              updatedAt: nowIso,
            };
            const filteredDeleted = readDeletedTeacherIds().filter((id) => id !== stampedNewT.id);
            saveDeletedTeacherIds(filteredDeleted);
            const next = [...teachersRef.current, stampedNewT];
            teachersRef.current = next;
            setTeachers(next);
            localStorage.setItem('smartboard_teachers', JSON.stringify(next));
            void syncTeachersToCloud(next, true, stampedNewT, filteredDeleted);
            void handleCompleteTeacherLogin(stampedNewT, { closeAuthModal: true });
          }}
          onLogout={handleLogout}
          onGuestLogin={() => {
            setIsGuestMode(true);
            setGuestTeacherData({
              id: 'guest',
              name: 'Khách (Dùng thử)',
              username: 'guest',
              email: 'guest@smartboard.local',
              phone: '',
              subject: 'Khác',
              school: '',
              avatar: '👤',
              classes: [],
              createdAt: new Date().toISOString(),
            });
            setShowTeacherAuthModal(false);
          }}
        />
      )}

      {/* Teacher Profile & Self Password Change Modal */}
      {showProfileModal && (
        <TeacherProfileModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          teacher={activeTeacher}
          onUpdateTeacher={handleUpdateActiveTeacher}
          onLogout={handleLogout}
          onOpenAccountSwitcher={() => {
            setShowProfileModal(false);
            setShowTeacherAuthModal(true);
          }}
          onOpenAdminPanel={() => {
            setShowProfileModal(false);
            setShowAdminModal(true);
          }}
        />
      )}

      {/* Full Admin Management Panel Modal */}
      {showAdminModal && (
        <AdminManagementModal
          isOpen={showAdminModal}
          onClose={() => setShowAdminModal(false)}
          teachers={teachers}
          activeTeacher={activeTeacher}
          onDeleteTeacher={(id) => {
            const teacherToDelete = teachersRef.current.find((x) => x.id === id);
            void handleDeleteTeacher(id);
            const nextLessons = lessons.filter((l) => l.author !== teacherToDelete?.name);
            if (nextLessons.length !== lessons.length) {
              setLessons(nextLessons);
              saveLessonsToDB(nextLessons).catch(() => {});
              scheduleLessonsCloudSync(nextLessons, true);
            }
          }}
          onResetPassword={(id, newPassword) => {
            void handleResetPassword(id, newPassword || '123456');
          }}
          onUpdateTeacher={(updated) => {
            const stampedUpdated: TeacherProfile = {
              ...updated,
              updatedAt: new Date().toISOString(),
            };
            const next = teachersRef.current.map((t) => (t.id === stampedUpdated.id ? stampedUpdated : t));
            teachersRef.current = next;
            setTeachers(next);
            localStorage.setItem('smartboard_teachers', JSON.stringify(next));
            void syncTeachersToCloud(next, true, stampedUpdated);
          }}
          onAddNewTeacher={(newT) => {
            const nowIso = new Date().toISOString();
            const stampedNewT: TeacherProfile = {
              ...newT,
              createdAt: newT.createdAt || nowIso,
              updatedAt: nowIso,
            };
            const filteredDeleted = readDeletedTeacherIds().filter((id) => id !== stampedNewT.id);
            saveDeletedTeacherIds(filteredDeleted);
            const next = [...teachersRef.current, stampedNewT];
            teachersRef.current = next;
            setTeachers(next);
            localStorage.setItem('smartboard_teachers', JSON.stringify(next));
            void syncTeachersToCloud(next, true, stampedNewT, filteredDeleted);
          }}
          onSelectTeacher={(t) => {
            void handleCompleteTeacherLogin(t, { closeAdminModal: true });
          }}
        />
      )}

      {/* Lucky Random Student Picker Game Modal */}
      {showRandomPickerModal && (
        <RandomStudentPickerModal
          isOpen={showRandomPickerModal}
          onClose={() => setShowRandomPickerModal(false)}
          classroom={
            availablePickerClasses.find((c) => c.id === pickerClassroom?.id) ||
            availablePickerClasses[0] ||
            pickerClassroom ||
            fallbackPickerClassroom
          }
          allClasses={availablePickerClasses}
          onSelectClassroom={(cls) => setPickerClassroom(cls)}
          onAddBonusPoint={handleAddBonusPointFromPicker}
          onSetOralScore={handleSetOralScoreFromPicker}
        />
      )}

      {/* AI Quiz Creator Modal */}
      {showAIQuizModal && (
        <AIQuizCreatorModal
          currentLesson={currentLesson}
          onClose={() => setShowAIQuizModal(false)}
          onApplyQuestions={async (newQuestions, quizTitle, replace) => {
            if (!newQuestions || newQuestions.length === 0) return;
            lastRoomMutationAtRef.current = Date.now();
            const updatedQuizzes = replace ? newQuestions : [...(currentLesson.quizzes || []), ...newQuestions];
            const resolvedTitle = quizTitle || currentLesson.title;

            if (
              currentLesson.id !== 'empty_lesson' &&
              (!currentLesson.author || !activeTeacher?.name || currentLesson.author === activeTeacher.name)
            ) {
              const updatedLessons = lessons.map((l) =>
                l.id === currentLesson.id
                  ? {
                      ...l,
                      title: resolvedTitle,
                      quizzes: updatedQuizzes,
                      lastModified: new Date().toISOString(),
                    }
                  : l
              );
              setLessons(updatedLessons);

              if (activeOpenedLesson && activeOpenedLesson.id === currentLesson.id) {
                const updatedActive = {
                  ...activeOpenedLesson,
                  title: resolvedTitle,
                  quizzes: updatedQuizzes,
                  lastModified: new Date().toISOString(),
                };
                setActiveOpenedLesson(updatedActive);
                try {
                  localStorage.setItem('smartboard_active_lesson_obj', JSON.stringify(updatedActive));
                } catch (_) {}
              }
            }

            try {
              localStorage.setItem(teacherLiveStorageKeys.questionsKey, JSON.stringify(updatedQuizzes));
              localStorage.setItem(teacherLiveStorageKeys.titleKey, resolvedTitle);
            } catch (_) {}

            safeSetDoc(
              doc(db, 'rooms', teacherRoomPin),
              {
                pin: teacherRoomPin,
                teacherId: normalizeTeacherOwnerId(activeTeacher?.id),
                title: resolvedTitle,
                questions: updatedQuizzes,
                activeQuestionIndex: 0,
                isLive: true,
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            ).catch(() => {});

            setRoomState((prev) => ({
              ...(prev || {
                pin: teacherRoomPin,
                title: resolvedTitle,
                submissions: {},
                isLive: true,
                activeQuestionIndex: 0,
                startedAt: new Date().toISOString(),
                activeStudents: [],
                questions: [],
              }),
              pin: teacherRoomPin,
              title: resolvedTitle,
              questions: updatedQuizzes,
              activeQuestionIndex: 0,
              isLive: true,
            }));

            try {
              const postRes = await fetch('/api/rooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  pin: teacherRoomPin,
                  title: resolvedTitle,
                  questions: updatedQuizzes,
                }),
              });
              if (postRes.ok) {
                const postData = await postRes.json();
                if (postData?.room) {
                  lastRoomMutationAtRef.current = Date.now();
                  setRoomState(postData.room);
                }
              }
            } catch (e) {
              console.warn('Sync room error', e);
            }

            setShowAIQuizModal(false);
            if (activeTab !== 'games') {
              setActiveTab('quiz');
            }
          }}
        />
      )}

      {/* Export Modal (Word .docx, PowerPoint .pptx, Excel .xlsx, PDF, HD Image, Slide Backup) */}
      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        lesson={currentLesson}
        roomState={roomState}
        teacher={activeTeacher || null}
        classroom={activeTeacher?.classes?.[0] || null}
      />

      {/* Gemini AI & API Key Configuration Modal */}
      <AIConfigModal
        isOpen={showAIConfigModal}
        onClose={() => setShowAIConfigModal(false)}
      />

      {/* Casio fx-580VN X Scientific Calculator Emulator (Standalone Modal) */}
      <CasioCalculatorModal
        isOpen={showCasioModal}
        displayMode="standalone"
        onChangeDisplayMode={handleChangeCasioDisplayMode}
        onClose={() => setShowCasioModal(false)}
      />

      {/* Step-by-Step Construction & Virtual Experiment Modal */}
      <StepByStepConstructionModal
        isOpen={showStepByStepModal}
        onClose={() => setShowStepByStepModal(false)}
      />

      {/* Multi-Subject Academic English Glossary Bank Modal */}
      <SubjectGlossaryBankModal
        isOpen={showGlossaryBankModal}
        defaultSubject={currentLesson?.subject || 'Toán học'}
        onClose={() => setShowGlossaryBankModal(false)}
      />

      {/* Global QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg p-8 rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col items-center text-center">
            <h3 className="text-2xl font-black text-slate-900 mb-2">QUÉT MÃ THAM GIA LỚP HỌC</h3>
            <p className="text-slate-600 text-base mb-6">
              Học sinh dùng điện thoại hoặc iPad quét mã QR dưới đây để làm bài trắc nghiệm tức thì.
            </p>

            <div className="p-5 rounded-2xl bg-white border-2 border-slate-100 shadow-lg mb-6">
              <QRCodeSVG value={joinUrl} size={240} level="H" includeMargin={true} />
            </div>

            <div className="space-y-1 mb-6 w-full">
              <div className="text-xs uppercase tracking-widest text-slate-500 font-bold">MÃ PIN TRUY CẬP:</div>
              <div className="text-4xl md:text-5xl font-mono font-black text-emerald-600 tracking-widest bg-slate-50 px-6 py-2.5 rounded-2xl border border-slate-200">
                {teacherRoomPin}
              </div>
            </div>

            <div className="flex items-center gap-3 w-full">
              <button
                onClick={() => {
                  window.open(joinUrl, '_blank');
                  setShowQRModal(false);
                }}
                className="flex-1 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base transition-all shadow-md shadow-indigo-600/20"
              >
                Mở Tab Học Sinh
              </button>
              <button
                onClick={() => setShowQRModal(false)}
                className="px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-base transition-all border border-slate-200"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MOBILE PHONE BOTTOM NAVIGATION BAR (< 768px) */}
      {isMobile && !isStudentMode && !isFullscreen && !isFeatureFullscreen && !isImmersiveTab && !isCasioDockedActive && (
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-1.5 pt-1 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.08)] select-none"
          style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
        >
          {[
            { id: 'whiteboard' as ActiveTab, label: 'Bảng Viết', icon: <PenTool className="w-5 h-5" />, activeColor: 'text-emerald-600', activeBg: 'bg-emerald-50' },
            { id: 'gradebook' as ActiveTab, label: 'Lớp Học', icon: <Users className="w-5 h-5" />, activeColor: 'text-blue-600', activeBg: 'bg-blue-50' },
            { id: 'quiz' as ActiveTab, label: 'Tạo Đề', icon: <CheckSquare className="w-5 h-5" />, activeColor: 'text-orange-600', activeBg: 'bg-orange-50' },
            { id: 'documents' as ActiveTab, label: 'Lưu Trữ', icon: <FolderOpen className="w-5 h-5" />, activeColor: 'text-amber-600', activeBg: 'bg-amber-50' },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 min-h-[54px] flex flex-col items-center justify-center py-1 rounded-xl transition-all cursor-pointer active:scale-95 ${
                  isActive ? `${item.activeColor} font-black` : 'text-slate-400 hover:text-slate-600 font-semibold'
                }`}
              >
                <div className={`px-3 py-1 rounded-xl transition-colors ${isActive ? `${item.activeBg} shadow-xs` : ''}`}>
                  {item.icon}
                </div>
                <span className="text-[10.5px] tracking-tight mt-0.5">{item.label}</span>
              </button>
            );
          })}

          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-mobile-more-sheet'))}
            className="flex-1 min-h-[54px] flex flex-col items-center justify-center py-1 rounded-xl transition-all cursor-pointer active:scale-95 text-slate-400 hover:text-slate-600 font-semibold"
          >
            <div className="px-3 py-1 rounded-xl transition-colors">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <span className="text-[10.5px] tracking-tight mt-0.5">Thêm</span>
          </button>
        </nav>
      )}

      {/* Instant < 100ms Natural Voice Vietnamese Text-To-Speech Floating Tooltip */}
      <TextToSpeechFloatingTooltip />
    </div>
  );
}
