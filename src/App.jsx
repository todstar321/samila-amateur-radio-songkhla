import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import NewsSection from './components/NewsSection';
import FrequencySection from './components/FrequencySection';
import QuickServicesSection from './components/QuickServicesSection';
import ContactSection from './components/ContactSection';
import DeveloperCredit from './components/DeveloperCredit';
import LoginModal from './components/LoginModal';
import RegisterModal from './components/RegisterModal';
import CertificateModal from './components/CertificateModal';
import MemberReceiptModal from './components/MemberReceiptModal';
import DENetworkModal from './components/DENetworkModal';
import CallsignPromptModal from './components/CallsignPromptModal';
import ManageFrequenciesModal from './components/ManageFrequenciesModal';
import AdminCustomizerModal from './components/AdminCustomizerModal';
import AddNewsModal from './components/AddNewsModal';
import AdminDashboard from './components/AdminDashboard';
import MemberDirectorySection from './components/MemberDirectorySection';
import DirectChatModal from './components/DirectChatModal';
import MessageInboxModal from './components/MessageInboxModal';
import MemberProfileModal from './components/MemberProfileModal';
import LogoPreviewModal from './components/LogoPreviewModal';
import EditProfileModal from './components/EditProfileModal';
import WelcomeScreen from './components/WelcomeScreen';
import WebsiteGateScreen from './components/WebsiteGateScreen';
import WebsiteRegisterModal from './components/WebsiteRegisterModal';
import AssociationPrepModal from './components/AssociationPrepModal';
import ApplyForOtherModal from './components/ApplyForOtherModal';
import { 
  defaultSettings, 
  defaultSectionThemes,
  mockNews, 
  initialMembersList, 
  initialDeRequests,
  defaultDeQuestions,
  initialDirectMessages
} from './data/mockData';
import { fetchCentralMembers, saveNewMemberToCentral, syncMembersToCentral } from './utils/memberSyncUtils';
import { fetchCentralLayoutSettings } from './utils/layoutSyncUtils';
import { fetchCentralSettings, syncSettingsToCentral } from './utils/settingsSyncUtils';
import { fetchCentralSequenceConfig } from './utils/sequenceNumberUtils';
import { CheckCircle, Sliders, Edit3, Clock, AlertTriangle } from 'lucide-react';

