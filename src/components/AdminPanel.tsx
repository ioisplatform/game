import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { UserProfile, HelpTicket } from '../types';
import { PLANS, FREE_GAMER_PLAN, getPlanById } from '../data/plansData';
import { 
  getAllUsers, 
  fetchUsersFromServer,
  fetchTicketsFromServer,
  setPaymentStatus,
  setPaymentStatusAsync,
  deleteUserAccount,
  getHelpTickets, 
  replyHelpTicket, 
  isAdminLoggedIn, 
  setAdminSession,
  loginAdminAsync,
  getAllDownlinesRecursive,
  getDirectDownlines,
  getDownlineStats,
  maskMobile,
  adminUpdateUserProfileAsync,
  fetchAdminFullUsersAsync,
  fetchUserMediaAsync,
  fetchArchivedUsersAsync,
  restoreArchivedUserAsync,
  triggerAdminCloudSyncAsync,
  importUsersBackupAsync,
  revealAdminUserPasswordsAsync,
  checkUsernameAvailableAsync
} from '../services/userService';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const AiKnowledgeManager = lazyWithRetry(() =>
  import('./AiKnowledgeManager').then((m) => ({ default: m.AiKnowledgeManager }))
);
const InterviewListManager = lazyWithRetry(() =>
  import('./InterviewListManager').then((m) => ({ default: m.InterviewListManager }))
);
const StudentReferralHub = lazyWithRetry(() =>
  import('./StudentReferralHub').then((m) => ({ default: m.StudentReferralHub }))
);
const PrivateChatMessenger = lazyWithRetry(() =>
  import('./PrivateChatMessenger').then((m) => ({ default: m.PrivateChatMessenger }))
);
const GoogleWorkspaceHub = lazyWithRetry(() =>
  import('./GoogleWorkspaceHub').then((m) => ({ default: m.GoogleWorkspaceHub }))
);
import { 
  ShieldAlert, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  EyeOff,
  Search, 
  Users, 
  HelpCircle, 
  Filter, 
  Send, 
  ExternalLink, 
  Lock, 
  Unlock, 
  AlertCircle,
  FileText,
  Clock,
  LogOut,
  Sparkles,
  Phone,
  Mail,
  Trash2,
  RefreshCw,
  Bot,
  GraduationCap,
  Network,
  History,
  UserCheck,
  CreditCard,
  Share2,
  Layers,
  ChevronRight,
  X,
  FileSpreadsheet,
  Copy,
  Check,
  MessageCircle,
  Key,
  Edit3,
  Bell,
  Sliders,
  Image as ImageIcon,
  Calendar,
  Printer,
  CalendarDays,
  PartyPopper,
  Upload,
  Download,
  RotateCcw,
  Archive,
  ShieldCheck
} from 'lucide-react';
const RegistrationModal = lazyWithRetry(() =>
  import('./RegistrationModal').then((m) => ({ default: m.RegistrationModal }))
);
const NotificationModal = lazyWithRetry(() =>
  import('./NotificationModal').then((m) => ({ default: m.NotificationModal }))
);
import { getAdminUnreadCount, markChatMessagesAsRead } from '../services/notificationService';
import {
  getStoredSliders,
  saveStoredSlidersAsync,
  fetchStoredSlidersFromServer,
  HomeSliderItem,
  DEFAULT_HOME_SLIDERS
} from '../data/homeSliderData';
import { 
  HomePopupPhoto,
  PopupDisplayTarget,
  getAllAdminPopupPhotos, 
  saveAdminPopupPhotosAsync,
  fetchHomePopupPhotosFromServer,
  isPopupSlotConfigured
} from '../data/homePopupData';
import { AdminHomePhotoPopup } from './AdminHomePhotoPopup';
import { generateRealTimeFestivalPopups } from '../services/festivalPanchangService';
import { compressImageFileToDataUrl } from '../utils/imageCompress';
import {
  fetchAdminSocialMonitorAsync,
  adminDeleteSocialMessageAsync,
  adminDeleteSocialGroupAsync,
  AdminSocialMonitorPayload,
  AdminMonitorThread,
} from '../services/socialChatService';
import {
  GoogleSheetsConfig,
  DEFAULT_SHEETS_CONFIG,
  APPS_SCRIPT_BRIDGE_TEMPLATE,
  initGoogleSheetsAuth,
  signInWithGoogleSheets,
  signOutGoogleSheets,
  getGoogleSheetsAccessToken,
  getGoogleSheetsUser,
  extractSpreadsheetIdFromInput,
  getSheetsConfigAsync,
  saveSheetsConfigAsync,
  createMasterUserDatabaseSheet,
  pushUsersToGoogleSheet,
  pullUsersFromGoogleSheet,
} from '../services/googleSheetsService';
import { getAuthHeaders, isFirestoreInQuotaCooldown } from '../services/userService';

