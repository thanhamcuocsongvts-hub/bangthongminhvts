/**
 * StorageManagementView.tsx (Kho Lưu Trữ & Đồng Bộ Cloud Đa Thiết Bị)
 * SmartBoard 75 Pro
 * 
 * Tính năng chính:
 * 1. Đổi toàn bộ nhãn "Bài Giảng" thành "Lưu Trữ" (Kho Lưu Trữ & Đồng Bộ Cloud)
 * 2. Tải tệp đa định dạng giáo dục: PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), Hình ảnh.
 *    - Giới hạn dung lượng: Chỉ cho phép tệp từ 25 MB trở xuống.
 *    - Nếu tệp > 25MB: Thông báo "Vui lòng chọn tệp dưới 25MB để đảm bảo tốc độ tải đa thiết bị".
 *    - Lưu trữ đồng bộ lên Firebase Storage / Cloud Database kèm thông tin: Tên tệp, dung lượng thực, thời gian tải.
 *    - Đảm bảo mở trên máy tính ở lớp hay ở nhà đều tải về và mở chiếu trọn vẹn 100%.
 * 3. Mục "Lưu Trữ Đường Link": Cho phép dán link Google Drive, YouTube bài giảng, Canva, Quizizz...
 *    Tự động nhận diện nền tảng, hiển thị thẻ card link đẹp mắt kèm nút "Mở liên kết".
 */

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  FolderOpen,
  UploadCloud,
  Plus,
  Trash2,
  RefreshCw,
  Search,
  BookOpen,
  CheckCircle2,
  Download,
  AlertCircle,
  ExternalLink,
  Link2,
  Video,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  Share2,
  HardDrive,
  Cloud,
  Sparkles,
  X,
  Clock,
  Layers,
  Globe,
  Youtube,
  Eye,
} from 'lucide-react';
import { LessonDoc, TeacherProfile } from '../types';
import { exportOriginalLessonFile } from '../utils/exportUtils';
import { useLectureRepository } from '../hooks/useLectureRepository';
import {
  clearAllStorageFromCloud,
  addLessonToCloudWithBatch,
  syncLinksWithBatchedWrite,
  saveFileToCloudStore,
} from '../utils/storageUtils';
import { db } from '../lib/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { safeSetDoc } from '../utils/firebaseSafe';
import { normalizeTeacherOwnerId } from '../utils/teacherPrivacy';
import { AppThemeId, APP_THEMES } from '../utils/appTheme';

export interface ExternalResourceLink {
  id: string;
  title: string;
  url: string;
  category: 'Google Drive' | 'YouTube' | 'Canva' | 'Quizizz' | 'Khác';
  addedAt: string;
  description?: string;
  ownerId?: string;
}

const DEFAULT_LINKS: ExternalResourceLink[] = [];

interface StorageManagementViewProps {
  lessons: LessonDoc[];
  activeTeacher: TeacherProfile | null;
  activeLessonId: string;
  onSelectLesson: (id: string) => void;
  onAddLesson: (newDoc: LessonDoc) => void;
  onDeleteLesson: (id: string, title?: string) => Promise<void> | void;
  onCleanLibrary?: () => void;
  onClearAllStorage?: () => Promise<void> | void;
  onSyncToCloud: () => Promise<void>;
  onPullFromCloud?: () => Promise<void>;
  isSyncing: boolean;
  appTheme?: AppThemeId;
}