export default function App() {
  // Current view: 'landing' or 'admin' (Persisted across browser refresh)
  const [currentView, setCurrentView] = useState(() => {
    try {
      const saved = localStorage.getItem('samila_current_view');
      if (saved === 'admin' || saved === 'landing') return saved;
    } catch (e) {}
    return 'landing';
  });

  // Active Landing Tab: 'home' | 'directory' | 'news' | 'repeaters' | 'services' | 'contact' (Persisted across browser refresh)
  const [activeLandingTab, setActiveLandingTab] = useState(() => {
    try {
      const saved = localStorage.getItem('samila_active_landing_tab');
      if (saved) return saved;
    } catch (e) {}
    return 'home';
  });

  // Load settings from localStorage or fallback to default
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('samila_radio_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaultSettings,
          ...parsed,
          sectionThemes: {
            ...defaultSectionThemes,
            ...(parsed.sectionThemes || {}),
            // Ensure hero theme has correct bgUrl fallback and vibrant opacity
            hero: {
              ...defaultSectionThemes.hero,
              ...(parsed.sectionThemes?.hero || {}),
              bgUrl: (parsed.sectionThemes?.hero?.bgUrl && parsed.sectionThemes.hero.bgUrl.trim()) || parsed.heroBgUrl || defaultSectionThemes.hero.bgUrl,
              opacity: typeof parsed.sectionThemes?.hero?.opacity === 'number' ? Math.max(parsed.sectionThemes.hero.opacity, 75) : 85,
            }
          }
        };
      }
      return defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  // Current logged in user (null = Guest, or default to demo account for rich preview)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('samila_current_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (
          parsed.callsign === 'E26ECG' || 
          parsed.phone === '093-792-5665' || 
          parsed.citizenId === '1969900105532' || 
          parsed.id === 'mem-01'
        ) {
          const mem01 = initialMembersList.find(im => im.id === 'mem-01') || initialMembersList[0];
          return {
            ...mem01,
            ...parsed,
            callsign: 'E26ECG',
            fullName: 'ว่าที่ ร.ต.ทีป์ชลิต ทองจันทร์ (ผอ.โต๊ด)',
            nickname: 'ผอ.โต๊ด',
            phone: '093-792-5665',
            citizenId: '1969900105532',
            deNetworkCode: 'DE 246',
            role: 'admin',
            isSuperAdmin: true,
            status: 'อนุมัติแล้ว',
            memberStatus: 'ปกติ (Active)'
          };
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  // Members list with role assignment & persistence (v2 clean slate — purged legacy test members)
  const [membersList, setMembersList] = useState(() => {
    try {
      // Remove legacy cached test members from previous testing sessions
      try { localStorage.removeItem('samila_members_list'); } catch {}
      const savedMembers = localStorage.getItem('samila_members_list_v2');
      if (savedMembers) {
        const parsed = JSON.parse(savedMembers);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seenIds = new Set();
          const cleaned = parsed.filter(m => {
            const key = m.id || m.citizenId;
            if (key && seenIds.has(key)) return false;
            if (key) seenIds.add(key);
            return true;
          });
          cleaned.sort((a, b) => {
            if (a.callsign === 'E26ECG') return -1;
            if (b.callsign === 'E26ECG') return 1;
            return 0;
          });
          localStorage.setItem('samila_members_list_v2', JSON.stringify(cleaned));
          return cleaned;
        }
      }
      return initialMembersList;
    } catch {
      return initialMembersList;
    }
  });

  // DE Network Requests with persistence
  const [deRequests, setDeRequests] = useState(() => {
    try {
      const savedDe = localStorage.getItem('samila_de_requests');
      return savedDe ? JSON.parse(savedDe) : initialDeRequests;
    } catch {
      return initialDeRequests;
    }
  });

  // DE Form Questions Configurable by Admin (ชุดคำถามขอรหัส DE)
  const [deQuestions, setDeQuestions] = useState(() => {
    try {
      const savedQuestions = localStorage.getItem('samila_de_questions');
      return savedQuestions ? JSON.parse(savedQuestions) : defaultDeQuestions;
    } catch {
      return defaultDeQuestions;
    }
  });

  const handleUpdateDeQuestions = (updated) => {
    setDeQuestions(updated);
    try {
      localStorage.setItem('samila_de_questions', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    showToast('บันทึกชุดคำถามแบบฟอร์ม DE เรียบร้อยแล้ว');
  };

  // News list with localStorage persistence
  const [newsList, setNewsList] = useState(() => {
    try {
      const savedNews = localStorage.getItem('samila_news_list');
      return savedNews ? JSON.parse(savedNews) : mockNews;
    } catch {
      return mockNews;
    }
  });

  // Central Cloud Members & Settings Sync across PC, Mobile, and Tablet (Single Source of Truth with auto-poll & focus sync)
  useEffect(() => {
    let isMounted = true;

    const syncCloud = () => {
      // 1. Sync Document Studio layout coordinates & Member/Receipt Sequence Config
      fetchCentralLayoutSettings().catch(() => {});
      fetchCentralSequenceConfig().catch(() => {});

      // 2. Sync App Settings (Custom Logo, Themes, Hero Background, President details, etc.)
      fetchCentralSettings().then(cloudSettings => {
        if (!isMounted || !cloudSettings || typeof cloudSettings !== 'object') return;
        setSettings(prev => {
          const prevLogo = prev?.customLogoUrl || '';
          const cloudLogo = cloudSettings?.customLogoUrl || '';
          const prevVersion = prev?.version || 0;
          const cloudVersion = cloudSettings?.version || 0;
          const prevUpdatedAt = prev?.updatedAt || prev?.meta?.savedAt || '';
          const cloudUpdatedAt = cloudSettings?.updatedAt || cloudSettings?.meta?.savedAt || '';

          if (prevLogo !== cloudLogo || prevVersion !== cloudVersion || (cloudUpdatedAt && cloudUpdatedAt !== prevUpdatedAt)) {
            return {
              ...prev,
              ...cloudSettings,
              sectionThemes: {
                ...defaultSectionThemes,
                ...(prev.sectionThemes || {}),
                ...(cloudSettings.sectionThemes || {}),
                hero: {
                  ...defaultSectionThemes.hero,
                  ...(prev.sectionThemes?.hero || {}),
                  ...(cloudSettings.sectionThemes?.hero || {}),
                  bgUrl: (cloudSettings.sectionThemes?.hero?.bgUrl && cloudSettings.sectionThemes.hero.bgUrl.trim()) || cloudSettings.heroBgUrl || prev.heroBgUrl || defaultSectionThemes.hero.bgUrl,
                  opacity: typeof cloudSettings.sectionThemes?.hero?.opacity === 'number' 
                    ? Math.max(cloudSettings.sectionThemes.hero.opacity, 75) 
                    : (prev.sectionThemes?.hero?.opacity || 85)
                }
              }
            };
          }
          return prev;
        });
      }).catch(() => {});

      // 3. Sync Central Members List (Authoritative Cloud Source of Truth, merging local + cloud loginHistory)
      fetchCentralMembers().then(cloudMembers => {
        if (!isMounted || !Array.isArray(cloudMembers) || cloudMembers.length === 0) return;
        setMembersList(prevLocal => {
          const mergedCloud = cloudMembers.map(cm => {
            const cmCitizen = String(cm.citizenId || '').replace(/\D/g, '');
            const localMatch = prevLocal.find(
              lm =>
                (cm.id && lm.id === cm.id) ||
                (cmCitizen && String(lm.citizenId || '').replace(/\D/g, '') === cmCitizen) ||
                (cm.callsign && cm.callsign !== '-' && lm.callsign === cm.callsign)
            );
            const cloudHist = Array.isArray(cm.loginHistory) ? cm.loginHistory : [];
            const localHist = Array.isArray(localMatch?.loginHistory) ? localMatch.loginHistory : [];
            const combinedSet = new Set([...localHist, ...cloudHist]);
            const mergedHistory = Array.from(combinedSet)
              .filter(Boolean)
              .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
              .slice(0, 1000);

            if (mergedHistory.length > 0) {
              return {
                ...cm,
                loginHistory: mergedHistory,
                lastLoginAt: mergedHistory[0],
                totalLoginCount: mergedHistory.length,
              };
            }
            return cm;
          });

          const sortedCloud = [...mergedCloud].sort((a, b) => {
            if (a.callsign === 'E26ECG') return -1;
            if (b.callsign === 'E26ECG') return 1;
            return 0;
          });
          try {
            localStorage.setItem('samila_members_list_v2', JSON.stringify(sortedCloud));
          } catch (e) {}
          return sortedCloud;
        });

        // Automatically update currentUser status if approved by admin on another device
        setCurrentUser(curr => {
          if (!curr) return null;
          const matched = cloudMembers.find(m => (curr.id && m.id === curr.id) || (curr.citizenId && m.citizenId === curr.citizenId));
          if (matched && (matched.status !== curr.status || matched.memberStatus !== curr.memberStatus || matched.memberId !== curr.memberId)) {
            const mergedHist = Array.from(new Set([
              ...(Array.isArray(curr.loginHistory) ? curr.loginHistory : []),
              ...(Array.isArray(matched.loginHistory) ? matched.loginHistory : [])
            ])).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
            const updatedCurr = { ...curr, ...matched, loginHistory: mergedHist, lastLoginAt: mergedHist[0] || curr.lastLoginAt };
            try {
              localStorage.setItem('samila_current_user', JSON.stringify(updatedCurr));
            } catch (e) {}
            return updatedCurr;
          }
          return curr;
        });
      }).catch(() => {});
    };

    // Instant initial sync
    syncCloud();
    const interval = setInterval(syncCloud, 15000); // 15 seconds auto-poll
    window.addEventListener('focus', syncCloud);

    // Cross-tab and in-memory event listeners for instant zero-lag updates
    const handleSettingsEvent = (e) => {
      if (e?.detail) {
        setSettings(prev => ({ ...prev, ...e.detail }));
      }
    };
    const handleStorageEvent = (e) => {
      if (e.key === 'samila_radio_settings' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setSettings(prev => ({ ...prev, ...parsed }));
        } catch (err) {}
      }
    };
    window.addEventListener('samila_settings_changed', handleSettingsEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => { 
      isMounted = false; 
      clearInterval(interval);
      window.removeEventListener('focus', syncCloud);
      window.removeEventListener('samila_settings_changed', handleSettingsEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  // Track read news IDs per logged-in member (เพื่อกระตุ้นเฉพาะสมาชิก)
  const [readNewsIds, setReadNewsIds] = useState(() => {
    try {
      const userKey = currentUser ? `samila_read_news_${currentUser.memberId || currentUser.callsign || 'user'}` : null;
      if (!userKey) return [];
      const saved = localStorage.getItem(userKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (currentUser) {
      try {
        const userKey = `samila_read_news_${currentUser.memberId || currentUser.callsign || 'user'}`;
        const saved = localStorage.getItem(userKey);
        setReadNewsIds(saved ? JSON.parse(saved) : []);
      } catch {
        setReadNewsIds([]);
      }
    } else {
      setReadNewsIds([]);
    }
  }, [currentUser?.memberId, currentUser?.callsign]);

  // Unread news count: แสดงจำนวนข่าวสารใหม่ที่ยังไม่เปิดดู เฉพาะสมาชิกเท่านั้น
  const unreadNewsCount = currentUser 
    ? newsList.filter(article => !readNewsIds.includes(article.id)).length 
    : 0;

  const handleMarkNewsAsRead = (articleId) => {
    if (!currentUser) return;
    setReadNewsIds(prev => {
      if (prev.includes(articleId)) return prev;
      const updated = [...prev, articleId];
      try {
        const userKey = `samila_read_news_${currentUser.memberId || currentUser.callsign || 'user'}`;
        localStorage.setItem(userKey, JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const handleMarkAllNewsAsRead = () => {
    if (!currentUser) return;
    const allIds = newsList.map(n => n.id);
    setReadNewsIds(allIds);
    try {
      const userKey = `samila_read_news_${currentUser.memberId || currentUser.callsign || 'user'}`;
      localStorage.setItem(userKey, JSON.stringify(allIds));
    } catch (e) {
      console.error(e);
    }
    showToast('ทำเครื่องหมายอ่านข่าวสารทั้งหมดเรียบร้อยแล้ว');
  };

  // Direct Messages between members with localStorage persistence
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('samila_direct_messages');
      return saved ? JSON.parse(saved) : initialDirectMessages;
    } catch {
      return initialDirectMessages;
    }
  });

  const handleSendMessage = (newMsg) => {
    setMessages(prev => {
      const updated = [...prev, newMsg];
      try {
        localStorage.setItem('samila_direct_messages', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
    showToast(`ส่งข้อความหา ${newMsg.recipientCallsign} (${newMsg.recipientName}) เรียบร้อยแล้ว`);
  };

  // Guest entry gate step when not logged in: 'welcome' (หน้าต้อนรับสมาคม) -> 'login' (หน้าเข้าสู่ระบบ / ลงทะเบียนเว็บไซต์)
  const [gateStep, setGateStep] = useState('welcome');

  // Modal Visibility States
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isWebsiteRegisterOpen, setIsWebsiteRegisterOpen] = useState(false);
  const [isApplyForOtherOpen, setIsApplyForOtherOpen] = useState(false);
  const [isAssociationPrepOpen, setIsAssociationPrepOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [registerForOtherMode, setRegisterForOtherMode] = useState(false);
  const [isCertificateOpen, setIsCertificateOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [receiptMember, setReceiptMember] = useState(null);
  const [isDeModalOpen, setIsDeModalOpen] = useState(false);
  const [isCallsignPromptOpen, setIsCallsignPromptOpen] = useState(false);
  const [isManageFreqOpen, setIsManageFreqOpen] = useState(false);
  const [isAdminCustomizerOpen, setIsAdminCustomizerOpen] = useState(false);
  const [isAddNewsOpen, setIsAddNewsOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [chatRecipient, setChatRecipient] = useState(null);
  const [isInboxModalOpen, setIsInboxModalOpen] = useState(false);

  // Logo Lightbox / Preview Modal (Triggered by clicking association logo anywhere on the website)
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [modalLogoUrl, setModalLogoUrl] = useState('');

  useEffect(() => {
    const handleOpenLogo = (e) => {
      setModalLogoUrl(e?.detail?.customUrl || settings.customLogoUrl || '');
      setIsLogoModalOpen(true);
    };
    window.addEventListener('samila_open_logo_modal', handleOpenLogo);
    return () => window.removeEventListener('samila_open_logo_modal', handleOpenLogo);
  }, [settings.customLogoUrl]);

  // Profile Modal for viewing member details (เมื่อนึกไม่ออกว่าใคร)
  const [profileMember, setProfileMember] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const handleOpenProfileModal = (member) => {
    // If only callsign was passed or shallow info, find full member
    const full = membersList.find(m => m.callsign === member.callsign || m.id === member.id) || member;
    setProfileMember(full);
    setIsProfileModalOpen(true);
  };

  // Edit Profile Modal & Real-time Cloud Sync
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  const handleSaveProfile = async (updatedMember) => {
    setCurrentUser(updatedMember);
    try {
      localStorage.setItem('samila_current_user', JSON.stringify(updatedMember));
    } catch (e) {}

    setMembersList(prev => {
      const updated = prev.map(m => {
        if ((m.id && m.id === updatedMember.id) || (m.citizenId && m.citizenId === updatedMember.citizenId)) {
          return { ...m, ...updatedMember };
        }
        return m;
      });
      try {
        localStorage.setItem('samila_members_list_v2', JSON.stringify(updated));
      } catch (e) {}
      syncMembersToCentral(updated).catch(err => console.warn('[App] Sync profile error:', err));
      return updated;
    });

    showToast("บันทึกการแก้ไขข้อมูลส่วนตัวและรูปภาพเรียบร้อยแล้ว");
  };

  // Persistence of active tab & view
  useEffect(() => {
    try {
      localStorage.setItem('samila_current_view', currentView);
    } catch (e) {}
  }, [currentView]);

  useEffect(() => {
    try {
      localStorage.setItem('samila_active_landing_tab', activeLandingTab);
    } catch (e) {}
  }, [activeLandingTab]);

  const [pendingCertAlert, setPendingCertAlert] = useState(false);
  const [pendingCertUser, setPendingCertUser] = useState(null);
  const [adminInitialFilter, setAdminInitialFilter] = useState('all');

  // Certificate gate: Only approved members or admin can view/download
  // Real-time synchronization across devices (fetches latest cloud status before checking)
  const handleOpenCertificate = async (memberToView = currentUser) => {
    const rawMem = memberToView || currentUser;
    if (!rawMem) return;

    // 1. Immediately fetch latest central members to ensure real-time cross-device sync
    let activeMembers = membersList;
    try {
      const freshMembers = await fetchCentralMembers();
      if (Array.isArray(freshMembers) && freshMembers.length > 0) {
        activeMembers = freshMembers;
        setMembersList(freshMembers);
      }
    } catch (e) {}

    const mem = activeMembers.find(m => (rawMem.id && m.id === rawMem.id) || (rawMem.citizenId && m.citizenId === rawMem.citizenId)) || rawMem;

    // Automatically update currentUser if matches
    if (currentUser && ((rawMem.id && currentUser.id === rawMem.id) || (rawMem.citizenId && currentUser.citizenId === rawMem.citizenId))) {
      if (mem.status !== currentUser.status || mem.memberStatus !== currentUser.memberStatus) {
        setCurrentUser(mem);
        try { localStorage.setItem('samila_current_user', JSON.stringify(mem)); } catch {}
      }
    }

    const isAdmin = currentUser?.role === 'admin' || currentUser?.isSuperAdmin;
    const isApproved = mem.status === 'อนุมัติแล้ว' || mem.memberStatus === 'ปกติ (Active)';

    if (!isAdmin && !isApproved) {
      setPendingCertUser(mem);
      setPendingCertAlert(true);
      return;
    }

    setReceiptMember(mem);
    setIsCertificateOpen(true);
  };

  const handleOpenReceiptModal = (member) => {
    const target = member ? (membersList.find(m => m.callsign === member.callsign || m.id === member.id) || member) : currentUser;
    setReceiptMember(target || currentUser || membersList[0]);
    setIsReceiptOpen(true);
  };

  // Mark all messages from a specific sender as read
  const handleMarkSenderAsRead = (senderCallsign) => {
    if (!currentUser || !senderCallsign) return;
    setMessages(prev => {
      const updated = prev.map(m => {
        if (m.recipientCallsign === currentUser.callsign && m.senderCallsign === senderCallsign) {
          return { ...m, isRead: true };
        }
        return m;
      });
      try {
        localStorage.setItem('samila_direct_messages', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  // Unread messages count for current logged-in user
  const unreadMessagesCount = messages.filter(
    m => currentUser && m.recipientCallsign === currentUser.callsign && !m.isRead
  ).length;

  const handleStartChatWithMember = (member) => {
    const full = membersList.find(m => m.callsign === member.callsign) || member;
    setChatRecipient(full);
    setIsChatModalOpen(true);
    handleMarkSenderAsRead(member.callsign);
  };

  // Status Notification Toast
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Record a login timestamp for a member and persist to localStorage + central cloud
  const recordMemberLogin = (userObj) => {
    if (!userObj) return userObj;
    const nowIso = new Date().toISOString();
    const cleanCitizen = String(userObj.citizenId || '').replace(/\D/g, '');
    const existingInList = membersList.find(
      (m) =>
        (userObj.id && m.id === userObj.id) ||
        (cleanCitizen && String(m.citizenId || '').replace(/\D/g, '') === cleanCitizen) ||
        (userObj.callsign && userObj.callsign !== '-' && m.callsign === userObj.callsign)
    );
    const prevHistory = Array.isArray(existingInList?.loginHistory)
      ? existingInList.loginHistory
      : Array.isArray(userObj.loginHistory)
        ? userObj.loginHistory
        : [];
    const nextHistory = [nowIso, ...prevHistory].slice(0, 1000);
    const enrichedUser = {
      ...(existingInList || {}),
      ...userObj,
      loginHistory: nextHistory,
      lastLoginAt: nowIso,
      totalLoginCount: nextHistory.length,
    };

    if (existingInList) {
      setMembersList((prev) => {
        const updated = prev.map((m) => {
          const mCitizen = String(m.citizenId || '').replace(/\D/g, '');
          const isMatch =
            (enrichedUser.id && m.id === enrichedUser.id) ||
            (cleanCitizen && mCitizen === cleanCitizen) ||
            (enrichedUser.callsign && enrichedUser.callsign !== '-' && m.callsign === enrichedUser.callsign);
          if (isMatch) {
            const mHist = Array.isArray(m.loginHistory) ? m.loginHistory : [];
            const mergedHist = mHist[0] === nowIso ? mHist : [nowIso, ...mHist].slice(0, 1000);
            return {
              ...m,
              loginHistory: mergedHist,
              lastLoginAt: nowIso,
              totalLoginCount: mergedHist.length,
            };
          }
          return m;
        });
        try {
          localStorage.setItem('samila_members_list_v2', JSON.stringify(updated));
        } catch (e) {}
        syncMembersToCentral(updated).catch(() => {});
        return updated;
      });
    }

    try {
      sessionStorage.setItem('samila_session_login_logged', enrichedUser.id || enrichedUser.callsign || '1');
    } catch (e) {}

    return enrichedUser;
  };

  // Record 1 session visit when an already-logged-in user opens the app in a fresh browser session
  useEffect(() => {
    if (!currentUser) return;
    try {
      const sessionKey = currentUser.id || currentUser.callsign || '1';
      if (sessionStorage.getItem('samila_session_login_logged') === sessionKey) return;
      const updatedUser = recordMemberLogin(currentUser);
      setCurrentUser(updatedUser);
      localStorage.setItem('samila_current_user', JSON.stringify(updatedUser));
    } catch (e) {}
  }, [currentUser?.id]);

  // Login handler
  const handleLoginSuccess = (user, options = {}) => {
    const finalUser = options.skipLoginRecord ? user : recordMemberLogin(user);
    setCurrentUser(finalUser);
    setActiveLandingTab('home');
    try {
      localStorage.setItem('samila_current_user', JSON.stringify(finalUser));
    } catch (e) {
      console.error(e);
    }
    const isWebOnly = finalUser.accountType === 'website_member' || finalUser.isAssociationMember === false || finalUser.status === 'สมาชิกเว็บไซต์';
    showToast(`เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับ ${finalUser.callsign && finalUser.callsign !== '-' ? finalUser.callsign + ' ' : ''}(${finalUser.fullName})`);

    // Only prompt for callsign on official association members awaiting callsign (not website-only visitors)
    if (!isWebOnly && (!finalUser.callsign || finalUser.callsign === '-' || finalUser.callsign === 'รอรับ Callsign')) {
      setTimeout(() => {
        setIsCallsignPromptOpen(true);
      }, 700);
    }
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('landing');
    setGateStep('welcome');
    try {
      localStorage.removeItem('samila_current_user');
      sessionStorage.removeItem('samila_session_login_logged');
    } catch (e) {
      console.error(e);
    }
    showToast("ออกจากระบบเรียบร้อยแล้ว");
  };

  // Save admin customizations & sync to Cloudinary raw storage (Real-time cross-device)
  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    try {
      localStorage.setItem('samila_radio_settings', JSON.stringify(newSettings));
    } catch (e) {
      console.error(e);
    }
    // Broadcast immediately and upload to central cloud storage
    syncSettingsToCentral(newSettings, currentUser, '5532').then((success) => {
      if (success) {
        console.log('[Central Settings] Synced to Cloudinary raw CDN successfully');
      }
    }).catch(err => {
      console.warn('[Central Settings] Sync error:', err);
    });
    showToast("บันทึกการตั้งค่าสู่ระบบกลางสำเร็จ ทุกอุปกรณ์จะอัปเดตตรงกันทันที");
  };

  // Update members list
  const handleUpdateMembersList = (updated) => {
    setMembersList(updated);
    try {
      localStorage.setItem('samila_members_list_v2', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
    syncMembersToCentral(updated).catch(() => {});
  };

  // Update DE requests list
  const handleUpdateDeRequests = (updated) => {
    setDeRequests(updated);
    try {
      localStorage.setItem('samila_de_requests', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Submit new DE request from member
  const handleSubmitDeRequest = (newRequest) => {
    const updated = [newRequest, ...deRequests];
    handleUpdateDeRequests(updated);
    showToast("ยื่นคำขอรหัสเครือข่าย DE เรียบร้อยแล้ว แอดมินจะดำเนินการออกรหัสให้ท่าน");
  };

  // Save Callsign update for member
  const handleSaveCallsign = (newCallsign) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, callsign: newCallsign };
    setCurrentUser(updatedUser);
    try {
      localStorage.setItem('samila_current_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.error(e);
    }

    // Update in membersList
    const updatedList = membersList.map(m => {
      if (m.id === currentUser.id || m.citizenId === currentUser.citizenId) {
        return { ...m, callsign: newCallsign };
      }
      return m;
    });
    handleUpdateMembersList(updatedList);
    showToast(`อัปเดตนามเรียกขาน ${newCallsign} เรียบร้อยแล้ว`);
  };

  // Save Frequencies (3 Radios: เครื่องดำ, POC Radio, เครื่องแดง)
  const handleSaveFrequencies = (updatedData) => {
    if (!currentUser) return;
    const updatedUser = {
      ...currentUser,
      blackRadios: updatedData.blackRadios,
      pocRadios: updatedData.pocRadios,
      redRadios: updatedData.redRadios,
      radioStandby: updatedData.blackRadios?.[0]?.freq || currentUser.radioStandby
    };
    setCurrentUser(updatedUser);
    try {
      localStorage.setItem('samila_current_user', JSON.stringify(updatedUser));
    } catch (e) {
      console.error(e);
    }

    // Update in membersList
    const updatedList = membersList.map(m => {
      if (m.id === currentUser.id || m.citizenId === currentUser.citizenId) {
        return { ...m, ...updatedUser };
      }
      return m;
    });
    handleUpdateMembersList(updatedList);
    showToast("บันทึกข้อมูลช่องความถี่สแตนด์บาย 3 อุปกรณ์เรียบร้อยแล้ว");
  };

  // Website Member Register success handler (ฟรี - เข้าชมเว็บได้ทันที พร้อมบันทึกประวัติเข้าระบบครั้งแรก)
  const handleWebsiteRegisterSuccess = (newWebMember) => {
    const nowIso = new Date().toISOString();
    const enrichedWebMember = {
      ...newWebMember,
      loginHistory: [nowIso],
      lastLoginAt: nowIso,
      totalLoginCount: 1,
    };
    const updated = [enrichedWebMember, ...membersList];
    handleUpdateMembersList(updated);
    saveNewMemberToCentral(enrichedWebMember).catch(() => {});
    try {
      sessionStorage.setItem('samila_session_login_logged', enrichedWebMember.id || '1');
    } catch (e) {}
    handleLoginSuccess(enrichedWebMember, { skipLoginRecord: true });
    showToast(`ลงทะเบียนเว็บไซต์เรียบร้อยแล้ว! ยินดีต้อนรับคุณ ${enrichedWebMember.fullName}`);
  };

  // Association Member Register success handler
  // - If registerForOtherMode is true: save new applicant without overwriting currentUser session!
  // - Otherwise: upgrade existing website_member in-place and log them in
  const handleRegisterSuccess = (newMember) => {
    const cleanNewCitizen = String(newMember.citizenId || '').replace(/\D/g, '');
    const existsIdx = membersList.findIndex(
      (m) =>
        (newMember.id && m.id === newMember.id) ||
        (cleanNewCitizen && String(m.citizenId || '').replace(/\D/g, '') === cleanNewCitizen)
    );
    let updated;
    if (existsIdx >= 0) {
      updated = membersList.map((m, idx) => (idx === existsIdx ? { ...m, ...newMember } : m));
    } else {
      updated = [newMember, ...membersList];
    }
    handleUpdateMembersList(updated);
    saveNewMemberToCentral(newMember).catch(() => {});

    if (registerForOtherMode) {
      showToast(`บันทึกใบสมัครสมาชิกให้คุณ ${newMember.fullName} เรียบร้อยแล้ว`);
      setRegisterForOtherMode(false);
    } else {
      handleLoginSuccess(newMember);
    }
  };

  // Smart routing when user clicks the top-right "สมัครสมาชิกสมาคม" / "สมัครให้ผู้อื่น" button:
  // - Website-only member -> open Preparation Checklist Popup -> Self-upgrade Association Form
  // - Existing Association Member (or Admin) -> open ApplyForOtherModal (Copy Link / Apply for Other / Close)
  const handleOpenAssociationApplyFlow = () => {
    const isWebOnly = Boolean(
      currentUser &&
      (currentUser.accountType === 'website_member' || currentUser.isAssociationMember === false || currentUser.status === 'สมาชิกเว็บไซต์')
    );

    if (!currentUser || isWebOnly) {
      setRegisterForOtherMode(false);
      setIsAssociationPrepOpen(true);
    } else {
      setIsApplyForOtherOpen(true);
    }
  };

  // Update news list
  const handleUpdateNewsList = (updated) => {
    setNewsList(updated);
    try {
      localStorage.setItem('samila_news_list', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Add new announcement
  const handleAddNews = (newArticle) => {
    const updated = [newArticle, ...newsList];
    handleUpdateNewsList(updated);
    showToast(`เผยแพร่ประกาศ "${newArticle.title.substring(0, 25)}..." เรียบร้อยแล้ว`);
  };

  // Calculate pending applications count for admin alerts
  const pendingMembersCount = membersList.filter(m => m.status === 'รอตรวจสอบ' || m.status === 'pending').length;

  // Switch to admin view handler (supports jumping straight to a specific filter, e.g. 'pending')
  const handleOpenAdminView = (initialFilter = 'all') => {
    // If not logged in as admin, auto-login with admin for smooth workflow
    if (currentUser?.role !== 'admin') {
      const adminAcc = membersList.find(m => m.role === 'admin') || initialMembersList[0];
      handleLoginSuccess(adminAcc);
    }
    setAdminInitialFilter(initialFilter);
    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ================= RENDER ADMIN VIEW (สไตล์ Vercel Minimalist) =================
  if (currentView === 'admin') {
    return (
      <AdminDashboard
        currentUser={currentUser}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        membersList={membersList}
        onUpdateMembersList={handleUpdateMembersList}
        initialMemberRoleFilter={adminInitialFilter}
        newsList={newsList}
        onUpdateNewsList={handleUpdateNewsList}
        deRequests={deRequests}
        onUpdateDeRequests={handleUpdateDeRequests}
        deQuestions={deQuestions}
        onUpdateDeQuestions={handleUpdateDeQuestions}
        onBackToWebsite={() => {
          setCurrentView('landing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
      />
    );
  }

  // ================= RENDER GUEST ENTRY GATE (หน้าต้อนรับ -> หน้าเข้าสู่ระบบ / ลงทะเบียนเว็บไซต์) =================
  if (!currentUser) {
    return (
      <>
        {gateStep === 'welcome' ? (
          <WelcomeScreen
            settings={settings}
            onEnterWebsite={() => {
              setGateStep('login');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <WebsiteGateScreen
            settings={settings}
            membersList={membersList}
            onLoginSuccess={handleLoginSuccess}
            onOpenWebsiteRegister={() => setIsWebsiteRegisterOpen(true)}
            onBackToWelcome={() => {
              setGateStep('welcome');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* Website Member Registration Modal (ฟรี ไม่มีค่าใช้จ่าย) */}
        <WebsiteRegisterModal
          isOpen={isWebsiteRegisterOpen}
          onClose={() => setIsWebsiteRegisterOpen(false)}
          onRegisterSuccess={handleWebsiteRegisterSuccess}
          settings={settings}
          membersList={membersList}
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-6 right-5 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-sky-500/50 text-xs font-medium flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  // ================= RENDER PUBLIC / MEMBER LANDING PAGE =================
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans selection:bg-sky-700 selection:text-white">
      
      {/* 1. Official Header & Navigation (2-Tier Layout) */}
      <Navbar
        settings={settings}
        currentUser={currentUser}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenRegister={handleOpenAssociationApplyFlow}
        onLogout={handleLogout}
        onOpenCustomizer={() => setIsAdminCustomizerOpen(true)}
        onNavigateToAdmin={() => handleOpenAdminView('all')}
        onNavigateToPending={() => handleOpenAdminView('pending')}
        pendingCount={pendingMembersCount}
        onOpenCertificate={() => handleOpenCertificate(currentUser)}
        onOpenReceipt={() => handleOpenReceiptModal(currentUser)}
        onOpenDeModal={() => setIsDeModalOpen(true)}
        onOpenInbox={() => setIsInboxModalOpen(true)}
        unreadCount={unreadMessagesCount}
        unreadNewsCount={unreadNewsCount}
        activeTab={activeLandingTab}
        onSelectTab={setActiveLandingTab}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
      />

      {/* 2. Main Page Content (แสดงทีละหน้าตามแถบนำทาง ไม่ซ้อนทุกหน้าให้อึดอัด เพื่อความสวยงาม) */}
      <main className="flex-grow">
        {/* หน้า 1: หน้าแรก (Hero Section) */}
        {activeLandingTab === 'home' && (
          <HeroSection
            settings={settings}
            currentUser={currentUser}
            onLoginSuccess={handleLoginSuccess}
            onLogout={handleLogout}
            onOpenRegister={handleOpenAssociationApplyFlow}
            onNavigateToAdmin={() => handleOpenAdminView('all')}
            onNavigateToPending={() => handleOpenAdminView('pending')}
            pendingCount={pendingMembersCount}
            onOpenCertificate={() => handleOpenCertificate(currentUser)}
            onOpenReceipt={() => handleOpenReceiptModal(currentUser)}
            onOpenDeModal={() => setIsDeModalOpen(true)}
            onOpenManageFrequencies={() => setIsManageFreqOpen(true)}
            onOpenCustomizer={() => setIsAdminCustomizerOpen(true)}
            onOpenEditProfile={() => setIsEditProfileOpen(true)}
          />
        )}

        {/* หน้า 2: ค้นหาเพื่อนสมาชิก (Member Directory) - เฉพาะเมื่อเข้าสู่ระบบตามเงื่อนไขข้อ 2 */}
        {activeLandingTab === 'directory' && (
          currentUser ? (
            <MemberDirectorySection
              settings={settings}
              membersList={membersList}
              currentUser={currentUser}
              onChatWithMember={handleStartChatWithMember}
              onOpenDeModal={() => setIsDeModalOpen(true)}
              onOpenLogin={() => setIsLoginOpen(true)}
              onOpenProfile={handleOpenProfileModal}
              onOpenReceipt={() => handleOpenReceiptModal(currentUser)}
              onSelectTab={setActiveLandingTab}
            />
          ) : (
            <div className="py-20 px-4 bg-slate-900 text-center min-h-[60vh] flex flex-col items-center justify-center">
              <div className="max-w-md bg-slate-800/95 border border-cyan-500/50 rounded-2xl p-8 shadow-2xl space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-sky-900/60 border border-sky-400/50 flex items-center justify-center mx-auto text-sky-300">
                  <CheckCircle className="w-8 h-8 text-cyan-400" />
                </div>
                <h3 className="text-xl font-bold text-white">ระบบทำเนียบเพื่อนสมาชิก</h3>
                <p className="text-sm text-slate-300 font-light leading-relaxed">
                  เพื่อรักษาความเป็นส่วนตัวและความปลอดภัยของข้อมูลสมาชิกสมาคมฯ กรุณาเข้าสู่ระบบก่อนเข้าดูทำเนียบเพื่อนสมาชิก
                </p>
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => setIsLoginOpen(true)}
                    className="flex-1 py-2.5 bg-gradient-to-r from-cyan-600 to-sky-700 hover:from-cyan-500 hover:to-sky-600 text-white font-bold rounded-xl text-sm shadow-md transition cursor-pointer"
                  >
                    เข้าสู่ระบบสมาชิก
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegisterOpen(true)}
                    className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-sm shadow-md transition cursor-pointer"
                  >
                    สมัครสมาชิกใหม่
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {/* หน้า 3: ข่าวและประกาศ (News) */}
        {activeLandingTab === 'news' && (
          <NewsSection
            settings={settings}
            newsList={newsList}
            currentUser={currentUser}
            unreadNewsCount={unreadNewsCount}
            readNewsIds={readNewsIds}
            onReadArticle={handleMarkNewsAsRead}
            onMarkAllAsRead={handleMarkAllNewsAsRead}
            onAddNewNews={() => setIsAddNewsOpen(true)}
          />
        )}

        {/* หน้า 4: สถานีทวนสัญญาณ & ความถี่ (Radio Repeaters & Frequencies) */}
        {activeLandingTab === 'repeaters' && (
          <FrequencySection settings={settings} />
        )}

        {/* หน้า 5: บริการสมาชิก (Quick Member Services Grid) */}
        {activeLandingTab === 'services' && (
          <QuickServicesSection
            settings={settings}
            onOpenRegister={handleOpenAssociationApplyFlow}
            onCheckMemberClick={() => {
              if (currentUser) {
                setActiveLandingTab('directory');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                setIsLoginOpen(true);
              }
            }}
          />
        )}

        {/* หน้า 6: ติดต่อสมาคม (Contact Section - มีข้อมูลติดต่อทั้งหมดและเครดิตผู้พัฒนาเฉพาะหน้านี้) */}
        {activeLandingTab === 'contact' && (
          <ContactSection
            settings={settings}
            onOpenLogin={() => setIsLoginOpen(true)}
            onOpenRegister={handleOpenAssociationApplyFlow}
          />
        )}
      </main>

      {/* Discreet Developer Credit Bar across every page (ขอแบบเนียนๆ ไม่ต้องโดดเด่นมาก) */}
      <DeveloperCredit variant="dark" />

      {/* Modals */}
      <LoginModal
        isOpen={isLoginOpen}
        settings={settings}
        membersList={membersList}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onOpenRegister={() => {
          setIsLoginOpen(false);
          handleOpenAssociationApplyFlow();
        }}
      />

      {/* Modal for existing Association Members: Copy Link or Register for Someone Else */}
      <ApplyForOtherModal
        isOpen={isApplyForOtherOpen}
        onClose={() => setIsApplyForOtherOpen(false)}
        onProceedForOther={() => {
          setIsApplyForOtherOpen(false);
          setRegisterForOtherMode(true);
          setIsAssociationPrepOpen(true);
        }}
        currentUser={currentUser}
        settings={settings}
      />

      {/* Pre-Application Checklist Popup: สิ่งที่ท่านต้องเตรียมในการสมัครสมาชิกสมาคม */}
      <AssociationPrepModal
        isOpen={isAssociationPrepOpen}
        onClose={() => {
          setIsAssociationPrepOpen(false);
          setRegisterForOtherMode(false);
        }}
        onConfirmProceed={() => {
          setIsAssociationPrepOpen(false);
          setIsRegisterOpen(true);
        }}
        settings={settings}
      />

      <RegisterModal
        isOpen={isRegisterOpen}
        onClose={() => {
          setIsRegisterOpen(false);
          setRegisterForOtherMode(false);
        }}
        onRegisterSuccess={handleRegisterSuccess}
        defaultSettings={settings}
        onOpenReceipt={handleOpenReceiptModal}
        membersList={membersList}
        currentUser={currentUser}
        applyForOther={registerForOtherMode}
      />

      {/* Official Certificate Modal */}
      <CertificateModal
        isOpen={isCertificateOpen}
        onClose={() => setIsCertificateOpen(false)}
        member={receiptMember || currentUser || membersList[0]}
        settings={settings}
      />

      {/* Official Member Receipt Modal (e-Receipt & Scanned Receipt) */}
      <MemberReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        member={receiptMember || currentUser || membersList[0]}
        currentUser={currentUser}
      />

      {/* DE Network Modal */}
      <DENetworkModal
        isOpen={isDeModalOpen}
        onClose={() => setIsDeModalOpen(false)}
        currentUser={currentUser}
        onSubmitDeRequest={handleSubmitDeRequest}
        deQuestions={deQuestions}
        deRequests={deRequests}
      />

      {/* Callsign Prompt Modal for members awaiting Callsign */}
      <CallsignPromptModal
        isOpen={isCallsignPromptOpen}
        onClose={() => setIsCallsignPromptOpen(false)}
        member={currentUser}
        onSaveCallsign={handleSaveCallsign}
      />

      {/* Standby Frequencies Manager Modal (3 Radios: เครื่องดำ, POC, เครื่องแดง) */}
      <ManageFrequenciesModal
        isOpen={isManageFreqOpen}
        onClose={() => setIsManageFreqOpen(false)}
        currentUser={currentUser}
        onSaveFrequencies={handleSaveFrequencies}
      />

      <AdminCustomizerModal
        isOpen={isAdminCustomizerOpen}
        onClose={() => setIsAdminCustomizerOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />

      <AddNewsModal
        isOpen={isAddNewsOpen}
        onClose={() => setIsAddNewsOpen(false)}
        onAddNews={handleAddNews}
      />

      {/* Direct Chat Modal */}
      <DirectChatModal
        isOpen={isChatModalOpen}
        onClose={() => {
          setIsChatModalOpen(false);
          setChatRecipient(null);
        }}
        currentUser={currentUser}
        recipient={chatRecipient}
        messages={messages}
        onSendMessage={handleSendMessage}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenProfile={handleOpenProfileModal}
        onMarkAsRead={handleMarkSenderAsRead}
      />

      {/* Message Inbox Modal (สไตล์ LINE / Messenger) */}
      <MessageInboxModal
        isOpen={isInboxModalOpen}
        onClose={() => setIsInboxModalOpen(false)}
        currentUser={currentUser}
        messages={messages}
        membersList={membersList}
        onReplyMember={(replyTarget) => handleStartChatWithMember(replyTarget)}
        onMarkAsRead={handleMarkSenderAsRead}
        onOpenProfile={handleOpenProfileModal}
      />

      {/* Member Profile Modal (สำหรับดูโปรไฟล์เพื่อนสมาชิกเมื่อนึกไม่ออกว่าใคร) */}
      <MemberProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => {
          setIsProfileModalOpen(false);
          setProfileMember(null);
        }}
        member={profileMember}
        currentUser={currentUser}
        onChatWithMember={(targetMember) => {
          setIsProfileModalOpen(false);
          handleStartChatWithMember(targetMember);
        }}
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenDeModal={() => setIsDeModalOpen(true)}
        onOpenReceipt={handleOpenReceiptModal}
        onOpenCertificate={(targetMem) => handleOpenCertificate(targetMem || currentUser)}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
      />

      {/* Association Logo Lightbox Preview & Download Modal */}
      <LogoPreviewModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
        logoUrl={modalLogoUrl || settings.customLogoUrl}
        settings={settings}
      />

      {/* Edit Profile Modal (บีบอัดภาพถ่าย ≤ 25 KB & ซิงก์คลาวด์กลาง) */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        currentUser={currentUser}
        onSaveProfile={handleSaveProfile}
      />

      {/* Modal แจ้งเตือนสถานะรออนุมัติหนังสือรับรอง สำหรับสมาชิกใหม่หรือยังไม่ได้รับการอนุมัติ */}
      {pendingCertAlert && (
        <div 
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPendingCertAlert(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 p-6 text-center space-y-4 animate-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
              <Clock className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                สถานะ: รอเจ้าหน้าที่สมาคมตรวจสอบและอนุมัติ ต่อไป
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-2.5">
                รอเจ้าหน้าที่สมาคมตรวจสอบและอนุมัติ ต่อไป
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                ใบสมัครและเอกสารหลักฐานของท่านอยู่ระหว่างการตรวจสอบโดยนายทะเบียนสมาคมฯ 
                เมื่อเจ้าหน้าที่อนุมัติสถานะการเป็นสมาชิกเรียบร้อยแล้ว ท่านจึงจะสามารถดาวน์โหลดหนังสือรับรองสมาชิกฉบับสมบูรณ์ได้
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">ผู้สมัคร / สมาชิก:</span>
                <span className="font-bold text-slate-800">{pendingCertUser?.fullName || currentUser?.fullName || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">สถานะสมาชิก:</span>
                <span className="font-semibold text-amber-700">{pendingCertUser?.status || currentUser?.status || 'รอตรวจสอบ'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">หมายเหตุ:</span>
                <span className="text-slate-600">สามารถดาวน์โหลดใบเสร็จรับเงิน (e-Receipt) ได้ทันที</span>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPendingCertAlert(false);
                  handleOpenReceiptModal(pendingCertUser || currentUser);
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs transition cursor-pointer shadow"
              >
                ดูใบเสร็จรับเงิน
              </button>
              <button
                type="button"
                onClick={() => setPendingCertAlert(false)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow"
              >
                รับทราบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-24 right-5 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl border border-sky-500/50 text-xs font-medium flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