interface AdminPanelProps {
  onUserStatusChange?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onUserStatusChange }) => {
  const [isAdminAuth, setIsAdminAuth] = useState<boolean>(() => isAdminLoggedIn());
  const [adminPin, setAdminPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [isAdminLoggingIn, setIsAdminLoggingIn] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<'approvals' | 'all_users' | 'genealogy' | 'audit_logs' | 'private_chat' | 'tickets' | 'ai_bot' | 'interviews' | 'sliders' | 'social_monitor' | 'workspace_hub'>('approvals');
  const [usersList, setUsersList] = useState<UserProfile[]>(() => getAllUsers());
  const [archivedUsers, setArchivedUsers] = useState<UserProfile[]>([]);
  const [ticketsList, setTicketsList] = useState<HelpTicket[]>(() => getHelpTickets());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState<boolean>(false);
  const [vaultNotice, setVaultNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [serverFetchError, setServerFetchError] = useState<string>('');
  const restoreFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Google Sheets Workspace Integration State (OAuth access token stays strictly in memory)
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(() => getGoogleSheetsAccessToken());
  const [googleUserEmail, setGoogleUserEmail] = useState<string>(() => getGoogleSheetsUser()?.email || '');
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>(DEFAULT_SHEETS_CONFIG);
  const [sheetIdInput, setSheetIdInput] = useState<string>('');
  const [webhookUrlInput, setWebhookUrlInput] = useState<string>('');
  const [isSheetsBusy, setIsSheetsBusy] = useState<boolean>(false);
  const [isGoogleAuthBusy, setIsGoogleAuthBusy] = useState<boolean>(false);
  const [showWebhookSetup, setShowWebhookSetup] = useState<boolean>(false);
  const [copiedAppsScript, setCopiedAppsScript] = useState<boolean>(false);
  const [copiedSlipId, setCopiedSlipId] = useState<string | null>(null);
  const [sheetConfirmModal, setSheetConfirmModal] = useState<{
    action: 'create' | 'push' | 'pull' | 'webhook_push';
    title: string;
    description: string;
    targetLabel: string;
    affectedCount: number;
  } | null>(null);

  // Silent Admin IOIS CHAT & HELP Surveillance State
  const [socialMonitorData, setSocialMonitorData] = useState<AdminSocialMonitorPayload | null>(null);
  const [selectedMonitorThread, setSelectedMonitorThread] = useState<AdminMonitorThread | null>(null);
  const [monitorLoading, setMonitorLoading] = useState<boolean>(false);
  const [monitorConfirmDeleteId, setMonitorConfirmDeleteId] = useState<string | null>(null);

  // 3D Notification System State
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState<boolean>(false);
  const [adminUnreadCount, setAdminUnreadCount] = useState<number>(() => getAdminUnreadCount());

  // Slider & Festive Banner Manager State (Slider 1)
  const [activeSliderButton, setActiveSliderButton] = useState<'slider1' | 'slider2'>('slider2');
  const [sliderList, setSliderList] = useState<HomeSliderItem[]>(() => getStoredSliders());
  const [editingSlider, setEditingSlider] = useState<HomeSliderItem | null>(null);
  const [sliderSuccessMsg, setSliderSuccessMsg] = useState<string>('');
  const [isCompressingSliderImg, setIsCompressingSliderImg] = useState<boolean>(false);

  // 7-Photo Celebration & Home/Dashboard Popup Manager State (Slider 2)
  const [popupPhotos, setPopupPhotos] = useState<HomePopupPhoto[]>(() => getAllAdminPopupPhotos());
  const [showPopupPreview, setShowPopupPreview] = useState<boolean>(false);
  const [previewFocusPhotoId, setPreviewFocusPhotoId] = useState<string | null>(null);
  const [popupSuccessMsg, setPopupSuccessMsg] = useState<string>('');
  const [popupErrorMsg, setPopupErrorMsg] = useState<string>('');
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);
  const [confirmClearAllPopups, setConfirmClearAllPopups] = useState<boolean>(false);

  useEffect(() => {
    void fetchHomePopupPhotosFromServer().then((serverPopups) => {
      setPopupPhotos(serverPopups);
    });
    void fetchStoredSlidersFromServer().then((serverSliders) => {
      setSliderList(serverSliders);
    });
  }, []);

  useEffect(() => {
    const updateAdminUnread = () => {
      setAdminUnreadCount(getAdminUnreadCount());
    };
    updateAdminUnread();
    window.addEventListener('iois_notifications_updated', updateAdminUnread);
    window.addEventListener('storage', updateAdminUnread);
    const interval = setInterval(updateAdminUnread, 4000);
    return () => {
      window.removeEventListener('iois_notifications_updated', updateAdminUnread);
      window.removeEventListener('storage', updateAdminUnread);
      clearInterval(interval);
    };
  }, []);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  // Modal / Preview state for screenshot & inspection
  const [previewUser, setPreviewUser] = useState<UserProfile | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState<string>('');
  const [rejectModalUser, setRejectModalUser] = useState<{ userId: string; fullName: string } | null>(null);
  const [rejectModalReason, setRejectModalReason] = useState<string>('अमान्य UTR नंबर / स्क्रीनशॉट स्पष्ट नहीं');
  const [busyActionUserId, setBusyActionUserId] = useState<string | null>(null);
  const [replyTicketId, setReplyTicketId] = useState<string | null>(null);
  const [adminReplyText, setAdminReplyText] = useState<string>('');

  // Master User Profile Inspector State
  const [inspectedUser, setInspectedUser] = useState<UserProfile | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'profile' | 'contact' | 'payment' | 'team' | 'audit'>('profile');
  const [copiedInspectUtr, setCopiedInspectUtr] = useState<boolean>(false);
  const [copiedInspectId, setCopiedInspectId] = useState<boolean>(false);

  // Secure Admin Password Vault Reveal State (strictly kept in memory only, cleared on lock/logout)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, string> | null>(null);
  const [isPasswordVaultUnlocked, setIsPasswordVaultUnlocked] = useState<boolean>(false);
  const [isPwdPinModalOpen, setIsPwdPinModalOpen] = useState<boolean>(false);
  const [pwdPinInput, setPwdPinInput] = useState<string>('');
  const [pwdPinError, setPwdPinError] = useState<string>('');
  const [isUnlockingPwds, setIsUnlockingPwds] = useState<boolean>(false);
  const [copiedPwdUserId, setCopiedPwdUserId] = useState<string | null>(null);

  const openPwdPinModal = () => {
    setPwdPinInput('');
    setPwdPinError('');
    setIsPwdPinModalOpen(true);
  };

  const lockPasswordVault = () => {
    setRevealedPasswords(null);
    setIsPasswordVaultUnlocked(false);
    setPwdPinInput('');
    setPwdPinError('');
    setCopiedPwdUserId(null);
  };

  const handleTogglePasswordVault = () => {
    if (isPasswordVaultUnlocked) {
      lockPasswordVault();
    } else {
      openPwdPinModal();
    }
  };

  const handleVerifySecurityPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pwdPinInput.trim();
    if (!cleanPin) {
      setPwdPinError('कृपया सिक्योर एडमिन पिन दर्ज करें।');
      return;
    }
    setIsUnlockingPwds(true);
    setPwdPinError('');
    try {
      const result = await revealAdminUserPasswordsAsync(cleanPin);
      if (result.success) {
        setRevealedPasswords(result.passwords || {});
        setIsPasswordVaultUnlocked(true);
        setIsPwdPinModalOpen(false);
        setPwdPinInput('');
        setPwdPinError('');
      } else {
        setPwdPinError(result.error || 'गलत सिक्योर एडमिन पिन!');
      }
    } finally {
      setIsUnlockingPwds(false);
    }
  };

  const handleCopyRevealedPassword = (userId: string, plainPwd: string) => {
    try {
      void navigator.clipboard.writeText(plainPwd);
      setCopiedPwdUserId(userId);
      setTimeout(() => {
        setCopiedPwdUserId((prev) => (prev === userId ? null : prev));
      }, 2000);
    } catch {}
  };

  const renderUserPasswordBadge = (u: UserProfile, compact = true) => {
    const uidKey = (u.userId || '').trim().toUpperCase();
    const plainPwd = isPasswordVaultUnlocked && revealedPasswords ? revealedPasswords[uidKey] : undefined;

    if (!isPasswordVaultUnlocked) {
      return (
        <button
          type="button"
          onClick={openPwdPinModal}
          className={`inline-flex items-center gap-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold cursor-pointer transition ${
            compact ? 'px-2 py-1 text-[10.5px]' : 'px-3 py-1.5 text-xs'
          }`}
          title="पासवर्ड देखने हेतु सिक्योर एडमिन पिन दर्ज करें"
        >
          <Lock className="w-3 h-3 shrink-0 text-amber-400" />
          <span>🔐 पिन से देखें</span>
        </button>
      );
    }

    if (plainPwd) {
      const isCopied = copiedPwdUserId === u.userId;
      return (
        <div className="inline-flex items-center gap-1.5 flex-wrap">
          <code
            className={`font-mono font-black tracking-wide rounded-lg bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 select-all ${
              compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-sm'
            }`}
          >
            {plainPwd}
          </code>
          <button
            type="button"
            onClick={() => handleCopyRevealedPassword(u.userId, plainPwd)}
            className="px-1.5 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
            title="पासवर्ड कॉपी करें"
          >
            {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
            <span>{isCopied ? 'कॉपी' : 'कॉपी'}</span>
          </button>
        </div>
      );
    }

    if (u.passwordProtected === false) {
      return (
        <div className="inline-flex items-center gap-1.5 flex-wrap">
          <span className="text-[10.5px] text-slate-400 font-semibold">कोई पासवर्ड सेट नहीं</span>
          <button
            type="button"
            onClick={() => openAdminEditUser(u)}
            className="text-[10px] font-bold text-amber-300 hover:underline cursor-pointer"
          >
            सेट करें
          </button>
        </div>
      );
    }

    return (
      <div className="inline-flex flex-col items-start gap-0.5">
        <span className="text-[10px] font-semibold text-amber-300/90">
          🔒 Legacy Scrypt (पहली लॉगिन/रीसेट पर दिखेगा)
        </span>
        <button
          type="button"
          onClick={() => openAdminEditUser(u)}
          className="text-[10px] font-bold text-sky-300 hover:text-white underline cursor-pointer"
        >
          पासवर्ड सेट/रीसेट करें →
        </button>
      </div>
    );
  };

  // Direct Private Chat Selection
  const [selectedChatUserId, setSelectedChatUserId] = useState<string>('');

  // Admin Direct User Edit Modal State
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editFullName, setEditFullName] = useState<string>('');
  const [editUsername, setEditUsername] = useState<string>('');
  const [editPassword, setEditPassword] = useState<string>('');
  const [editMobile, setEditMobile] = useState<string>('');
  const [editEmail, setEditEmail] = useState<string>('');
  const [editPlanId, setEditPlanId] = useState<number>(1);
  const [editPayoutUpi, setEditPayoutUpi] = useState<string>('');
  const [editRole, setEditRole] = useState<string>('');
  const [editStatus, setEditStatus] = useState<'pending' | 'approved' | 'rejected'>('approved');
  const [isSavingAdminEdit, setIsSavingAdminEdit] = useState<boolean>(false);
  const [adminEditSuccess, setAdminEditSuccess] = useState<string>('');
  const [adminEditError, setAdminEditError] = useState<string>('');
  const [editUsernameStatus, setEditUsernameStatus] = useState<{ checking?: boolean; available?: boolean; msg?: string }>({});

  useEffect(() => {
    if (!editingUser) {
      setEditUsernameStatus({});
      return;
    }
    const clean = editUsername.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, '');
    const orig = (editingUser.username || '').trim().toLowerCase().replace(/^@/, '');
    if (!clean || clean === orig) {
      setEditUsernameStatus(clean ? { available: true, msg: `✓ वर्तमान यूनिक यूजरनेम (@${clean})` } : {});
      return;
    }
    if (clean.length < 3) {
      setEditUsernameStatus({ available: false, msg: 'यूजरनेम कम से कम 3 अक्षरों का होना चाहिए' });
      return;
    }
    let active = true;
    setEditUsernameStatus({ checking: true });
    const t = setTimeout(async () => {
      const res = await checkUsernameAvailableAsync(clean, editingUser.userId);
      if (!active) return;
      setEditUsernameStatus({
        checking: false,
        available: res.available,
        msg: res.available ? res.message : res.error,
      });
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [editUsername, editingUser]);

  // Enhanced Admin Inspection States
  const [selectedFormUser, setSelectedFormUser] = useState<UserProfile | null>(null);
  const [impersonateUser, setImpersonateUser] = useState<UserProfile | null>(null);
  const [selectedAuditUser, setSelectedAuditUser] = useState<UserProfile | null>(null);
  const [selectedGenealogyUserId, setSelectedGenealogyUserId] = useState<string>('');

  const openAdminEditUser = (u: UserProfile) => {
    setEditingUser(u);
    setEditFullName(u.fullName || '');
    setEditUsername(u.username || '');
    setEditPassword('');
    setEditMobile(u.mobileNumber || '');
    setEditEmail(u.email || '');
    setEditPlanId(u.selectedPlanId ?? 1);
    setEditPayoutUpi(u.payoutUpi || '');
    setEditRole(u.role || 'Verified Elite Member');
    setEditStatus(u.paymentStatus || 'approved');
    setAdminEditSuccess('');
    setAdminEditError('');
    setEditUsernameStatus({});
  };

  const handleSaveAdminUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingAdminEdit(true);
    setAdminEditError('');
    setAdminEditSuccess('');

    try {
      const updatePayload: Parameters<typeof adminUpdateUserProfileAsync>[1] = {
        fullName: editFullName.trim(),
        username: editUsername.trim().toLowerCase().replace(/^@/, ''),
        mobileNumber: editMobile.trim(),
        email: editEmail.trim(),
        selectedPlanId: editPlanId,
        payoutUpi: editPayoutUpi.trim(),
        role: editRole,
        paymentStatus: editStatus
      };
      if (editPassword.trim().length > 0) {
        updatePayload.password = editPassword.trim();
      }
      const updated = await adminUpdateUserProfileAsync(editingUser.userId, updatePayload);

      if (updated) {
        setUsersList((prev) => prev.map((u) => (u.userId === updated.userId ? updated : u)));
        if (editPassword.trim().length > 0 && isPasswordVaultUnlocked) {
          const nextPwd = editPassword.trim();
          setRevealedPasswords((prev) => ({
            ...(prev || {}),
            [updated.userId.toUpperCase()]: nextPwd,
          }));
        }
        if (inspectedUser && inspectedUser.userId === editingUser.userId) {
          setInspectedUser(updated);
        }
        setAdminEditSuccess('✅ यूजर प्रोफाइल सफलतापूर्वक अपडेट हो गई!');
        await reloadData(true);
        setTimeout(() => {
          setEditingUser(null);
          setAdminEditSuccess('');
        }, 1200);
      } else {
        setAdminEditError('यूजर प्रोफाइल अपडेट नहीं हो सकी।');
      }
    } catch (err: any) {
      setAdminEditError(err.message || 'त्रुटि हुई।');
    } finally {
      setIsSavingAdminEdit(false);
    }
  };

  const showVaultNotice = (type: 'success' | 'info' | 'error', text: string) => {
    setVaultNotice({ type, text });
    setTimeout(() => setVaultNotice(null), 5000);
  };

  const mergeUsersPreservingMedia = (prev: UserProfile[], incoming: UserProfile[]): UserProfile[] => {
    if (!prev || prev.length === 0) return incoming;
    const prevById = new Map(prev.map((u) => [u.userId.toUpperCase(), u]));
    return incoming.map((u) => {
      const existing = prevById.get(u.userId.toUpperCase());
      if (!existing) return u;
      return {
        ...u,
        photoUrl: u.photoUrl || existing.photoUrl || '',
        paymentScreenshotUrl: u.paymentScreenshotUrl || existing.paymentScreenshotUrl || '',
      };
    });
  };

  const reloadData = async (withCloud = false, opts?: { skipFullMedia?: boolean }) => {
    setIsRefreshing(true);
    setServerFetchError('');
    try {
      // Step 1: Ultra-fast parallel metadata (<35KB) + tickets load so Admin UI renders in <300ms
      const [fastMeta, liveTickets] = await Promise.all([
        fetchAdminFullUsersAsync({
          includeMedia: false,
          forceCloud: withCloud,
        }),
        fetchTicketsFromServer({ skipFirestore: !withCloud }),
      ]);

      if (fastMeta.unauthorized) {
        setAdminSession(false);
        setIsAdminAuth(false);
        return;
      }
      if (fastMeta.users.length > 0) {
        setUsersList((prev) => mergeUsersPreservingMedia(prev, fastMeta.users));
      }
      setArchivedUsers(fastMeta.archivedUsers);
      setTicketsList(liveTickets);

      if (!fastMeta.serverReachable && fastMeta.errorMessage) {
        setServerFetchError(fastMeta.errorMessage);
      }

      if (fastMeta.users.length <= 1 && withCloud) {
        await fetchUsersFromServer({ skipFirestore: false, forceCloud: true });
        const cloudSyncRes = await triggerAdminCloudSyncAsync();
        if (cloudSyncRes.unauthorized) {
          setAdminSession(false);
          setIsAdminAuth(false);
          return;
        }
        const latestFull = await fetchAdminFullUsersAsync({
          includeMedia: true,
          forceCloud: true,
        });
        if (latestFull.unauthorized) {
          setAdminSession(false);
          setIsAdminAuth(false);
          return;
        }
        if (cloudSyncRes.cloudError && cloudSyncRes.cloudError.includes('resource-exhausted')) {
          showVaultNotice(
            'info',
            `⚠️ क्लाउड रीड कोटा अस्थायी रूप से सीमित है। वर्तमान में ${latestFull.users.length} सदस्य दिख रहे हैं — आप JSON बैकअप से भी तुरंत रिस्टोर कर सकते हैं।`
          );
        }
        if (latestFull.users.length > 0) {
          setUsersList(latestFull.users);
        }
        setArchivedUsers(latestFull.archivedUsers);
        return;
      }

      // Step 2: Hydrate full photos & receipts once on manual/initial load (skip on 30s background polls)
      if (!opts?.skipFullMedia) {
        void fetchAdminFullUsersAsync({
          includeMedia: true,
          forceCloud: false,
        })
          .then((latestFull) => {
            if (latestFull.unauthorized) {
              setAdminSession(false);
              setIsAdminAuth(false);
              return;
            }
            if (latestFull.users.length > 0) {
              setUsersList((prev) => mergeUsersPreservingMedia(prev, latestFull.users));
            }
            if (latestFull.archivedUsers.length > 0) {
              setArchivedUsers(latestFull.archivedUsers);
            }
          })
          .catch(() => {});
      }
    } catch (e: any) {
      console.warn('Reload data failed', e);
      setServerFetchError(e?.message || 'सर्वर से सदस्य सूची लोड करने में समस्या आई।');
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initGoogleSheetsAuth(
      (user, token) => {
        setGoogleAccessToken(token);
        setGoogleUserEmail(user.email || user.displayName || 'Google Account');
      },
      () => {
        setGoogleAccessToken(null);
        setGoogleUserEmail(getGoogleSheetsUser()?.email || '');
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isAdminAuth) return;

    void reloadData(false);
    void getSheetsConfigAsync().then((cfg) => {
      setSheetsConfig(cfg);
      setSheetIdInput(cfg.spreadsheetUrl || cfg.spreadsheetId || '');
      setWebhookUrlInput(cfg.webhookUrl || '');
    });

    // Background server refresh every 30s using lite metadata (preserves loaded media, zero Firestore reads)
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void reloadData(false, { skipFullMedia: true });
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, [isAdminAuth]);

  // On-demand high-res photo/receipt loader when opening Profile Inspector, Join Form, Preview, Edit, or Impersonate modal
  useEffect(() => {
    const target = inspectedUser || selectedFormUser || previewUser || editingUser || impersonateUser;
    if (!target || !target.userId) return;
    if (target.photoUrl && target.paymentScreenshotUrl) return;
    let active = true;
    void fetchUserMediaAsync(target.userId).then((media) => {
      if (!active || !media) return;
      const patchUser = (u: UserProfile): UserProfile => ({
        ...u,
        photoUrl: u.photoUrl || media.photoUrl || '',
        paymentScreenshotUrl: u.paymentScreenshotUrl || media.paymentScreenshotUrl || '',
      });
      setInspectedUser((prev) => (prev && prev.userId === target.userId ? patchUser(prev) : prev));
      setSelectedFormUser((prev) => (prev && prev.userId === target.userId ? patchUser(prev) : prev));
      setPreviewUser((prev) => (prev && prev.userId === target.userId ? patchUser(prev) : prev));
      setEditingUser((prev) => (prev && prev.userId === target.userId ? patchUser(prev) : prev));
      setImpersonateUser((prev) => (prev && prev.userId === target.userId ? patchUser(prev) : prev));
      setUsersList((prev) =>
        prev.map((item) => (item.userId === target.userId ? patchUser(item) : item))
      );
    });
    return () => {
      active = false;
    };
  }, [inspectedUser?.userId, selectedFormUser?.userId, previewUser?.userId, editingUser?.userId, impersonateUser?.userId]);

  const handleManualCloudSync = async () => {
    setIsCloudSyncing(true);
    try {
      const res = await triggerAdminCloudSyncAsync();
      if (res.unauthorized) {
        setAdminSession(false);
        setIsAdminAuth(false);
        return;
      }
      const full = await fetchAdminFullUsersAsync();
      if (full.unauthorized) {
        setAdminSession(false);
        setIsAdminAuth(false);
        return;
      }
      setUsersList(full.users);
      setArchivedUsers(full.archivedUsers);
      if (res.cloudError && res.cloudError.includes('resource-exhausted')) {
        showVaultNotice(
          'info',
          `स्थानीय व सर्वर वॉल्ट से ${full.users.length} सदस्य लोड किए गए। क्लाउड कोटा रीसेट होते ही ऑटो-सिंक पूरा हो जाएगा; आप नीचे JSON बैकअप से भी सदस्य तुरंत रिस्टोर कर सकते हैं।`
        );
      } else {
        showVaultNotice('success', `✅ क्लाउड व सर्वर सिंक पूर्ण! कुल ${full.users.length} सक्रिय सदस्य सुरक्षित हैं।`);
      }
      if (onUserStatusChange) onUserStatusChange();
    } catch (e: any) {
      showVaultNotice('error', e?.message || 'सिंक करने में त्रुटि आई।');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const handleDownloadJsonBackup = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        platform: 'IOIS Platform',
        activeCount: usersList.length,
        archivedCount: archivedUsers.length,
        users: usersList,
        archivedUsers,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iois-members-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showVaultNotice('success', `✅ ${usersList.length} सदस्यों का पूरा JSON बैकअप डाउनलोड हो गया!`);
    } catch {
      showVaultNotice('error', 'बैकअप फ़ाइल तैयार करने में त्रुटि आई।');
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawUsers = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.users)
        ? parsed.users
        : [];
      if (rawUsers.length === 0) {
        showVaultNotice('error', 'चयनित फ़ाइल में कोई वैध सदस्य रिकॉर्ड नहीं मिला।');
        return;
      }
      const res = await importUsersBackupAsync(rawUsers);
      await reloadData(false);
      if (onUserStatusChange) onUserStatusChange();
      showVaultNotice(
        'success',
        `✅ बैकअप से ${res.importedCount} रिकॉर्ड सफलतापूर्वक मर्ज किए गए! कुल सुरक्षित सदस्य: ${res.totalMerged}`
      );
    } catch {
      showVaultNotice('error', 'अमान्य JSON फ़ाइल! कृपया सही IOIS बैकअप फ़ाइल चुनें।');
    }
  };

  const handleRestoreArchivedMember = async (userId: string) => {
    const restored = await restoreArchivedUserAsync(userId);
    if (restored) {
      const nextArch = await fetchArchivedUsersAsync();
      setArchivedUsers(nextArch);
      await reloadData(false);
      if (onUserStatusChange) onUserStatusChange();
      showVaultNotice('success', `✅ सदस्य ${restored.fullName} (${restored.userId}) को सफलतापूर्वक रिस्टोर कर दिया गया!`);
    }
  };

  const handleGoogleSheetsSignIn = async () => {
    setIsGoogleAuthBusy(true);
    try {
      const res = await signInWithGoogleSheets();
      setGoogleAccessToken(res.accessToken);
      setGoogleUserEmail(res.user.email || res.user.displayName || 'Google Account');
      showVaultNotice('success', `✅ Google Sheets से जुड़ गया (${res.user.email || 'Authorized'})!`);
    } catch (err: any) {
      showVaultNotice('error', err?.message || 'Google लॉगिन रद्द या विफल हुआ।');
    } finally {
      setIsGoogleAuthBusy(false);
    }
  };

  const handleGoogleSheetsSignOut = async () => {
    await signOutGoogleSheets();
    setGoogleAccessToken(null);
    setGoogleUserEmail('');
    showVaultNotice('info', 'Google Sheets सत्र सुरक्षित रूप से लॉगआउट किया गया।');
  };

  const handleSaveSheetLinkConfig = async () => {
    const cleanId = extractSpreadsheetIdFromInput(sheetIdInput);
    const cleanWebhook = webhookUrlInput.trim();
    if (!cleanId && !cleanWebhook) {
      showVaultNotice('error', 'कृपया कम से कम Google Spreadsheet URL/ID या Apps Script Webhook URL दर्ज करें।');
      return;
    }
    setIsSheetsBusy(true);
    try {
      const next = await saveSheetsConfigAsync({
        spreadsheetId: cleanId,
        spreadsheetUrl: cleanId ? `https://docs.google.com/spreadsheets/d/${cleanId}/edit` : '',
        webhookUrl: cleanWebhook,
        autoPushEnabled: sheetsConfig.autoPushEnabled,
      });
      setSheetsConfig(next);
      showVaultNotice('success', '✅ Google Sheets लिंक व ऑटो-सिंक सेटिंग्स सर्वर और क्लाउड पर सहेजी गईं!');
    } catch (err: any) {
      showVaultNotice('error', err?.message || 'सेटिंग्स सहेजने में त्रुटि आई।');
    } finally {
      setIsSheetsBusy(false);
    }
  };

  const requestGoogleSheetAction = (action: 'create' | 'push' | 'pull' | 'webhook_push') => {
    const targetId = extractSpreadsheetIdFromInput(sheetIdInput || sheetsConfig.spreadsheetId);
    if (action === 'webhook_push') {
      const hook = (webhookUrlInput || sheetsConfig.webhookUrl || '').trim();
      if (!hook) {
        showVaultNotice('error', 'कृपया पहले 24x7 Apps Script Web App URL दर्ज करें।');
        return;
      }
      setSheetConfirmModal({
        action: 'webhook_push',
        title: '24x7 Apps Script Webhook सिंक की पुष्टि करें',
        description: `सभी ${usersList.length} सक्रिय सदस्यों का रिकॉर्ड आपके कॉन्फ़िगर किए गए Google Apps Script Webhook पर भेजा जाएगा।`,
        targetLabel: hook.slice(0, 60) + (hook.length > 60 ? '...' : ''),
        affectedCount: usersList.length,
      });
      return;
    }

    if (!googleAccessToken) {
      showVaultNotice('info', 'कृपया पहले "Sign in with Google" बटन से अपना Google अकाउंट कनेक्ट करें।');
      return;
    }

    if (action === 'create') {
      setSheetConfirmModal({
        action: 'create',
        title: 'नया Master User Database Google Sheet बनाएं?',
        description: `आपके Google अकाउंट (${googleUserEmail || 'Google'}) में "IOIS Master User Database" नाम से नई स्प्रेडशीट (Members व Sync_Logs टैब सहित) बनाई जाएगी और लिंक सेव होगा।`,
        targetLabel: 'IOIS Master User Database (New Spreadsheet)',
        affectedCount: usersList.length,
      });
      return;
    }

    if (!targetId) {
      showVaultNotice('error', 'कृपया Google Spreadsheet URL/ID दर्ज करें या "Create Master Sheet" दबाएं।');
      return;
    }

    if (action === 'push') {
      setSheetConfirmModal({
        action: 'push',
        title: 'Google Sheet डेटा अपडेट (Overwrite Push) की पुष्टि करें',
        description: `Google Sheet "${sheetsConfig.sheetTitle || targetId}" के "${sheetsConfig.tabName || 'Members'}" टैब को वर्तमान ${usersList.length} सक्रिय सदस्यों (सुरक्षित scrypt पासवर्ड हैश सहित, बिना किसी सादा पासवर्ड लीक के) से अपडेट किया जाएगा।`,
        targetLabel: sheetsConfig.sheetTitle || targetId,
        affectedCount: usersList.length,
      });
    } else {
      setSheetConfirmModal({
        action: 'pull',
        title: 'Google Sheet से डेटा रिस्टोर (Merge Pull) की पुष्टि करें',
        description: `Google Sheet "${sheetsConfig.sheetTitle || targetId}" से सभी सदस्य रिकॉर्ड पढ़कर सर्वर डेटाबेस और ब्राउज़र वॉल्ट में सुरक्षित मर्ज किए जाएंगे।`,
        targetLabel: sheetsConfig.sheetTitle || targetId,
        affectedCount: usersList.length,
      });
    }
  };

  const executeConfirmedGoogleSheetAction = async () => {
    if (!sheetConfirmModal) return;
    const action = sheetConfirmModal.action;
    setSheetConfirmModal(null);
    setIsSheetsBusy(true);
    try {
      if (action === 'webhook_push') {
        const res = await fetch('/api/admin/sheets-webhook-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getAuthHeaders(true) },
          body: JSON.stringify({ webhookUrl: (webhookUrlInput || sheetsConfig.webhookUrl || '').trim() }),
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.error || 'Webhook सिंक विफल रहा।');
        }
        if (data.config) setSheetsConfig(data.config);
        showVaultNotice('success', `✅ 24x7 Apps Script Webhook पर ${data.syncedCount} सदस्य सफलतापूर्वक पुश किए गए!`);
        return;
      }

      if (!googleAccessToken) {
        throw new Error('Google सत्र समाप्त हो गया है। कृपया पुनः "Sign in with Google" करें।');
      }

      const targetId = extractSpreadsheetIdFromInput(sheetIdInput || sheetsConfig.spreadsheetId);

      if (action === 'create') {
        const createdCfg = await createMasterUserDatabaseSheet(googleAccessToken, 'IOIS Master User Database');
        setSheetsConfig(createdCfg);
        setSheetIdInput(createdCfg.spreadsheetUrl || createdCfg.spreadsheetId);
        // Immediately ask or wait — since create just created an empty sheet with headers, let admin click Push or auto-confirm? Let's inform clearly!
        showVaultNotice('success', `✅ नई Google Sheet "${createdCfg.sheetTitle}" बन गई! अब "Push All to Google Sheet" से सभी ${usersList.length} सदस्य अपलोड करें।`);
      } else if (action === 'push') {
        const result = await pushUsersToGoogleSheet(
          googleAccessToken,
          targetId,
          usersList,
          sheetsConfig.tabName || 'Members'
        );
        const refreshedCfg = await getSheetsConfigAsync();
        setSheetsConfig(refreshedCfg);
        showVaultNotice('success', `✅ Google Sheet "${result.sheetTitle}" (${result.tabName}) में ${result.syncedCount} सदस्य सफलतापूर्वक सिंक हो गए!`);
      } else if (action === 'pull') {
        const result = await pullUsersFromGoogleSheet(
          googleAccessToken,
          targetId,
          sheetsConfig.tabName || 'Members'
        );
        setUsersList(result.users);
        const refreshedCfg = await getSheetsConfigAsync();
        setSheetsConfig(refreshedCfg);
        if (onUserStatusChange) onUserStatusChange();
        showVaultNotice('success', `✅ Google Sheet से ${result.pulledCount} सदस्य पढ़े गए और डेटाबेस में कुल ${result.mergedCount} रिकॉर्ड सुरक्षित सिंक हुए!`);
      }
    } catch (err: any) {
      if (!getGoogleSheetsAccessToken()) {
        setGoogleAccessToken(null);
      }
      showVaultNotice('error', err?.message || 'Google Sheets ऑपरेशन में त्रुटि आई।');
    } finally {
      setIsSheetsBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = adminPin.trim();
    if (!cleanPin) {
      setPinError('कृपया एडमिन पासवर्ड दर्ज करें।');
      return;
    }
    setIsAdminLoggingIn(true);
    setPinError('');
    try {
      const result = await loginAdminAsync(cleanPin);
      if (result.success) {
        setIsAdminAuth(true);
        setAdminPin('');
        setPinError('');
      } else {
        setPinError(result.error || 'गलत एडमिन पासवर्ड! कृपया सही पासवर्ड दर्ज करें।');
      }
    } finally {
      setIsAdminLoggingIn(false);
    }
  };

  const handleAdminLogout = () => {
    lockPasswordVault();
    setIsPwdPinModalOpen(false);
    setAdminSession(false);
    setIsAdminAuth(false);
  };

  const openRejectModal = (u: { userId: string; fullName: string }) => {
    setRejectModalUser(u);
    setRejectModalReason('अमान्य UTR नंबर / स्क्रीनशॉट स्पष्ट नहीं');
  };

  const handleApprove = async (userId: string) => {
    const cleanId = userId.trim().toUpperCase();
    const nowIso = new Date().toISOString();
    setBusyActionUserId(userId);

    setUsersList((prev) =>
      prev.map((u) =>
        u.userId.toUpperCase() === cleanId
          ? { ...u, paymentStatus: 'approved', verifiedAt: nowIso, rejectionReason: undefined }
          : u
      )
    );
    if (previewUser && previewUser.userId.toUpperCase() === cleanId) {
      setPreviewUser((prev) => (prev ? { ...prev, paymentStatus: 'approved', verifiedAt: nowIso, rejectionReason: undefined } : null));
    }
    if (inspectedUser && inspectedUser.userId.toUpperCase() === cleanId) {
      setInspectedUser((prev) => (prev ? { ...prev, paymentStatus: 'approved', verifiedAt: nowIso, rejectionReason: undefined } : null));
    }
    if (selectedFormUser && selectedFormUser.userId.toUpperCase() === cleanId) {
      setSelectedFormUser((prev) => (prev ? { ...prev, paymentStatus: 'approved', verifiedAt: nowIso, rejectionReason: undefined } : null));
    }

    try {
      const res = await setPaymentStatusAsync(userId, 'approved');
      if (res.ok) {
        showVaultNotice('success', `✅ यूजर ${cleanId} का पेमेंट सफलतापूर्वक स्वीकृत (Approved) कर दिया गया!`);
      } else {
        showVaultNotice('info', res.error || `⚠️ ${cleanId} स्थानीय रूप से स्वीकृत हुआ — सर्वर सिंक कतार में है।`);
      }
      await reloadData(false, { skipFullMedia: true });
      if (onUserStatusChange) onUserStatusChange();
    } finally {
      setBusyActionUserId(null);
    }
  };

  const handleReject = async (userId: string, customReason?: string) => {
    const cleanId = userId.trim().toUpperCase();
    const reason = (customReason || rejectReasonInput || 'अमान्य पेमेंट स्क्रीनशॉट / UTR').trim();
    setBusyActionUserId(userId);

    setUsersList((prev) =>
      prev.map((u) =>
        u.userId.toUpperCase() === cleanId
          ? { ...u, paymentStatus: 'rejected', rejectionReason: reason }
          : u
      )
    );
    if (previewUser && previewUser.userId.toUpperCase() === cleanId) {
      setPreviewUser((prev) => (prev ? { ...prev, paymentStatus: 'rejected', rejectionReason: reason } : null));
    }
    if (inspectedUser && inspectedUser.userId.toUpperCase() === cleanId) {
      setInspectedUser((prev) => (prev ? { ...prev, paymentStatus: 'rejected', rejectionReason: reason } : null));
    }
    if (selectedFormUser && selectedFormUser.userId.toUpperCase() === cleanId) {
      setSelectedFormUser((prev) => (prev ? { ...prev, paymentStatus: 'rejected', rejectionReason: reason } : null));
    }

    try {
      const res = await setPaymentStatusAsync(userId, 'rejected', reason);
      setRejectReasonInput('');
      if (res.ok) {
        showVaultNotice('info', `❌ यूजर ${cleanId} का पेमेंट अस्वीकृत (Rejected) किया गया।`);
      } else {
        showVaultNotice('error', res.error || `⚠️ ${cleanId} का स्टेटस सर्वर पर अपडेट करने में समस्या आई।`);
      }
      await reloadData(false, { skipFullMedia: true });
      if (onUserStatusChange) onUserStatusChange();
    } finally {
      setBusyActionUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    if (window.confirm(`क्या आप यूजर "${name}" (${userId}) को सक्रिय सूची से हटाकर आर्काइव बैकअप वॉल्ट में सुरक्षित करना चाहते हैं? (जरूरत पड़ने पर आप इन्हें कभी भी रिस्टोर कर सकते हैं)`)) {
      await deleteUserAccount(userId);
      await reloadData(false);
      if (previewUser && previewUser.userId === userId) {
        setPreviewUser(null);
      }
      if (inspectedUser && inspectedUser.userId === userId) {
        setInspectedUser(null);
      }
      if (selectedFormUser && selectedFormUser.userId === userId) {
        setSelectedFormUser(null);
      }
      showVaultNotice('info', `🗄️ सदस्य ${name} (${userId}) को सुरक्षित आर्काइव वॉल्ट में ले जाया गया।`);
      if (onUserStatusChange) onUserStatusChange();
    }
  };

  const handleSendTicketReply = (ticketId: string) => {
    if (!adminReplyText.trim()) return;
    replyHelpTicket(ticketId, adminReplyText.trim(), 'resolved');
    setTicketsList(getHelpTickets());
    setAdminReplyText('');
    setReplyTicketId(null);
  };

  // Join Page Modal State & Date Sorting / Date Filter
  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);
  const [sortDateOrder, setSortDateOrder] = useState<'newest' | 'oldest'>('newest');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month'>('all');

  // Result Pop-up Window State (for Pending Approvals, All Users, etc.)
  const [popupTabResult, setPopupTabResult] = useState<'pending' | 'all_users' | null>(null);
  const [popupSearchQuery, setPopupSearchQuery] = useState<string>('');
  const [popupStatusFilter, setPopupStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [popupDateFilter, setPopupDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month'>('all');
  const [popupSortOrder, setPopupSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Format Join Date & Time with exact timestamp and relative tag
  const formatJoinDateTime = (dateStr?: string) => {
    if (!dateStr) {
      return {
        formattedDate: 'पुराना रिकॉर्ड',
        formattedTime: '--:--',
        relativeBadge: 'सदस्य',
        rawDateKey: 'old_record',
        fullDateTime: 'उपलब्ध नहीं'
      };
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) {
      return {
        formattedDate: String(dateStr),
        formattedTime: '',
        relativeBadge: 'रजिस्टर्ड',
        rawDateKey: String(dateStr),
        fullDateTime: String(dateStr)
      };
    }

    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    let relativeBadge = '';
    if (isToday) {
      relativeBadge = '🔥 आज (Today)';
    } else if (isYesterday) {
      relativeBadge = '⚡ कल (Yesterday)';
    } else if (diffDays >= 0 && diffDays <= 7) {
      relativeBadge = `📅 ${diffDays} दिन पहले`;
    } else {
      relativeBadge = d.toLocaleDateString('hi-IN', { day: '2-digit', month: 'short' });
    }

    const formattedDate = d.toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const formattedTime = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    const rawDateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    return {
      formattedDate,
      formattedTime,
      relativeBadge,
      rawDateKey,
      fullDateTime: `${formattedDate}, ${formattedTime}`
    };
  };

  const filteredUsers = usersList
    .filter((u) => {
      const matchesSearch = 
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.userId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mobileNumber.includes(searchQuery) ||
        (u.createdAt && u.createdAt.toLowerCase().includes(searchQuery.toLowerCase()));

      if (!matchesSearch) return false;
      if (statusFilter !== 'all' && u.paymentStatus !== statusFilter) return false;

      if (dateFilter !== 'all') {
        const d = new Date(u.createdAt || 0);
        if (isNaN(d.getTime())) return false;
        const now = new Date();
        if (dateFilter === 'today') {
          if (d.toDateString() !== now.toDateString()) return false;
        } else if (dateFilter === 'yesterday') {
          const yesterday = new Date();
          yesterday.setDate(now.getDate() - 1);
          if (d.toDateString() !== yesterday.toDateString()) return false;
        } else if (dateFilter === 'week') {
          const diffMs = now.getTime() - d.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays < 0 || diffDays > 7) return false;
        } else if (dateFilter === 'month') {
          const diffMs = now.getTime() - d.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays < 0 || diffDays > 30) return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (sortDateOrder === 'newest') {
        return timeB - timeA; // Newest users appear at the top!
      } else {
        return timeA - timeB; // Oldest users first
      }
    });

  const pendingCount = usersList.filter((u) => u.paymentStatus === 'pending').length;
  const approvedCount = usersList.filter((u) => u.paymentStatus === 'approved').length;
  const rejectedCount = usersList.filter((u) => u.paymentStatus === 'rejected').length;
  const openTicketCount = ticketsList.filter((t) => t.status === 'open').length;

  // Filtered users specifically for the Pop-up Window
  const popupFilteredUsers = usersList
    .filter((u) => {
      // If opened for pending, default to pending status unless explicitly toggled in popup
      const effectiveStatus = popupTabResult === 'pending' && popupStatusFilter === 'all'
        ? 'pending'
        : popupStatusFilter;

      if (effectiveStatus !== 'all' && u.paymentStatus !== effectiveStatus) return false;

      const q = popupSearchQuery.toLowerCase().trim();
      if (q) {
        const matches = 
          u.fullName.toLowerCase().includes(q) ||
          u.userId.toLowerCase().includes(q) ||
          u.mobileNumber.includes(q) ||
          (u.paymentUtr && u.paymentUtr.toLowerCase().includes(q)) ||
          (u.createdAt && u.createdAt.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (popupDateFilter !== 'all') {
        const d = new Date(u.createdAt || 0);
        if (isNaN(d.getTime())) return false;
        const now = new Date();
        if (popupDateFilter === 'today') {
          if (d.toDateString() !== now.toDateString()) return false;
        } else if (popupDateFilter === 'yesterday') {
          const yesterday = new Date();
          yesterday.setDate(now.getDate() - 1);
          if (d.toDateString() !== yesterday.toDateString()) return false;
        } else if (popupDateFilter === 'week') {
          const diffMs = now.getTime() - d.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays < 0 || diffDays > 7) return false;
        } else if (popupDateFilter === 'month') {
          const diffMs = now.getTime() - d.getTime();
          const diffDays = diffMs / (1000 * 60 * 60 * 24);
          if (diffDays < 0 || diffDays > 30) return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (popupSortOrder === 'newest') {
        return timeB - timeA;
      } else {
        return timeA - timeB;
      }
    });

  if (!isAdminAuth) {
    return (
      <section id="admin-panel" className="scroll-mt-24 py-8">
        <div className="glass-card-gold p-6 sm:p-10 rounded-3xl border-2 border-amber-500/50 max-w-md mx-auto text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/20 to-yellow-500/10 border-2 border-amber-400/60 text-amber-400 mx-auto flex items-center justify-center shadow-lg">
            <Lock className="w-8 h-8 text-amber-400 animate-pulse" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase">
              <span>आधिकारिक सुरक्षित सिस्टम</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">🔒 IOIS एडमिन कंट्रोल पैनल</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              यूजर पेमेंट्स, सत्यापन स्क्रीनशॉट, डाउनलाइन ट्री व टिकट्स के संचालन हेतु अधिकृत एडमिन पासवर्ड दर्ज करें:
            </p>
          </div>

          {pinError && (
            <div className="p-3 bg-red-950/80 border border-red-500/50 rounded-xl text-red-300 text-xs flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{pinError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <div className="relative">
              <input
                type="password"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                placeholder="Admin Password दर्ज करें..."
                className="w-full bg-slate-950 border-2 border-slate-700 focus:border-amber-400 text-white rounded-xl px-4 py-3 text-center text-sm font-bold tracking-widest outline-none transition shadow-inner"
              />
            </div>
            <button
              type="submit"
              disabled={isAdminLoggingIn}
              className="w-full py-3.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer transition transform hover:scale-[1.02] active:scale-95"
            >
              <Unlock className="w-4 h-4" />
              <span>{isAdminLoggingIn ? 'वेरिफाई हो रहा है...' : 'एडमिन पैनल अनलॉक करें (UNLOCK ADMIN)'}</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section id="admin-panel" className="scroll-mt-24 space-y-4">
      {/* Admin Header - Compact & Sleek */}
      <div className="glass-card-gold p-3.5 sm:p-4 rounded-2xl border border-amber-500/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9.5px] font-black uppercase mb-1">
            <ShieldAlert className="w-3 h-3" />
            <span>OFFICIAL ADMIN CONSOLE</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            👑 IOIS <span className="gold-text">एडमिन कंट्रोल व वेरिफिकेशन पैनल</span>
          </h2>
          <p className="text-[11px] text-slate-300">
            यूजर रजिस्ट्रेशन, पेमेंट स्क्रीनशॉट्स, अप्रूवल/रिजेक्शन और प्राइवेट चैट यहाँ से नियंत्रित करें।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Unlock / Lock All User Passwords Button */}
          <button
            type="button"
            onClick={handleTogglePasswordVault}
            className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer border transition ${
              isPasswordVaultUnlocked
                ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-300'
            }`}
            title={
              isPasswordVaultUnlocked
                ? 'सभी यूजर पासवर्ड वापस छुपाएं (Lock)'
                : 'सिक्योर एडमिन पिन से सभी यूजर पासवर्ड देखें'
            }
          >
            {isPasswordVaultUnlocked ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>पासवर्ड लॉक करें</span>
              </>
            ) : (
              <>
                <Key className="w-3.5 h-3.5 text-amber-400" />
                <span>🔐 यूजर पासवर्ड देखें</span>
              </>
            )}
          </button>

          {/* 3D Notification Bell Button */}
          <button
            type="button"
            onClick={() => setIsNotificationModalOpen(true)}
            className="btn-3d-ruby px-3 py-1.5 rounded-lg text-white text-xs font-black flex items-center gap-1.5 relative shadow-md active:scale-95 cursor-pointer"
            title="यूजर मैसेज व टिकट सूचनाएं (Notifications)"
          >
            <Bell className="w-3.5 h-3.5 text-white animate-pulse" />
            <span>सूचनाएं</span>
            {adminUnreadCount > 0 && (
              <span className="bg-yellow-400 text-black text-[10px] font-black rounded-full px-1.5 py-0.2 shadow animate-bounce">
                {adminUnreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => void reloadData(true)}
            disabled={isRefreshing}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-700 text-white rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-amber-400' : 'text-slate-400'}`} />
            <span>{isRefreshing ? 'रिफ्रेश...' : 'रिफ्रेश'}</span>
          </button>
          <button
            onClick={handleAdminLogout}
            className="px-3 py-1.5 bg-red-950 hover:bg-red-900 border border-red-500/40 text-red-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>लॉगआउट</span>
          </button>
        </div>
      </div>

      {/* Admin Stats & Tab Bar (10 Management Tabs) - Compact Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-5 gap-1.5 sm:gap-2">
        <button
          onClick={() => {
            setActiveTab('approvals');
            setPopupTabResult('pending');
            setPopupStatusFilter('pending');
            setPopupSearchQuery('');
          }}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between group hover:border-amber-400 hover:scale-[1.02] ${
            activeTab === 'approvals' || popupTabResult === 'pending'
              ? 'bg-amber-500/25 border-amber-400 text-white shadow-lg ring-1 ring-amber-400/50'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
          title="लंबित अप्रूवल सदस्यों की फ़िल्टर सूची पॉप-अप विंडो में खोलें (Click to open filtered pop-up window)"
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-amber-300 flex items-center gap-1">
              <span>लंबित अप्रूवल</span>
            </span>
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <div className="text-sm sm:text-base font-black text-amber-400">{pendingCount} यूज़र्स</div>
            <span className="text-[8.5px] font-bold px-1.5 py-0.2 bg-amber-400/20 text-amber-300 rounded border border-amber-400/40 flex items-center gap-0.5 group-hover:bg-amber-400 group-hover:text-slate-950 transition">
              <ExternalLink className="w-2.5 h-2.5" />
              <span>पॉपअप</span>
            </span>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveTab('all_users');
            setPopupTabResult('all_users');
            setPopupStatusFilter('all');
            setPopupSearchQuery('');
          }}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between group hover:border-sky-400 hover:scale-[1.02] ${
            activeTab === 'all_users' || popupTabResult === 'all_users'
              ? 'bg-sky-500/25 border-sky-400 text-white shadow-lg ring-1 ring-sky-400/50'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
          title="सभी सदस्यों की संपूर्ण सूची पॉप-अप विंडो में खोलें (Click to open full database pop-up window)"
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-sky-300 flex items-center gap-1">
              <span>कुल सदस्य</span>
            </span>
            <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <div className="text-sm sm:text-base font-black text-white">{usersList.length} यूज़र्स</div>
            <span className="text-[8.5px] font-bold px-1.5 py-0.2 bg-sky-400/20 text-sky-300 rounded border border-sky-400/40 flex items-center gap-0.5 group-hover:bg-sky-400 group-hover:text-slate-950 transition">
              <ExternalLink className="w-2.5 h-2.5" />
              <span>पॉपअप</span>
            </span>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveTab('private_chat');
            if (selectedChatUserId) markChatMessagesAsRead(selectedChatUserId, 'admin');
          }}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between relative ${
            activeTab === 'private_chat'
              ? 'bg-sky-500/25 border-sky-400 text-sky-200 shadow-md ring-1 ring-sky-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-sky-300">डायरेक्ट चैट</span>
            <MessageCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5 flex items-center justify-between">
            <span>फोटो/वीडियो</span>
            {adminUnreadCount > 0 && (
              <span className="bg-red-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.2 shadow animate-pulse">
                {adminUnreadCount}
              </span>
            )}
          </div>
        </button>

        <button
          onClick={() => setActiveTab('sliders')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'sliders'
              ? 'bg-amber-500/25 border-amber-400 text-amber-300 shadow-md ring-1 ring-amber-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-amber-300">7 फोटो होम पॉपअप</span>
            <Sliders className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">पॉपअप व स्लाइडर</div>
        </button>

        <button
          onClick={() => setActiveTab('genealogy')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'genealogy'
              ? 'bg-amber-500/25 border-amber-400 text-amber-300 shadow-md ring-1 ring-amber-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-amber-300">डाउनलाइन ट्री</span>
            <Network className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">टीम संरचना</div>
        </button>

        <button
          onClick={() => setActiveTab('audit_logs')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'audit_logs'
              ? 'bg-purple-500/25 border-purple-400 text-purple-300 shadow-md ring-1 ring-purple-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-purple-300">एडिट हिस्ट्री</span>
            <History className="w-3.5 h-3.5 text-purple-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">ऑडिट लॉग्स</div>
        </button>

        <button
          onClick={() => setActiveTab('tickets')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'tickets'
              ? 'bg-amber-500/20 border-amber-400 text-white shadow-md'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-slate-400">हेल्प टिकट्स</span>
            <HelpCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </div>
          <div className="text-sm sm:text-base font-black text-emerald-400 mt-0.5">{openTicketCount} टिकट्स</div>
        </button>

        <button
          onClick={() => setActiveTab('ai_bot')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'ai_bot'
              ? 'bg-amber-500/20 border-amber-400 text-white shadow-md'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-amber-300">AI बॉट ज्ञान</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">नॉलेज बेस</div>
        </button>

        <button
          onClick={() => setActiveTab('interviews')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'interviews'
              ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-emerald-300">इंटरव्यू टेस्ट्स</span>
            <GraduationCap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">15-सवाल रिपोर्ट</div>
        </button>

        <button
          onClick={async () => {
            setActiveTab('social_monitor');
            setMonitorLoading(true);
            const res = await fetchAdminSocialMonitorAsync();
            setSocialMonitorData(res);
            if (!selectedMonitorThread && res.threads.length > 0) {
              setSelectedMonitorThread(res.threads[0]);
            }
            setMonitorLoading(false);
          }}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'social_monitor'
              ? 'bg-cyan-500/25 border-cyan-400 text-white shadow-md ring-1 ring-cyan-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-cyan-300">IOIS CHAT कंट्रोल</span>
            <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">गुप्त निगरानी व लॉग</div>
        </button>

        <button
          onClick={() => setActiveTab('workspace_hub')}
          className={`p-2 sm:p-2.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
            activeTab === 'workspace_hub'
              ? 'bg-emerald-500/25 border-emerald-400 text-white shadow-md ring-1 ring-emerald-400'
              : 'glass-card border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[9.5px] font-bold text-emerald-300">Google Workspace</span>
            <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          </div>
          <div className="text-[11px] font-black text-white mt-0.5">Gmail + 12 ऐप्स हब</div>
        </button>
      </div>

      {activeTab === 'workspace_hub' && (
        <React.Suspense
          fallback={
            <div className="p-8 text-center text-xs text-amber-300 font-bold">
              Google Workspace हब लोड हो रहा है...
            </div>
          }
        >
          <GoogleWorkspaceHub usersList={usersList} />
        </React.Suspense>
      )}

      {/* TAB 1 & 2: USER VERIFICATIONS & DATABASE */}
      {(activeTab === 'approvals' || activeTab === 'all_users') && (
        <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-5">

          {/* Compact Permanent 4-Layer Data Safety, Google Sheets & Recovery Vault Bar */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/35 space-y-3.5">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2 flex-wrap">
                    <span>4-लेयर ज़ीरो-डेटा-लॉस वॉल्ट + Google Sheet बैकअप</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {usersList.length} सक्रिय • {archivedUsers.length} आर्काइव्ड
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 font-semibold">
                      1️⃣ Server Disk Vault ✓
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-sky-950/80 text-sky-300 border border-sky-500/30 font-semibold">
                      2️⃣ IndexedDB Vault ✓
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border font-semibold ${
                      isFirestoreInQuotaCooldown()
                        ? 'bg-amber-950/80 text-amber-300 border-amber-500/30'
                        : 'bg-indigo-950/80 text-indigo-300 border-indigo-500/30'
                    }`}>
                      3️⃣ Firestore 1-Read {isFirestoreInQuotaCooldown() ? '(Cooldown)' : '✓'}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded border font-semibold ${
                      sheetsConfig.spreadsheetId || sheetsConfig.webhookUrl
                        ? 'bg-teal-950/80 text-teal-300 border-teal-500/30'
                        : 'bg-slate-900 text-slate-400 border-slate-700'
                    }`}>
                      4️⃣ Google Sheet {sheetsConfig.spreadsheetId || sheetsConfig.webhookUrl ? 'Connected ✓' : '(Setup Ready)'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={restoreFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportBackupFile}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={handleManualCloudSync}
                  disabled={isCloudSyncing}
                  className="px-2.5 py-1.5 bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold rounded-xl text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                  <span>{isCloudSyncing ? 'सिंक जारी...' : 'Cloud Sync'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJsonBackup}
                  className="px-2.5 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold rounded-xl text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON बैकअप</span>
                </button>

                <button
                  type="button"
                  onClick={() => restoreFileInputRef.current?.click()}
                  className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold rounded-xl text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>बैकअप रिस्टोर</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const list = await fetchArchivedUsersAsync();
                    setArchivedUsers(list);
                    setIsArchiveModalOpen(true);
                  }}
                  className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold rounded-xl text-[11px] flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Archive className="w-3.5 h-3.5 text-amber-400" />
                  <span>आर्काइव वॉल्ट ({archivedUsers.length})</span>
                </button>
              </div>
            </div>

            {/* Official Google Sheets + 1P OAuth Integration Panel */}
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Google Sheets लाइव सिंक</span>
                  </div>

                  {!googleAccessToken ? (
                    <button
                      type="button"
                      onClick={handleGoogleSheetsSignIn}
                      disabled={isGoogleAuthBusy}
                      className="gsi-material-button"
                    >
                      <div className="gsi-material-button-state"></div>
                      <div className="gsi-material-button-content-wrapper">
                        <div className="gsi-material-button-icon">
                          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                            <path fill="none" d="M0 0h48v48H0z"></path>
                          </svg>
                        </div>
                        <span className="gsi-material-button-contents">
                          {isGoogleAuthBusy ? 'कनेक्ट हो रहा है...' : 'Sign in with Google'}
                        </span>
                      </div>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-[11px]">
                      <span className="text-emerald-300 font-bold">🟢 {googleUserEmail || 'Google Connected'}</span>
                      <button
                        type="button"
                        onClick={handleGoogleSheetsSignOut}
                        className="text-slate-400 hover:text-white underline text-[10px] cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </div>
                  )}

                  {sheetsConfig.lastSyncedAt && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      Last Sync: {new Date(sheetsConfig.lastSyncedAt).toLocaleString('hi-IN')} ({sheetsConfig.lastSyncStatus || 'OK'})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSheetsBusy}
                    onClick={() => requestGoogleSheetAction('create')}
                    className="px-2.5 py-1.5 bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-200 font-bold rounded-xl text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>नया Master Sheet बनाएं</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSheetsBusy}
                    onClick={() => requestGoogleSheetAction('push')}
                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-[11px] flex items-center gap-1 cursor-pointer shadow disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isSheetsBusy ? 'सिंक...' : 'Push All to Sheet'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSheetsBusy}
                    onClick={() => requestGoogleSheetAction('pull')}
                    className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-bold rounded-xl text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Restore from Sheet</span>
                  </button>

                  {sheetsConfig.spreadsheetId && (
                    <a
                      href={sheetsConfig.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${sheetsConfig.spreadsheetId}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold rounded-xl text-[11px] flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Sheet</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={sheetIdInput}
                  onChange={(e) => setSheetIdInput(e.target.value)}
                  placeholder="Google Spreadsheet URL या Sheet ID पेस्ट करें (या ऊपर 'नया Master Sheet बनाएं' दबाएं)..."
                  className="flex-1 bg-slate-900 border border-slate-700 focus:border-emerald-400 text-white rounded-xl px-3 py-1.5 text-[11px] outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={handleSaveSheetLinkConfig}
                  disabled={isSheetsBusy}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold rounded-xl text-[11px] cursor-pointer shrink-0"
                >
                  लिंक सेव करें
                </button>
                <button
                  type="button"
                  onClick={() => setShowWebhookSetup((p) => !p)}
                  className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-bold rounded-xl text-[11px] cursor-pointer shrink-0"
                >
                  {showWebhookSetup ? '▲ Auto-Webhook बंद करें' : '⚙️ 24x7 Auto-Sync Webhook'}
                </button>
              </div>

              {showWebhookSetup && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-indigo-500/30 space-y-2.5 text-[11px]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-black text-indigo-300">
                        24x7 बैकग्राउंड ऑटो-सिंक (Apps Script Web App Bridge)
                      </div>
                      <p className="text-[10.5px] text-slate-400">
                        नए रजिस्ट्रेशन और एडिट अपने आप Google Sheet में भेजने के लिए अपनी Sheet में Apps Script Deploy करें और Web App URL नीचे सेव करें।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(APPS_SCRIPT_BRIDGE_TEMPLATE);
                        setCopiedAppsScript(true);
                        setTimeout(() => setCopiedAppsScript(false), 2500);
                      }}
                      className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedAppsScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedAppsScript ? 'कोड कॉपी हो गया!' : 'Apps Script कोड कॉपी करें'}</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="url"
                      value={webhookUrlInput}
                      onChange={(e) => setWebhookUrlInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="flex-1 bg-slate-950 border border-slate-700 focus:border-indigo-400 text-white rounded-xl px-3 py-1.5 text-[11px] outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleSaveSheetLinkConfig}
                      disabled={isSheetsBusy}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl cursor-pointer shrink-0"
                    >
                      Webhook सेव करें
                    </button>
                    <button
                      type="button"
                      onClick={() => requestGoogleSheetAction('webhook_push')}
                      disabled={isSheetsBusy}
                      className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold rounded-xl cursor-pointer shrink-0"
                    >
                      Test Push All
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {vaultNotice && (
            <div
              className={`p-3 rounded-xl text-xs font-bold border flex items-center justify-between gap-2 ${
                vaultNotice.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                  : vaultNotice.type === 'error'
                  ? 'bg-red-950/70 border-red-500/40 text-red-300'
                  : 'bg-amber-950/70 border-amber-500/40 text-amber-300'
              }`}
            >
              <span>{vaultNotice.text}</span>
              <button type="button" onClick={() => setVaultNotice(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {serverFetchError && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">⚠️ सर्वर कनेक्शन चेतावनी: {serverFetchError}</span>
              <button
                type="button"
                onClick={() => void reloadData(true)}
                className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black text-[11px] cursor-pointer"
              >
                🔄 पुनः लोड करें
              </button>
            </div>
          )}
          
          {/* Search, Date Filter, Sort & Join Action Bar */}
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="नाम, User ID, फोन नंबर या जॉइनिंग तिथि से खोजें..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 text-white rounded-xl pl-10 pr-3.5 py-2 text-xs outline-none"
              />
            </div>

            {/* Filters, Sorters & Action Button */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Date Filter */}
              <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-700">
                <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <select
                  value={dateFilter}
                  onChange={(e: any) => setDateFilter(e.target.value)}
                  className="bg-transparent text-white text-xs outline-none cursor-pointer"
                  title="जॉइनिंग तारीख अनुसार फ़िल्टर करें"
                >
                  <option value="all" className="bg-slate-900">📅 सभी तारीखें (All Dates)</option>
                  <option value="today" className="bg-slate-900">🔥 केवल आज (Today Joined)</option>
                  <option value="yesterday" className="bg-slate-900">⚡ कल के जॉइन (Yesterday)</option>
                  <option value="week" className="bg-slate-900">📅 पिछले 7 दिन (Last 7 Days)</option>
                  <option value="month" className="bg-slate-900">🗓️ इस महीने (This Month)</option>
                </select>
              </div>

              {/* Date Sort Order (New users on top by default) */}
              <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1 rounded-xl border border-amber-500/40">
                <select
                  value={sortDateOrder}
                  onChange={(e: any) => setSortDateOrder(e.target.value)}
                  className="bg-transparent text-amber-300 font-bold text-xs outline-none cursor-pointer"
                  title="क्रमबद्ध करें: नए यूजर ऊपर या पुराने"
                >
                  <option value="newest" className="bg-slate-900 text-amber-300">⬇️ नए सदस्य ऊपर (Newest First)</option>
                  <option value="oldest" className="bg-slate-900 text-slate-300">⬆️ पुराने सदस्य पहले (Oldest First)</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-700">
                <Filter className="w-3 h-3 text-slate-400" />
                <select
                  value={statusFilter}
                  onChange={(e: any) => setStatusFilter(e.target.value)}
                  className="bg-transparent text-white text-xs outline-none cursor-pointer"
                  title="सत्यापन स्थिति अनुसार फ़िल्टर"
                >
                  <option value="all" className="bg-slate-900">सभी स्टेटस (All)</option>
                  <option value="pending" className="bg-slate-900">केवल पेंडिंग (Pending)</option>
                  <option value="approved" className="bg-slate-900">स्वीकृत (Approved)</option>
                  <option value="rejected" className="bg-slate-900">अस्वीकृत (Rejected)</option>
                </select>
              </div>

              {/* Unlock / Lock User Passwords Button */}
              <button
                type="button"
                onClick={handleTogglePasswordVault}
                className={`px-3 py-2 rounded-xl font-black text-xs flex items-center gap-1.5 shadow active:scale-95 cursor-pointer border transition ${
                  isPasswordVaultUnlocked
                    ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-300'
                }`}
                title="सिक्योर एडमिन पिन से सभी सदस्यों के पासवर्ड अनलॉक / लॉक करें"
              >
                {isPasswordVaultUnlocked ? <EyeOff className="w-3.5 h-3.5" /> : <Key className="w-3.5 h-3.5" />}
                <span>{isPasswordVaultUnlocked ? '🔒 पासवर्ड लॉक करें' : '🔑 सभी पासवर्ड देखें'}</span>
              </button>

              {/* 3D Button: Open Join Page Popup */}
              <button
                type="button"
                onClick={() => setIsJoinModalOpen(true)}
                className="btn-3d-ruby px-3.5 py-2 rounded-xl text-white font-black text-xs flex items-center gap-1.5 shadow-lg active:scale-95 cursor-pointer"
                title="नया सदस्य जोड़ने हेतु जॉइन पेज पॉपअप खोलें"
              >
                <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-spin" />
                <span>➕ नया सदस्य जोड़ें (Join Page)</span>
              </button>
            </div>
          </div>

          {/* Mobile Cards View (All member details immediately visible on phones / new mobile devices) */}
          <div className="md:hidden space-y-3">
            {filteredUsers.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-950/80 rounded-2xl border border-slate-800 space-y-3">
                {isRefreshing ? (
                  <div className="flex flex-col items-center gap-2 text-amber-300 font-bold">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>क्लाउड और सर्वर वॉल्ट से सभी सदस्यों का डेटा लोड हो रहा है...</span>
                  </div>
                ) : usersList.length > 0 ? (
                  <div className="flex flex-col items-center gap-2">
                    <span>वर्तमान फ़िल्टर से कोई सदस्य नहीं मिला (कुल {usersList.length} सदस्य उपलब्ध)।</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('all');
                        setDateFilter('all');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      सभी फ़िल्टर रीसेट करें
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleManualCloudSync}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-500 text-white font-black text-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>अभी क्लाउड सिंक करें</span>
                  </button>
                )}
              </div>
            ) : (
              filteredUsers.map((u) => {
                const plan = getPlanById(u.selectedPlanId);
                const dateInfo = formatJoinDateTime(u.createdAt);
                return (
                  <div
                    key={u.userId}
                    className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5 shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        onClick={() => { setInspectedUser(u); setInspectorTab('profile'); }}
                        className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-xl overflow-hidden border border-amber-400/60 shrink-0 bg-slate-900">
                          <img
                            src={u.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                            alt={u.fullName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-white text-sm truncate">{u.fullName}</div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-mono font-bold text-amber-300">{u.userId}</span>
                            {u.username && (
                              <span className="text-[10px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-1.5 rounded">
                                @{u.username}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {dateInfo.formattedDate} {dateInfo.formattedTime ? `• ${dateInfo.formattedTime}` : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 border ${
                          u.paymentStatus === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : u.paymentStatus === 'pending'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-red-500/20 text-red-300 border-red-500/40'
                        }`}
                      >
                        {u.paymentStatus === 'approved' ? 'स्वीकृत' : u.paymentStatus === 'pending' ? 'समीक्षाधीन' : 'अस्वीकृत'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-900/70 p-2.5 rounded-xl border border-slate-800/80">
                      <div>
                        <span className="text-slate-400 block text-[10px]">प्लान व शुल्क</span>
                        <strong className="text-white">{plan.name} (₹{plan.price})</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">मोबाइल</span>
                        <a href={`tel:${u.mobileNumber}`} className="font-mono font-bold text-emerald-400">
                          {u.mobileNumber}
                        </a>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">पेमेंट UTR</span>
                        <strong className="font-mono text-amber-300 break-all">{u.paymentUtr || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">पेआउट UPI / स्पॉन्सर</span>
                        <strong className="font-mono text-sky-300 break-all">{u.payoutUpi || u.sponsorId || 'N/A'}</strong>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block text-[10px] mb-0.5">लॉगिन पासवर्ड (Admin PIN Protected)</span>
                        {renderUserPasswordBadge(u, true)}
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-400 block text-[10px]">स्थान / ईमेल</span>
                        <strong className="text-slate-200 truncate block">{u.district || u.state || u.email || 'भारत'}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedFormUser(u)}
                        className="px-2.5 py-1.5 bg-sky-600 text-white font-black rounded-xl text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <FileText className="w-3 h-3" />
                        <span>जॉइन फॉर्म</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setInspectedUser(u); setInspectorTab('profile'); }}
                        className="px-2.5 py-1.5 bg-amber-400 text-slate-950 font-black rounded-xl text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>प्रोफाइल</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setInspectedUser(u); setInspectorTab('payment'); }}
                        className="px-2.5 py-1.5 bg-slate-800 text-amber-300 border border-slate-700 font-bold rounded-xl text-[11px] cursor-pointer"
                      >
                        रसीद
                      </button>
                      {u.paymentStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleApprove(u.userId)}
                          className="px-2.5 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-[11px] cursor-pointer"
                        >
                          अप्रूव
                        </button>
                      )}
                      {u.paymentStatus !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busyActionUserId === u.userId}
                          onClick={() => openRejectModal({ userId: u.userId, fullName: u.fullName })}
                          className="px-2 py-1.5 bg-rose-950 border border-rose-500/40 text-rose-300 font-bold rounded-xl text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          रिजेक्ट
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop User Table with Date Column & Date Grouping */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 shadow-inner">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-300 uppercase text-[10px] font-black tracking-wider">
                  <th className="py-3.5 px-3">फोटो व नाम</th>
                  <th className="py-3.5 px-3">यूनिक User ID</th>
                  <th className="py-3.5 px-3">🗓️ जॉइनिंग तिथि व समय</th>
                  <th className="py-3.5 px-3">प्लान / शुल्क</th>
                  <th className="py-3.5 px-3">मोबाइल व संपर्क</th>
                  <th className="py-3.5 px-3">🔐 लॉगिन पासवर्ड</th>
                  <th className="py-3.5 px-3">पेमेंट रसीद / UTR</th>
                  <th className="py-3.5 px-3">सत्यापन स्थिति</th>
                  <th className="py-3.5 px-3 text-right">त्वरित एक्शन व जॉइन फॉर्म</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400 space-y-3">
                      {isRefreshing ? (
                        <div className="flex flex-col items-center gap-2 text-amber-300 font-bold">
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>क्लाउड और सर्वर वॉल्ट से सभी सदस्यों का डेटा लोड हो रहा है...</span>
                        </div>
                      ) : usersList.length > 0 ? (
                        <div className="flex flex-col items-center gap-2">
                          <span>वर्तमान खोज या फ़िल्टर से कोई सदस्य मेल नहीं खाया (कुल {usersList.length} सदस्य उपलब्ध हैं)।</span>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setStatusFilter('all');
                              setDateFilter('all');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
                          >
                            सभी फ़िल्टर रीसेट करें
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <span>कोई यूजर रिकॉर्ड नहीं मिला। क्लाउड से सिंक करने के लिए नीचे क्लिक करें।</span>
                          <button
                            type="button"
                            onClick={handleManualCloudSync}
                            className="px-3.5 py-1.5 rounded-xl bg-sky-500 text-white font-black text-xs cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>अभी क्लाउड सिंक करें</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ) : (
                  (() => {
                    let lastGroupDateKey = '';
                    return filteredUsers.map((u) => {
                      const plan = getPlanById(u.selectedPlanId);
                      const dateInfo = formatJoinDateTime(u.createdAt);
                      const isNewDateGroup = dateInfo.rawDateKey !== lastGroupDateKey;
                      if (isNewDateGroup) {
                        lastGroupDateKey = dateInfo.rawDateKey;
                      }

                      return (
                        <React.Fragment key={u.userId}>
                          {/* Date-by-Date Group Divider Header */}
                          {isNewDateGroup && (
                            <tr className="bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900/60 border-y border-amber-500/40">
                              <td colSpan={9} className="py-2 px-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                                    <span className="font-black text-amber-300 text-xs">
                                      📅 तारीख: {dateInfo.formattedDate}
                                    </span>
                                    <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[9.5px] font-bold px-2 py-0.2 rounded-full">
                                      {dateInfo.relativeBadge}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-300 font-mono hidden sm:inline-block">
                                    दिन-वार क्रमबद्ध सूची (Date by Date Group)
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}

                          <tr className="hover:bg-slate-900/60 transition group">
                            {/* Name & Photo */}
                            <td className="py-3.5 px-3">
                              <div 
                                onClick={() => { setInspectedUser(u); setInspectorTab('profile'); }}
                                className="flex items-center gap-3 cursor-pointer group-hover:opacity-95"
                                title="पूरी प्रोफाइल देखने हेतु क्लिक करें"
                              >
                                <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-400/60 shrink-0 bg-slate-900 shadow-sm">
                                  <img src={u.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt={u.fullName} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <div className="font-bold text-white text-sm group-hover:text-amber-300 transition flex items-center gap-1.5">
                                    <span>{u.fullName}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-400">{u.gender || 'सदस्य'} • {u.state || 'भारत'}</div>
                                </div>
                              </div>
                            </td>

                            {/* User ID & Unique @Username */}
                            <td className="py-3.5 px-3 font-mono font-bold text-amber-300">
                              <div className="space-y-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(u.userId);
                                  }}
                                  className="hover:underline flex items-center gap-1 cursor-pointer bg-slate-900 px-2 py-1 rounded-lg border border-slate-800"
                                  title="क्लिक करके ID कॉपी करें"
                                >
                                  <span>{u.userId}</span>
                                </button>
                                {u.username && (
                                  <div className="text-[10.5px] font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-md inline-block">
                                    @{u.username}
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Joining Date & Time */}
                            <td className="py-3.5 px-3">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1.5 text-white font-bold text-xs">
                                  <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                  <span>{dateInfo.formattedDate}</span>
                                </div>
                                {dateInfo.formattedTime && (
                                  <div className="text-[11px] font-mono text-slate-300 flex items-center gap-1 pl-5">
                                    <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{dateInfo.formattedTime}</span>
                                  </div>
                                )}
                                <div className="pl-5 pt-0.5">
                                  <span className="text-[9.5px] font-black px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-block">
                                    {dateInfo.relativeBadge}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Plan */}
                            <td className="py-3.5 px-3">
                              <span className="font-bold text-white block">{plan.name}</span>
                              <span className="text-[11px] text-amber-400 font-mono font-black">₹{plan.price}</span>
                            </td>

                            {/* Mobile / Contact */}
                            <td className="py-3.5 px-3">
                              <div className="text-slate-200 font-mono font-medium">{u.mobileNumber}</div>
                              {u.telegramUsername ? (
                                <div className="text-[10px] text-sky-400 flex items-center gap-1 mt-0.5">
                                  <Send className="w-2.5 h-2.5" />
                                  <span>{u.telegramUsername}</span>
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{u.email}</div>
                              )}
                            </td>

                            {/* Login Password (PIN Gated) */}
                            <td className="py-3.5 px-3">
                              {renderUserPasswordBadge(u, true)}
                            </td>

                            {/* Payment Proof / UTR */}
                            <td className="py-3.5 px-3">
                              <div className="font-mono text-emerald-400 font-bold text-xs">{u.paymentUtr || 'N/A'}</div>
                              <button
                                type="button"
                                onClick={() => { setInspectedUser(u); setInspectorTab('payment'); }}
                                className="text-[11px] text-amber-400 hover:text-amber-300 underline font-bold mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>रसीद देखें</span>
                              </button>
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-3">
                              {u.paymentStatus === 'approved' && (
                                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  <span>स्वीकृत</span>
                                </span>
                              )}
                              {u.paymentStatus === 'pending' && (
                                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-amber-400" />
                                  <span>समीक्षाधीन</span>
                                </span>
                              )}
                              {u.paymentStatus === 'rejected' && (
                                <span className="bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-black px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                                  <XCircle className="w-3 h-3 text-red-400" />
                                  <span>अस्वीकृत</span>
                                </span>
                              )}
                            </td>

                            {/* Clear, High-Contrast Action Buttons with Join Form Popup Button */}
                            <td className="py-3.5 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                {/* Join Application Form / Slip Popup Button */}
                                <button
                                  type="button"
                                  onClick={() => setSelectedFormUser(u)}
                                  title="सदस्य का पूरा जॉइन फॉर्म व आवेदन स्लिप पॉपअप में देखें"
                                  className="px-2.5 py-1.5 bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black rounded-xl text-xs inline-flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>📋 जॉइन फॉर्म</span>
                                </button>

                                {/* Primary Button: Check Full Profile */}
                                <button
                                  type="button"
                                  onClick={() => { setInspectedUser(u); setInspectorTab('profile'); }}
                                  title="यूजर की पूरी प्रोफाइल, फॉर्म, दस्तावेज व UTR जांचें"
                                  className="px-2.5 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 text-slate-950 font-black rounded-xl text-xs inline-flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
                                >
                                  <Eye className="w-3.5 h-3.5 text-slate-950" />
                                  <span>प्रोफाइल</span>
                                </button>

                                {/* Quick Approve Button */}
                                {u.paymentStatus !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(u.userId)}
                                    title="1-क्लिक में पेमेंट अप्रूव करें"
                                    className="px-2 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1 transition cursor-pointer shadow-sm active:scale-95"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>अप्रूव</span>
                                  </button>
                                )}

                                {/* Quick Reject Button */}
                                {u.paymentStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    disabled={busyActionUserId === u.userId}
                                    onClick={() => openRejectModal({ userId: u.userId, fullName: u.fullName })}
                                    title="पेमेंट रिजेक्ट करें"
                                    className="px-2 py-1.5 bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold rounded-xl text-xs inline-flex items-center gap-1 transition cursor-pointer active:scale-95 disabled:opacity-50"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>रिजेक्ट</span>
                                  </button>
                                )}

                                {/* Downline Tree */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedGenealogyUserId(u.userId);
                                    setActiveTab('genealogy');
                                  }}
                                  title="डाउनलाइन नेटवर्क ट्री देखें"
                                  className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-400 rounded-xl transition cursor-pointer"
                                >
                                  <Network className="w-3.5 h-3.5" />
                                </button>

                                {/* Delete User */}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.userId, u.fullName)}
                                  title="यूजर हटाएं (Delete User)"
                                  className="p-1.5 bg-slate-900 hover:bg-red-950 border border-slate-700 hover:border-red-500/50 text-slate-400 hover:text-red-400 rounded-xl transition cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    });
                  })()
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: REFERRAL GENEALOGY NETWORK TREE (KIS USER KE NICHE KYA HAI) */}
      {/* ========================================================= */}
      {activeTab === 'genealogy' && (
        <div className="glass-card p-5 sm:p-7 rounded-3xl border border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Network className="w-5 h-5 text-amber-400" />
                <span>रेफरल नेटवर्क व डाउनलाइन ट्री (Genealogy Network Inspector)</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                किसी भी सदस्य का स्पॉन्सर कौन है, उसके नीचे कितने सदस्य जुड़े हैं और किसने कितना रेफरल किया — संपूर्ण विवरण।
              </p>
            </div>

            {/* Select User to Inspect */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-400 font-bold shrink-0">यूजर चुनें:</span>
              <select
                value={selectedGenealogyUserId || (usersList[0]?.userId || '')}
                onChange={(e) => setSelectedGenealogyUserId(e.target.value)}
                className="bg-slate-950 border border-amber-500/50 text-white rounded-xl px-3 py-2 text-xs outline-none focus:border-amber-400 font-mono transition cursor-pointer max-w-xs truncate"
              >
                {usersList.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.fullName} ({u.userId}) - {u.role}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Render Tree for Target User */}
          {(() => {
            const currentRootId = selectedGenealogyUserId || usersList[0]?.userId || '';
            const rootUser = usersList.find((u) => u.userId.toUpperCase() === currentRootId.toUpperCase()) || usersList[0];
            if (!rootUser) {
              return <div className="text-center text-xs text-slate-400 py-8">कोई यूजर उपलब्ध नहीं है।</div>;
            }

            const stats = getDownlineStats(rootUser.userId, usersList);
            const allDownlines = getAllDownlinesRecursive(rootUser.userId, usersList);
            const directList = getDirectDownlines(rootUser.userId, usersList);
            const rootPlan = getPlanById(rootUser.selectedPlanId);
            const sponsorUser = rootUser.sponsorId 
              ? usersList.find((u) => u.userId.toUpperCase() === rootUser.sponsorId?.toUpperCase())
              : null;

            return (
              <div className="space-y-6">
                {/* Stats Summary for this user */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-amber-500/30">
                    <span className="text-[10px] text-slate-400 block font-bold">डायरेक्ट सदस्य (L1)</span>
                    <div className="text-xl font-black text-amber-400 font-mono mt-0.5">{stats.directCount}</div>
                  </div>
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-sky-500/30">
                    <span className="text-[10px] text-slate-400 block font-bold">कुल टीम (All Levels)</span>
                    <div className="text-xl font-black text-sky-400 font-mono mt-0.5">{stats.totalDownlinesCount}</div>
                  </div>
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-emerald-500/30">
                    <span className="text-[10px] text-slate-400 block font-bold">सक्रिय सदस्य</span>
                    <div className="text-xl font-black text-emerald-400 font-mono mt-0.5">{stats.approvedCount}</div>
                  </div>
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-amber-500/30">
                    <span className="text-[10px] text-slate-400 block font-bold">पेंडिंग समीक्षा</span>
                    <div className="text-xl font-black text-amber-300 font-mono mt-0.5">{stats.pendingCount}</div>
                  </div>
                  <div className="p-3.5 bg-slate-950 rounded-2xl border border-green-500/40 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-emerald-300 block font-bold">वितरित इंसेंटिव</span>
                    <div className="text-xl font-black text-emerald-400 font-mono mt-0.5">₹{stats.totalEarningsApproved}</div>
                  </div>
                </div>

                {/* Root Member Card with Sponsor Info */}
                <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border-2 border-amber-400/80 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-amber-400 shrink-0">
                      <img src={rootUser.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-white text-base">{rootUser.fullName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-400 text-slate-950 font-black rounded-lg">
                          ROOT: {rootUser.userId}
                        </span>
                        <span className="text-[10px] text-slate-300 font-semibold">
                          {rootPlan.name} (₹{rootPlan.price})
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
                        <span>📱 {rootUser.mobileNumber}</span>
                        <span>•</span>
                        <span>
                          स्पॉन्सर: {sponsorUser ? (
                            <strong className="text-amber-300">{sponsorUser.fullName} ({sponsorUser.userId})</strong>
                          ) : rootUser.sponsorId ? (
                            <strong className="text-amber-300">{rootUser.sponsorId}</strong>
                          ) : (
                            <span className="text-slate-400">Direct Official Platform (Top)</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedFormUser(rootUser)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>फॉर्म विवरण</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImpersonateUser(rootUser)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>लाइव डैशबोर्ड</span>
                    </button>
                  </div>
                </div>

                {/* Level 1 & Downline Members Tree View */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-400" />
                      <span>{rootUser.fullName} के नीचे जुड़े सदस्य ({allDownlines.length}):</span>
                    </h4>
                    <span className="text-xs text-slate-400">
                      Direct: {directList.length} | Multi-Level: {allDownlines.length - directList.length}
                    </span>
                  </div>

                  {allDownlines.length === 0 ? (
                    <div className="p-8 bg-slate-950 rounded-2xl border border-slate-800 text-center text-slate-400 text-xs">
                      इस यूजर के नीचे वर्तमान में कोई डाउनलाइन सदस्य पंजीकृत नहीं है।
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {allDownlines.map((item) => {
                        const isDirect = item.level === 1;
                        return (
                          <div
                            key={item.user.userId}
                            className={`p-4 rounded-2xl border transition space-y-3 ${
                              isDirect 
                                ? 'bg-slate-950 border-amber-500/40 hover:border-amber-400' 
                                : 'bg-slate-950/70 border-slate-800 hover:border-sky-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                isDirect 
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' 
                                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              }`}>
                                Level {item.level} {isDirect ? '(Direct)' : `(Under: ${item.directSponsorName})`}
                              </span>

                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                                item.user.paymentStatus === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              }`}>
                                {item.user.paymentStatus.toUpperCase()}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                                <img src={item.user.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div className="overflow-hidden">
                                <div className="font-bold text-white text-xs truncate">{item.user.fullName}</div>
                                <div className="font-mono text-[10px] text-amber-400">{item.user.userId}</div>
                                <div className="text-[10px] text-slate-400">{item.planName} (₹{item.planPrice})</div>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-850 flex items-center justify-between text-xs">
                              <span className="text-[10px] text-slate-400">
                                इंसेंटिव: <strong className="text-emerald-400 font-mono">₹{isDirect ? item.instantPayout : Math.round(item.instantPayout * 0.2)}</strong>
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedFormUser(item.user)}
                                  className="px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 rounded-lg text-[10px] font-bold cursor-pointer"
                                  title="पंजीकरण फॉर्म"
                                >
                                  फॉर्म
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setImpersonateUser(item.user)}
                                  className="px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 rounded-lg text-[10px] font-bold cursor-pointer"
                                  title="लाइव डैशबोर्ड"
                                >
                                  डैशबोर्ड
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedGenealogyUserId(item.user.userId);
                                  }}
                                  className="p-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-lg cursor-pointer"
                                  title="इस सदस्य का नेटवर्क ट्री खोलें"
                                >
                                  <Network className="w-3.5 h-3.5 text-amber-400" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: AUDIT LOGS (USER NE KYA EDIT KIYA, KAB KIYA) */}
      {/* ========================================================= */}
      {activeTab === 'audit_logs' && (
        <div className="glass-card p-5 sm:p-7 rounded-3xl border border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <History className="w-5 h-5 text-purple-400" />
                <span>यूजर प्रोफाइल ऑडिट व एडिट हिस्ट्री (Profile Change Log)</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                यूजर ने अपनी प्रोफाइल (UPI ID, पता, मोबाइल, फोटो आदि) में क्या बदलाव किया, उसका समय और पिछला व नया मान।
              </p>
            </div>

            <div className="text-xs text-purple-300 font-bold bg-purple-500/10 px-3 py-1.5 rounded-xl border border-purple-500/30">
              Live Audit Tracking
            </div>
          </div>

          {/* Audit History Timeline */}
          {(() => {
            const allLogs: Array<{
              userId: string;
              userName: string;
              field: string;
              fieldLabelHi: string;
              oldValue?: string;
              newValue?: string;
              timestamp: string;
            }> = [];

            usersList.forEach((u) => {
              if (u.editHistory && Array.isArray(u.editHistory)) {
                u.editHistory.forEach((log) => {
                  allLogs.push({
                    userId: u.userId,
                    userName: u.fullName,
                    field: log.field,
                    fieldLabelHi: log.fieldLabelHi || log.field,
                    oldValue: log.oldValue,
                    newValue: log.newValue,
                    timestamp: log.timestamp,
                  });
                });
              }
            });

            // Sort newest first
            allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

            if (allLogs.length === 0) {
              return (
                <div className="p-8 text-center text-slate-400 text-xs bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <History className="w-8 h-8 mx-auto text-slate-600" />
                  <p>अभी तक किसी यूजर ने अपनी प्रोफाइल एडिट नहीं की है। जब भी कोई सदस्य विवरण बदलेगा, यहाँ स्वतः दर्ज हो जाएगा।</p>
                </div>
              );
            }

            return (
              <div className="space-y-3">
                {allLogs.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-purple-500/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{item.userName}</span>
                        <span className="font-mono text-[10px] text-amber-300 bg-slate-900 px-2 py-0.5 rounded border border-amber-500/30">
                          {item.userId}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          {item.fieldLabelHi} बदला गया
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs flex-wrap pt-1">
                        <span className="text-red-400 font-mono line-through bg-red-950/40 px-2 py-0.5 rounded border border-red-500/20">
                          पुराना: {item.oldValue || '(रिक्त)'}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="text-emerald-400 font-mono font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                          नया: {item.newValue || '(रिक्त)'}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 shrink-0 font-mono">
                      {new Date(item.timestamp).toLocaleString('hi-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB: PRIVATE CHAT MESSENGER (DIRECT 1-ON-1 WITH USERS)   */}
      {/* ========================================================= */}
      {activeTab === 'private_chat' && (
        <div className="glass-card p-5 sm:p-7 rounded-3xl border border-slate-800 space-y-5 animate-fadeIn">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-sky-400" />
                <span>डायरेक्ट प्राइवेट मैसेंजर (Direct User Messenger)</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                यहाँ से किसी भी पंजीकृत छात्र/सदस्य को सीधा व्यक्तिगत संदेश, फोटो, वीडियो (YouTube/Direct) व लिंक भेजें।
              </p>
            </div>
            <span className="text-xs text-sky-300 font-bold bg-sky-500/10 px-3 py-1.5 rounded-xl border border-sky-500/30">
              Admin to User Direct Channel
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Col: Users Thread Selector */}
            <div className="lg:col-span-4 bg-slate-950/80 rounded-2xl border border-slate-800 p-3 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="सदस्य का नाम, ID या Username..."
                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-sky-400"
                />
              </div>

              <div className="max-h-[500px] overflow-y-auto space-y-1.5 pr-1">
                {usersList
                  .filter((u) => {
                    const q = searchQuery.toLowerCase();
                    return (
                      u.fullName.toLowerCase().includes(q) ||
                      u.userId.toLowerCase().includes(q) ||
                      (u.username && u.username.toLowerCase().includes(q))
                    );
                  })
                  .map((u) => {
                    const isSelected = selectedChatUserId === u.userId;
                    return (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => setSelectedChatUserId(u.userId)}
                        className={`w-full p-2.5 rounded-xl text-left transition flex items-center gap-3 cursor-pointer ${
                          isSelected
                            ? 'bg-sky-500/20 border border-sky-400/60 shadow-md'
                            : 'bg-slate-900/60 hover:bg-slate-850 border border-slate-800/80'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shrink-0">
                          <img src={u.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <strong className="text-white text-xs truncate block">{u.fullName}</strong>
                            <span className="text-[10px] text-amber-400 font-mono font-bold shrink-0">{u.userId}</span>
                          </div>
                          <div className="text-[11px] text-sky-400 font-mono truncate">
                            @{u.username || u.userId.toLowerCase()}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Right Col: Active Messenger */}
            <div className="lg:col-span-8">
              {(() => {
                const activeTargetId = selectedChatUserId || (usersList.length > 0 ? usersList[0].userId : '');
                const targetUser = usersList.find((u) => u.userId === activeTargetId);

                if (!activeTargetId || !targetUser) {
                  return (
                    <div className="p-12 text-center text-slate-400 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                      <MessageCircle className="w-8 h-8 text-slate-600 mx-auto" />
                      <p className="text-xs">बातचीत शुरू करने के लिए बाएँ से किसी भी सदस्य का चयन करें।</p>
                    </div>
                  );
                }

                return (
                  <React.Suspense fallback={null}>
                    <PrivateChatMessenger
                      userId={activeTargetId}
                      targetUserName={targetUser.fullName}
                      currentRole="admin"
                      adminName="IOIS Official Admin"
                    />
                  </React.Suspense>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HELP TICKETS */}
      {activeTab === 'tickets' && (
        <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            <span>उपयोगकर्ता सहायता अनुरोध (User Helpdesk Tickets)</span>
          </h3>

          <div className="space-y-3">
            {ticketsList.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">कोई सहायता टिकट दर्ज नहीं है।</p>
            ) : (
              ticketsList.map((t) => (
                <div key={t.id} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white text-sm">{t.subject}</span>
                      <div className="text-[10px] text-slate-400">
                        प्रेषक: <strong className="text-amber-400">{t.userName}</strong> (ID: {t.userId} • Phone: {t.userMobile})
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                      t.status === 'resolved' 
                        ? 'bg-emerald-500/20 text-emerald-400' 
                        : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {t.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    {t.description}
                  </p>

                  {/* Attachments if any */}
                  {t.attachmentUrl && (
                    <div className="flex items-center gap-2">
                      <img src={t.attachmentUrl} alt="Attached" className="w-16 h-16 rounded-lg object-cover border border-slate-700" />
                      <a href={t.attachmentUrl} target="_blank" rel="noopener noreferrer" className="text-sky-400 underline text-[11px]">
                        फ़ाइल बड़े रूप में देखें →
                      </a>
                    </div>
                  )}

                  {t.googleDriveAttachmentLink && (
                    <div className="text-[11px] text-sky-400 flex items-center gap-1">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <a href={t.googleDriveAttachmentLink} target="_blank" rel="noopener noreferrer" className="underline">
                        Google Drive फ़ाइल लिंक खोलें →
                      </a>
                    </div>
                  )}

                  {/* Admin Reply */}
                  {t.adminReply ? (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-emerald-300">
                      <strong className="block text-[10px] text-amber-400 mb-1">भेजा गया जवाब:</strong>
                      {t.adminReply}
                    </div>
                  ) : (
                    <div className="pt-2">
                      {replyTicketId === t.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={adminReplyText}
                            onChange={(e) => setAdminReplyText(e.target.value)}
                            placeholder="यूजर को अपना जवाब लिखें..."
                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl p-2.5 text-xs outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSendTicketReply(t.id)}
                              className="px-4 py-1.5 bg-emerald-500 text-slate-950 font-black rounded-lg text-xs cursor-pointer"
                            >
                              जवाब भेजें व क्लोज करें
                            </button>
                            <button
                              onClick={() => setReplyTicketId(null)}
                              className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs cursor-pointer"
                            >
                              रद्द करें
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setReplyTicketId(t.id);
                            setAdminReplyText('');
                          }}
                          className="px-3 py-1.5 bg-sky-500/20 text-sky-300 border border-sky-500/40 rounded-lg text-xs font-bold hover:bg-sky-500/30 cursor-pointer"
                        >
                          जवाब लिखें (Reply to User)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: AI BOT KNOWLEDGE BASE & TRAINING */}
      {activeTab === 'ai_bot' && (
        <React.Suspense fallback={null}>
          <AiKnowledgeManager />
        </React.Suspense>
      )}

      {/* TAB 6: 15-QUESTION INTERVIEWS */}
      {activeTab === 'interviews' && (
        <React.Suspense fallback={null}>
          <InterviewListManager />
        </React.Suspense>
      )}

      {/* ========================================================================= */}
      {/* MASTER USER PROFILE INSPECTOR MODAL (संपूर्ण प्रोफाइल समीक्षा प्रणाली)     */}
      {/* ========================================================================= */}
      {inspectedUser && (() => {
        const plan = getPlanById(inspectedUser.selectedPlanId);
        const sponsor = inspectedUser.sponsorId
          ? usersList.find((u) => u.userId.toUpperCase() === inspectedUser.sponsorId?.toUpperCase())
          : null;
        const stats = getDownlineStats(inspectedUser.userId, usersList);
        const directList = getDirectDownlines(inspectedUser.userId, usersList);

        return (
          <div className="fixed inset-0 z-[75] flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto animate-fadeIn">
            <div className="bg-slate-900 border-2 border-amber-500/50 w-full max-w-5xl rounded-3xl p-5 sm:p-7 shadow-[0_20px_70px_rgba(245,158,11,0.25)] relative text-white space-y-5 my-4 max-h-[94vh] overflow-y-auto">
              
              {/* Executive Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-amber-400 bg-slate-950 shadow-xl">
                      <img src={inspectedUser.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-slate-950 border border-amber-400">
                      <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xl sm:text-2xl font-black text-white">{inspectedUser.fullName}</h3>
                      <span className={`px-3 py-0.5 rounded-full text-xs font-black flex items-center gap-1 ${
                        inspectedUser.paymentStatus === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : inspectedUser.paymentStatus === 'pending'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-red-500/20 text-red-400 border border-red-500/40'
                      }`}>
                        {inspectedUser.paymentStatus === 'approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {inspectedUser.paymentStatus === 'pending' && <Clock className="w-3.5 h-3.5" />}
                        {inspectedUser.paymentStatus === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                        <span>{inspectedUser.paymentStatus.toUpperCase()}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-slate-300 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(inspectedUser.userId);
                          setCopiedInspectId(true);
                          setTimeout(() => setCopiedInspectId(false), 2000);
                        }}
                        className="font-mono text-amber-300 font-black bg-slate-950 px-2.5 py-1 rounded-lg border border-amber-500/40 flex items-center gap-1 hover:bg-slate-900 cursor-pointer"
                        title="ID कॉपी करें"
                      >
                        <span>User ID: {inspectedUser.userId}</span>
                        {copiedInspectId ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-amber-400" />}
                      </button>

                      <span className="bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-slate-200 font-bold">
                        {plan.name} (₹{plan.price})
                      </span>

                      <span className="text-slate-400">
                        रजिस्ट्रेशन: {new Date(inspectedUser.createdAt).toLocaleDateString('hi-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setInspectedUser(null)}
                  className="p-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer self-start sm:self-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Fast Action Buttons Bar */}
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  {inspectedUser.paymentStatus !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(inspectedUser.userId)}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>✓ पेमेंट अप्रूव करें (APPROVE)</span>
                    </button>
                  )}

                  {inspectedUser.paymentStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyActionUserId === inspectedUser.userId}
                      onClick={() => openRejectModal({ userId: inspectedUser.userId, fullName: inspectedUser.fullName })}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase rounded-xl flex items-center gap-1.5 transition cursor-pointer active:scale-95 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>✕ रिजेक्ट करें (REJECT)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChatUserId(inspectedUser.userId);
                      setActiveTab('private_chat');
                      setInspectedUser(null);
                      setPopupTabResult(null);
                    }}
                    className="px-3.5 py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md"
                    title="इस यूजर को प्राइवेट चैट, फोटो, वीडियो या लिंक भेजें"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>💬 प्राइवेट चैट</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openAdminEditUser(inspectedUser)}
                    className="px-3.5 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md"
                    title="एडमिन द्वारा प्रोफाइल, पासवर्ड व प्लान एडिट करें"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>✏️ प्रोफाइल एडिट</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setImpersonateUser(inspectedUser);
                      setInspectedUser(null);
                    }}
                    className="px-3.5 py-2 bg-sky-900/80 hover:bg-sky-800 border border-sky-400/50 text-sky-200 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                    <span>लाइव स्टूडेंट डैशबोर्ड</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGenealogyUserId(inspectedUser.userId);
                      setActiveTab('genealogy');
                      setInspectedUser(null);
                      setPopupTabResult(null);
                    }}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-850 border border-amber-500/40 text-amber-300 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Network className="w-3.5 h-3.5 text-amber-400" />
                    <span>डाउनलाइन ट्री</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteUser(inspectedUser.userId, inspectedUser.fullName)}
                  className="px-3 py-2 bg-slate-900 hover:bg-red-950 border border-slate-700 hover:border-red-500/50 text-slate-400 hover:text-red-300 font-bold text-xs rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>यूजर हटाएं</span>
                </button>
              </div>

              {/* Inspector Sub-Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setInspectorTab('profile')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inspectorTab === 'profile'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>1. व्यक्तिगत विवरण</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('contact')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inspectorTab === 'contact'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>2. संपर्क व टेलीग्राम</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('payment')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inspectorTab === 'payment'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>3. पेमेंट रसीद व UTR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('team')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    inspectorTab === 'team'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>4. टीम व स्पॉन्सर</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectorTab('audit')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer col-span-2 sm:col-span-1 ${
                    inspectorTab === 'audit'
                      ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>5. एडिट हिस्ट्री</span>
                </button>
              </div>

              {/* Sub-Tab 1: Personal Information */}
              {inspectorTab === 'profile' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Executive Credentials Card (Clear Text Password & Username) */}
                  <div className="p-4 bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-950 rounded-2xl border-2 border-amber-500/50 space-y-3">
                    <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
                      <span className="text-amber-400 text-xs font-black uppercase flex items-center gap-1.5">
                        <Key className="w-4 h-4 text-amber-400" />
                        <span>लॉगिन क्रेडेंशियल्स व यूजरनेम (Login Credentials & Password)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => openAdminEditUser(inspectedUser)}
                        className="text-[11px] font-bold text-amber-300 hover:text-white underline cursor-pointer"
                      >
                        पासवर्ड / विवरण बदलें →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">User ID (सिस्टम कोड):</span>
                        <div className="flex items-center justify-between mt-1">
                          <strong className="text-amber-300 font-mono text-sm font-black">{inspectedUser.userId}</strong>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(inspectedUser.userId);
                              setCopiedInspectId(true);
                              setTimeout(() => setCopiedInspectId(false), 2000);
                            }}
                            className="text-[10px] text-amber-400 hover:underline cursor-pointer"
                          >
                            {copiedInspectId ? '✓ कॉपी हुआ' : 'कॉपी'}
                          </button>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-950 rounded-xl border border-sky-500/40">
                        <span className="text-sky-300 block text-[10px] font-bold">कस्टम Telegram-स्टाइल @Username:</span>
                        <strong className="text-white font-mono text-sm block mt-1">
                          @{inspectedUser.username || inspectedUser.userId.toLowerCase()}
                        </strong>
                      </div>

                      <div className="p-3 bg-slate-950 rounded-xl border-2 border-emerald-500/50">
                        <span className="text-emerald-400 block text-[10px] font-black uppercase">🔐 लॉगिन पासवर्ड (USER PASSWORD):</span>
                        <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                          {renderUserPasswordBadge(inspectedUser, false)}
                          {isPasswordVaultUnlocked && (
                            <button
                              type="button"
                              onClick={lockPasswordVault}
                              className="text-[10px] text-slate-400 hover:text-white underline font-bold cursor-pointer"
                            >
                              लॉक करें
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                    <h4 className="font-black text-amber-400 text-xs uppercase flex items-center gap-2 border-b border-slate-800 pb-2">
                      <Users className="w-4 h-4" />
                      <span>मूल व्यक्तिगत व पारिवारिक विवरण (Personal Records)</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">आवेदक का पूरा नाम:</span>
                        <strong className="text-white text-sm">{inspectedUser.fullName}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">पिता / पति का नाम:</span>
                        <strong className="text-white">{inspectedUser.fatherOrHusbandName || 'उपलब्ध नहीं'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">माता का नाम:</span>
                        <strong className="text-white">{inspectedUser.motherName || 'उपलब्ध नहीं'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">जन्मतिथि (DOB):</span>
                        <strong className="text-white">{inspectedUser.dob || 'उपलब्ध नहीं'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">जेंडर (Gender):</span>
                        <strong className="text-white">{inspectedUser.gender || 'उपलब्ध नहीं'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">शैक्षणिक योग्यता:</span>
                        <strong className="text-white">{inspectedUser.qualification || 'उपलब्ध नहीं'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">आधार संख्या (मास्क्ड):</span>
                        <strong className="text-amber-300 font-mono">{inspectedUser.aadhaarNumber || 'XXXX-XXXX-****'}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">आधिकारिक रोल:</span>
                        <strong className="text-sky-300">{inspectedUser.role}</strong>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">पंजीकरण समय:</span>
                        <strong className="text-slate-200">{new Date(inspectedUser.createdAt).toLocaleString('hi-IN')}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Tab 2: Contact, Telegram & Address */}
              {inspectorTab === 'contact' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                    <h4 className="font-black text-sky-400 text-xs uppercase flex items-center gap-2 border-b border-slate-800 pb-2">
                      <Phone className="w-4 h-4" />
                      <span>संपर्क माध्यम व भौगोलिक पता (Contact & Address Details)</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                      {/* Mobile */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                        <span className="text-slate-400 block text-[10px]">मोबाइल नंबर:</span>
                        <strong className="text-white font-mono text-base block">{inspectedUser.mobileNumber}</strong>
                        <div className="flex items-center gap-2 pt-1">
                          <a
                            href={`tel:${inspectedUser.mobileNumber}`}
                            className="px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3" />
                            <span>कॉल करें</span>
                          </a>
                          <a
                            href={`https://wa.me/91${inspectedUser.mobileNumber.replace(/\D/g, '').slice(-10)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg text-[10px] font-bold border border-green-500/30 flex items-center gap-1"
                          >
                            <span>WhatsApp चैट</span>
                          </a>
                        </div>
                      </div>

                      {/* Telegram Username */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-sky-500/40 space-y-2">
                        <span className="text-sky-400 block text-[10px] font-black uppercase">Telegram Username या Link:</span>
                        {inspectedUser.telegramUsername ? (
                          <>
                            <strong className="text-sky-300 font-mono text-sm block">{inspectedUser.telegramUsername}</strong>
                            <a
                              href={`https://t.me/${inspectedUser.telegramUsername.replace('@', '').replace('https://t.me/', '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-black rounded-lg text-[11px] transition"
                            >
                              <Send className="w-3 h-3" />
                              <span>टेलीग्राम खोलें →</span>
                            </a>
                          </>
                        ) : (
                          <span className="text-slate-400 italic text-xs block">यूजर द्वारा दर्ज नहीं किया गया (ऐच्छिक)</span>
                        )}
                      </div>

                      {/* Email */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                        <span className="text-slate-400 block text-[10px]">ईमेल पता:</span>
                        <strong className="text-white text-xs block break-all">{inspectedUser.email}</strong>
                        <a
                          href={`mailto:${inspectedUser.email}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-850 hover:bg-slate-800 text-amber-300 rounded-lg text-[10px] font-bold border border-slate-700"
                        >
                          <Mail className="w-3 h-3" />
                          <span>ईमेल भेजें</span>
                        </a>
                      </div>

                      {/* Full Address */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 sm:col-span-2">
                        <span className="text-slate-400 block text-[10px]">स्थायी पता:</span>
                        <strong className="text-white text-xs block leading-relaxed">{inspectedUser.address || 'उपलब्ध नहीं'}</strong>
                      </div>

                      {/* District & State */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">जिला, राज्य व पिनकोड:</span>
                        <strong className="text-white text-xs block">
                          {inspectedUser.district || 'N/A'}, {inspectedUser.state || 'N/A'} - {inspectedUser.pincode || ''}
                        </strong>
                      </div>

                      {/* Emergency Contact */}
                      <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 block text-[10px]">आपातकालीन संपर्क:</span>
                        <strong className="text-amber-300 font-mono text-xs block">{inspectedUser.emergencyContact || 'उपलब्ध नहीं'}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Tab 3: Payment Proof, UTR & Verification */}
              {inspectorTab === 'payment' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    
                    {/* Left: UTR & Plan Info */}
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                      <h4 className="font-black text-emerald-400 text-xs uppercase flex items-center gap-2 border-b border-slate-800 pb-2">
                        <CreditCard className="w-4 h-4" />
                        <span>पेमेंट विवरण व 12-अंकों का UTR नंबर</span>
                      </h4>

                      <div className="space-y-2.5 text-xs">
                        <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                          <span className="text-slate-400">चयनित प्लान:</span>
                          <strong className="text-white font-bold">{plan.name} (Code: {plan.code})</strong>
                        </div>

                        <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                          <span className="text-slate-400">सदस्यता शुल्क:</span>
                          <strong className="text-emerald-400 font-mono font-black text-sm">₹{plan.price}</strong>
                        </div>

                        <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                          <span className="text-slate-400">रेफरल इंसेंटिव दर:</span>
                          <strong className="text-amber-400 font-bold">{plan.percentage}% (₹{plan.instantPayout} प्रति रेफरल)</strong>
                        </div>

                        <div className="p-3 bg-slate-900 rounded-xl border-2 border-emerald-500/40 space-y-1">
                          <span className="text-slate-400 block text-[10px] font-bold">12-अंकों का UPI UTR नंबर:</span>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-base font-black text-emerald-400 select-all">
                              {inspectedUser.paymentUtr || 'दर्ज नहीं किया गया'}
                            </span>
                            {inspectedUser.paymentUtr && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(inspectedUser.paymentUtr || '');
                                  setCopiedInspectUtr(true);
                                  setTimeout(() => setCopiedInspectUtr(false), 2000);
                                }}
                                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-[10px] flex items-center gap-1 transition cursor-pointer"
                              >
                                {copiedInspectUtr ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedInspectUtr ? 'कॉपी हुआ' : 'कॉपी UTR'}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                          <span className="text-slate-400">पेआउट UPI आईडी:</span>
                          <strong className="text-amber-300 font-mono">{inspectedUser.payoutUpi || 'सेट नहीं'}</strong>
                        </div>

                        <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                          <span className="text-slate-400">सत्यापन स्थिति:</span>
                          <strong className="text-white font-bold">{inspectedUser.paymentStatus.toUpperCase()}</strong>
                        </div>

                        {inspectedUser.verifiedAt && (
                          <div className="flex justify-between items-center p-2.5 bg-slate-900 rounded-xl border border-slate-850">
                            <span className="text-slate-400">सत्यापन दिनांक:</span>
                            <strong className="text-slate-200">{new Date(inspectedUser.verifiedAt).toLocaleString('hi-IN')}</strong>
                          </div>
                        )}
                      </div>

                      {/* Rejection input box */}
                      <div className="pt-2 border-t border-slate-800 space-y-2">
                        <label className="block text-[11px] font-bold text-slate-300">
                          रिजेक्शन का कारण (यदि रिजेक्ट कर रहे हों):
                        </label>
                        <input
                          type="text"
                          value={rejectReasonInput}
                          onChange={(e) => setRejectReasonInput(e.target.value)}
                          placeholder="उदा. UTR मिसमैच / फर्जी स्क्रीनशॉट"
                          className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleApprove(inspectedUser.userId)}
                            className="py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>अप्रूव करें</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(inspectedUser.userId, rejectReasonInput)}
                            className="py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>रिजेक्ट करें</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Right: Payment Screenshot */}
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-300">अपलोड किया गया पेमेंट स्क्रीनशॉट:</span>
                          {inspectedUser.paymentScreenshotUrl && (
                            <a
                              href={inspectedUser.paymentScreenshotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-amber-400 hover:text-amber-300 text-xs font-bold flex items-center gap-1 underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>फुल स्क्रीन खोलें</span>
                            </a>
                          )}
                        </div>

                        {inspectedUser.paymentScreenshotUrl ? (
                          <div className="max-h-80 overflow-hidden rounded-2xl border-2 border-amber-400/40 bg-slate-900 flex items-center justify-center p-2 shadow-inner">
                            <img
                              src={inspectedUser.paymentScreenshotUrl}
                              alt="Payment Proof"
                              className="max-h-72 object-contain rounded-xl"
                            />
                          </div>
                        ) : (
                          <div className="p-8 bg-slate-900 rounded-xl text-center text-slate-400 text-xs border border-slate-800">
                            सीधा इमेज स्क्रीनशॉट अपलोड नहीं किया गया।
                          </div>
                        )}
                      </div>

                      {inspectedUser.googleDrivePaymentLink && (
                        <div className="p-3 bg-sky-950/60 border border-sky-500/40 rounded-xl text-xs flex items-center justify-between mt-2">
                          <span className="text-sky-300 font-bold">Google Drive लिंक (25MB+ फ़ाइल):</span>
                          <a
                            href={inspectedUser.googleDrivePaymentLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-sky-500 text-slate-950 font-black px-3 py-1 rounded-lg hover:bg-sky-400 transition"
                          >
                            Drive में खोलें →
                          </a>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}

              {/* Sub-Tab 4: Team Downlines & Sponsor */}
              {inspectorTab === 'team' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Sponsor Card */}
                  <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between flex-wrap gap-3">
                    <div>
                      <span className="text-slate-400 text-xs block">इस यूजर का स्पॉन्सर (Referrer):</span>
                      <strong className="text-amber-300 text-sm font-mono">
                        {sponsor ? `${sponsor.fullName} (${sponsor.userId})` : inspectedUser.sponsorId || 'Direct Official Platform (Top)'}
                      </strong>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 text-[10px] block">डायरेक्ट (L1):</span>
                        <span className="font-bold text-amber-400 font-mono text-sm">{stats.directCount}</span>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 text-[10px] block">कुल टीम:</span>
                        <span className="font-bold text-sky-400 font-mono text-sm">{stats.totalDownlinesCount}</span>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 text-[10px] block">सक्रिय सदस्य:</span>
                        <span className="font-bold text-emerald-400 font-mono text-sm">{stats.approvedCount}</span>
                      </div>
                      <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-slate-400 text-[10px] block">कमाई इंसेंटिव:</span>
                        <span className="font-bold text-emerald-400 font-mono text-sm">₹{stats.totalEarningsApproved}</span>
                      </div>
                    </div>
                  </div>

                  {/* Direct Downlines List */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      <span>{inspectedUser.fullName} के डायरेक्ट रेफरल्स ({directList.length}):</span>
                    </h4>

                    {directList.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 bg-slate-950 rounded-2xl border border-slate-800">
                        वर्तमान में कोई डायरेक्ट डाउनलाइन सदस्य पंजीकृत नहीं है।
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {directList.map((m) => {
                          const mPlan = getPlanById(m.selectedPlanId);
                          return (
                            <div key={m.userId} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 shrink-0">
                                <img src={m.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt="" className="w-full h-full object-cover" />
                              </div>
                              <div className="min-w-0 flex-1 text-xs">
                                <div className="font-bold text-white truncate">{m.fullName}</div>
                                <div className="text-[10px] text-amber-300 font-mono">{m.userId} • {mPlan.name}</div>
                              </div>
                              <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                                m.paymentStatus === 'approved' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                              }`}>
                                {m.paymentStatus === 'approved' ? 'सत्यापित' : 'पेंडिंग'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Sub-Tab 5: Profile Edit History / Audit Log */}
              {inspectorTab === 'audit' && (
                <div className="space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                      <History className="w-4 h-4 text-purple-400" />
                      <span>प्रोफाइल एडिट ऑडिट लॉग्स:</span>
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      कुल रिकॉर्ड: {inspectedUser.editHistory?.length || 0}
                    </span>
                  </div>

                  {(!inspectedUser.editHistory || inspectedUser.editHistory.length === 0) ? (
                    <div className="p-8 text-center text-xs text-slate-400 bg-slate-950 rounded-2xl border border-slate-800">
                      इस यूजर ने पंजीकरण के पश्चात प्रोफाइल में कोई बदलाव नहीं किया है।
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {inspectedUser.editHistory.map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-purple-300">{item.fieldLabelHi || item.field}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(item.timestamp).toLocaleString('hi-IN')}
                            </span>
                          </div>
                          <div className="text-[11px] flex items-center gap-2 pt-0.5">
                            <span className="text-red-400 line-through">पहले: {item.oldValue || '(रिक्त)'}</span>
                            <span>→</span>
                            <span className="text-emerald-400 font-bold">नया: {item.newValue || '(रिक्त)'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs">
                <span className="text-slate-400">
                  IOIS मास्टर एडमिन सत्यापन प्रणाली • 100% ऑडिट सुरक्षित
                </span>
                <button
                  type="button"
                  onClick={() => setInspectedUser(null)}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition cursor-pointer"
                >
                  निरीक्षण समाप्त करें (बंद करें)
                </button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* MODAL 2: LIVE USER DASHBOARD INSPECTION (IMPERSONATION) */}
      {/* ========================================================= */}
      {impersonateUser && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-2 sm:p-4 bg-slate-950/90 backdrop-blur-md overflow-y-auto animate-fadeIn">
          <div className="bg-slate-900 border-2 border-sky-500/50 w-full max-w-5xl rounded-3xl p-4 sm:p-6 shadow-2xl relative text-white space-y-4 my-4 max-h-[94vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40">
                  <UserCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    लाइव स्टूडेंट डैशबोर्ड प्रीव्यू: <span className="text-amber-400">{impersonateUser.fullName}</span> ({impersonateUser.userId})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    एडमिन व्यू: यह छात्र अपने डैशबोर्ड में क्या देख रहा है, उसका लाइव सटीक प्रीव्यू।
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setImpersonateUser(null)}
                className="p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Embedded Live Student Referral Hub for this user */}
            <div className="p-1">
              <React.Suspense fallback={null}>
                <StudentReferralHub user={impersonateUser} />
              </React.Suspense>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setImpersonateUser(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
              >
                प्रीव्यू बंद करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: SINGLE USER PROFILE EDIT HISTORY POPUP */}
      {/* ========================================================= */}
      {selectedAuditUser && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border-2 border-purple-500/50 w-full max-w-lg rounded-3xl p-6 shadow-2xl relative text-white space-y-4 max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setSelectedAuditUser(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <History className="w-5 h-5 text-purple-400" />
              <div>
                <h3 className="text-base font-black text-white">
                  एडिट हिस्ट्री: {selectedAuditUser.fullName}
                </h3>
                <span className="font-mono text-xs text-amber-300">ID: {selectedAuditUser.userId}</span>
              </div>
            </div>

            {(!selectedAuditUser.editHistory || selectedAuditUser.editHistory.length === 0) ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-950 rounded-2xl border border-slate-800">
                इस यूजर ने रजिस्ट्रेशन के बाद अपनी प्रोफाइल में कोई बदलाव नहीं किया है।
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedAuditUser.editHistory.map((item, idx) => (
                  <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-300">{item.fieldLabelHi || item.field}</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(item.timestamp).toLocaleString('hi-IN')}
                      </span>
                    </div>
                    <div className="text-[11px] flex items-center gap-2 pt-0.5">
                      <span className="text-red-400 line-through">पहले: {item.oldValue || '(रिक्त)'}</span>
                      <span>→</span>
                      <span className="text-emerald-400 font-bold">नया: {item.newValue || '(रिक्त)'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAuditUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs"
              >
                बंद करें
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN DIRECT PROFILE EDIT MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-[90] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="glass-card-gold p-6 rounded-3xl border-2 border-amber-500/50 max-w-xl w-full space-y-4 shadow-2xl animate-scaleUp my-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-white">
                    एडमिन द्वारा यूजर प्रोफाइल एडिट करें
                  </h3>
                  <span className="text-[11px] font-mono text-amber-300">User ID: {editingUser.userId}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {adminEditSuccess && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-500/60 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{adminEditSuccess}</span>
              </div>
            )}

            {adminEditError && (
              <div className="p-3 bg-rose-950/80 border border-rose-500/60 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{adminEditError}</span>
              </div>
            )}

            <form onSubmit={handleSaveAdminUserEdit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Name */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">पूरा नाम:</label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                {/* Custom Unique Login Username */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">यूनिक लॉगिन @Username (Unique):</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-slate-400 font-mono font-bold pointer-events-none">@</span>
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="उदा. rohit_kumar"
                      className={`w-full bg-slate-900 border text-sky-300 font-mono lowercase rounded-xl pl-7 pr-8 py-2 outline-none ${
                        editUsernameStatus.available === false
                          ? 'border-red-500 focus:border-red-400'
                          : 'border-slate-700 focus:border-sky-400'
                      }`}
                    />
                    {editUsernameStatus.checking && (
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin absolute right-2.5 top-2.5" />
                    )}
                  </div>
                  {editUsernameStatus.msg && (
                    <p
                      className={`text-[10.5px] mt-1 font-bold ${
                        editUsernameStatus.available ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {editUsernameStatus.msg}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="block text-amber-300 font-bold mb-1">नया लॉगिन पासवर्ड (बदलना हो तो लिखें):</label>
                  <input
                    type="text"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="पासवर्ड बदलने हेतु नया पासवर्ड लिखें (खाली = अपरिवर्तित)"
                    className="w-full bg-slate-900 border-2 border-amber-500/60 focus:border-amber-400 text-amber-300 font-mono font-bold rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                {/* Mobile */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">मोबाइल नंबर:</label>
                  <input
                    type="tel"
                    required
                    value={editMobile}
                    onChange={(e) => setEditMobile(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">ईमेल:</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                {/* Payout UPI */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">पेआउट UPI आईडी:</label>
                  <input
                    type="text"
                    value={editPayoutUpi}
                    onChange={(e) => setEditPayoutUpi(e.target.value)}
                    placeholder="उदा. 9876543210@paytm"
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white font-mono rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                {/* Plan */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">चयनित प्लान:</label>
                  <select
                    value={editPlanId}
                    onChange={(e) => setEditPlanId(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 py-2 outline-none cursor-pointer"
                  >
                    <option value={FREE_GAMER_PLAN.id}>
                      {FREE_GAMER_PLAN.name} — ₹0 (Free Gamer Pass)
                    </option>
                    {PLANS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{p.price} ({p.percentage}%)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status */}
                <div>
                  <label className="block text-slate-300 font-bold mb-1">अकाउंट स्थिति:</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 py-2 outline-none cursor-pointer"
                  >
                    <option value="approved">स्वीकृत (Approved)</option>
                    <option value="pending">समीक्षाधीन (Pending)</option>
                    <option value="rejected">रिजेक्ट (Rejected)</option>
                  </select>
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-slate-300 font-bold mb-1">सदस्यता रोल / पद:</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl px-3 py-2 outline-none cursor-pointer"
                >
                  <option value="Verified Elite Member">Verified Elite Member</option>
                  <option value="Active Digital Learner">Active Digital Learner</option>
                  <option value="Official Youth Reseller">Official Youth Reseller</option>
                  <option value="Supreme Master Partner">Supreme Master Partner</option>
                  <option value="Student Ambassador">Student Ambassador</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdminEdit}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-black text-xs hover:from-amber-300 shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingAdminEdit ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>बदलाव सुरक्षित करें</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Celebration & Home/Dashboard Popup Live Preview */}
      {showPopupPreview && (
        <AdminHomePhotoPopup
          onNavigate={() => {}}
          forceShowForPreview={true}
          focusPhotoId={previewFocusPhotoId}
          onPreviewClosed={() => {
            setShowPopupPreview(false);
            setPreviewFocusPhotoId(null);
          }}
          location="preview"
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 9: TWIN TWO-BUTTON SLIDER & CELEBRATION POPUP MANAGER                 */}
      {/* ========================================================================= */}
      {activeTab === 'sliders' && (
        <div className="space-y-6">
          {/* TWIN DUAL SLIDER ACTION BUTTONS */}
          <div className="glass-card p-4 sm:p-6 rounded-3xl border-2 border-amber-500/50 bg-slate-950/95 space-y-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-500/40">
                <Sliders className="w-3 h-3 text-amber-400" />
                <span>2-BUTTON SLIDER &amp; CELEBRATION POPUP CONTROL</span>
              </span>
              <h3 className="text-base sm:text-xl font-black text-white">
                स्लाइडर 1 (बैनर स्लाइडर) और स्लाइडर 2 (सेलिब्रेशन व पॉपअप इफ़ेक्ट)
              </h3>
              <p className="text-xs text-slate-300">
                नीचे दिए गए दोनों स्लाइडर बटन एक समान डिज़ाइन में हैं: <strong>पहला बटन</strong> वेबसाइट का स्लाइडर बैनर संभालता है और <strong>दूसरा बटन</strong> Congratulations &amp; Celebration Effect + Cut (✕) बटन वाला लाइव पॉपअप सिस्टम खोलता है।
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* SLIDER BUTTON 1 */}
              <button
                type="button"
                onClick={() => setActiveSliderButton('slider1')}
                className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-3 active:scale-[0.99] ${
                  activeSliderButton === 'slider1'
                    ? 'bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-500/25 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.3)]'
                    : 'bg-slate-900/90 border-slate-700 hover:border-amber-500/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                      स्लाइडर बटन 1 • CAROUSEL SLIDER
                    </span>
                    <strong className="text-sm font-black text-white block truncate">
                      होमपेज बैनर स्लाइडर लगाएं
                    </strong>
                    <span className="text-[11px] text-slate-300 block truncate">
                      सक्रिय स्लाइड्स: {sliderList.filter(s => s.active).length} / {sliderList.length}
                    </span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                  activeSliderButton === 'slider1' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}>
                  {activeSliderButton === 'slider1' ? 'चयनित ✓' : 'खोलें'}
                </span>
              </button>

              {/* SLIDER BUTTON 2 (TWIN STYLE -> CONNECTED TO POP & CELEBRATION EFFECT + CUT BUTTON) */}
              <button
                type="button"
                onClick={() => setActiveSliderButton('slider2')}
                className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center justify-between gap-3 active:scale-[0.99] ${
                  activeSliderButton === 'slider2'
                    ? 'bg-gradient-to-r from-amber-500/25 via-rose-500/15 to-amber-500/25 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.3)]'
                    : 'bg-slate-900/90 border-slate-700 hover:border-amber-500/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-rose-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                    <PartyPopper className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                      स्लाइडर बटन 2 • POP + CELEBRATION
                    </span>
                    <strong className="text-sm font-black text-white block truncate">
                      पॉपअप व सेलिब्रेशन इफ़ेक्ट लगाएं
                    </strong>
                    <span className="text-[11px] text-slate-300 block truncate">
                      सक्रिय पॉपअप: {popupPhotos.filter(p => isPopupSlotConfigured(p)).length}/7 (Cut बटन सहित)
                    </span>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                  activeSliderButton === 'slider2' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}>
                  {activeSliderButton === 'slider2' ? 'चयनित ✓' : 'खोलें'}
                </span>
              </button>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SLIDER BUTTON 2 PANEL: CELEBRATION & PHOTO POPUP SYSTEM (CUT BUTTON)      */}
          {/* ========================================================================= */}
          {activeSliderButton === 'slider2' && (
            <div className="glass-card p-5 sm:p-7 rounded-3xl border-2 border-amber-500/70 shadow-2xl space-y-6 bg-slate-950/95">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500/30 to-rose-500/30 text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-400">
                      <PartyPopper className="w-3.5 h-3.5 text-amber-300" />
                      <span>SLIDER 2 • CELEBRATION POPUP EFFECT</span>
                    </span>
                    <span className={`text-[10.5px] font-black px-2.5 py-0.5 rounded-full border ${
                      popupPhotos.filter(p => isPopupSlotConfigured(p)).length > 0
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}>
                      {popupPhotos.filter(p => isPopupSlotConfigured(p)).length > 0
                        ? `🟢 सक्रिय पॉपअप: ${popupPhotos.filter(p => isPopupSlotConfigured(p)).length}/7`
                        : '⚪ कोई कस्टम पॉपअप सेट नहीं (सामान्य दिन पर कोई पॉपअप नहीं आएगा)'}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-xl font-black text-white">
                    फोटो + शुभकामना संदेश पॉपअप व सेलिब्रेशन इफ़ेक्ट (Cut बटन सहित)
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                    <strong>नियम:</strong> यहाँ फोटो अपलोड करें या शुभकामना संदेश लिखें (जैसे: <em>"IOIS INDIA परिवार की ओर से पावन पर्व की हार्दिक शुभकामनाएं!"</em>)। जब भी विज़िटर होम स्क्रीन या डैशबोर्ड पर आएंगे, Congratulations &amp; Celebration Effect और Cut (✕) बटन के साथ पॉपअप दिखेगा। <strong>जो पर्व समाप्त हो जाता है उसका स्लाइडर और पॉपअप तय तिथि (IST) के बाद अपने आप बंद हो जाता है।</strong>
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      if (popupPhotos.length >= 7) {
                        setPopupErrorMsg('अधिकतम 7 पॉपअप स्लॉट जोड़े जा सकते हैं।');
                        return;
                      }
                      setPopupErrorMsg('');
                      const newPhoto: HomePopupPhoto = {
                        id: `popup-${Date.now()}`,
                        imageUrl: '',
                        title: '',
                        celebrationHeadline: '',
                        description: '',
                        celebrationEffect: true,
                        displayTargets: ['home', 'dashboard'],
                        actionType: 'none',
                        actionText: 'अभी देखें',
                        active: true,
                        order: popupPhotos.length + 1,
                        createdAt: new Date().toISOString(),
                      };
                      const updated = [...popupPhotos, newPhoto];
                      setPopupPhotos(updated);
                      await saveAdminPopupPhotosAsync(updated);
                      setPopupSuccessMsg('नया खाली स्लॉट जुड़ गया! अब इसमें फोटो अपलोड करें या शुभकामना संदेश लिखें।');
                      setTimeout(() => setPopupSuccessMsg(''), 3500);
                    }}
                    disabled={popupPhotos.length >= 7}
                    className="btn-3d-rainbow-special px-3.5 py-2 rounded-xl text-xs font-black text-black flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer disabled:opacity-40"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-black" />
                    <span>+ नया पॉपअप स्लॉट ({popupPhotos.length}/7)</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (popupPhotos.length >= 7) {
                        setPopupErrorMsg('अधिकतम 7 पॉपअप स्लॉट जोड़े जा सकते हैं।');
                        return;
                      }
                      setPopupErrorMsg('');
                      const suggested = generateRealTimeFestivalPopups(new Date(), { includeUpcoming: true })[0];
                      const festPopup: HomePopupPhoto = suggested
                        ? {
                            ...suggested,
                            id: `popup-${Date.now()}`,
                            displayTargets: ['home', 'dashboard', 'all'],
                            order: popupPhotos.length + 1,
                            createdAt: new Date().toISOString(),
                          }
                        : {
                            id: `popup-${Date.now()}`,
                            imageUrl: '',
                            title: '✨ IOIS INDIA विशेष पर्व शुभकामना संदेश',
                            celebrationHeadline: '🎉 आप सभी सदस्यों व देशवासियों को पावन पर्व की हार्दिक शुभकामनाएं! 🎉',
                            description: 'IOIS INDIA परिवार की ओर से आपके जीवन में सुख, शांति, समृद्धि और उत्तम स्वास्थ्य की मंगलकामना।',
                            celebrationEffect: true,
                            displayTargets: ['home', 'dashboard', 'all'],
                            actionType: 'plans',
                            actionText: 'विशेष ऑफर देखें',
                            active: true,
                            order: popupPhotos.length + 1,
                            createdAt: new Date().toISOString(),
                          };
                      const updated = [...popupPhotos, festPopup];
                      setPopupPhotos(updated);
                      await saveAdminPopupPhotosAsync(updated);
                      setPreviewFocusPhotoId(festPopup.id);
                      setShowPopupPreview(true);
                      setPopupSuccessMsg(`${festPopup.festivalName || 'पावन पर्व'} सेलिब्रेशन पॉपअप सक्रिय हो गया (समाप्ति के बाद स्वतः हट जाएगा)!`);
                      setTimeout(() => setPopupSuccessMsg(''), 4000);
                    }}
                    disabled={popupPhotos.length >= 7}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition active:scale-95 disabled:opacity-40"
                  >
                    <PartyPopper className="w-3.5 h-3.5" />
                    <span>+ लाइव/आगामी पर्व बधाई टेम्पलेट</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewFocusPhotoId(null);
                      setShowPopupPreview(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition active:scale-95"
                    title="सेलिब्रेशन पॉपअप और Cut बटन का लाइव प्रिव्यू देखें"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>पॉपअप प्रिव्यू (Cut बटन सहित)</span>
                  </button>

                  {popupPhotos.length > 0 && !confirmClearAllPopups && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAllPopups(true)}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-red-950 border border-slate-700 hover:border-red-500 text-red-300 text-xs font-bold transition cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>सभी डिलीट</span>
                    </button>
                  )}

                  {confirmClearAllPopups && (
                    <div className="flex items-center gap-1.5 bg-red-950/90 border border-red-500 px-2.5 py-1 rounded-xl">
                      <span className="text-[11px] font-bold text-red-200">पक्का हटाएं?</span>
                      <button
                        type="button"
                        onClick={async () => {
                          setPopupPhotos([]);
                          await saveAdminPopupPhotosAsync([]);
                          setConfirmClearAllPopups(false);
                          setPopupSuccessMsg('सभी पॉपअप डिलीट हो गए! अब सामान्य दिनों में कोई पॉपअप नहीं दिखेगा।');
                          setTimeout(() => setPopupSuccessMsg(''), 3500);
                        }}
                        className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-black cursor-pointer"
                      >
                        हाँ डिलीट करें
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAllPopups(false)}
                        className="px-2 py-1 rounded-lg bg-slate-800 text-slate-200 text-[10px] font-bold cursor-pointer"
                      >
                        नहीं
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {popupErrorMsg && (
                <div className="p-3 bg-rose-950/90 border border-rose-500 rounded-xl text-rose-200 text-xs font-bold flex items-center justify-between gap-2">
                  <span>{popupErrorMsg}</span>
                  <button type="button" onClick={() => setPopupErrorMsg('')} className="cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {popupSuccessMsg && (
                <div className="p-3 bg-emerald-950/90 border border-emerald-500 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{popupSuccessMsg}</span>
                </div>
              )}

              {popupPhotos.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-800 space-y-3 bg-slate-900/40">
                  <div className="w-12 h-12 rounded-full bg-slate-800 text-amber-400 mx-auto flex items-center justify-center">
                    <PartyPopper className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-white">अभी कोई कस्टम पॉपअप फोटो या संदेश सेट नहीं है</h4>
                    <p className="text-xs text-slate-400 max-w-lg mx-auto">
                      सामान्य दिनों में विज़िटर्स के सामने कोई पॉपअप नहीं खुलेगा (केवल वास्तविक त्योहार या सेलिब्रेशन के दिन ऑटो पॉपअप दिखेगा)। नया सेलिब्रेशन पॉपअप लगाने के लिए ऊपर बटन दबाएं।
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {popupPhotos.map((photo, idx) => {
                    const targets = photo.displayTargets || ['home', 'dashboard'];
                    const isConfigured = isPopupSlotConfigured(photo);
                    return (
                      <div
                        key={photo?.id || idx}
                        className={`p-4 rounded-2xl border-2 transition flex flex-col justify-between gap-3 shadow-lg ${
                          isConfigured
                            ? 'bg-slate-900/90 border-amber-400/80 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                            : 'bg-slate-950 border-slate-800 opacity-85'
                        }`}
                      >
                        <div className="space-y-3">
                          {/* Slot Header */}
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className="text-xs font-black text-amber-300">
                              पॉपअप स्लॉट #{idx + 1}
                            </span>

                            <div className="flex items-center gap-2">
                              <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px] font-bold">
                                <input
                                  type="checkbox"
                                  checked={photo.active}
                                  onChange={async (e) => {
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, active: e.target.checked } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                  }}
                                  className="rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                                />
                                <span className={photo.active ? 'text-emerald-400' : 'text-slate-500'}>
                                  {photo.active ? 'चालू (On)' : 'बंद (Off)'}
                                </span>
                              </label>

                              <button
                                type="button"
                                onClick={async () => {
                                  const updated = popupPhotos.filter(p => p.id !== photo.id);
                                  setPopupPhotos(updated);
                                  await saveAdminPopupPhotosAsync(updated);
                                  setPopupSuccessMsg(`स्लॉट #${idx + 1} डिलीट कर दिया गया।`);
                                  setTimeout(() => setPopupSuccessMsg(''), 2500);
                                }}
                                className="px-2 py-1 rounded-lg bg-red-950/70 hover:bg-red-600 text-red-200 hover:text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer transition"
                                title="स्लॉट डिलीट करें"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>डिलीट</span>
                              </button>
                            </div>
                          </div>

                          {/* Preview Image */}
                          <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-black min-h-[120px] max-h-[200px] flex items-center justify-center">
                            {photo.imageUrl ? (
                              <>
                                <img
                                  src={photo.imageUrl}
                                  alt={photo.title || 'Preview'}
                                  className="max-h-[200px] w-auto max-w-full object-contain"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, imageUrl: '' } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                  }}
                                  className="absolute top-1.5 right-1.5 bg-black/80 hover:bg-red-600 text-white p-1 rounded-full cursor-pointer"
                                  title="फोटो हटाएं"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <div className="p-4 text-center text-slate-400 text-xs">
                                <ImageIcon className="w-7 h-7 mx-auto mb-1 opacity-60" />
                                <span>वैकल्पिक फोटो (या केवल संदेश लिखें)</span>
                              </div>
                            )}
                          </div>

                          {/* Compressed File Upload + URL */}
                          <div className="space-y-2">
                            <div>
                              <label className="block text-[10.5px] font-bold text-slate-300 mb-1">
                                1. फोटो अपलोड करें (ऑटो-कम्प्रेस HD — कोई Quota Error नहीं):
                              </label>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={async (e) => {
                                  const inputEl = e.currentTarget;
                                  const file = inputEl.files?.[0];
                                  if (!file) return;
                                  setUploadingSlotId(photo.id);
                                  setPopupErrorMsg('');
                                  try {
                                    const compressedUrl = await compressImageFileToDataUrl(file, {
                                      maxWidth: 1200,
                                      maxHeight: 1200,
                                      maxBytes: 260 * 1024,
                                    });
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, imageUrl: compressedUrl, active: true } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                    setPreviewFocusPhotoId(photo.id);
                                    setShowPopupPreview(true);
                                    setPopupSuccessMsg(`स्लॉट #${idx + 1} में फोटो सेव होकर लाइव सेलिब्रेशन पॉपअप सक्रिय हो गया!`);
                                    setTimeout(() => setPopupSuccessMsg(''), 3500);
                                  } catch (err: any) {
                                    setPopupErrorMsg(err?.message || 'फोटो अपलोड करने में समस्या आई।');
                                  } finally {
                                    setUploadingSlotId(null);
                                    inputEl.value = '';
                                  }
                                }}
                                className="w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 cursor-pointer"
                              />
                              {uploadingSlotId === photo.id && (
                                <span className="text-[10px] text-amber-300 font-bold block mt-1">⏳ फोटो ऑप्टिमाइज़ व सेव हो रही है...</span>
                              )}
                            </div>

                            <div>
                              <label className="block text-[10.5px] font-bold text-slate-400 mb-0.5">
                                या इमेज URL पेस्ट करें:
                              </label>
                              <input
                                type="text"
                                value={photo.imageUrl}
                                onChange={async (e) => {
                                  const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, imageUrl: e.target.value } : p);
                                  setPopupPhotos(updated);
                                  await saveAdminPopupPhotosAsync(updated);
                                }}
                                placeholder="https://example.com/festival-banner.jpg"
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs outline-none focus:border-amber-400"
                              />
                            </div>
                          </div>

                          {/* Celebration Headline & Title & Details */}
                          <div className="space-y-2">
                            <div>
                              <label className="block text-[10.5px] font-bold text-amber-300 mb-0.5">
                                🎉 बधाई / सेलिब्रेशन हेडलाइन:
                              </label>
                              <input
                                type="text"
                                value={photo.celebrationHeadline || ''}
                                onChange={async (e) => {
                                  const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, celebrationHeadline: e.target.value } : p);
                                  setPopupPhotos(updated);
                                  await saveAdminPopupPhotosAsync(updated);
                                }}
                                placeholder="उदा: IOIS INDIA परिवार की ओर से पावन पर्व की हार्दिक शुभकामनाएं!"
                                className="w-full bg-slate-900 border border-amber-500/40 text-white rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-amber-400"
                              />
                            </div>

                            <div>
                              <label className="block text-[10.5px] font-bold text-slate-300 mb-0.5">शीर्षक (Popup Header):</label>
                              <input
                                type="text"
                                value={photo.title}
                                onChange={async (e) => {
                                  const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, title: e.target.value } : p);
                                  setPopupPhotos(updated);
                                  await saveAdminPopupPhotosAsync(updated);
                                }}
                                placeholder="उदा: आगामी महापर्व विशेष शुभकामना"
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-[10.5px] font-bold text-slate-300 mb-0.5">पूरा विवरण / संदेश (Details):</label>
                              <textarea
                                value={photo.description}
                                onChange={async (e) => {
                                  const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, description: e.target.value } : p);
                                  setPopupPhotos(updated);
                                  await saveAdminPopupPhotosAsync(updated);
                                }}
                                rows={2}
                                placeholder="उत्सव बधाई या घोषणा का पूरा विवरण लिखें..."
                                className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2.5 py-1 text-xs outline-none resize-none"
                              />
                            </div>

                            {/* Congratulations Effect & Display Targets */}
                            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                              <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-amber-200">
                                <input
                                  type="checkbox"
                                  checked={photo.celebrationEffect !== false}
                                  onChange={async (e) => {
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, celebrationEffect: e.target.checked } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                  }}
                                  className="rounded border-slate-700 text-amber-400 focus:ring-0 cursor-pointer"
                                />
                                <span>✨ Congratulations &amp; Celebration Effect</span>
                              </label>

                              <div className="space-y-1">
                                <span className="text-[10px] font-bold text-slate-400 block">कहाँ दिखाएं (Screen Targets):</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      { key: 'home', label: '🏠 Home स्क्रीन' },
                                      { key: 'dashboard', label: '📊 Dashboard' },
                                      { key: 'all', label: '🌐 सभी पेज' },
                                    ] as Array<{ key: PopupDisplayTarget; label: string }>
                                  ).map((t) => {
                                    const selected = targets.includes(t.key);
                                    return (
                                      <button
                                        key={t.key}
                                        type="button"
                                        onClick={async () => {
                                          const nextTargets: PopupDisplayTarget[] = selected
                                            ? targets.filter(x => x !== t.key)
                                            : [...targets, t.key];
                                          const safeTargets: PopupDisplayTarget[] = nextTargets.length > 0 ? nextTargets : ['home'];
                                          const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, displayTargets: safeTargets } : p);
                                          setPopupPhotos(updated);
                                          await saveAdminPopupPhotosAsync(updated);
                                        }}
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                                          selected
                                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                        }`}
                                      >
                                        {t.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 mb-0.5">बटन एक्शन:</label>
                                <select
                                  value={photo.actionType}
                                  onChange={async (e) => {
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, actionType: e.target.value as any } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs outline-none"
                                >
                                  <option value="none">केवल Cut बटन</option>
                                  <option value="register">ज्वाइन / रजिस्ट्रेशन</option>
                                  <option value="plans">7 मास्टर प्लान</option>
                                  <option value="idcard">डिजिटल ID कार्ड</option>
                                  <option value="rtps-services">RTPS नागरिक सेवा</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10.5px] font-bold text-slate-400 mb-0.5">बटन टेक्स्ट:</label>
                                <input
                                  type="text"
                                  value={photo.actionText}
                                  onChange={async (e) => {
                                    const updated = popupPhotos.map(p => p.id === photo.id ? { ...p, actionText: e.target.value } : p);
                                    setPopupPhotos(updated);
                                    await saveAdminPopupPhotosAsync(updated);
                                  }}
                                  placeholder="उदा: अभी देखें"
                                  className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs outline-none"
                                />
                              </div>
                            </div>

                            {isConfigured && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewFocusPhotoId(photo.id);
                                  setShowPopupPreview(true);
                                }}
                                className="w-full py-2 rounded-xl bg-amber-400/95 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow cursor-pointer transition active:scale-95"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>🎉 इस पॉपअप का लाइव प्रिव्यू देखें (Cut बटन सहित)</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* SLIDER BUTTON 1 PANEL: HOMEPAGE BANNER CAROUSEL SLIDER SYSTEM             */}
          {/* ========================================================================= */}
          {activeSliderButton === 'slider1' && (
            <div className="glass-card p-6 rounded-3xl border-2 border-amber-500/60 space-y-6 bg-slate-950/95">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-500/40">
                    <Sliders className="w-3 h-3 text-amber-400" />
                    <span>SLIDER 1 • HOMEPAGE BANNER CAROUSEL</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    होमपेज ऑटो-स्लाइडर व फेस्टिव बैनर मैनेजर
                  </h3>
                  <p className="text-xs text-slate-400">
                    यहाँ से आप होमपेज स्लाइडर बैनर जोड़, एडिट, फोटो अपलोड या चालू/बंद कर सकते हैं।
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      const newSlide: HomeSliderItem = {
                        id: `slide-custom-${Date.now()}`,
                        title: '✨ नया IOIS विशेष बैनर ✨',
                        subtitle: 'बैनर का उप-शीर्षक व मुख्य संदेश यहाँ लिखें।',
                        tag: '🌟 विशेष घोषणा',
                        category: 'mission',
                        description: 'इस स्लाइडर बैनर का पूरा विवरण यहाँ लिखें।',
                        bgGradient: 'from-amber-600/30 via-slate-950 to-emerald-600/30',
                        badgeText: 'नया स्लाइडर बैनर',
                        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
                        iconName: 'Sparkles',
                        ctaText: 'अभी देखें ➔',
                        ctaAction: 'plans',
                        highlightText: 'IOIS प्लेटफॉर्म अपडेट',
                        imageUrl: DEFAULT_HOME_SLIDERS[0]?.imageUrl || '',
                        active: true,
                        order: sliderList.length + 1,
                      };
                      setEditingSlider(newSlide);
                    }}
                    className="btn-3d-rainbow-special px-3.5 py-2 rounded-xl text-black font-black text-xs flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-black" />
                    <span>+ नया स्लाइडर जोड़ें</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      await saveStoredSlidersAsync(DEFAULT_HOME_SLIDERS);
                      setSliderList([...DEFAULT_HOME_SLIDERS]);
                      setSliderSuccessMsg('सभी डिफ़ॉल्ट बैनर रीसेट हो गए!');
                      setTimeout(() => setSliderSuccessMsg(''), 3000);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                    <span>डिफ़ॉल्ट रीसेट करें</span>
                  </button>
                </div>
              </div>

              {sliderSuccessMsg && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{sliderSuccessMsg}</span>
                </div>
              )}

              {/* Sliders Grid List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sliderList.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="p-4 rounded-2xl bg-slate-950/90 border-2 border-slate-800 hover:border-amber-500/50 transition flex flex-col justify-between gap-3 shadow-lg"
                  >
                    <div className="space-y-2.5">
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 bg-slate-900 group">
                        {slide.imageUrl?.trim() ? (
                          <img
                            src={slide.imageUrl}
                            alt={slide.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-bold">
                            बैनर फोटो सेट नहीं
                          </div>
                        )}
                        <div className="absolute top-2 left-2 bg-slate-950/90 text-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-500/40">
                          Slide #{idx + 1}
                        </div>
                        <div className="absolute top-2 right-2">
                          <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-full ${
                            slide.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-red-500/20 text-red-300 border border-red-500/40'
                          }`}>
                            {slide.active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block truncate">
                          {slide.badgeText || slide.tag}
                        </span>
                        <h4 className="text-sm font-black text-white line-clamp-1">{slide.title}</h4>
                        <p className="text-[11px] text-slate-300 line-clamp-2">{slide.subtitle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSlider({ ...slide })}
                        className="flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm active:scale-95"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>एडिट करें</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = sliderList.filter((s) => s.id !== slide.id);
                          setSliderList(updated);
                          await saveStoredSlidersAsync(updated);
                          setSliderSuccessMsg(`बैनर "${slide.title}" हटा दिया गया।`);
                          setTimeout(() => setSliderSuccessMsg(''), 2500);
                        }}
                        className="p-2 rounded-xl bg-slate-900 hover:bg-red-900 text-red-300 border border-slate-700 hover:border-red-500 cursor-pointer"
                        title="बैनर हटाएं"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal to Edit / Add Single Slider via Portal */}
              {editingSlider && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[1150] flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
                  <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar bg-slate-950 border-2 border-amber-500/60 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-amber-400" />
                        <h3 className="text-sm sm:text-base font-black text-white">बैनर विवरण व तस्वीर अपडेट करें</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingSlider(null)}
                        className="p-1.5 rounded-full bg-slate-900 hover:bg-red-600 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block text-slate-300 font-bold mb-1">बैनर टैग / बैज:</label>
                        <input
                          type="text"
                          value={editingSlider.badgeText || ''}
                          onChange={(e) => setEditingSlider({ ...editingSlider, badgeText: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1">मुख्य शीर्षक (Headline):</label>
                        <input
                          type="text"
                          value={editingSlider.title}
                          onChange={(e) => setEditingSlider({ ...editingSlider, title: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-300 font-bold mb-1">उप-शीर्षक / विवरण (Subtitle):</label>
                        <textarea
                          rows={2}
                          value={editingSlider.subtitle}
                          onChange={(e) => setEditingSlider({ ...editingSlider, subtitle: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-slate-300 font-bold">फ़ोन/कंप्यूटर से फोटो अपलोड करें (ऑटो-कम्प्रेस):</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const inputEl = e.currentTarget;
                            const file = inputEl.files?.[0];
                            if (!file) return;
                            setIsCompressingSliderImg(true);
                            try {
                              const compressed = await compressImageFileToDataUrl(file, {
                                maxWidth: 1280,
                                maxHeight: 720,
                                maxBytes: 260 * 1024,
                              });
                              setEditingSlider((prev) => prev ? { ...prev, imageUrl: compressed } : prev);
                            } finally {
                              setIsCompressingSliderImg(false);
                              inputEl.value = '';
                            }
                          }}
                          className="w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 cursor-pointer"
                        />
                        {isCompressingSliderImg && (
                          <span className="text-[10px] text-amber-300 font-bold block">⏳ तस्वीर ऑप्टिमाइज़ हो रही है...</span>
                        )}

                        <label className="block text-slate-400 font-bold mb-0.5">या तस्वीर URL (Image URL):</label>
                        <input
                          type="text"
                          value={editingSlider.imageUrl}
                          onChange={(e) => setEditingSlider({ ...editingSlider, imageUrl: e.target.value })}
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none font-mono text-[11px]"
                        />
                        {editingSlider.imageUrl && (
                          <div className="mt-2 aspect-video rounded-xl overflow-hidden border border-slate-800 bg-black flex items-center justify-center">
                            <img src={editingSlider.imageUrl} alt="Preview" className="w-full h-full object-contain" />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-slate-300 font-bold mb-1">बटन टेक्स्ट (CTA):</label>
                          <input
                            type="text"
                            value={editingSlider.ctaText}
                            onChange={(e) => setEditingSlider({ ...editingSlider, ctaText: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-300 font-bold mb-1">सक्रिय स्थिति:</label>
                          <select
                            value={editingSlider.active ? 'active' : 'inactive'}
                            onChange={(e) => setEditingSlider({ ...editingSlider, active: e.target.value === 'active' })}
                            className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none cursor-pointer"
                          >
                            <option value="active">Active (सक्रिय)</option>
                            <option value="inactive">Inactive (छुपाएं)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setEditingSlider(null)}
                        className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs cursor-pointer"
                      >
                        रद्द करें
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const exists = sliderList.some((s) => s.id === editingSlider.id);
                          const updated = exists
                            ? sliderList.map((s) => s.id === editingSlider.id ? editingSlider : s)
                            : [...sliderList, editingSlider];
                          setSliderList(updated);
                          await saveStoredSlidersAsync(updated);
                          setEditingSlider(null);
                          setSliderSuccessMsg(`बैनर "${editingSlider.title}" सफलतापूर्वक सुरक्षित हो गया!`);
                          setTimeout(() => setSliderSuccessMsg(''), 3000);
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 font-black text-xs hover:from-amber-300 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>अपडेट सुरक्षित करें</span>
                      </button>
                    </div>
                  </div>
                </div>,
                document.body
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 10: SILENT IOIS CHAT & HELP ADMIN SURVEILLANCE (INVISIBLE TO USERS)   */}
      {/* ========================================================================= */}
      {activeTab === 'social_monitor' && (
        <div className="glass-card p-4 sm:p-6 rounded-3xl border border-cyan-500/40 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                SILENT ADMIN SURVEILLANCE • USERS DO NOT KNOW
              </span>
              <h3 className="text-base sm:text-xl font-black text-white mt-1">
                IOIS CHAT & HELP — लाइव चैट, ग्रुप, फोटो, वीडियो व लिंक कंट्रोल
              </h3>
              <p className="text-xs text-slate-400">
                यहाँ से सभी सदस्यों के बीच होने वाली 1:1 चैट, ग्रुप संदेश, साझा की गई फोटो/वीडियो/लिंक और मित्र अनुरोधों की गोपनीय निगरानी व नियंत्रण करें।
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                setMonitorLoading(true);
                const res = await fetchAdminSocialMonitorAsync();
                setSocialMonitorData(res);
                setMonitorLoading(false);
              }}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${monitorLoading ? 'animate-spin' : ''}`} />
              <span>डेटा रिफ्रेश करें</span>
            </button>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold">कुल थ्रेड्स (DM/Group)</span>
              <div className="text-lg font-black text-cyan-300">{socialMonitorData?.threads.length || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold">कुल चैट संदेश</span>
              <div className="text-lg font-black text-white">{socialMonitorData?.totalMessages || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold">कुल सक्रिय ग्रुप्स</span>
              <div className="text-lg font-black text-amber-300">{socialMonitorData?.groups.length || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold">मित्र अनुरोध लॉग्स</span>
              <div className="text-lg font-black text-emerald-300">{socialMonitorData?.friendRequests.length || 0}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left: All Conversations List */}
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 space-y-2 max-h-[500px] overflow-y-auto">
              <h4 className="text-xs font-black text-cyan-300 pb-1 border-b border-slate-800">
                सभी बातचीत (1:1 चैट व ग्रुप्स)
              </h4>
              {(!socialMonitorData || socialMonitorData.threads.length === 0) ? (
                <p className="text-xs text-slate-500 py-6 text-center">अभी कोई चैट गतिविधि दर्ज नहीं है।</p>
              ) : (
                socialMonitorData.threads.map((th) => (
                  <button
                    key={th.threadId}
                    type="button"
                    onClick={() => setSelectedMonitorThread(th)}
                    className={`w-full p-2.5 rounded-xl border text-left space-y-1 transition cursor-pointer ${
                      selectedMonitorThread?.threadId === th.threadId
                        ? 'bg-cyan-500/20 border-cyan-400'
                        : 'bg-slate-900/80 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-white truncate">{th.title}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-bold shrink-0">
                        {th.messageCount} msgs
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate">
                      {th.lastMessage?.senderName}: {th.lastMessage?.text || 'मीडिया/लिंक'}
                    </p>
                    <div className="flex items-center justify-between text-[9px] text-slate-500">
                      <span>मीडिया/लिंक: {th.mediaCount}</span>
                      <span>{th.threadType === 'group' ? 'GROUP' : '1:1 DM'}</span>
                    </div>
                  </button>
                ))
              )}

              {/* Groups Management Strip */}
              {socialMonitorData && socialMonitorData.groups.length > 0 && (
                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <h4 className="text-xs font-black text-amber-300">सभी ग्रुप्स नियंत्रण</h4>
                  {socialMonitorData.groups.map((grp) => (
                    <div
                      key={grp.id}
                      className="p-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{grp.name}</p>
                        <p className="text-[10px] text-slate-400">{grp.memberIds.length} सदस्य</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (monitorConfirmDeleteId === grp.id) {
                            await adminDeleteSocialGroupAsync(grp.id);
                            const fresh = await fetchAdminSocialMonitorAsync();
                            setSocialMonitorData(fresh);
                            setMonitorConfirmDeleteId(null);
                            if (selectedMonitorThread?.threadId === `group:${grp.id}`) {
                              setSelectedMonitorThread(null);
                            }
                          } else {
                            setMonitorConfirmDeleteId(grp.id);
                          }
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-950 hover:bg-rose-700 border border-rose-500/40 text-rose-200 text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        {monitorConfirmDeleteId === grp.id ? 'पक्का हटाएं?' : 'ग्रुप हटाएं'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Selected Conversation Full Transcript + Media Preview + Message Deletion */}
            <div className="lg:col-span-2 rounded-2xl bg-slate-950 border border-slate-800 p-3 sm:p-4 flex flex-col max-h-[500px]">
              {!selectedMonitorThread ? (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-12">
                  पूरी चैट, फोटो, वीडियो व लिंक देखने के लिए बाएँ पैनल से किसी बातचीत को चुनें।
                </div>
              ) : (
                <>
                  <div className="pb-2.5 mb-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-black text-white">{selectedMonitorThread.title}</h4>
                      <p className="text-[10px] text-slate-400">
                        प्रतिभागी: {selectedMonitorThread.participants.join(', ')}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Silent Admin Audit Active
                    </span>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                    {selectedMonitorThread.messages.map((m) => (
                      <div
                        key={m.id}
                        className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-black text-cyan-300">
                            {m.senderName} ({m.senderId})
                            {m.senderUsername ? ` • @${m.senderUsername}` : ''}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-slate-500">
                              {new Date(m.createdAt).toLocaleString('hi-IN')}
                            </span>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminDeleteSocialMessageAsync(m.id);
                                const fresh = await fetchAdminSocialMonitorAsync();
                                setSocialMonitorData(fresh);
                                const updatedTh = fresh.threads.find(
                                  (t) => t.threadId === selectedMonitorThread.threadId
                                );
                                setSelectedMonitorThread(updatedTh || null);
                              }}
                              className="p-1 rounded bg-rose-950 hover:bg-rose-700 text-rose-300 hover:text-white cursor-pointer"
                              title="यह संदेश डिलीट करें"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {m.text && <p className="text-slate-200 break-words">{m.text}</p>}
                        {m.mediaType === 'image' && m.mediaUrl && (
                          <img
                            src={m.mediaUrl}
                            alt="Shared attachment"
                            className="max-h-40 rounded-lg border border-slate-700 object-cover"
                          />
                        )}
                        {m.mediaType === 'video' && m.mediaUrl && (
                          <div className="text-[11px] text-amber-300 break-all">
                            🎬 वीडियो साझा किया: {m.mediaUrl.startsWith('data:') ? '[Embedded Video Clip]' : m.mediaUrl}
                          </div>
                        )}
                        {m.linkUrl && (
                          <div className="text-[11px] text-sky-300 break-all">
                            🔗 लिंक: {m.linkTitle ? `${m.linkTitle} — ` : ''}{m.linkUrl}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3D NOTIFICATION SYSTEM MODAL (INSTANT ADMIN NOTIFICATIONS & DIRECT REPLY)  */}
      {/* ========================================================================= */}
      {isNotificationModalOpen && (
        <React.Suspense fallback={null}>
          <NotificationModal
            isOpen={isNotificationModalOpen}
            onClose={() => setIsNotificationModalOpen(false)}
            role="admin"
            onOpenChat={(targetUserId) => {
              setSelectedChatUserId(targetUserId);
              setActiveTab('private_chat');
              markChatMessagesAsRead(targetUserId, 'admin');
              setAdminUnreadCount(getAdminUnreadCount());
            }}
          />
        </React.Suspense>
      )}

      {/* ========================================================================= */}
      {/* MEMBER REGISTRATION / JOIN APPLICATION FORM POPUP MODAL (PRINT & VERIFY)  */}
      {/* ========================================================================= */}
      {selectedFormUser && (() => {
        const joinPlan = getPlanById(selectedFormUser.selectedPlanId);
        const joinDateInfo = formatJoinDateTime(selectedFormUser.createdAt);

        return (
          <div className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fadeIn">
            <div className="glass-card-gold p-4 sm:p-6 rounded-3xl border-2 border-amber-500/60 max-w-3xl w-full space-y-5 shadow-2xl relative my-8">
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950 flex items-center justify-center font-black shadow-md">
                    <FileText className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                      <span>IOIS आधिकारिक सदस्य जॉइनिंग फॉर्म व आवेदन स्लिप</span>
                    </h3>
                    <p className="text-[11px] text-amber-300 font-medium">
                      Member Registration Application Slip • पूर्ण विवरण व सत्यापन रसीद
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedFormUser(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Printable Application Slip Box */}
              <div id="member-join-slip" className="bg-slate-950 rounded-2xl border-2 border-amber-500/40 p-4 sm:p-5 space-y-4 shadow-inner">
                {/* Slip Header Banner */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-transparent p-3.5 rounded-xl border border-amber-500/30">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-amber-400/80 bg-slate-900 shrink-0 shadow-md">
                      <img src={selectedFormUser.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt={selectedFormUser.fullName} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className="text-xs text-amber-300 font-bold uppercase tracking-wider">IOIS INDIA OFFICIALLY REGISTERED</div>
                      <h4 className="text-base font-black text-white">{selectedFormUser.fullName}</h4>
                      <div className="text-[11px] font-mono text-amber-400">ID: {selectedFormUser.userId}</div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end gap-1">
                    {/* Status Stamp */}
                    {selectedFormUser.paymentStatus === 'approved' && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 text-[11px] font-black inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>सत्यापित सदस्य (APPROVED)</span>
                      </span>
                    )}
                    {selectedFormUser.paymentStatus === 'pending' && (
                      <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 text-[11px] font-black inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>समीक्षाधीन (PENDING)</span>
                      </span>
                    )}
                    {selectedFormUser.paymentStatus === 'rejected' && (
                      <span className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/50 text-[11px] font-black inline-flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5 text-red-400" />
                        <span>अस्वीकृत (REJECTED)</span>
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 font-bold">{joinPlan.name} • ₹{joinPlan.price}</span>
                  </div>
                </div>

                {/* Joining Date & Time Highlight Bar */}
                <div className="p-3 bg-gradient-to-r from-amber-500/20 via-yellow-400/10 to-amber-500/15 border border-amber-500/40 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>जॉइनिंग तिथि व समय:</span>
                    <span className="font-black text-amber-300 font-mono text-sm">{joinDateInfo.fullDateTime}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {joinDateInfo.relativeBadge}
                  </span>
                </div>

                {/* 2-Column Form Fields Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  {/* Left Column: Personal & Identity Info */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                    <h5 className="text-[11px] font-black text-amber-400 uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>1. व्यक्तिगत व पहचान विवरण</span>
                    </h5>

                    <div className="space-y-1.5">
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">पूरा नाम:</span>
                        <span className="font-bold text-white">{selectedFormUser.fullName}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">टेलीग्राम / हैंडल:</span>
                        <span className="font-mono text-sky-400">{selectedFormUser.telegramUsername || selectedFormUser.username || 'उपलब्ध नहीं'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">पिता/पति का नाम:</span>
                        <span className="font-semibold text-slate-200">{selectedFormUser.fatherOrHusbandName || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">माता का नाम:</span>
                        <span className="font-semibold text-slate-200">{selectedFormUser.motherName || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">लिंग व जन्मतिथि:</span>
                        <span className="text-slate-200">{selectedFormUser.gender || 'N/A'} • {selectedFormUser.dob || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">शैक्षणिक योग्यता:</span>
                        <span className="text-slate-200">{selectedFormUser.qualification || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-400">आधार संख्या:</span>
                        <span className="font-mono text-amber-300 font-bold">{selectedFormUser.aadhaarNumber || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Contact, Address & Plan */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                    <h5 className="text-[11px] font-black text-amber-400 uppercase tracking-wider border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>2. संपर्क, पता व पेमेंट सत्यापन</span>
                    </h5>

                    <div className="space-y-1.5">
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">मोबाइल नंबर:</span>
                        <a href={`tel:${selectedFormUser.mobileNumber}`} className="font-mono text-emerald-400 font-bold hover:underline">
                          {selectedFormUser.mobileNumber}
                        </a>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">ईमेल आईडी:</span>
                        <span className="text-slate-200 truncate max-w-[160px]">{selectedFormUser.email}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">स्थान / राज्य:</span>
                        <span className="text-slate-200">{selectedFormUser.district || ''}{selectedFormUser.district ? ', ' : ''}{selectedFormUser.state || 'भारत'} {selectedFormUser.pincode ? `(${selectedFormUser.pincode})` : ''}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">स्पॉन्सर आईडी:</span>
                        <span className="font-mono text-purple-300 font-bold">{selectedFormUser.sponsorId || 'IOIS Official Root'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-800/60">
                        <span className="text-slate-400">पेमेंट UTR नंबर:</span>
                        <span className="font-mono text-yellow-300 font-black">{selectedFormUser.paymentUtr || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-400">पेआउट UPI आईडी:</span>
                        <span className="font-mono text-sky-300 font-bold">{selectedFormUser.payoutUpi || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Screenshot Preview if Available */}
                {selectedFormUser.paymentScreenshotUrl && (
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700 bg-black shrink-0">
                        <img src={selectedFormUser.paymentScreenshotUrl} alt="Receipt" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">पेमेंट स्क्रीनशॉट संलग्न है</div>
                        <div className="text-[10px] text-slate-400">क्लिक करके रसीद का पूरा आकार देखें</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedUser(selectedFormUser);
                        setInspectorTab('payment');
                        setSelectedFormUser(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer flex items-center gap-1 shadow"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>स्क्रीनशॉट देखें</span>
                    </button>
                  </div>
                )}

                {/* Rejection Note if rejected */}
                {selectedFormUser.paymentStatus === 'rejected' && selectedFormUser.rejectionReason && (
                  <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span><b>रिजेक्शन कारण:</b> {selectedFormUser.rejectionReason}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons in Modal */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2">
                  {/* Print Button */}
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95 shadow"
                    title="इस आवेदन स्लिप को प्रिंट या PDF के रूप में सेव करें"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>प्रिंट / PDF सेव करें</span>
                  </button>

                  {/* Copy Details */}
                  <button
                    type="button"
                    onClick={() => {
                      const text = `IOIS सदस्य जॉइनिंग स्लिप:\nनाम: ${selectedFormUser.fullName}\nID: ${selectedFormUser.userId}\nजॉइनिंग तिथि: ${joinDateInfo.fullDateTime}\nप्लान: ${joinPlan.name} (₹${joinPlan.price})\nमोबाइल: ${selectedFormUser.mobileNumber}\nUTR: ${selectedFormUser.paymentUtr || 'N/A'}\nस्थिति: ${selectedFormUser.paymentStatus}`;
                      navigator.clipboard.writeText(text);
                      setCopiedSlipId(selectedFormUser.userId);
                      window.setTimeout(() => setCopiedSlipId(null), 2200);
                    }}
                    className={`px-3 py-2 border font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition active:scale-95 ${
                      copiedSlipId === selectedFormUser.userId
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedSlipId === selectedFormUser.userId ? 'स्लिप कॉपी हो गई ✓' : 'स्लिप कॉपी करें'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Quick Approve if not approved */}
                  {selectedFormUser.paymentStatus !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedFormUser.userId)}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>स्वीकृत करें (Approve)</span>
                    </button>
                  )}

                  {/* Quick Reject if not rejected */}
                  {selectedFormUser.paymentStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyActionUserId === selectedFormUser.userId}
                      onClick={() => openRejectModal({ userId: selectedFormUser.userId, fullName: selectedFormUser.fullName })}
                      className="px-3 py-2 bg-rose-950 hover:bg-rose-900 border border-rose-500/50 text-rose-300 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>रिजेक्ट करें</span>
                    </button>
                  )}

                  {/* Edit Profile */}
                  <button
                    type="button"
                    onClick={() => {
                      openAdminEditUser(selectedFormUser);
                      setSelectedFormUser(null);
                    }}
                    className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow active:scale-95"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>एडिट करें</span>
                  </button>

                  {/* Close */}
                  <button
                    type="button"
                    onClick={() => setSelectedFormUser(null)}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    बंद करें
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* FILTERED RESULT POP-UP WINDOW MODAL (PENDING APPROVALS & ALL USERS POP-UP) */}
      {/* ========================================================================= */}
      {popupTabResult && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPopupTabResult(null);
          }}
        >
          <div className="glass-card-gold p-4 sm:p-6 rounded-3xl border-2 border-amber-500/60 max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl relative my-auto animate-scaleUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black shadow-lg ${
                  popupTabResult === 'pending'
                    ? 'bg-gradient-to-br from-amber-400 to-yellow-500 text-slate-950'
                    : 'bg-gradient-to-br from-sky-400 to-blue-600 text-white'
                }`}>
                  {popupTabResult === 'pending' ? (
                    <Clock className="w-6 h-6 animate-pulse" />
                  ) : (
                    <Users className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {popupTabResult === 'pending' 
                        ? '⏳ लंबित अप्रूवल सदस्य सूची (Pending Approvals Result)' 
                        : '👥 संपूर्ण सदस्य सूची (All Members Pop-up Window)'}
                    </h3>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                      popupTabResult === 'pending'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                    }`}>
                      {popupTabResult === 'pending' ? `${pendingCount} पेंडिंग` : `${usersList.length} सदस्य`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {popupTabResult === 'pending'
                      ? 'समीक्षाधीन सदस्य जिन्हें अप्रूवल मिलना शेष है — यहाँ से 1-क्लिक में अप्रूव या रिजेक्ट करें।'
                      : 'सिस्टम में पंजीकृत सभी सदस्यों का संपूर्ण डेटाबेस।'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPopupTabResult(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="पॉप-अप विंडो बंद करें"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-bar: Category Tabs & Controls */}
            <div className="py-3 border-b border-slate-800/80 space-y-2.5 shrink-0">
              {/* Quick Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setPopupTabResult('pending');
                      setPopupStatusFilter('pending');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      (popupTabResult === 'pending' && popupStatusFilter === 'pending') || popupStatusFilter === 'pending'
                        ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>लंबित सदस्य ({pendingCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPopupTabResult('all_users');
                      setPopupStatusFilter('all');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      popupStatusFilter === 'all'
                        ? 'bg-sky-500 text-white shadow-md font-black'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>सभी सदस्य ({usersList.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPopupTabResult('all_users');
                      setPopupStatusFilter('approved');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      popupStatusFilter === 'approved'
                        ? 'bg-emerald-600 text-white shadow-md font-black'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>स्वीकृत ({approvedCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPopupTabResult('all_users');
                      setPopupStatusFilter('rejected');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      popupStatusFilter === 'rejected'
                        ? 'bg-red-600 text-white shadow-md font-black'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>अस्वीकृत ({rejectedCount})</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Password Vault Toggle inside Pop-up */}
                  <button
                    type="button"
                    onClick={handleTogglePasswordVault}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1 shadow cursor-pointer border active:scale-95 transition ${
                      isPasswordVaultUnlocked
                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-400 text-white'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-300'
                    }`}
                  >
                    {isPasswordVaultUnlocked ? <EyeOff className="w-3.5 h-3.5" /> : <Key className="w-3.5 h-3.5" />}
                    <span>{isPasswordVaultUnlocked ? '🔒 लॉक करें' : '🔑 पासवर्ड देखें'}</span>
                  </button>

                  {/* Open Join Modal Button */}
                  <button
                    type="button"
                    onClick={() => setIsJoinModalOpen(true)}
                    className="btn-3d-ruby px-3 py-1.5 rounded-xl text-white font-black text-xs flex items-center gap-1 shadow cursor-pointer active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                    <span>➕ नया सदस्य जोड़ें</span>
                  </button>
                </div>
              </div>

              {/* Search, Date Sort & Date Filter */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={popupSearchQuery}
                    onChange={(e) => setPopupSearchQuery(e.target.value)}
                    placeholder="पॉपअप सूची में खोजें (नाम, User ID, फोन या UTR)..."
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 text-white rounded-xl pl-9 pr-3 py-1.5 text-xs outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {/* Date Filter */}
                  <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-700">
                    <Calendar className="w-3 h-3 text-amber-400" />
                    <select
                      value={popupDateFilter}
                      onChange={(e: any) => setPopupDateFilter(e.target.value)}
                      className="bg-transparent text-white text-[11px] outline-none cursor-pointer"
                    >
                      <option value="all" className="bg-slate-900">सभी तारीखें</option>
                      <option value="today" className="bg-slate-900">🔥 आज के</option>
                      <option value="yesterday" className="bg-slate-900">⚡ कल के</option>
                      <option value="week" className="bg-slate-900">📅 पिछले 7 दिन</option>
                      <option value="month" className="bg-slate-900">🗓️ इस महीने</option>
                    </select>
                  </div>

                  {/* Sort Order */}
                  <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-amber-500/40">
                    <select
                      value={popupSortOrder}
                      onChange={(e: any) => setPopupSortOrder(e.target.value)}
                      className="bg-transparent text-amber-300 font-bold text-[11px] outline-none cursor-pointer"
                    >
                      <option value="newest" className="bg-slate-900 text-amber-300">⬇️ नए ऊपर</option>
                      <option value="oldest" className="bg-slate-900 text-slate-300">⬆️ पुराने पहले</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Scrollable Result List */}
            <div className="flex-1 overflow-y-auto mt-2 space-y-2 pr-1 custom-scrollbar min-h-[220px]">
              {popupFilteredUsers.length === 0 ? (
                <div className="py-14 text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 text-slate-500 mx-auto flex items-center justify-center">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <p className="text-xs text-slate-400 font-bold">
                    इस फ़िल्टर में कोई सदस्य रिकॉर्ड नहीं मिला।
                  </p>
                  <p className="text-[11px] text-slate-500">
                    फ़िल्टर बदलकर या दूसरा कीवर्ड खोजकर देखें।
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Cards View in Pop-up Modal */}
                  <div className="md:hidden space-y-2.5">
                    {popupFilteredUsers.map((u) => {
                      const plan = getPlanById(u.selectedPlanId);
                      const dateInfo = formatJoinDateTime(u.createdAt);
                      return (
                        <div key={u.userId} className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              onClick={() => {
                                setInspectedUser(u);
                                setInspectorTab('profile');
                              }}
                              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                            >
                              <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-400/60 shrink-0 bg-slate-900">
                                <img
                                  src={u.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                                  alt={u.fullName}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-white text-xs truncate">{u.fullName}</div>
                                <div className="font-mono text-[11px] font-bold text-amber-300">{u.userId}</div>
                                <div className="text-[10px] text-slate-400">{dateInfo.formattedDate}</div>
                              </div>
                            </div>
                            <span
                              className={`text-[9.5px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                                u.paymentStatus === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : u.paymentStatus === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-red-500/20 text-red-300 border-red-500/40'
                              }`}
                            >
                              {u.paymentStatus === 'approved' ? 'स्वीकृत' : u.paymentStatus === 'pending' ? 'समीक्षाधीन' : 'अस्वीकृत'}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-[10.5px] bg-slate-900/70 p-2 rounded-xl border border-slate-800/80">
                            <div>
                              <span className="text-slate-400 block">प्लान:</span>
                              <strong className="text-white">{plan.name} (₹{plan.price})</strong>
                            </div>
                            <div>
                              <span className="text-slate-400 block">मोबाइल:</span>
                              <a href={`tel:${u.mobileNumber}`} className="font-mono text-emerald-400 font-bold">{u.mobileNumber}</a>
                            </div>
                            <div>
                              <span className="text-slate-400 block">UTR:</span>
                              <strong className="font-mono text-amber-300 break-all">{u.paymentUtr || 'N/A'}</strong>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-400 block mb-0.5">लॉगिन पासवर्ड:</span>
                              {renderUserPasswordBadge(u, true)}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {u.paymentStatus !== 'approved' && (
                              <button
                                type="button"
                                disabled={busyActionUserId === u.userId}
                                onClick={() => void handleApprove(u.userId)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] cursor-pointer disabled:opacity-50"
                              >
                                {busyActionUserId === u.userId ? 'प्रोसेस...' : 'अप्रूव'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedFormUser(u)}
                              className="px-2.5 py-1 bg-indigo-600 text-white font-bold rounded-lg text-[11px] cursor-pointer"
                            >
                              स्लिप
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedUser(u);
                                setInspectorTab('profile');
                              }}
                              className="px-2.5 py-1 bg-amber-400 text-slate-950 font-black rounded-lg text-[11px] cursor-pointer"
                            >
                              प्रोफाइल
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900 text-slate-300 uppercase text-[9.5px] font-black tracking-wider">
                        <th className="py-3 px-3">फोटो व नाम</th>
                        <th className="py-3 px-3">User ID</th>
                        <th className="py-3 px-3">🗓️ जॉइनिंग तिथि व समय</th>
                        <th className="py-3 px-3">प्लान / शुल्क</th>
                        <th className="py-3 px-3">मोबाइल व संपर्क</th>
                        <th className="py-3 px-3">🔐 पासवर्ड</th>
                        <th className="py-3 px-3">पेमेंट UTR / रसीद</th>
                        <th className="py-3 px-3">स्थिति</th>
                        <th className="py-3 px-3 text-right">त्वरित एक्शन</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {popupFilteredUsers.map((u) => {
                        const plan = getPlanById(u.selectedPlanId);
                        const dateInfo = formatJoinDateTime(u.createdAt);

                        return (
                          <tr key={u.userId} className="hover:bg-slate-900/60 transition group">
                            {/* Photo & Name */}
                            <td className="py-3 px-3">
                              <div 
                                onClick={() => {
                                  setInspectedUser(u);
                                  setInspectorTab('profile');
                                }}
                                className="flex items-center gap-2.5 cursor-pointer group-hover:opacity-95"
                                title="प्रोफाइल जांचें"
                              >
                                <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-400/60 shrink-0 bg-slate-900 shadow-sm">
                                  <img src={u.photoUrl?.trim() || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt={u.fullName} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <div className="font-bold text-white text-xs group-hover:text-amber-300 transition">
                                    {u.fullName}
                                  </div>
                                  <div className="text-[9.5px] text-slate-400">{u.district || ''}{u.district ? ', ' : ''}{u.state || 'भारत'}</div>
                                </div>
                              </div>
                            </td>

                            {/* User ID */}
                            <td className="py-3 px-3 font-mono font-bold text-amber-300">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(u.userId);
                                }}
                                className="hover:underline flex items-center gap-1 cursor-pointer bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-[11px]"
                                title="ID कॉपी करें"
                              >
                                <span>{u.userId}</span>
                              </button>
                            </td>

                            {/* Joining Date & Time */}
                            <td className="py-3 px-3">
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-1 text-white font-bold text-[11px]">
                                  <Calendar className="w-3 h-3 text-amber-400 shrink-0" />
                                  <span>{dateInfo.formattedDate}</span>
                                </div>
                                {dateInfo.formattedTime && (
                                  <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 pl-4">
                                    <Clock className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                                    <span>{dateInfo.formattedTime}</span>
                                  </div>
                                )}
                                <div className="pl-4 pt-0.5">
                                  <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block">
                                    {dateInfo.relativeBadge}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Plan */}
                            <td className="py-3 px-3">
                              <span className="font-bold text-white block text-xs">{plan.name}</span>
                              <span className="text-[11px] text-amber-400 font-mono font-black">₹{plan.price}</span>
                            </td>

                            {/* Mobile / Contact */}
                            <td className="py-3 px-3">
                              <a href={`tel:${u.mobileNumber}`} className="text-slate-200 font-mono font-medium hover:text-emerald-400 text-xs">
                                {u.mobileNumber}
                              </a>
                              {u.telegramUsername && (
                                <div className="text-[9.5px] text-sky-400 flex items-center gap-1 mt-0.5 font-mono">
                                  <Send className="w-2.5 h-2.5" />
                                  <span>{u.telegramUsername}</span>
                                </div>
                              )}
                            </td>

                            {/* Login Password (PIN Gated) */}
                            <td className="py-3 px-3">
                              {renderUserPasswordBadge(u, true)}
                            </td>

                            {/* Payment Proof / UTR */}
                            <td className="py-3 px-3">
                              <div className="font-mono text-emerald-400 font-bold text-xs">{u.paymentUtr || 'N/A'}</div>
                              {u.paymentScreenshotUrl ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectedUser(u);
                                    setInspectorTab('payment');
                                  }}
                                  className="text-[10px] text-amber-400 hover:underline font-bold mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-2.5 h-2.5" />
                                  <span>रसीद देखें</span>
                                </button>
                              ) : (
                                <span className="text-[9.5px] text-slate-500">रसीद नहीं</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-3 px-3">
                              {u.paymentStatus === 'approved' && (
                                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9.5px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                  <span>स्वीकृत</span>
                                </span>
                              )}
                              {u.paymentStatus === 'pending' && (
                                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9.5px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-amber-400" />
                                  <span>समीक्षाधीन</span>
                                </span>
                              )}
                              {u.paymentStatus === 'rejected' && (
                                <span className="bg-red-500/20 text-red-300 border border-red-500/40 text-[9.5px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                                  <XCircle className="w-3 h-3 text-red-400" />
                                  <span>अस्वीकृत</span>
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                {/* 1-Click Approve */}
                                {u.paymentStatus !== 'approved' && (
                                  <button
                                    type="button"
                                    disabled={busyActionUserId === u.userId}
                                    onClick={() => void handleApprove(u.userId)}
                                    title="तुरंत पेमेंट अप्रूव करें"
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer shadow active:scale-95 disabled:opacity-50"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>{busyActionUserId === u.userId ? 'प्रोसेस...' : 'अप्रूव'}</span>
                                  </button>
                                )}

                                {/* Quick Reject */}
                                {u.paymentStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    disabled={busyActionUserId === u.userId}
                                    onClick={() => openRejectModal({ userId: u.userId, fullName: u.fullName })}
                                    title="रिजेक्ट करें"
                                    className="px-2 py-1 bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-50"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>रिजेक्ट</span>
                                  </button>
                                )}

                                {/* Join Application Slip */}
                                <button
                                  type="button"
                                  onClick={() => setSelectedFormUser(u)}
                                  title="जॉइन फॉर्म व आवेदन स्लिप देखें"
                                  className="px-2 py-1 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1 cursor-pointer shadow active:scale-95"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>स्लिप</span>
                                </button>

                                {/* Profile */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectedUser(u);
                                    setInspectorTab('profile');
                                  }}
                                  title="पूरी प्रोफाइल जांचें"
                                  className="p-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  </div>
                </>
              )}
            </div>

            {/* Modal Bottom Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800 shrink-0 mt-3 text-xs">
              <span className="text-slate-400 font-mono">
                कुल परिणाम: <b className="text-white">{popupFilteredUsers.length}</b> सदस्य
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow active:scale-95"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>प्रिंट / रिपोर्ट</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPopupTabResult(null)}
                  className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs cursor-pointer shadow transition active:scale-95"
                >
                  पॉपअप विंडो बंद करें
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ARCHIVE VAULT MODAL (1-CLICK RECOVERY FOR SOFT-DELETED MEMBERS)           */}
      {/* ========================================================================= */}
      {isArchiveModalOpen && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-slate-950 border-2 border-amber-500/50 rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Archive className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="text-base font-black text-white">सदस्य आर्काइव रिकवरी वॉल्ट</h3>
                  <p className="text-[11px] text-slate-400">यहाँ हटाए गए सदस्य सुरक्षित रहते हैं और 1-क्लिक में वापस सक्रिय किए जा सकते हैं।</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsArchiveModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 py-4 space-y-2.5">
              {archivedUsers.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400 bg-slate-900/40 rounded-2xl border border-slate-800">
                  आर्काइव वॉल्ट वर्तमान में खाली है। कोई भी हटाया गया सदस्य उपलब्ध नहीं है।
                </div>
              ) : (
                archivedUsers.map((au) => (
                  <div
                    key={au.userId}
                    className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-sm">{au.fullName}</span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {au.userId}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        📱 {au.mobileNumber || 'N/A'} • 📧 {au.email || 'N/A'}
                        {au.archivedAt ? ` • आर्काइव: ${new Date(au.archivedAt).toLocaleString('hi-IN')}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRestoreArchivedMember(au.userId)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>रिस्टोर करें</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* EXPLICIT GOOGLE SHEETS CONFIRMATION MODAL (WORKSPACE COMPLIANCE)         */}
      {/* ========================================================================= */}
      {sheetConfirmModal && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-emerald-500/60 rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">{sheetConfirmModal.title}</h3>
                  <p className="text-[11px] text-emerald-300 font-mono truncate max-w-[260px]">
                    {sheetConfirmModal.targetLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSheetConfirmModal(null)}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs text-slate-200 leading-relaxed">
              <p>{sheetConfirmModal.description}</p>
              <div className="text-[11px] font-mono text-amber-300 pt-1 border-t border-slate-800">
                प्रभावित रिकॉर्ड: <b>{sheetConfirmModal.affectedCount}</b> सक्रिय सदस्य
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setSheetConfirmModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                रद्द करें (Cancel)
              </button>
              <button
                type="button"
                onClick={() => void executeConfirmedGoogleSheetAction()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer shadow"
              >
                हाँ, पुष्टि करें (Confirm)
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* IN-APP PAYMENT REJECTION REASON MODAL (IFRAME & MOBILE SAFE)              */}
      {/* ========================================================================= */}
      {rejectModalUser && createPortal(
        <div className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-rose-500/60 rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">पेमेंट अस्वीकृत (Reject) करें</h3>
                  <p className="text-[11px] text-rose-300 font-mono">
                    {rejectModalUser.fullName} ({rejectModalUser.userId})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalUser(null)}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block font-bold text-slate-300">रिजेक्शन का कारण दर्ज करें:</label>
              <input
                type="text"
                value={rejectModalReason}
                onChange={(e) => setRejectModalReason(e.target.value)}
                placeholder="उदा. अमान्य UTR नंबर / स्क्रीनशॉट स्पष्ट नहीं"
                className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 text-white rounded-xl px-3 py-2 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRejectModalUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = rejectModalUser;
                  const finalReason = rejectModalReason.trim() || 'अमान्य UTR नंबर / स्क्रीनशॉट स्पष्ट नहीं';
                  setRejectModalUser(null);
                  void handleReject(target.userId, finalReason);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer shadow"
              >
                ✕ अस्वीकृत करें (Reject)
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* SECURE ADMIN PIN GATE MODAL (REQUIRED BEFORE REVEALING USER PASSWORDS)    */}
      {/* ========================================================================= */}
      {isPwdPinModalOpen && createPortal(
        <div className="fixed inset-0 z-[100000] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 border-2 border-amber-500/60 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
                  <Key className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">🔐 सिक्योर एडमिन पिन दर्ज करें</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    यूजर पासवर्ड अनलॉक करने से पहले एडमिन सुरक्षा पिन सत्यापन अनिवार्य है।
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPwdPinModalOpen(false);
                  setPwdPinInput('');
                  setPwdPinError('');
                }}
                className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pwdPinError && (
              <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{pwdPinError}</span>
              </div>
            )}

            <form onSubmit={handleVerifySecurityPinSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-amber-300">
                  सिक्योर एडमिन पासवर्ड पिन (Secure Admin PIN):
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  value={pwdPinInput}
                  onChange={(e) => setPwdPinInput(e.target.value)}
                  placeholder="******"
                  className="w-full bg-slate-900 border-2 border-slate-700 focus:border-amber-400 text-white rounded-xl px-4 py-3 text-center text-base font-mono font-black tracking-[0.4em] outline-none transition"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPwdPinModalOpen(false);
                    setPwdPinInput('');
                    setPwdPinError('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  रद्द करें
                </button>
                <button
                  type="submit"
                  disabled={isUnlockingPwds}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 disabled:opacity-60 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{isUnlockingPwds ? 'सत्यापित हो रहा है...' : 'पासवर्ड अनलॉक करें'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* ========================================================================= */}
      {/* DIRECT JOIN PAGE / REGISTRATION POPUP MODAL (MANUAL REGISTRATION BY ADMIN) */}
      {/* ========================================================================= */}
      {isJoinModalOpen && (
        <React.Suspense fallback={null}>
          <RegistrationModal
            isOpen={isJoinModalOpen}
            onClose={() => setIsJoinModalOpen(false)}
            onRegisterSuccess={(newUser) => {
              setUsersList(getAllUsers());
              setIsJoinModalOpen(false);
              if (onUserStatusChange) onUserStatusChange();
            }}
            onOpenLogin={() => {
              setIsJoinModalOpen(false);
            }}
          />
        </React.Suspense>
      )}

    </section>
  );
};