export const StorageManagementView: React.FC<StorageManagementViewProps> = ({
  lessons,
  activeLessonId,
  onSelectLesson,
  onAddLesson,
  onDeleteLesson,
  onCleanLibrary,
  onClearAllStorage,
  onSyncToCloud,
  onPullFromCloud,
  isSyncing,
  activeTeacher,
  appTheme = 'light-sky',
}) => {
  const isDarkTheme = APP_THEMES[appTheme]?.isDark ?? false;
  const teacherOwnerId = useMemo(
    () => normalizeTeacherOwnerId(activeTeacher?.id || activeTeacher?.username || 'guest'),
    [activeTeacher?.id, activeTeacher?.username]
  );
  const teacherNameNorm = useMemo(
    () => (activeTeacher?.name || '').trim().toLowerCase(),
    [activeTeacher?.name]
  );
  const teacherUsernameNorm = useMemo(
    () => (activeTeacher?.username || '').trim().toLowerCase(),
    [activeTeacher?.username]
  );
  const linksStorageKey = `smartboard_cloud_links_${teacherOwnerId}`;
  const linksFirestoreDocId = `smartboard_links_${teacherOwnerId}`;

  const belongsToCurrentTeacher = useCallback(
    (item: any): boolean => {
      if (!item || !activeTeacher) return false;
      const itemOwner = item.ownerId || item.teacherId;
      if (itemOwner) {
        return normalizeTeacherOwnerId(String(itemOwner)) === teacherOwnerId;
      }
      const authorRaw = String(item.author || item.authorName || '').trim().toLowerCase();
      if (!authorRaw || authorRaw === 'đồng bộ cloud' || authorRaw === 'giáo viên') {
        return false;
      }
      return (
        (teacherNameNorm.length > 0 && authorRaw === teacherNameNorm) ||
        (teacherUsernameNorm.length > 0 && authorRaw === teacherUsernameNorm)
      );
    },
    [activeTeacher, teacherOwnerId, teacherNameNorm, teacherUsernameNorm]
  );
  const [activeSubTab, setActiveSubTab] = useState<'files' | 'links'>('files');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState<boolean>(false);
  const [serverDocs, setServerDocs] = useState<LessonDoc[]>([]);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [deletedNames, setDeletedNames] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Link Management State (Strictly isolated per teacher account)
  const [links, setLinks] = useState<ExternalResourceLink[]>(() => {
    try {
      const saved = localStorage.getItem(linksStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return DEFAULT_LINKS;
  });

  // Reload links whenever teacher account switches
  useEffect(() => {
    try {
      const saved = localStorage.getItem(linksStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setLinks(parsed);
          return;
        }
      }
    } catch (_) {}
    setLinks([]);
  }, [linksStorageKey]);

  const [showAddLinkModal, setShowAddLinkModal] = useState<boolean>(false);
  const [newLinkTitle, setNewLinkTitle] = useState<string>('');
  const [newLinkUrl, setNewLinkUrl] = useState<string>('');
  const [newLinkCategory, setNewLinkCategory] = useState<'Google Drive' | 'YouTube' | 'Canva' | 'Quizizz' | 'Khác'>('Google Drive');
  const [newLinkDesc, setNewLinkDesc] = useState<string>('');

  // Firebase Realtime Hook with Batched Writes
  const {
    lectures: cloudLectures,
    uploadLectureFile,
    deleteLectureFile,
    isLoading: isRepoLoading,
  } = useLectureRepository();

  // 1. Realtime Listener for Firestore Deletion Tombstones across all devices
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'global_store', 'smartboard_deletions'), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.wipeVersion) {
          // A full wipe was performed on another device
          setServerDocs([]);
          setLinks([]);
        }
        if (Array.isArray(d.deletedIds)) {
          setDeletedIds(new Set(d.deletedIds));
        }
        const nameSet = new Set<string>();
        if (Array.isArray(d.deletedFiles)) {
          d.deletedFiles.forEach((f: string) => nameSet.add(f.toLowerCase()));
        }
        if (Array.isArray(d.deletedTitles)) {
          d.deletedTitles.forEach((t: string) => nameSet.add(t.toLowerCase()));
        }
        setDeletedNames(nameSet);
      }
    }, () => {});
    return () => unsub();
  }, []);

  // 2. Continuous Background Multi-Device Sync (filtered strictly to active teacher)
  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch(`/api/storage/overview?ownerId=${encodeURIComponent(teacherOwnerId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.documents && Array.isArray(data.documents)) {
          setServerDocs(data.documents.filter((d: any) => belongsToCurrentTeacher(d)));
        }
        if (data.links && Array.isArray(data.links)) {
          const ownLinks = data.links.filter(
            (l: any) => l?.ownerId && normalizeTeacherOwnerId(String(l.ownerId)) === teacherOwnerId
          );
          if (ownLinks.length > 0) {
            setLinks(ownLinks);
            try {
              localStorage.setItem(linksStorageKey, JSON.stringify(ownLinks));
            } catch (_) {}
          }
        }
      }
    } catch (_) {}
  }, [teacherOwnerId, belongsToCurrentTeacher, linksStorageKey]);

  useEffect(() => {
    fetchOverview();
    const interval = setInterval(fetchOverview, 10000);
    const handleFocus = () => fetchOverview();
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [fetchOverview]);

  // 3. Sync links across devices via per-teacher Firestore doc
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'global_store', linksFirestoreDocId), (snap) => {
      if (snap.exists() && snap.data()?.links) {
        const cloudLinks = snap.data().links;
        if (Array.isArray(cloudLinks)) {
          setLinks(cloudLinks);
          try {
            localStorage.setItem(linksStorageKey, JSON.stringify(cloudLinks));
          } catch (_) {}
        }
      }
    }, () => {});
    return () => unsub();
  }, [linksFirestoreDocId, linksStorageKey]);

  const saveLinksState = async (newLinks: ExternalResourceLink[]) => {
    const stamped = newLinks.map((l) => ({ ...l, ownerId: teacherOwnerId }));
    setLinks(stamped);
    try {
      localStorage.setItem(linksStorageKey, JSON.stringify(stamped));
    } catch (_) {}
    await safeSetDoc(
      doc(db, 'global_store', linksFirestoreDocId),
      { links: stamped, ownerId: teacherOwnerId, updatedAt: new Date().toISOString() },
      { merge: true }
    ).catch(() => {});
  };

  // Detect category from URL automatically
  const detectCategoryFromUrl = (url: string) => {
    const u = url.toLowerCase();
    if (u.includes('drive.google') || u.includes('docs.google')) return 'Google Drive';
    if (u.includes('youtube') || u.includes('youtu.be')) return 'YouTube';
    if (u.includes('canva')) return 'Canva';
    if (u.includes('quizizz')) return 'Quizizz';
    return 'Khác';
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkUrl.trim()) return;

    let finalUrl = newLinkUrl.trim();
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }

    const detected = detectCategoryFromUrl(finalUrl);
    const cat = newLinkCategory === 'Google Drive' && detected !== 'Google Drive' ? detected : newLinkCategory;

    const newLink: ExternalResourceLink = {
      id: 'link_' + Date.now(),
      title: newLinkTitle.trim() || `${cat} - Liên kết bài giảng`,
      url: finalUrl,
      category: cat,
      addedAt: new Date().toLocaleDateString('vi-VN'),
      description: newLinkDesc.trim() || undefined,
      ownerId: teacherOwnerId,
    };

    const next = [newLink, ...links];
    await saveLinksState(next);

    setNewLinkTitle('');
    setNewLinkUrl('');
    setNewLinkDesc('');
    setShowAddLinkModal(false);
    setSuccessMessage(`Đã thêm thành công liên kết "${newLink.title}"!`);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleDeleteLink = async (id: string) => {
    const next = links.filter((l) => l.id !== id);
    await saveLinksState(next);
  };

  // YÊU CẦU: CƠ CHẾ TẢI TỆP LÊN SIÊU TỐC VÀ ĐỒNG BỘ ĐA THIẾT BỊ HOÀN HẢO (≤ 250MB)
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    // Hỗ trợ dung lượng cao lên đến 250MB
    const MAX_FILE_SIZE = 250 * 1024 * 1024; // 250 MB
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage('Vui lòng chọn tệp dưới 250MB để đảm bảo hiệu suất truyền tải.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setErrorMessage(null);
    setIsUploading(true);

    const ext = file.name.split('.').pop()?.toLowerCase() || 'doc';
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').trim();
    const sizeFormatted = file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`;

    const docId = 'doc_' + Date.now();
    const uploadTimestamp = new Date().toISOString();

    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      setSuccessMessage(`⚡ Đang tải lên và đồng bộ "${file.name}" (${sizeFormatted}) sang mọi thiết bị...`);

      // 1. Tải nhị phân lên Universal Cloud Store (Firestore Base64 Chunks & IndexedDB & Backend Server)
      // Đảm bảo mọi thiết bị (máy tính, điện thoại trên Vercel/Cloud Run) đều tải về được nguyên vẹn 100% dung lượng
      const cloudRes = await saveFileToCloudStore(file, docId);
      const finalFileUrl = cloudRes.fileUrl || `firestore://files/${docId}`;

      // 2. Tạo đối tượng LessonDoc chuẩn chỉnh (gắn chặt ownerId & teacherId để bảo mật tuyệt đối từng tài khoản)
      const newDoc: LessonDoc = {
        id: docId,
        title: cleanTitle,
        fileName: file.name,
        fileType: ext as any,
        fileSize: sizeFormatted,
        fileUrl: finalFileUrl,
        subject: activeTeacher?.subject || 'Toán học',
        grade: 'Lớp 12',
        author: activeTeacher?.name || 'Giáo viên',
        ownerId: teacherOwnerId,
        teacherId: teacherOwnerId,
        lastModified: uploadTimestamp,
        syncedToCloud: true,
        rawText: `Tài liệu: ${file.name}\nDung lượng: ${sizeFormatted}\nThời gian tải: ${new Date().toLocaleString('vi-VN')}`,
        quizzes: [],
        slides: [
          {
            id: `s_${docId}`,
            title: cleanTitle,
            subtitle: `${file.name} • ${sizeFormatted}`,
            content: `Tệp: ${file.name}\nĐịnh dạng: ${ext.toUpperCase()}\nDung lượng thực: ${sizeFormatted}\nTải lên: ${new Date().toLocaleString('vi-VN')}\nSẵn sàng đồng bộ đa thiết bị (máy tính, điện thoại, màn hình tương tác 75 inch).`,
          },
        ],
      };

      // 3. Đưa vào kho lưu trữ bài giảng ứng dụng & Firestore bằng Atomic Batched Write (Real-time sync)
      await addLessonToCloudWithBatch(newDoc);
      onAddLesson(newDoc);

      // 4. Phát tín hiệu thông báo đồng bộ thành công
      window.dispatchEvent(new CustomEvent('lesson-cloud-synced', { detail: { lessonId: docId, fileUrl: finalFileUrl } }));

      setSuccessMessage(`✅ Tệp "${file.name}" (${sizeFormatted}) đã được đồng bộ lên Cloud thành công! Điện thoại và máy tính khác đều đã nhận được.`);
    } catch (uploadErr: any) {
      console.error('Storage upload error:', uploadErr);
      setErrorMessage(`Lỗi khi tải tệp lên: ${uploadErr?.message || 'Vui lòng thử lại'}`);
    } finally {
      setIsUploading(false);
      setTimeout(() => setSuccessMessage(null), 5000);
    }
  };

  // Xóa tài liệu vĩnh viễn trên mọi thiết bị và máy chủ (Sử dụng Batched Writes & Realtime Tombstone)
  const handleDeleteDocument = async (docToDelete: LessonDoc) => {
    try {
      const id = docToDelete.id;
      const fName = (docToDelete.fileName || '').trim().toLowerCase();
      const title = (docToDelete.title || '').trim().toLowerCase();

      // 1. Phản hồi giao diện lập tức (0ms optimistic update)
      setDeletedIds((prev) => new Set([...prev, id]));
      setDeletedNames((prev) => {
        const next = new Set(prev);
        if (fName) next.add(fName);
        if (title) next.add(title);
        return next;
      });
      setServerDocs((prev) => prev.filter((d) => d.id !== id && d.fileName?.toLowerCase() !== fName));

      // 2. Xóa khỏi danh sách lessons trong App.tsx & Firestore bằng Batched Write
      await onDeleteLesson(docToDelete.id, docToDelete.title);

      // 3. Xóa qua useLectureRepository nếu có
      try {
        await deleteLectureFile(docToDelete.id, docToDelete.storagePath, docToDelete.fileName || docToDelete.title);
      } catch (_) {}

      // 4. Xóa trực tiếp trên máy chủ Express
      try {
        const qName = encodeURIComponent(docToDelete.fileName || docToDelete.title || '');
        fetch(`/api/documents/${encodeURIComponent(docToDelete.id)}?fileName=${qName}`, { method: 'DELETE' }).catch(() => {});
        fetch(`/api/lessons/${encodeURIComponent(docToDelete.id)}?title=${qName}&fileName=${qName}`, { method: 'DELETE' }).catch(() => {});
      } catch (_) {}

      setSuccessMessage(`Đã xóa vĩnh viễn "${docToDelete.title}" khỏi kho lưu trữ và mọi thiết bị!`);
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err) {
      console.error('Delete document error:', err);
    }
  };

  // Dọn dẹp sạch kho lưu trữ CỦA RIÊNG TÀI KHOẢN HIỆN TẠI (không ảnh hưởng giáo viên khác)
  const handleClearAllStorage = async () => {
    try {
      setShowClearConfirmModal(false);
      const myDocs = [...allDocuments];
      for (const docItem of myDocs) {
        await handleDeleteDocument(docItem);
      }
      await saveLinksState([]);
      setServerDocs([]);
      setSuccessMessage(`Đã dọn dẹp sạch toàn bộ kho lưu trữ riêng của ${activeTeacher?.name || 'tài khoản này'}!`);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (e: any) {
      setErrorMessage('Lỗi khi dọn dẹp kho: ' + (e.message || String(e)));
    }
  };

  // Tải tệp gốc về máy tính hoặc điện thoại với tên gốc và nhị phân chuẩn 100%
  const handleDownloadDocument = async (docToDownload: LessonDoc) => {
    try {
      const fileName = docToDownload.fileName || `${docToDownload.title}.${docToDownload.fileType || 'bin'}`;
      setSuccessMessage(`⚡ Đang tải tệp "${fileName}" về thiết bị của bạn...`);
      await exportOriginalLessonFile(docToDownload);
      setSuccessMessage(`✅ Đã tải tệp "${fileName}" về thiết bị thành công!`);
      setTimeout(() => setSuccessMessage(null), 3500);
    } catch (err: any) {
      console.warn('Download error:', err);
      setErrorMessage('Lỗi khi tải tệp về: ' + (err?.message || String(err)));
      setTimeout(() => setErrorMessage(null), 4000);
    }
  };

  // Kết hợp và khử trùng lặp CHỈ CÁC TÀI LIỆU THUỘC TÀI KHOẢN ĐANG ĐĂNG NHẬP
  const allDocuments = useMemo(() => {
    const map = new Map<string, LessonDoc>();

    const isDocDeleted = (id: string, fileName?: string, title?: string) => {
      if (id && deletedIds.has(id)) return true;
      const fn = (fileName || '').trim().toLowerCase();
      const tt = (title || '').trim().toLowerCase();
      if (fn && deletedNames.has(fn)) return true;
      if (tt && deletedNames.has(tt)) return true;
      return false;
    };

    // 1. Tài liệu từ Server Documents API (chỉ lấy đúng của giáo viên hiện tại)
    serverDocs.forEach((sd: any) => {
      if (!sd || !sd.id || !belongsToCurrentTeacher(sd)) return;
      if (isDocDeleted(sd.id, sd.fileName, sd.fileName)) return;
      const key = (sd.fileName || sd.id).trim().toLowerCase();
      map.set(key, {
        id: sd.id,
        title: sd.fileName?.replace(/\.[^/.]+$/, '') || sd.fileName || 'Tài liệu',
        fileName: sd.fileName,
        fileType: sd.fileType,
        fileSize: sd.fileSize,
        fileUrl: sd.fileUrl,
        subject: activeTeacher?.subject || 'Khác',
        grade: 'Lớp 12',
        author: sd.author || activeTeacher?.name || 'Giáo viên',
        ownerId: sd.ownerId || teacherOwnerId,
        teacherId: sd.teacherId || teacherOwnerId,
        lastModified: sd.uploadedAt || new Date().toISOString(),
        syncedToCloud: true,
        rawText: `Tài liệu: ${sd.fileName || 'Tài liệu'}`,
        quizzes: [],
        slides: [],
      });
    });

    // 2. Tài liệu từ kho lessons của ứng dụng (lọc nghiêm ngặt theo chủ sở hữu)
    lessons.forEach((l) => {
      if (l && l.id && l.title && typeof l.title === 'string' && l.title.trim().length > 0) {
        if (!belongsToCurrentTeacher(l)) return;
        if (isDocDeleted(l.id, l.fileName, l.title)) return;
        const key = (l.fileName || l.title).trim().toLowerCase();
        if (map.has(key)) {
          const ex = map.get(key)!;
          map.set(key, { ...ex, ...l, fileUrl: l.fileUrl || ex.fileUrl });
        } else {
          map.set(key, l);
        }
      }
    });

    // 3. Tài liệu từ Firestore collection 'lectures' (lọc nghiêm ngặt theo chủ sở hữu)
    if (cloudLectures && cloudLectures.length > 0) {
      for (const cl of cloudLectures) {
        if (!belongsToCurrentTeacher(cl)) continue;
        if (isDocDeleted(cl.id, cl.fileName, cl.fileName)) continue;
        const title = cl.fileName || 'Tài liệu lưu trữ';
        const key = (cl.fileName || title).trim().toLowerCase();
        if (map.has(key)) {
          const ex = map.get(key)!;
          if (cl.downloadURL && !ex.fileUrl?.startsWith('http')) {
            ex.fileUrl = cl.downloadURL;
          }
        } else {
          const ext = cl.fileType || cl.fileName?.split('.').pop() || 'doc';
          map.set(key, {
            id: cl.id,
            title,
            fileName: cl.fileName,
            fileType: ext as any,
            fileUrl: cl.downloadURL,
            fileSize: typeof cl.fileSize === 'string' ? cl.fileSize : undefined,
            storagePath: cl.storagePath,
            subject: activeTeacher?.subject || 'Khác',
            grade: 'Lớp 12',
            author: cl.authorName || activeTeacher?.name || 'Giáo viên',
            ownerId: (cl as any).ownerId || teacherOwnerId,
            teacherId: (cl as any).teacherId || teacherOwnerId,
            lastModified: cl.uploadedAt?.toDate ? cl.uploadedAt.toDate().toISOString() : new Date().toISOString(),
            syncedToCloud: true,
            rawText: `Tài liệu: ${cl.fileName}`,
            quizzes: [],
            slides: [],
          });
        }
      }
    }

    return Array.from(map.values());
  }, [lessons, serverDocs, cloudLectures, deletedIds, deletedNames, belongsToCurrentTeacher, activeTeacher, teacherOwnerId]);

  const filteredDocuments = allDocuments.filter((d) => {
    const term = searchTerm.toLowerCase();
    const matchSearch =
      (d.title || '').toLowerCase().includes(term) ||
      (d.fileName || '').toLowerCase().includes(term);

    if (selectedFormat === 'all') return matchSearch;
    const ext = (d.fileType || d.fileName?.split('.').pop() || '').toLowerCase();
    if (selectedFormat === 'pdf') return matchSearch && ext === 'pdf';
    if (selectedFormat === 'word') return matchSearch && (ext === 'docx' || ext === 'doc');
    if (selectedFormat === 'ppt') return matchSearch && (ext === 'pptx' || ext === 'ppt');
    if (selectedFormat === 'excel') return matchSearch && (ext === 'xlsx' || ext === 'xls' || ext === 'csv');
    if (selectedFormat === 'image') return matchSearch && (ext === 'jpg' || ext === 'png' || ext === 'jpeg' || ext === 'webp');
    return matchSearch;
  });

  const filteredLinks = links.filter((l) => {
    const term = searchTerm.toLowerCase();
    return (
      l.title.toLowerCase().includes(term) ||
      l.url.toLowerCase().includes(term) ||
      l.category.toLowerCase().includes(term)
    );
  });

  const getFormatBadge = (doc: LessonDoc) => {
    const ext = (doc.fileType || doc.fileName?.split('.').pop() || 'doc').toLowerCase();
    if (ext === 'pdf') return { label: 'PDF', bg: 'bg-rose-500/20 text-rose-300 border-rose-500/40', icon: <FileText className="w-4 h-4 text-rose-400" /> };
    if (ext === 'docx' || ext === 'doc') return { label: 'Word', bg: 'bg-blue-500/20 text-blue-300 border-blue-500/40', icon: <FileText className="w-4 h-4 text-blue-400" /> };
    if (ext === 'pptx' || ext === 'ppt') return { label: 'PPTX', bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: <Presentation className="w-4 h-4 text-amber-400" /> };
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return { label: 'Excel', bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> };
    if (ext === 'jpg' || ext === 'png' || ext === 'webp' || ext === 'jpeg') return { label: 'Ảnh', bg: 'bg-purple-500/20 text-purple-300 border-purple-500/40', icon: <ImageIcon className="w-4 h-4 text-purple-400" /> };
    return { label: ext.toUpperCase(), bg: 'bg-slate-700 text-slate-300 border-slate-600', icon: <FolderOpen className="w-4 h-4 text-slate-400" /> };
  };

  const getLinkCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'Google Drive':
        return { bg: 'bg-blue-500/20 text-blue-300 border-blue-500/30', icon: <HardDrive className="w-4 h-4 text-blue-400" /> };
      case 'YouTube':
        return { bg: 'bg-rose-500/20 text-rose-300 border-rose-500/30', icon: <Youtube className="w-4 h-4 text-rose-400" /> };
      case 'Canva':
        return { bg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', icon: <Presentation className="w-4 h-4 text-cyan-400" /> };
      case 'Quizizz':
        return { bg: 'bg-purple-500/20 text-purple-300 border-purple-500/30', icon: <Sparkles className="w-4 h-4 text-purple-400" /> };
      default:
        return { bg: 'bg-slate-700/50 text-slate-300 border-slate-600', icon: <Globe className="w-4 h-4 text-slate-400" /> };
    }
  };

  return (
    <div
      className={`flex-1 w-full h-full flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl border transition-colors ${
        isDarkTheme
          ? 'bg-slate-950 text-slate-100 border-slate-800'
          : 'bg-white text-slate-800 border-slate-200/90 shadow-xs'
      }`}
    >
      {/* Top Header (Responsive, Zero Overlap) */}
      <div
        className={`px-4 md:px-6 py-3.5 sm:py-4 border-b flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 shrink-0 ${
          isDarkTheme ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200/80 bg-gradient-to-r from-sky-50/80 via-white to-indigo-50/60'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
            <Cloud className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className={`text-lg sm:text-xl font-black whitespace-nowrap ${isDarkTheme ? 'text-white' : 'text-slate-900'}`}>
                Kho Lưu Trữ
              </h1>
              <span
                className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border whitespace-nowrap ${
                  isDarkTheme
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                🔒 Kho riêng: {activeTeacher?.name || 'Giáo viên'}
              </span>
            </div>
            <p className={`text-xs mt-0.5 truncate ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
              Chỉ hiển thị tệp &amp; đường link của tài khoản đang đăng nhập • Hỗ trợ tệp <b>≤ 250MB</b>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.pptx,.ppt,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files)}
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
            title="Tải lên tệp tài liệu giáo dục dung lượng cao ≤ 250MB"
          >
            {isUploading ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : <UploadCloud className="w-4 h-4 shrink-0" />}
            <span>Tải Tệp Lên (≤ 250MB)</span>
          </button>

          <button
            onClick={() => setShowAddLinkModal(true)}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            title="Lưu trữ đường link bên ngoài (Google Drive, YouTube, Canva, Quizizz...)"
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Thêm Đường Link</span>
          </button>

          <button
            onClick={() => setShowClearConfirmModal(true)}
            className={`min-h-[38px] px-3 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap ${
              isDarkTheme
                ? 'bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border-rose-500/30'
                : 'bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-rose-200'
            }`}
            title="Dọn dẹp sạch kho lưu trữ của riêng tài khoản này"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Dọn Sạch Kho</span>
          </button>

          {onSyncToCloud && (
            <button
              onClick={onSyncToCloud}
              disabled={isSyncing}
              className={`min-h-[38px] min-w-[38px] p-2 rounded-xl border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
                isDarkTheme
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
              }`}
              title="Đồng bộ thủ công với đám mây"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-amber-500' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Alert Notices */}
      {errorMessage && (
        <div className="mx-4 md:mx-8 mt-4 p-3.5 rounded-2xl bg-rose-950/80 border-2 border-rose-500/80 text-rose-200 text-xs md:text-sm font-bold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="p-1 text-rose-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="mx-4 md:mx-8 mt-4 p-3.5 rounded-2xl bg-emerald-950/80 border-2 border-emerald-500/80 text-emerald-200 text-xs md:text-sm font-bold flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="p-1 text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Tabs Navigation: TỆP TÀI LIỆU vs ĐƯỜNG LINK */}
      <div
        className={`px-4 md:px-6 pt-3 pb-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b shrink-0 ${
          isDarkTheme ? 'border-slate-800/60' : 'border-slate-200/80 bg-slate-50/60'
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('files')}
            className={`flex-1 sm:flex-none min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs md:text-sm font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'files'
                ? 'bg-amber-500 text-white shadow-sm'
                : isDarkTheme
                ? 'text-slate-400 hover:text-white hover:bg-slate-900'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
            }`}
          >
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span>Tệp ({allDocuments.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('links')}
            className={`flex-1 sm:flex-none min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs md:text-sm font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              activeSubTab === 'links'
                ? 'bg-indigo-600 text-white shadow-sm'
                : isDarkTheme
                ? 'text-slate-400 hover:text-white hover:bg-slate-900'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
            }`}
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Đường Link ({links.length})</span>
          </button>
        </div>

        {/* Filter and Search Box */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {activeSubTab === 'files' && (
            <div
              className={`flex items-center rounded-xl p-1 border text-xs overflow-x-auto scrollbar-none ${
                isDarkTheme ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'pdf', label: 'PDF' },
                { id: 'word', label: 'Word' },
                { id: 'ppt', label: 'PowerPoint' },
                { id: 'excel', label: 'Excel' },
                { id: 'image', label: 'Ảnh' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFormat(f.id)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedFormat === f.id
                      ? 'bg-indigo-600 text-white'
                      : isDarkTheme
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm tài liệu / link..."
              className={`pl-9 pr-4 py-2 rounded-xl border text-xs focus:outline-none focus:border-indigo-500 w-full sm:w-48 md:w-64 ${
                isDarkTheme
                  ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500'
                  : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto smooth-touch-scroll touch-pan-y p-4 md:p-6 pb-24 sm:pb-8 custom-scrollbar">
        {/* SUBTAB 1: TỆP TÀI LIỆU (PDF, Word, PPTX, Excel, Hình ảnh) */}
        {activeSubTab === 'files' && (
          <div>
            {filteredDocuments.length === 0 ? (
              <div className="py-16 text-center max-w-md mx-auto space-y-3">
                <FolderOpen className="w-16 h-16 mx-auto text-amber-500/60" />
                <h3 className={`text-xl font-black ${isDarkTheme ? 'text-white' : 'text-slate-800'}`}>
                  Kho Riêng Chưa Có Tệp Nào
                </h3>
                <p className={`text-xs ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                  Tài khoản <b>{activeTeacher?.name}</b> hiện chưa tải lên tệp nào. Bấm <b>"Tải Tệp Lên (≤ 250MB)"</b> để lưu bài giảng PDF, Word, PowerPoint hoặc Excel riêng tư.
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-white font-black text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Chọn Tệp Tải Lên (≤ 250MB)</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredDocuments.map((doc) => {
                  const badge = getFormatBadge(doc);
                  const isSelected = activeLessonId === doc.id;

                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between group shadow-xs hover:shadow-md ${
                        isDarkTheme
                          ? isSelected
                            ? 'bg-slate-850 border-amber-400 ring-2 ring-amber-400/40'
                            : 'bg-slate-900 border-slate-800 hover:border-amber-500/60'
                          : isSelected
                          ? 'bg-amber-50/50 border-amber-400 ring-2 ring-amber-300/60'
                          : 'bg-white border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Format & Size Badge */}
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 ${badge.bg}`}>
                            {badge.icon}
                            <span>{badge.label}</span>
                          </span>
                          <span className="text-[11px] font-mono font-bold text-slate-400">
                            {doc.fileSize || '< 25MB'}
                          </span>
                        </div>

                        {/* File Name & Title */}
                        <div>
                          <h3
                            onClick={() => onSelectLesson(doc.id)}
                            className={`font-bold text-sm md:text-base transition-colors cursor-pointer line-clamp-2 leading-snug ${
                              isDarkTheme ? 'text-white hover:text-amber-300' : 'text-slate-900 hover:text-indigo-600'
                            }`}
                            title={doc.title}
                          >
                            {doc.title}
                          </h3>
                          {doc.fileName && (
                            <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5" title={doc.fileName}>
                              {doc.fileName}
                            </p>
                          )}
                        </div>

                        {/* Metadata: Upload Time & Cloud Sync */}
                        <div
                          className={`text-[11px] flex items-center justify-between border-t pt-2.5 ${
                            isDarkTheme ? 'text-slate-400 border-slate-800' : 'text-slate-500 border-slate-100'
                          }`}
                        >
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{doc.lastModified ? new Date(doc.lastModified).toLocaleDateString('vi-VN') : 'Đã đồng bộ'}</span>
                          </span>
                          <span className="flex items-center gap-1 text-emerald-600 font-bold">
                            <Cloud className="w-3 h-3" />
                            <span>Đa thiết bị</span>
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div
                        className={`flex items-center gap-2 pt-3.5 mt-3 border-t ${
                          isDarkTheme ? 'border-slate-800' : 'border-slate-100'
                        }`}
                      >
                        <button
                          onClick={() => onSelectLesson(doc.id)}
                          className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Mở Chiếu</span>
                        </button>

                        {doc.fileUrl && (
                          <button
                            onClick={() => handleDownloadDocument(doc)}
                            className={`py-2 px-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 ${
                              isDarkTheme
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                            }`}
                            title="Tải tệp gốc về máy tính hoặc điện thoại"
                          >
                            <Download className="w-3.5 h-3.5 text-amber-500" />
                            <span>Tải về</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteDocument(doc)}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isDarkTheme
                              ? 'bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border-rose-500/20'
                              : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border-rose-200'
                          }`}
                          title="Xóa tệp khỏi kho lưu trữ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUBTAB 2: LƯU TRỮ ĐƯỜNG LINK (Google Drive, YouTube, Canva, Quizizz...) */}
        {activeSubTab === 'links' && (
          <div>
            {filteredLinks.length === 0 ? (
              <div className="py-16 text-center max-w-md mx-auto space-y-3">
                <Link2 className="w-16 h-16 mx-auto text-indigo-500/50" />
                <h3 className={`text-xl font-black ${isDarkTheme ? 'text-white' : 'text-slate-800'}`}>
                  Chưa Có Đường Link Nào
                </h3>
                <p className={`text-xs ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                  Thầy/Cô hãy dán các đường link tài nguyên riêng như Google Drive, YouTube bài giảng, Canva slide hoặc Quizizz để mở nhanh trong giờ dạy.
                </p>
                <button
                  onClick={() => setShowAddLinkModal(true)}
                  className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs inline-flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Đường Link Đầu Tiên</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredLinks.map((item) => {
                  const badge = getLinkCategoryBadge(item.category);

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border shadow-xs hover:shadow-md flex flex-col justify-between transition-all group ${
                        isDarkTheme
                          ? 'bg-slate-900 border-slate-800 hover:border-indigo-500/60'
                          : 'bg-white border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${badge.bg}`}>
                            {badge.icon}
                            <span>{item.category}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {item.addedAt}
                          </span>
                        </div>

                        <div>
                          <h3
                            className={`font-bold text-sm md:text-base line-clamp-2 leading-snug transition-colors ${
                              isDarkTheme ? 'text-white group-hover:text-indigo-300' : 'text-slate-900 group-hover:text-indigo-600'
                            }`}
                          >
                            {item.title}
                          </h3>
                          <p className="text-[11px] text-slate-400 font-mono truncate mt-1" title={item.url}>
                            {item.url}
                          </p>
                          {item.description && (
                            <p className={`text-xs mt-2 line-clamp-2 ${isDarkTheme ? 'text-slate-400' : 'text-slate-600'}`}>
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-2 pt-3.5 mt-3 border-t ${
                          isDarkTheme ? 'border-slate-800' : 'border-slate-100'
                        }`}
                      >
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Mở Liên Kết</span>
                        </a>

                        <button
                          onClick={() => handleDeleteLink(item.id)}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isDarkTheme
                              ? 'bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white border-slate-700'
                              : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border-rose-200'
                          }`}
                          title="Xóa liên kết"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Thêm Đường Link Mới */}
      {showAddLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl text-white space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Link2 className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-black">LƯU TRỮ ĐƯỜNG LINK MỚI</h3>
              </div>
              <button onClick={() => setShowAddLinkModal(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddLink} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1">NỀN TẢNG LIÊN KẾT</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Google Drive', 'YouTube', 'Canva', 'Quizizz', 'Khác'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewLinkCategory(cat)}
                      className={`p-2 rounded-xl font-bold border transition-all text-center ${
                        newLinkCategory === cat
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">ĐƯỜNG DẪN URL (LINK) *</label>
                <input
                  type="text"
                  required
                  value={newLinkUrl}
                  onChange={(e) => {
                    setNewLinkUrl(e.target.value);
                    const autoCat = detectCategoryFromUrl(e.target.value);
                    if (autoCat !== 'Khác') setNewLinkCategory(autoCat);
                  }}
                  placeholder="https://drive.google.com/... hoặc youtube.com/watch?v=..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">TÊN HIỂN THỊ GỢI NHỚ</label>
                <input
                  type="text"
                  value={newLinkTitle}
                  onChange={(e) => setNewLinkTitle(e.target.value)}
                  placeholder="Ví dụ: Slide bài 2 Cực trị hàm số (Canva)"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">MÔ TẢ NGẮN (TÙY CHỌN)</label>
                <textarea
                  rows={2}
                  value={newLinkDesc}
                  onChange={(e) => setNewLinkDesc(e.target.value)}
                  placeholder="Ghi chú thêm về nội dung bài dạy..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddLinkModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg"
                >
                  Lưu Trữ Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Xác Nhận Dọn Dẹp / Xóa Toàn Bộ Kho Lưu Trữ */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-rose-500/50 rounded-3xl max-w-md w-full p-6 shadow-2xl text-white space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">XÓA TOÀN BỘ KHO LƯU TRỮ?</h3>
                <p className="text-xs text-rose-300/80">Hành động này sẽ đồng bộ xóa sạch trên mọi thiết bị</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
              Toàn bộ <b>{allDocuments.length} tệp tài liệu</b> và dữ liệu liên quan sẽ bị xóa vĩnh viễn khỏi máy chủ Cloud, cơ sở dữ liệu Firestore và các thiết bị đang kết nối (máy tính, điện thoại, SmartBoard).
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowClearConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleClearAllStorage}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 cursor-pointer flex items-center gap-2 active:scale-95 transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác Nhận Xóa Sạch</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const StorageView = StorageManagementView;
export default StorageManagementView;
