import { toJpeg } from 'html-to-image';
import {
  Award,
  BookOpen,
  Camera,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Download,
  GraduationCap,
  Heart,
  HeartHandshake,
  Lock,
  MapPin,
  Search,
  Share2,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookletExportModal } from '../../components/BookletExportModal';
import { HeritageBiodataCard } from '../../components/HeritageBiodataCard';
import { HonoursShowcaseSection } from '../../components/HonoursShowcaseSection';
import { MasterBiodataEditorModal } from '../../components/MasterBiodataEditorModal';
import { MasterSpreadsheetImportBox } from '../../components/MasterSpreadsheetImportBox';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  buildMarriedAdminNote,
  buildRecycledAdminNote,
  computeBiodataCompleteness,
  formatCandidateDisplayName,
  formatFatherDisplayName,
  isFieldMissingValue,
  markSeedIdDeleted,
  matchesDirectorySearchMode,
  parseMarriedAdminNote,
  parseRecycledAdminNote,
  type DirectorySearchMode,
} from '../../lib/biodataCompleteness';
import { INDIA_STATES_DISTRICTS } from '../../data/indianLocations';
import {
  extractProfileStateDistrict,
  matchesAgeGroup,
  type AgeGroupFilter,
} from '../../lib/locationMatcher';
import { getMedhaviCounts } from '../../data/sammelanHonours2026';
import { resolveDirectoryPhotoUrl } from '../../data/sammelanDirectory2026';
import {
  buildShuffleOrderMap,
  sortDirectorySubmissions,
  type DirectorySortMode,
} from '../../lib/directorySort';
import { computeDirectoryDuplicates } from '../../lib/duplicateDetector';
import {
  buildProfileUpdateShareUrl,
  copyTextToClipboard,
  extractInitialProfilePhotos,
  generateUpdateToken,
  isUpdateLinkExpired,
  resolveShareableHttpsOrigin,
} from '../../lib/profileUpdateLinks';
import {
  cleanLegacySheetAboutInFirestore,
  deleteKarmaSubmission,
  fileToUploadUrl,
  getKarmaConfig,
  getOrCreateActiveProfileUpdateLink,
  getUserLikedProfileIds,
  listActiveProfileUpdateLinks,
  listDirectorySubmissions,
  listPendingProfileUpdateLinks,
  listUserPayments,
  moderateSubmission,
  rejectProfileUpdateLinkByAdmin,
  submitKarmaPayment,
  syncDuplicateIndexForSubmissions,
  toggleUserLikedProfile,
} from '../../lib/storeService';
import type {
  AppKarmaConfig,
  KarmaPayment,
  KarmaProfileUpdateLink,
  KarmaSubmission,
  ModerationStatus,
} from '../../types/models';

export function KarmaDirectoryPage() {
  const { lang, t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, realIsMasterAdmin, refreshUserProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canManageDirectory = Boolean(isKarmaAdmin || isMasterAdmin);
  const canDeleteDirectory = Boolean(realIsMasterAdmin && isMasterAdmin);
  const rawSection = canDeleteDirectory ? searchParams.get('section') || 'matrimonial' : 'matrimonial';
  const activeSection: 'matrimonial' | 'medhavi' | 'samaj_gaurav' =
    rawSection === 'samaj_gaurav'
      ? 'samaj_gaurav'
      : rawSection.startsWith('medhavi')
        ? 'medhavi'
        : 'matrimonial';
  const initialMedhaviClass =
    rawSection === 'medhavi_12' ? '12th' : rawSection === 'medhavi_10' ? '10th' : 'all';
  const baseHonourCounts = useMemo(() => getMedhaviCounts(), []);
  const [honourCounts, setHonourCounts] = useState({
    medhavi: baseHonourCounts.total,
    samajGaurav: baseHonourCounts.samajGaurav,
  });

  const switchSection = (next: 'matrimonial' | 'medhavi' | 'samaj_gaurav') => {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'matrimonial') nextParams.delete('section');
    else nextParams.set('section', next);
    setSearchParams(nextParams, { replace: true });
  };

  const [config, setConfig] = useState<AppKarmaConfig | null>(null);
  const [userPayments, setUserPayments] = useState<KarmaPayment[]>([]);
  const [profiles, setProfiles] = useState<KarmaSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Payment form state
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedRegisterLink, setCopiedRegisterLink] = useState(false);

  // Directory filters, sort/shuffle & progressive reveal
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState<DirectorySearchMode>('all');
  const [genderFilter, setGenderFilter] = useState<'all' | 'groom' | 'bride'>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [ageFilter, setAgeFilter] = useState<AgeGroupFilter>('all');
  const [likedOnly, setLikedOnly] = useState<boolean>(false);
  const [withPhotoOnly, setWithPhotoOnly] = useState<boolean>(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'complete' | 'incomplete' | 'duplicate' | 'married' | 'recycle_bin'
  >('all');
  const [photoPendingOnly, setPhotoPendingOnly] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [sortMode, setSortMode] = useState<DirectorySortMode>('shuffled');
  const [hasCustomSort, setHasCustomSort] = useState(false);
  const [shuffleRankMap, setShuffleRankMap] = useState<Record<string, number>>({});
  const [visibleCount, setVisibleCount] = useState(20);
  const [selectedProfile, setSelectedProfile] = useState<KarmaSubmission | null>(null);
  const [editingProfile, setEditingProfile] = useState<KarmaSubmission | null>(null);
  const [editingUpdateLink, setEditingUpdateLink] = useState<KarmaProfileUpdateLink | null>(null);
  const [pendingUpdateLinks, setPendingUpdateLinks] = useState<KarmaProfileUpdateLink[]>([]);
  const [activeLinksMap, setActiveLinksMap] = useState<Map<string, KarmaProfileUpdateLink>>(
    () => new Map()
  );
  const [lastShareUrl, setLastShareUrl] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<KarmaSubmission | null>(null);
  const [bookletOpen, setBookletOpen] = useState(false);
  const [downloadingCardJpeg, setDownloadingCardJpeg] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const cardPosterExportRef = useRef<HTMLDivElement>(null);

  const isUnlocked = Boolean(user?.karmaDirectoryPaid || canManageDirectory);
  const effectiveSortMode: DirectorySortMode = hasCustomSort
    ? sortMode
    : canManageDirectory
      ? 'newest_first'
      : 'shuffled';

  const applyShuffleSeed = (items: KarmaSubmission[]) => {
    setShuffleRankMap(buildShuffleOrderMap(items.map((item) => item.id)));
  };

  const loadData = async (forceRefresh = false) => {
    if (!user) return;
    setLoading(true);
    try {
      await refreshUserProfile(false);
      const [cfg, pays] = await Promise.all([getKarmaConfig(), listUserPayments(user.uid)]);
      setConfig(cfg);
      setUserPayments(pays);
      if (user.karmaDirectoryPaid || canManageDirectory) {
        const [dir, pendingLinks, activeLinks] = await Promise.all([
          listDirectorySubmissions(canManageDirectory, forceRefresh),
          canManageDirectory ? listPendingProfileUpdateLinks() : Promise.resolve([]),
          canManageDirectory ? listActiveProfileUpdateLinks() : Promise.resolve([]),
        ]);
        setProfiles(dir);
        if (canManageDirectory) {
          setPendingUpdateLinks(pendingLinks);
          setActiveLinksMap(new Map(activeLinks.map((item) => [item.submissionId, item])));
          void syncDuplicateIndexForSubmissions(dir);
        }
        setShuffleRankMap((prev) =>
          Object.keys(prev).length > 0 ? prev : buildShuffleOrderMap(dir.map((item) => item.id))
        );
      }
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Failed to load directory');
    } finally {
      setLoading(false);
    }
  };

  const currentUid = user?.uid;
  const paidFlag = Boolean(user?.karmaDirectoryPaid);

  useEffect(() => {
    if (!currentUid) return;
    let active = true;
    const paidOrAdmin = paidFlag || canManageDirectory;
    void (async () => {
      try {
        const [cfg, pays, savedLikes] = await Promise.all([
          getKarmaConfig(),
          listUserPayments(currentUid),
          getUserLikedProfileIds(currentUid),
        ]);
        if (!active) return;
        setConfig(cfg);
        setUserPayments(pays);
        setLikedIds(savedLikes);
        if (paidOrAdmin) {
          const [dir, pendingLinks, activeLinks] = await Promise.all([
            listDirectorySubmissions(canManageDirectory),
            canManageDirectory ? listPendingProfileUpdateLinks() : Promise.resolve([]),
            canManageDirectory ? listActiveProfileUpdateLinks() : Promise.resolve([]),
          ]);
          if (active) {
            setProfiles(dir);
            applyShuffleSeed(dir);
            if (canManageDirectory) {
              setPendingUpdateLinks(pendingLinks);
              setActiveLinksMap(new Map(activeLinks.map((item) => [item.submissionId, item])));
              void syncDuplicateIndexForSubmissions(dir);
              if (realIsMasterAdmin) {
                void cleanLegacySheetAboutInFirestore();
              }
            }
          }
        }
      } catch (err) {
        if (active) {
          setActionNotice(err instanceof Error ? err.message : 'Failed to load directory');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentUid, paidFlag, canManageDirectory, realIsMasterAdmin]);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (!dialog) return;
    if (selectedProfile && !dialog.open) dialog.showModal();
    else if (!selectedProfile && dialog.open) dialog.close();
  }, [selectedProfile]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (pendingDelete && !dialog.open) dialog.showModal();
    else if (!pendingDelete && dialog.open) dialog.close();
  }, [pendingDelete]);

  const handleCopyUpi = () => {
    if (!config?.upiId) return;
    navigator.clipboard.writeText(config.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePaymentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !config || !screenshotFile || !utrNumber.trim()) return;
    setSubmittingPayment(true);
    try {
      const screenshotUrl = await fileToUploadUrl(
        screenshotFile,
        `karma/uploads/${user.uid}/payments/${Date.now()}_${screenshotFile.name}`
      );
      await submitKarmaPayment({
        uid: user.uid,
        userEmail: user.email,
        userName: user.displayName,
        amount: config.directoryFeeInr,
        utrNumber: utrNumber.trim(),
        screenshotUrl,
      });
      setUtrNumber('');
      setScreenshotFile(null);
      await loadData();
    } finally {
      setSubmittingPayment(false);
    }
  };

  const latestPayment = userPayments[0];
  const hasPendingPayment = latestPayment?.status === 'pending';

  const handleCopyRegisterLink = () => {
    const shareUrl = `${resolveShareableHttpsOrigin()}/register`;
    copyTextToClipboard(shareUrl);
    setCopiedRegisterLink(true);
    setTimeout(() => setCopiedRegisterLink(false), 2000);
  };

  const handleQuickModerate = async (sub: KarmaSubmission, nextStatus: ModerationStatus) => {
    setActionNotice(null);
    try {
      await moderateSubmission(sub.id, nextStatus, sub.adminNote);
      setProfiles((prev) =>
        prev.map((item) =>
          item.id === sub.id ? { ...item, status: nextStatus, adminNote: sub.adminNote } : item
        )
      );
      setActionNotice(
        nextStatus === 'approved'
          ? lang === 'hi'
            ? `${sub.matrimonial?.candidateName} को स्वीकृत (लाइव) कर दिया गया।`
            : `${sub.matrimonial?.candidateName} approved and published.`
          : lang === 'hi'
            ? `${sub.matrimonial?.candidateName} को पेंडिंग समीक्षा कतार में रखा गया।`
            : `${sub.matrimonial?.candidateName} moved to pending review.`
      );
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleCopyUpdateLink = async (sub: KarmaSubmission): Promise<boolean> => {
    if (!user || !canManageDirectory || !sub.matrimonial) return false;
    setActionNotice(null);
    const existing = activeLinksMap.get(sub.id);
    const hasExisting = Boolean(
      existing && existing.status === 'active' && !isUpdateLinkExpired(existing)
    );
    const preToken = hasExisting ? existing!.token : generateUpdateToken(24);
    const preShareUrl = buildProfileUpdateShareUrl(preToken);
    copyTextToClipboard(preShareUrl);

    try {
      const result = await getOrCreateActiveProfileUpdateLink(
        sub,
        {
          uid: user.uid,
          displayName: user.displayName,
        },
        preToken
      );
      const finalUrl = buildProfileUpdateShareUrl(result.link.token);
      if (finalUrl !== preShareUrl) {
        copyTextToClipboard(finalUrl);
      }
      setActiveLinksMap((prev) => {
        const next = new Map(prev);
        next.set(sub.id, result.link);
        return next;
      });
      setLastShareUrl(finalUrl);
      const name = formatCandidateDisplayName(sub.matrimonial.candidateName) || sub.refCode;
      setActionNotice(
        result.createdNew
          ? lang === 'hi'
            ? `${name} की नई 2-ओपन अपडेट लिंक बन गई व कॉपी हो गई! (जब तक यह 2 बार उपयोग न हो जाए, यही लिंक रहेगी)`
            : `New 2-open update link created & copied for ${name}!`
          : lang === 'hi'
            ? `${name} की पहले से सक्रिय लिंक कॉपी हो गई (${result.link.openCount}/${result.link.maxOpens} बार खुली — यही लिंक मान्य है)।`
            : `Existing active link copied for ${name} (${result.link.openCount}/${result.link.maxOpens} opens).`
      );
      return true;
    } catch (err) {
      setLastShareUrl(null);
      setActionNotice(err instanceof Error ? err.message : 'Failed to create update link');
      return false;
    }
  };

  const handleToggleLike = async (sub: KarmaSubmission) => {
    if (!user) return;
    const nextLikes = await toggleUserLikedProfile(user.uid, sub.id);
    setLikedIds(nextLikes);
    const added = nextLikes.includes(sub.id);
    const name = formatCandidateDisplayName(sub.matrimonial?.candidateName) || sub.refCode;
    setActionNotice(
      added
        ? lang === 'hi'
          ? `${name} आपकी पसंद सूची में सेव किया गया।`
          : `${name} saved to your Likes.`
        : lang === 'hi'
          ? `${name} को पसंद सूची से हटाया गया।`
          : `${name} removed from Likes.`
    );
  };

  const handleToggleMarried = async (sub: KarmaSubmission, nextMarried: boolean) => {
    if (!canDeleteDirectory) return;
    setActionNotice(null);
    try {
      const nextStatus: ModerationStatus = nextMarried ? 'rejected' : 'approved';
      const nextNote = nextMarried ? buildMarriedAdminNote(user?.email) : '';
      await moderateSubmission(sub.id, nextStatus, nextNote);
      setProfiles((prev) =>
        prev.map((item) =>
          item.id === sub.id ? { ...item, status: nextStatus, adminNote: nextNote } : item
        )
      );
      const name = formatCandidateDisplayName(sub.matrimonial?.candidateName) || sub.refCode;
      setActionNotice(
        nextMarried
          ? lang === 'hi'
            ? `${name} को "विवाह हो गया" रिकॉर्ड में सुरक्षित किया गया (अब सामान्य यूज़र्स को नहीं दिखेगा)।`
            : `${name} archived in Master Admin Married records.`
          : lang === 'hi'
            ? `${name} को विवाह-संपन्न रिकॉर्ड से वापस सक्रिय डायरेक्टरी में लाया गया।`
            : `${name} restored to live Directory.`
      );
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleRestoreFromRecycleBin = async (sub: KarmaSubmission) => {
    setActionNotice(null);
    try {
      await moderateSubmission(sub.id, 'pending', '');
      setProfiles((prev) =>
        prev.map((item) =>
          item.id === sub.id ? { ...item, status: 'pending', adminNote: '' } : item
        )
      );
      setActionNotice(
        lang === 'hi'
          ? `${formatCandidateDisplayName(sub.matrimonial?.candidateName) || sub.refCode} को रिसाइकिल बिन से बहाल कर पेंडिंग में रखा गया।`
          : `${sub.matrimonial?.candidateName || sub.refCode} restored to Pending.`
      );
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Restore failed');
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || !canDeleteDirectory) return;
    setDeleting(true);
    setActionNotice(null);
    const targetName =
      formatCandidateDisplayName(pendingDelete.matrimonial?.candidateName) ||
      pendingDelete.matrimonial?.candidateName ||
      pendingDelete.refCode;
    const alreadyRecycled =
      pendingDelete.status === 'rejected' &&
      parseRecycledAdminNote(pendingDelete.adminNote).isRecycled;

    try {
      markSeedIdDeleted(pendingDelete.id);
      if (alreadyRecycled) {
        await deleteKarmaSubmission(pendingDelete.id);
        setProfiles((prev) => prev.filter((item) => item.id !== pendingDelete.id));
        if (selectedProfile?.id === pendingDelete.id) setSelectedProfile(null);
        setActionNotice(
          lang === 'hi'
            ? `${targetName} का कार्ड रिसाइकिल बिन से स्थायी रूप से हटाया गया।`
            : `${targetName} was permanently deleted.`
        );
      } else {
        const recycledNote = buildRecycledAdminNote(user?.email);
        await moderateSubmission(pendingDelete.id, 'rejected', recycledNote);
        setProfiles((prev) =>
          prev.map((item) =>
            item.id === pendingDelete.id
              ? { ...item, status: 'rejected', adminNote: recycledNote }
              : item
          )
        );
        if (selectedProfile?.id === pendingDelete.id) setSelectedProfile(null);
        setActionNotice(
          lang === 'hi'
            ? `${targetName} का कार्ड रिसाइकिल बिन में भेजा गया।`
            : `${targetName} moved to Recycle Bin.`
        );
      }
      setPendingDelete(null);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const recycledProfiles = useMemo(
    () =>
      profiles.filter(
        (p) => p.status === 'rejected' && parseRecycledAdminNote(p.adminNote).isRecycled
      ),
    [profiles]
  );

  const marriedProfiles = useMemo(
    () =>
      profiles.filter(
        (p) => p.status === 'rejected' && parseMarriedAdminNote(p.adminNote).isMarried
      ),
    [profiles]
  );

  const activeProfiles = useMemo(
    () =>
      profiles.filter(
        (p) =>
          !(
            p.status === 'rejected' &&
            (parseRecycledAdminNote(p.adminNote).isRecycled ||
              parseMarriedAdminNote(p.adminNote).isMarried)
          )
      ),
    [profiles]
  );

  const likedIdSet = useMemo(() => new Set(likedIds), [likedIds]);

  const locationOptions = useMemo(() => {
    const visiblePool = canManageDirectory
      ? activeProfiles
      : activeProfiles.filter((p) => p.status === 'approved');
    const stateCounts = new Map<string, number>();
    const districtsByState = new Map<string, Map<string, number>>();

    for (const st of INDIA_STATES_DISTRICTS) {
      stateCounts.set(st.stateHi, 0);
      districtsByState.set(st.stateHi, new Map());
    }

    for (const p of visiblePool) {
      const loc = extractProfileStateDistrict(p.matrimonial);
      if (!loc.stateHi) continue;
      stateCounts.set(loc.stateHi, (stateCounts.get(loc.stateHi) || 0) + 1);
      if (loc.district) {
        if (!districtsByState.has(loc.stateHi)) {
          districtsByState.set(loc.stateHi, new Map());
        }
        const dMap = districtsByState.get(loc.stateHi)!;
        dMap.set(loc.district, (dMap.get(loc.district) || 0) + 1);
      }
    }

    const states = Array.from(stateCounts.entries())
      .filter(([name, cnt]) => cnt > 0 || name === 'मध्य प्रदेश' || name === 'महाराष्ट्र')
      .sort((a, b) => b[1] - a[1]);

    const districtsMap = new Map<string, number>();
    if (stateFilter !== 'all') {
      const known = INDIA_STATES_DISTRICTS.find((s) => s.stateHi === stateFilter)?.districts || [];
      for (const kd of known) districtsMap.set(kd, 0);
      const fromData = districtsByState.get(stateFilter);
      if (fromData) {
        for (const [dName, dCnt] of fromData.entries()) {
          districtsMap.set(dName, dCnt);
        }
      }
    }

    const districts = Array.from(districtsMap.entries())
      .filter(([, cnt]) => cnt > 0 || stateFilter !== 'all')
      .sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        return a[0].localeCompare(b[0], 'hi');
      });

    return { states, districts };
  }, [activeProfiles, canManageDirectory, stateFilter]);

  const duplicateMap = useMemo(() => {
    if (!canManageDirectory) return new Map();
    return computeDirectoryDuplicates(activeProfiles, 50);
  }, [activeProfiles, canManageDirectory]);

  const pendingUpdateMap = useMemo(() => {
    const map = new Map<string, KarmaProfileUpdateLink>();
    for (const lnk of pendingUpdateLinks) {
      if (!map.has(lnk.submissionId)) map.set(lnk.submissionId, lnk);
    }
    return map;
  }, [pendingUpdateLinks]);

  const filteredProfiles = useMemo(() => {
    const sourcePool =
      canManageDirectory && statusFilter === 'recycle_bin'
        ? recycledProfiles
        : canDeleteDirectory && statusFilter === 'married'
          ? marriedProfiles
          : activeProfiles;
    const matching = sourcePool.filter((p) => {
      const m = p.matrimonial;
      if (!m) return false;
      if (!canManageDirectory && p.status !== 'approved') return false;
      if (canManageDirectory && statusFilter !== 'recycle_bin' && statusFilter !== 'married') {
        if (statusFilter === 'pending' && p.status !== 'pending' && !pendingUpdateMap.has(p.id)) {
          return false;
        }
        if (statusFilter === 'approved' && p.status !== 'approved') return false;
        if (statusFilter === 'complete' && !computeBiodataCompleteness(m).isComplete) return false;
        if (statusFilter === 'incomplete' && computeBiodataCompleteness(m).isComplete) return false;
        if (statusFilter === 'duplicate' && !duplicateMap.has(p.id)) return false;
      }
      if (genderFilter !== 'all' && m.gender !== genderFilter) return false;
      if (stateFilter !== 'all') {
        const loc = extractProfileStateDistrict(m);
        if (loc.stateHi !== stateFilter) return false;
        if (districtFilter !== 'all' && loc.district !== districtFilter) return false;
      }
      if (ageFilter !== 'all' && !matchesAgeGroup(m.dobOrAge, ageFilter)) return false;
      if (likedOnly && !likedIdSet.has(p.id)) return false;
      if (withPhotoOnly && !m.photoUrl) return false;
      if (photoPendingOnly && m.photoUrl) return false;
      if (!search.trim()) return true;
      return matchesDirectorySearchMode(p, search, searchMode, canManageDirectory);
    });
    return sortDirectorySubmissions(matching, effectiveSortMode, shuffleRankMap);
  }, [
    activeProfiles,
    recycledProfiles,
    marriedProfiles,
    canManageDirectory,
    canDeleteDirectory,
    statusFilter,
    genderFilter,
    stateFilter,
    districtFilter,
    ageFilter,
    likedOnly,
    likedIdSet,
    withPhotoOnly,
    photoPendingOnly,
    search,
    searchMode,
    effectiveSortMode,
    shuffleRankMap,
    duplicateMap,
    pendingUpdateMap,
  ]);

  const activeFilterCount =
    (genderFilter !== 'all' ? 1 : 0) +
    (stateFilter !== 'all' ? 1 : 0) +
    (districtFilter !== 'all' ? 1 : 0) +
    (ageFilter !== 'all' ? 1 : 0) +
    (likedOnly ? 1 : 0) +
    (withPhotoOnly ? 1 : 0) +
    (effectiveSortMode !== (canManageDirectory ? 'newest_first' : 'shuffled') ? 1 : 0) +
    (canManageDirectory && statusFilter !== 'all' ? 1 : 0) +
    (canManageDirectory && photoPendingOnly ? 1 : 0);

  const missingPhotoCount = activeProfiles.filter((p) => !p.matrimonial?.photoUrl).length;
  const approvedCount = activeProfiles.filter((p) => p.status === 'approved').length;
  const pendingCount = activeProfiles.filter(
    (p) => p.status === 'pending' || pendingUpdateMap.has(p.id)
  ).length;
  const complete100Count = activeProfiles.filter(
    (p) => computeBiodataCompleteness(p.matrimonial).isComplete
  ).length;
  const incompleteCount = activeProfiles.length - complete100Count;
  const duplicateCount = duplicateMap.size;
  const marriedCount = marriedProfiles.length;
  const recycleBinCount = recycledProfiles.length;
  const likedCount = useMemo(
    () => activeProfiles.filter((p) => likedIdSet.has(p.id)).length,
    [activeProfiles, likedIdSet]
  );

  const sectionSwitcherBar = (
    <nav
      aria-label={lang === 'hi' ? 'निर्देशिका एवं सम्मान श्रेणियाँ' : 'Directory & Honours Categories'}
      className="grid grid-cols-1 gap-2 rounded-3xl border border-amber-200 bg-white p-2 shadow-sm sm:grid-cols-3"
    >
      <button
        type="button"
        data-testid="dir-tab-matrimonial"
        onClick={() => switchSection('matrimonial')}
        className={`flex min-h-11 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
          activeSection === 'matrimonial'
            ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white shadow-sm'
            : 'border-amber-200 bg-[#fdf8eb] text-slate-900 hover:bg-amber-100'
        }`}
      >
        <span className="flex items-center gap-2">
          <HeartHandshake className="h-4 w-4 shrink-0" />
          <span>{lang === 'hi' ? 'विवाह परिचय निर्देशिका' : 'Matrimonial Directory'}</span>
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
            activeSection === 'matrimonial'
              ? 'bg-amber-300 text-[#0b2c5d]'
              : 'bg-white text-slate-700'
          }`}
        >
          {lang === 'hi' ? 'युवक-युवती' : 'Yuvak-Yuvati'}
        </span>
      </button>

      <button
        type="button"
        data-testid="dir-tab-medhavi"
        onClick={() => switchSection('medhavi')}
        className={`flex min-h-11 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
          activeSection === 'medhavi'
            ? 'border-[#7c1218] bg-[#7c1218] text-white shadow-sm'
            : 'border-amber-200 bg-[#fdf8eb] text-slate-900 hover:bg-amber-100'
        }`}
      >
        <span className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 shrink-0" />
          <span>
            {lang === 'hi' ? 'मेधावी छात्र (12वीं / 10वीं)' : 'Meritorious (12th / 10th)'}
          </span>
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
            activeSection === 'medhavi'
              ? 'bg-amber-300 text-red-950'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {honourCounts.medhavi}
        </span>
      </button>

      <button
        type="button"
        data-testid="dir-tab-samaj-gaurav"
        onClick={() => switchSection('samaj_gaurav')}
        className={`flex min-h-11 items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition ${
          activeSection === 'samaj_gaurav'
            ? 'border-[#581115] bg-[#581115] text-white shadow-sm'
            : 'border-amber-200 bg-[#fdf8eb] text-slate-900 hover:bg-amber-100'
        }`}
      >
        <span className="flex items-center gap-2">
          <Award className="h-4 w-4 shrink-0" />
          <span>{lang === 'hi' ? 'समाज गौरव सम्मान' : 'Samaj Gaurav Samman'}</span>
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
            activeSection === 'samaj_gaurav'
              ? 'bg-amber-300 text-red-950'
              : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {honourCounts.samajGaurav}
        </span>
      </button>
    </nav>
  );

  if (activeSection === 'medhavi' || activeSection === 'samaj_gaurav') {
    return (
      <div className="space-y-4">
        {sectionSwitcherBar}
        <HonoursShowcaseSection
          key={`${activeSection}-${initialMedhaviClass}`}
          mode={activeSection}
          lang={lang}
          initialClassFilter={initialMedhaviClass}
          onCountsChanged={setHonourCounts}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {canDeleteDirectory && sectionSwitcherBar}
        <div className="h-64 animate-pulse rounded-3xl bg-amber-100/60" />
      </div>
    );
  }

  // LOCKED PAYWALL VIEW
  if (!isUnlocked) {
    const upiDeepLink = config
      ? `upi://pay?pa=${encodeURIComponent(config.upiId)}&pn=${encodeURIComponent(config.upiName)}&am=${config.directoryFeeInr}&cu=INR`
      : '#';

    return (
      <div className="space-y-4">
        {canDeleteDirectory && sectionSwitcherBar}
        <section className="overflow-hidden rounded-3xl border-2 border-amber-300 bg-white shadow-lg">
          <div className="bg-gradient-to-r from-red-900 via-red-800 to-amber-700 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Lock className="h-6 w-6 text-amber-200" />
              </div>
              <div>
                <h2 className="text-base font-extrabold sm:text-lg">{t.directory.lockedTitle}</h2>
                <p className="mt-0.5 text-xs text-amber-100">{t.directory.heading}</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-amber-50">{t.directory.lockedDesc}</p>
            <div
              data-testid="paywall-sla-badge"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-white/15 px-3 py-1 text-[11px] font-extrabold text-amber-100"
            >
              <Clock className="h-3.5 w-3.5 text-amber-200" />
              <span>
                {lang === 'hi'
                  ? 'पेमेंट वेरिफिकेशन के बाद 2 घंटे के भीतर अनलॉक'
                  : 'Unlocks live within 2 hours after payment verification'}
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5">
            {hasPendingPayment ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center">
                <Clock className="mx-auto mb-2 h-9 w-9 text-amber-600" />
                <h3 className="text-sm font-extrabold text-amber-950">{t.directory.pendingTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">{t.directory.pendingDesc}</p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs">
                  <span>UTR: {latestPayment.utrNumber}</span>
                  <span>•</span>
                  <span>₹{latestPayment.amount}</span>
                </div>
              </div>
            ) : (
              <>
                {latestPayment?.status === 'rejected' && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <strong>{lang === 'hi' ? 'पिछला भुगतान अस्वीकृत:' : 'Previous payment rejected:'}</strong>{' '}
                    {latestPayment.adminNote ||
                      (lang === 'hi' ? 'कृपया सही विवरण पुनः भेजें।' : 'Please resubmit valid proof.')}
                  </div>
                )}

                {/* QR Code Card */}
                {config && (
                  <div className="flex flex-col items-center rounded-3xl border border-amber-200 bg-amber-50/50 p-4 text-center">
                    <span className="text-xs font-bold text-slate-600">{t.directory.feeLabel}</span>
                    <div className="mt-0.5 text-2xl font-black text-red-900">₹{config.directoryFeeInr}</div>

                    <div className="mt-3 rounded-2xl border border-amber-200 bg-white p-3 shadow-sm">
                      <img
                        src={config.qrImageUrl}
                        alt="UPI QR Code"
                        className="h-44 w-44 object-contain"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-xs">
                        {t.directory.upiIdLabel}: {config.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-50"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? t.directory.copied : t.directory.copyUpi}</span>
                      </button>
                    </div>

                    <a
                      href={upiDeepLink}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-amber-700 sm:hidden"
                    >
                      {lang === 'hi' ? 'UPI ऐप से भुगतान करें' : 'Open UPI App to Pay'}
                    </a>
                  </div>
                )}

                {/* Payment Verification Proof Form */}
                <form onSubmit={handlePaymentSubmit} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      {t.directory.utrLabel} *
                    </label>
                    <input
                      required
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      placeholder="e.g. 432910847291"
                      className="min-h-11 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-amber-500"
                    />
                  </div>

                  <label className="flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 text-center hover:bg-amber-50">
                    <Upload className="mb-1 h-5 w-5 text-amber-700" />
                    <span className="text-xs font-bold text-amber-950">
                      {screenshotFile ? screenshotFile.name : `${t.directory.screenshotLabel} *`}
                    </span>
                    <input
                      required
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="min-h-11 w-full rounded-2xl bg-gradient-to-r from-amber-600 to-red-800 py-3.5 text-sm font-extrabold text-white shadow-md hover:brightness-105 disabled:opacity-60"
                  >
                    {submittingPayment
                      ? lang === 'hi'
                        ? 'भेजा जा रहा है...'
                        : 'Submitting...'
                      : t.directory.submitPaymentBtn}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    );
  }

  // UNLOCKED ROYAL CREAM HERITAGE DIRECTORY VIEW
  return (
    <div className="space-y-4">
      {canDeleteDirectory && sectionSwitcherBar}
      {/* Official Royal Sammelan Nirdeshika Header */}
      <section className="overflow-hidden rounded-3xl border-2 border-amber-400/80 bg-gradient-to-br from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-0.5 text-[11px] font-extrabold text-amber-200">
            <Sparkles className="h-3 w-3" />
            {lang === 'hi'
              ? 'कर्म • क्षत्रिय राजपूत एकता सम्मेलन 2026'
              : 'Karm • Kshatriya Rajput Ekta Sammelan 2026'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-100 ring-1 ring-emerald-300/50">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            {t.directory.unlockedBadge}
          </span>
        </div>

        <h2 className="mt-2.5 text-center text-xl font-black tracking-wide text-amber-300 sm:text-2xl">
          {lang === 'hi' ? 'विवाह परिचय निर्देशिका' : 'Vivah Parichay Nirdeshika'}
        </h2>
        <p className="mt-1 text-center text-xs text-slate-100">
          {canManageDirectory
            ? lang === 'hi'
              ? `लाइव (स्वीकृत): ${approvedCount} • समीक्षा लंबित: ${pendingCount} • कुल डेटाबेस: ${activeProfiles.length}`
              : `Live: ${approvedCount} • Pending Review: ${pendingCount} • Total Database: ${activeProfiles.length}`
            : lang === 'hi'
              ? `कुल स्वीकृत प्रोफ़ाइल: ${approvedCount} • पूर्ण पारिवारिक बायोडाटा सहित`
              : `Verified Profiles: ${approvedCount} • Complete Family Biodata Directory`}
        </p>

        {canManageDirectory && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleCopyRegisterLink}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-300/60 bg-white/15 px-3.5 py-2 text-xs font-extrabold text-amber-100 transition hover:bg-white/25"
            >
              {copiedRegisterLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-300" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-amber-200" />
              )}
              <span>
                {copiedRegisterLink
                  ? lang === 'hi'
                    ? 'पब्लिक पंजीयन लिंक कॉपी हुआ!'
                    : 'Public /register Link Copied!'
                  : lang === 'hi'
                    ? 'पब्लिक पंजीयन लिंक कॉपी करें (/register)'
                    : 'Copy Public Registration Link (/register)'}
              </span>
            </button>
          </div>
        )}

        {actionNotice && (
          <div
            role="status"
            data-testid="directory-action-notice"
            className="mt-3 space-y-1.5 rounded-xl border border-amber-300 bg-white/95 px-3 py-2 text-center text-xs font-extrabold text-[#0b2c5d]"
          >
            <div>{actionNotice}</div>
            {lastShareUrl && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
                <a
                  href={lastShareUrl}
                  data-testid="generated-update-link-anchor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block max-w-full break-all font-bold text-emerald-800 underline"
                >
                  {lastShareUrl}
                </a>
              </div>
            )}
          </div>
        )}

        {/* Search & Filters */}
        <div className="mt-4 space-y-2.5 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-inner">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? searchMode === 'card_no'
                      ? 'कार्ड नंबर लिखें (जैसे 2665, 5962 या JSPMAT2665)...'
                      : searchMode === 'serial_no'
                        ? 'कार्ड क्रमांक लिखें (जैसे 01, 02, 108)...'
                        : searchMode === 'name'
                          ? 'युवक / युवती या पिता का नाम (हिंदी/English) लिखें...'
                          : 'नाम, कार्ड नं. (2665 / JSPMAT2665), क्रमांक (01) या मोबाइल से खोजें...'
                    : searchMode === 'card_no'
                      ? 'Search by card no. (e.g. 2665, JSPMAT2665)...'
                      : searchMode === 'serial_no'
                        ? 'Search by serial no. (e.g. 01, 108)...'
                        : 'Search by name, card no. (2665), or mobile...'
                }
                className="min-h-11 w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-600"
              />
            </div>

            <button
              type="button"
              data-testid="directory-filter-toggle-btn"
              aria-expanded={filterMenuOpen}
              onClick={() => setFilterMenuOpen((prev) => !prev)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                filterMenuOpen || activeFilterCount > 0
                  ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white shadow-xs'
                  : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>{lang === 'hi' ? 'फ़िल्टर' : 'Filter'}</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-black text-[#0b2c5d]">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                applyShuffleSeed(profiles);
                setHasCustomSort(true);
                setSortMode('shuffled');
              }}
              title={lang === 'hi' ? 'कार्ड्स का क्रम बदलें (शफल)' : 'Reshuffle cards'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-amber-400 hover:bg-amber-50"
            >
              <Shuffle className="h-3.5 w-3.5 text-amber-700" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'शफल' : 'Shuffle'}</span>
            </button>
          </div>

          {/* State & District Cascading Location Filters & Quick User Filters (Master Admin Only Preview) */}
          {canDeleteDirectory && (
            <>
              <div className="grid grid-cols-1 gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-black text-[#0b2c5d]">
                    <MapPin className="h-3 w-3 text-amber-700" />
                    <span>{lang === 'hi' ? '1. राज्य चुनें (State)' : '1. Select State'}</span>
                  </label>
                  <select
                    data-testid="directory-state-filter"
                    value={stateFilter}
                    onChange={(e) => {
                      setStateFilter(e.target.value);
                      setDistrictFilter('all');
                    }}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-amber-600"
                  >
                    <option value="all">{lang === 'hi' ? 'सभी राज्य (All States)' : 'All States'}</option>
                    {locationOptions.states.map(([sName, sCount]) => (
                      <option key={sName} value={sName}>
                        {sName} ({sCount})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1 text-[11px] font-black text-[#0b2c5d]">
                    <MapPin className="h-3 w-3 text-amber-700" />
                    <span>{lang === 'hi' ? '2. जिला चुनें (District)' : '2. Select District'}</span>
                  </label>
                  <select
                    data-testid="directory-district-filter"
                    disabled={stateFilter === 'all'}
                    value={districtFilter}
                    onChange={(e) => setDistrictFilter(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-amber-600 disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option value="all">
                      {stateFilter === 'all'
                        ? lang === 'hi'
                          ? 'पहले राज्य चुनें...'
                          : 'Select state first...'
                        : lang === 'hi'
                          ? 'सभी जिले (All Districts)'
                          : 'All Districts'}
                    </option>
                    {locationOptions.districts.map(([dName, dCount]) => (
                      <option key={dName} value={dName}>
                        {dName} ({dCount})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="directory-liked-only-btn"
                  onClick={() => setLikedOnly((prev) => !prev)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition ${
                    likedOnly
                      ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                      : 'border-rose-200 bg-rose-50/70 text-rose-900 hover:bg-rose-100'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${likedOnly ? 'fill-current' : ''}`} />
                  <span>
                    {lang === 'hi' ? `मेरी पसंद / सेव (${likedCount})` : `Saved / Liked (${likedCount})`}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="directory-with-photo-btn"
                  onClick={() => setWithPhotoOnly((prev) => !prev)}
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition ${
                    withPhotoOnly
                      ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{lang === 'hi' ? 'केवल फ़ोटो सहित' : 'With Photo Only'}</span>
                </button>

                <select
                  aria-label={lang === 'hi' ? 'आयु वर्ग फ़िल्टर' : 'Age Group Filter'}
                  data-testid="directory-age-filter"
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value as AgeGroupFilter)}
                  className="min-h-10 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-800 outline-none focus:border-amber-600"
                >
                  <option value="all">{lang === 'hi' ? 'आयु: सभी' : 'Age: All'}</option>
                  <option value="18_24">{lang === 'hi' ? 'आयु: 18–24 वर्ष' : 'Age: 18–24 yrs'}</option>
                  <option value="25_29">{lang === 'hi' ? 'आयु: 25–29 वर्ष' : 'Age: 25–29 yrs'}</option>
                  <option value="30_plus">{lang === 'hi' ? 'आयु: 30+ वर्ष' : 'Age: 30+ yrs'}</option>
                </select>
              </div>
            </>
          )}

          {/* Search Mode Tabs: All | By Name | By Card No. (JSP-MAT) | By Serial No. */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', lang === 'hi' ? 'सभी (नाम व नंबर)' : 'All'],
                ['name', lang === 'hi' ? 'नाम से' : 'By Name'],
                ['card_no', lang === 'hi' ? 'कार्ड नंबर (JSP-MAT)' : 'Card No.'],
                ['serial_no', lang === 'hi' ? 'कार्ड क्रमांक' : 'Serial No.'],
              ] as const
            ).map(([mVal, mLabel]) => (
              <button
                key={mVal}
                type="button"
                data-testid={`search-mode-tab-${mVal}`}
                onClick={() => setSearchMode(mVal)}
                className={`min-h-9 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition sm:min-h-8 ${
                  searchMode === mVal
                    ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white shadow-2xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                }`}
              >
                {mLabel}
              </button>
            ))}
          </div>

          {filterMenuOpen && (
            <div
              data-testid="directory-filter-panel"
              className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-3"
            >
              <div>
                <p className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-[#0b2c5d]">
                  {lang === 'hi' ? 'युवक / युवती चुनें (टिक करें)' : 'Category Filter'}
                </p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      ['all', lang === 'hi' ? 'सभी (युवक एवं युवती)' : 'All (Yuvak & Yuvati)'],
                      ['groom', lang === 'hi' ? 'केवल युवक' : 'Yuvak Only'],
                      ['bride', lang === 'hi' ? 'केवल युवती' : 'Yuvati Only'],
                    ] as const
                  ).map(([val, label]) => {
                    const checked = genderFilter === val;
                    const Tick = checked ? CheckSquare : Square;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setGenderFilter(val)}
                        className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                          checked
                            ? 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <Tick className="h-4 w-4 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-black uppercase tracking-wide text-[#0b2c5d]">
                  {lang === 'hi' ? 'क्रम चुनें (पहले से आखिर / A-Z / शफल)' : 'Sort Order'}
                </p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      ['shuffled', lang === 'hi' ? 'शफल (मिक्स क्रम)' : 'Shuffled (Mixed)'],
                      ['newest_first', lang === 'hi' ? 'नया सबसे ऊपर (पहले से आखिर)' : 'Newest First'],
                      ['oldest_first', lang === 'hi' ? 'पुराना सबसे ऊपर' : 'Oldest First'],
                      ['name_asc', lang === 'hi' ? 'नाम अनुसार (A से Z / अ से ज्ञ)' : 'Name (A to Z)'],
                      ['name_desc', lang === 'hi' ? 'नाम अनुसार (Z से A)' : 'Name (Z to A)'],
                      ...(canManageDirectory
                        ? [['serial', lang === 'hi' ? 'शीट क्रमांक अनुसार' : 'By Serial No.'] as const]
                        : []),
                    ] as const
                  ).map(([val, label]) => {
                    const checked = effectiveSortMode === val;
                    const Tick = checked ? CheckSquare : Square;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          if (val === 'shuffled') applyShuffleSeed(profiles);
                          setHasCustomSort(true);
                          setSortMode(val);
                        }}
                        className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                          checked
                            ? 'border-amber-700 bg-amber-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                        }`}
                      >
                        <Tick className="h-4 w-4 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {canManageDirectory && (
            <div
              data-testid="admin-status-filter-row"
              className="flex flex-wrap items-center gap-1.5 pb-0.5"
            >
              {(
                [
                  ['all', lang === 'hi' ? `सभी (${activeProfiles.length})` : `All (${activeProfiles.length})`],
                  ['pending', lang === 'hi' ? `लंबित (${pendingCount})` : `Pending (${pendingCount})`],
                  ['approved', lang === 'hi' ? `स्वीकृत (${approvedCount})` : `Approved (${approvedCount})`],
                  ['complete', lang === 'hi' ? `पूर्ण 100% (${complete100Count})` : `100% (${complete100Count})`],
                  ['incomplete', lang === 'hi' ? `अपूर्ण <100% (${incompleteCount})` : `Incomplete (${incompleteCount})`],
                  ['duplicate', lang === 'hi' ? `डुप्लीकेट ≥50% (${duplicateCount})` : `Duplicates ≥50% (${duplicateCount})`],
                  ...(canDeleteDirectory
                    ? [['married', lang === 'hi' ? `विवाह हो गया / संपन्न (${marriedCount})` : `Married (${marriedCount})`] as const]
                    : []),
                  ['recycle_bin', lang === 'hi' ? `रिसाइकिल बिन (${recycleBinCount})` : `Recycle Bin (${recycleBinCount})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`min-h-9 shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition sm:h-8 ${
                    statusFilter === val
                      ? 'border-amber-700 bg-amber-600 text-white'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                  }`}
                >
                  {label}
                </button>
              ))}

              <button
                type="button"
                data-testid="master-newest-first-toggle"
                onClick={() => {
                  setHasCustomSort(true);
                  setSortMode(effectiveSortMode === 'newest_first' ? 'shuffled' : 'newest_first');
                }}
                className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition sm:ml-auto sm:h-8 ${
                  effectiveSortMode === 'newest_first'
                    ? 'border-emerald-700 bg-emerald-700 text-white'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                {effectiveSortMode === 'newest_first' ? (
                  <CheckSquare className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Square className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{lang === 'hi' ? 'नए कार्ड सबसे ऊपर' : 'Newest First'}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:flex-1">
              {(
                [
                  ['all', t.directory.filterAll],
                  ['groom', t.directory.filterGroom],
                  ['bride', t.directory.filterBride],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGenderFilter(val)}
                  className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold transition ${
                    genderFilter === val
                      ? val === 'bride'
                        ? 'border-rose-700 bg-rose-700 text-white'
                        : 'border-[#0b2c5d] bg-[#0b2c5d] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {canManageDirectory && (
              <button
                type="button"
                onClick={() => setPhotoPendingOnly((prev) => !prev)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                  photoPendingOnly
                    ? 'border-amber-700 bg-amber-600 text-white'
                    : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>
                  {lang === 'hi'
                    ? `फ़ोटो प्रतीक्षित (${missingPhotoCount})`
                    : `Photo Pending (${missingPhotoCount})`}
                </span>
              </button>
            )}

            {canManageDirectory && (
              <button
                type="button"
                data-testid="open-booklet-studio-btn"
                onClick={() => setBookletOpen(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-700 bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800"
              >
                <BookOpen className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {lang === 'hi' ? 'बुकलेट / LED स्टूडियो (A4 / 8×10)' : 'Booklet / LED Studio (A4 / 8×10)'}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {isMasterAdmin && (
        <MasterSpreadsheetImportBox
          lang={lang}
          existingCount={profiles.length}
          existingProfiles={profiles}
          onImported={() => loadData(true)}
        />
      )}

      {canManageDirectory && pendingUpdateLinks.length > 0 && (statusFilter === 'all' || statusFilter === 'pending') && (
        <section
          data-testid="pending-candidate-updates-banner"
          className="space-y-2.5 rounded-3xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-emerald-950">
                {lang === 'hi'
                  ? `व्यक्तिगत लिंक से प्राप्त कैंडिडेट अपडेट (${pendingUpdateLinks.length} पेंडिंग)`
                  : `Candidate Self-Updates Awaiting Cross-Check (${pendingUpdateLinks.length} Pending)`}
              </h3>
              <p className="text-[11px] font-semibold text-emerald-900/80">
                {lang === 'hi'
                  ? 'नीचे "क्रॉस-चेक व पब्लिश" दबाकर नई फ़ोटो (1–3) व बदलाव जांचें और लाइव पब्लिश करें।'
                  : 'Review submitted photos (1-3) and biodata changes, make small tweaks if needed, and publish live.'}
              </p>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {pendingUpdateLinks.map((lnk) => {
              const targetSub = profiles.find((p) => p.id === lnk.submissionId);
              const displayName =
                lnk.updatedMatrimonial?.candidateName || lnk.candidateSnapshot.candidateName;
              const fallbackSub: KarmaSubmission = targetSub || {
                id: lnk.submissionId,
                refCode: lnk.refCode,
                formType: 'matrimonial',
                submittedByUid: 'candidate-link',
                submittedByEmail: 'candidate@suryapunj.org',
                submittedByName: displayName,
                status: 'pending',
                createdAt: lnk.createdAt,
                matrimonial: lnk.candidateSnapshot,
              };
              return (
                <div
                  key={lnk.token}
                  data-testid={`pending-update-item-${lnk.submissionId}`}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-emerald-300 bg-white p-3 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-black text-[#0b2c5d]">
                      <span>{displayName}</span>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-950">
                        {lnk.refCode}
                      </span>
                    </div>
                    {lnk.changeNote && (
                      <p className="mt-1 line-clamp-2 text-[11px] font-semibold text-slate-700">
                        नोट: {lnk.changeNote}
                      </p>
                    )}
                    <p className="mt-0.5 text-[10px] font-bold text-emerald-800">
                      {lnk.submittedPhotoUrls?.length
                        ? `${lnk.submittedPhotoUrls.length} ${lang === 'hi' ? 'फ़ोटो अपलोड किए' : 'photos uploaded'}`
                        : lang === 'hi'
                          ? 'बायोडाटा बदलाव भेजा गया'
                          : 'Biodata update submitted'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      data-testid={`review-pending-update-btn-${lnk.submissionId}`}
                      onClick={() => {
                        setEditingUpdateLink(lnk);
                        setEditingProfile(fallbackSub);
                      }}
                      className="flex-1 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-emerald-800"
                    >
                      {lang === 'hi' ? 'क्रॉस-चेक व पब्लिश करें' : 'Cross-Check & Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await rejectProfileUpdateLinkByAdmin(lnk.token, user?.email);
                        setPendingUpdateLinks((prev) =>
                          prev.filter((item) => item.token !== lnk.token)
                        );
                      }}
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-100"
                    >
                      {lang === 'hi' ? 'अस्वीकार' : 'Discard'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {canDeleteDirectory && statusFilter === 'married' && (
        <div
          data-testid="master-married-archive-banner"
          className="rounded-3xl border-2 border-rose-300 bg-gradient-to-r from-rose-50 via-white to-amber-50 p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-rose-700" />
              <div>
                <h3 className="text-sm font-black text-rose-950">
                  {lang === 'hi'
                    ? `विवाह संपन्न रिकॉर्ड (केवल Master Admin) — कुल ${marriedCount}`
                    : `Married Archive (Master Admin Only) — Total ${marriedCount}`}
                </h3>
                <p className="text-[11px] font-semibold text-rose-800">
                  {lang === 'hi'
                    ? 'ये प्रोफ़ाइल डेटाबेस में सुरक्षित हैं और सामान्य यूज़र्स को दिखाई नहीं देतीं।'
                    : 'These records are preserved in the database and hidden from regular users.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-extrabold text-rose-900 hover:bg-rose-100"
            >
              {lang === 'hi' ? 'सक्रिय निर्देशिका पर वापस जाएं' : 'Back to Active Directory'}
            </button>
          </div>
        </div>
      )}

      {filteredProfiles.length === 0 ? (
        <div className="rounded-3xl border-2 border-amber-300 bg-[#fdf8eb] p-10 text-center text-sm font-bold text-slate-600">
          {t.directory.empty}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
            {(search.trim() ||
            photoPendingOnly ||
            stateFilter !== 'all' ||
            ageFilter !== 'all' ||
            likedOnly ||
            withPhotoOnly ||
            statusFilter !== 'all'
              ? filteredProfiles
              : filteredProfiles.slice(0, visibleCount)
            ).map((item, idx) => {
              const dupSummary = canManageDirectory ? duplicateMap.get(item.id) : undefined;
              const bestDup = dupSummary?.matches[0];
              return (
                <div key={item.id} className="flex flex-col gap-1.5">
                  {bestDup && (
                    <div
                      data-testid={`duplicate-badge-${item.id}`}
                      className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] text-rose-950 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 font-extrabold">
                        <span>
                          {lang === 'hi'
                            ? `डुप्लीकेट मिलान: ${bestDup.percent}% (${bestDup.otherSerialNo ? `क्रमांक ${bestDup.otherSerialNo} • ` : ''}${bestDup.otherName})`
                            : `Duplicate Match: ${bestDup.percent}% (${bestDup.otherSerialNo ? `#${bestDup.otherSerialNo} • ` : ''}${bestDup.otherName})`}
                        </span>
                        {dupSummary.matches.length > 1 && (
                          <span className="rounded-full bg-rose-200/70 px-2 py-0.5 text-[10px]">
                            +{dupSummary.matches.length - 1} {lang === 'hi' ? 'अन्य' : 'more'}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 font-semibold text-rose-800">
                        {lang === 'hi'
                          ? `मिलान: ${bestDup.matchedFieldsHi.join(', ')}`
                          : `Matched: ${bestDup.matchedFieldsEn.join(', ')}`}
                      </div>
                    </div>
                  )}
                  <HeritageBiodataCard
                    submission={item}
                    indexNumber={idx}
                    lang={lang}
                    variant="directory"
                    searchQuery={search}
                    canMasterEdit={canManageDirectory}
                    canDelete={canDeleteDirectory}
                    isLiked={likedIdSet.has(item.id)}
                    hasPendingCandidateUpdate={pendingUpdateMap.has(item.id)}
                    onToggleLike={canDeleteDirectory ? (sub) => void handleToggleLike(sub) : undefined}
                    onToggleMarried={(sub, nextMarried) => void handleToggleMarried(sub, nextMarried)}
                    onCopyUpdateLink={
                      canManageDirectory ? (sub) => void handleCopyUpdateLink(sub) : undefined
                    }
                    onPreview={setSelectedProfile}
                    onEditByMaster={(sub) => {
                      setEditingUpdateLink(pendingUpdateMap.get(sub.id) || null);
                      setEditingProfile(sub);
                    }}
                    onApproveByAdmin={(sub) => void handleQuickModerate(sub, 'approved')}
                    onHoldByAdmin={(sub) => void handleQuickModerate(sub, 'pending')}
                    onRestoreFromRecycleBin={(sub) => void handleRestoreFromRecycleBin(sub)}
                    onDeleteByMaster={setPendingDelete}
                  />
                </div>
              );
            })}
          </div>

          {!search.trim() &&
            !photoPendingOnly &&
            stateFilter === 'all' &&
            ageFilter === 'all' &&
            !likedOnly &&
            !withPhotoOnly &&
            statusFilter === 'all' &&
            visibleCount < filteredProfiles.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 20)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-[#0b2c5d] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#133c7a]"
              >
                {lang === 'hi'
                  ? `अगली 20 प्रोफ़ाइल देखें (${visibleCount} / ${filteredProfiles.length})`
                  : `Load 20 More (${visibleCount} / ${filteredProfiles.length})`}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredProfiles.length)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-amber-400 bg-[#fdf8eb] px-5 py-2.5 text-xs font-extrabold text-[#0b2c5d] shadow-xs hover:bg-amber-100"
              >
                {lang === 'hi'
                  ? `सभी ${filteredProfiles.length} प्रोफ़ाइल देखें`
                  : `View All ${filteredProfiles.length} Profiles`}
              </button>
            </div>
          )}
        </>
      )}

      {/* Official Organizers Footer Banner Matching Heritage Posters */}
      <footer className="rounded-3xl border-2 border-amber-400/70 bg-gradient-to-r from-[#0b2c5d] via-[#133c7a] to-[#0b2c5d] px-4 py-3.5 text-center text-white shadow-md">
        <p className="text-xs font-extrabold text-amber-200 sm:text-sm">
          {lang === 'hi'
            ? 'आयोजक — जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर एवं क्षत्रिय राजपूत एकता मंच, जिला बुरहानपुर'
            : 'Organizers — Jayatu Surya Punj Jan Kalyan Sanstha, Shahpur & Kshatriya Rajput Ekta Manch, Dist. Burhanpur'}
        </p>
      </footer>

      {/* Vertical Cream Poster Detail Preview Dialog */}
      <dialog
        ref={detailDialogRef}
        aria-labelledby="profile-detail-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedProfile(null);
        }}
        className="m-auto w-[96vw] max-w-2xl rounded-3xl bg-transparent p-0 shadow-2xl"
      >
        {selectedProfile && (() => {
          const mat = selectedProfile.matrimonial;
          const comp = mat ? computeBiodataCompleteness(mat) : null;
          const canDownload4x5 = Boolean((isUnlocked || canManageDirectory) && comp?.isComplete);
          const isGroom = mat?.gender === 'groom';
          const dispName = mat ? formatCandidateDisplayName(mat.candidateName) || mat.candidateName : '';
          const dispFather = mat ? formatFatherDisplayName(mat.fatherName) : '';
          const photoSrc = mat ? resolveDirectoryPhotoUrl(mat.photoUrl) : undefined;
          const hasVal = (v?: string) => !isFieldMissingValue(v);

          const handleDownload4x5Jpeg = async () => {
            if (!cardPosterExportRef.current || !mat) return;
            setDownloadingCardJpeg(true);
            try {
              const dataUrl = await toJpeg(cardPosterExportRef.current, {
                quality: 0.96,
                pixelRatio: 3,
                width: 600,
                height: 750,
                style: { margin: '0', transform: 'none' },
                cacheBust: true,
              });
              const a = document.createElement('a');
              a.download = `suryapunj-${dispName.replace(/\s+/g, '-')}-4x5.jpg`;
              a.href = dataUrl;
              a.click();
            } finally {
              setDownloadingCardJpeg(false);
            }
          };

          return (
            <div className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-white p-2 sm:p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2 pt-1">
                <h1 id="profile-detail-title" className="text-sm font-black text-[#0b2c5d]">
                  {lang === 'hi'
                    ? 'विवाह परिचय निर्देशिका — पूर्ण कार्ड प्रीव्यू'
                    : 'Vivah Parichay — Full Poster Preview'}
                </h1>
                <div className="flex items-center gap-2">
                  {canDownload4x5 ? (
                    <button
                      type="button"
                      disabled={downloadingCardJpeg}
                      onClick={() => void handleDownload4x5Jpeg()}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {downloadingCardJpeg
                          ? lang === 'hi'
                            ? 'तैयार हो रहा है...'
                            : 'Exporting...'
                          : lang === 'hi'
                            ? '4:5 कार्ड JPEG डाउनलोड'
                            : 'Download 4:5 JPEG'}
                      </span>
                    </button>
                  ) : (
                    (isUnlocked || canManageDirectory) && (
                      <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-900">
                        {lang === 'hi'
                          ? '4:5 JPEG डाउनलोड हेतु 100% पूर्ण होना आवश्यक'
                          : '100% complete required for 4:5 JPEG'}
                      </span>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedProfile(null)}
                    aria-label={lang === 'hi' ? 'बंद करें' : 'Close'}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <HeritageBiodataCard
                submission={selectedProfile}
                lang={lang}
                variant="poster"
                searchQuery={search}
                canMasterEdit={canManageDirectory}
                canDelete={canDeleteDirectory}
                isLiked={likedIdSet.has(selectedProfile.id)}
                hasPendingCandidateUpdate={pendingUpdateMap.has(selectedProfile.id)}
                onToggleLike={canDeleteDirectory ? (sub) => void handleToggleLike(sub) : undefined}
                onToggleMarried={(sub, nextMarried) => {
                  setSelectedProfile(null);
                  void handleToggleMarried(sub, nextMarried);
                }}
                onCopyUpdateLink={
                  canManageDirectory ? (sub) => void handleCopyUpdateLink(sub) : undefined
                }
                onEditByMaster={(sub) => {
                  setSelectedProfile(null);
                  setEditingUpdateLink(pendingUpdateMap.get(sub.id) || null);
                  setEditingProfile(sub);
                }}
                onApproveByAdmin={(sub) => {
                  setSelectedProfile(null);
                  void handleQuickModerate(sub, 'approved');
                }}
                onHoldByAdmin={(sub) => {
                  setSelectedProfile(null);
                  void handleQuickModerate(sub, 'pending');
                }}
                onDeleteByMaster={(sub) => {
                  setSelectedProfile(null);
                  setPendingDelete(sub);
                }}
              />

              {(() => {
                const extraGallery = extractInitialProfilePhotos(selectedProfile.matrimonial);
                if (extraGallery.length <= 1) return null;
                return (
                  <div className="mt-3 rounded-2xl border border-amber-200 bg-[#fdf8eb] p-3">
                    <p className="mb-2 text-xs font-extrabold text-[#0b2c5d]">
                      {lang === 'hi'
                        ? `प्रोफ़ाइल फ़ोटो गैलरी (${extraGallery.length} फ़ोटो)`
                        : `Candidate Photo Gallery (${extraGallery.length} Photos)`}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {extraGallery.map((url, idx) => (
                        <div
                          key={`${idx}-${url.slice(0, 20)}`}
                          className="aspect-[4/5] overflow-hidden rounded-xl border border-amber-300 bg-white shadow-2xs"
                        >
                          <img
                            src={resolveDirectoryPhotoUrl(url)}
                            alt={`${dispName} ${idx + 1}`}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Offscreen 4:5 (600x750) High-Quality Graphic Card for JPEG Download */}
              {canDownload4x5 && mat && (
                <div className="pointer-events-none fixed -left-[9999px] top-0">
                  <div
                    ref={cardPosterExportRef}
                    style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
                    className={`flex h-[750px] w-[600px] flex-col justify-between overflow-hidden p-4 ${
                      isGroom
                        ? 'bg-gradient-to-br from-[#eef5ff] via-[#e4eeff] to-[#d9e8ff]'
                        : 'bg-gradient-to-br from-[#fff3f6] via-[#fde6ed] to-[#fbd8e4]'
                    }`}
                  >
                    {/* Top Highlighted Event Banner (No Overlap) */}
                    <div
                      className={`rounded-2xl border-b-2 border-amber-400 px-4 py-2.5 text-white shadow ${
                        isGroom
                          ? 'bg-gradient-to-r from-[#0b2c5d] via-[#174891] to-[#0b2c5d]'
                          : 'bg-gradient-to-r from-[#7c1218] via-[#9f1239] to-[#7c1218]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="whitespace-nowrap text-[17px] font-black tracking-wide text-amber-300">
                          क्षत्रिय राजपूत एकता सम्मेलन 2026
                        </h2>
                        <span className="shrink-0 whitespace-nowrap rounded-lg border border-amber-300/60 bg-white/15 px-2.5 py-0.5 text-[11px] font-black text-white">
                          {selectedProfile.refCode}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-extrabold text-white/95">
                        {isGroom ? 'युवक परिचय कार्ड (विवाह निर्देशिका)' : 'युवती परिचय कार्ड (विवाह निर्देशिका)'}
                      </p>
                    </div>

                    {/* Main Cream Card Body */}
                    <div className="my-2.5 flex flex-1 flex-col justify-between rounded-2xl border-2 border-[#d4a353] bg-[#fffdf7] p-4 shadow-md">
                      <div className="flex items-center gap-4">
                        <div className="h-[225px] w-[180px] shrink-0 overflow-hidden rounded-2xl border-2 border-[#c6933a] bg-[#fdf6e7] shadow-sm">
                          {photoSrc ? (
                            <img
                              src={photoSrc}
                              alt={dispName}
                              crossOrigin="anonymous"
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-400">
                              <User className="h-12 w-12" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5 leading-normal">
                          <div
                            className={`rounded-xl px-3.5 py-2 text-white shadow-2xs ${
                              isGroom ? 'bg-[#0b2c5d]' : 'bg-[#7c1218]'
                            }`}
                          >
                            <h3 className="text-[19px] font-black leading-normal">{dispName}</h3>
                          </div>
                          {hasVal(mat.fatherName) && (
                            <p className="text-[13.5px] font-extrabold text-slate-950">
                              <span className="text-slate-600">पिता: </span>
                              {dispFather}
                            </p>
                          )}
                          {hasVal(mat.motherName) && (
                            <p className="text-[13px] font-bold text-slate-900">
                              <span className="text-slate-600">माता: </span>
                              {mat.motherName}
                            </p>
                          )}
                          {hasVal(mat.gotraOrKul) && (
                            <p className="text-[13px] font-bold text-slate-900">
                              <span className="text-slate-600">गोत्र: </span>
                              {mat.gotraOrKul}
                              {hasVal(mat.mamaGotra) ? ` (मामा: ${mat.mamaGotra})` : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-amber-200 pt-2.5 text-[12.5px] font-bold leading-normal text-slate-900">
                        {hasVal(mat.dobOrAge) && (
                          <div>
                            <span className="text-slate-600">जन्म तिथि: </span>
                            {mat.dobOrAge}
                          </div>
                        )}
                        {hasVal(mat.height) && (
                          <div>
                            <span className="text-slate-600">कद: </span>
                            {mat.height}
                          </div>
                        )}
                        {hasVal(mat.education) && (
                          <div className="col-span-2">
                            <span className="text-slate-600">शिक्षा: </span>
                            {mat.education}
                          </div>
                        )}
                        {hasVal(mat.occupation) && (
                          <div className="col-span-2">
                            <span className="text-slate-600">व्यवसाय / आय: </span>
                            {mat.occupation}
                            {hasVal(mat.monthlyIncome) ? ` (${mat.monthlyIncome})` : ''}
                          </div>
                        )}
                        {hasVal(mat.cityState) && (
                          <div className="col-span-2">
                            <span className="text-slate-600">निवास पता: </span>
                            {mat.cityState}
                          </div>
                        )}
                      </div>

                      {hasVal(mat.contactPhone) && (
                        <div className="mt-2.5 flex justify-center">
                          <div
                            className={`inline-flex items-center gap-2 rounded-full px-5 py-1.5 text-[13.5px] font-black text-white shadow-xs ${
                              isGroom ? 'bg-[#0b2c5d]' : 'bg-[#7c1218]'
                            }`}
                          >
                            <span>अभिभावक संपर्क: {mat.contactPhone}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Official Organizer & President Footer */}
                    <div
                      className={`rounded-xl border border-amber-400/70 px-3.5 py-2 text-center text-white shadow-xs ${
                        isGroom ? 'bg-[#0b2c5d]' : 'bg-[#7c1218]'
                      }`}
                    >
                      <p className="text-[11.5px] font-black text-amber-300">
                        आयोजक: जयतु सूर्यपुंज जन-कल्याण बहुआयामी संस्था • अध्यक्ष: महेश सिंह चौहान
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-bold text-white/95">
                        संपर्क सूत्र: +91 94250 85379 | +91 93001 42171 | +91 98273 91061 • अधिक जानकारी के लिए: suryapunj.org
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </dialog>

      {/* Delete Confirmation Dialog (Master Admin Only) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-biodata-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setPendingDelete(null);
        }}
        className="w-full max-w-md rounded-3xl bg-white p-0 shadow-2xl"
      >
        {pendingDelete && (
          <div className="rounded-3xl border-2 border-red-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 id="delete-biodata-title" className="text-base font-black text-slate-900">
                  {pendingDelete.status === 'rejected' &&
                  parseRecycledAdminNote(pendingDelete.adminNote).isRecycled
                    ? lang === 'hi'
                      ? 'क्या यह कार्ड स्थायी रूप से डिलीट करना है?'
                      : 'Permanently delete this card?'
                    : lang === 'hi'
                      ? 'क्या यह कार्ड रिसाइकिल बिन में भेजना है?'
                      : 'Move this card to Recycle Bin?'}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {pendingDelete.status === 'rejected' &&
                  parseRecycledAdminNote(pendingDelete.adminNote).isRecycled
                    ? lang === 'hi'
                      ? `"${formatCandidateDisplayName(pendingDelete.matrimonial?.candidateName) || pendingDelete.refCode}" का बायोडाटा रिसाइकिल बिन से स्थायी रूप से हट जाएगा।`
                      : `This will permanently remove "${formatCandidateDisplayName(pendingDelete.matrimonial?.candidateName) || pendingDelete.refCode}".`
                    : lang === 'hi'
                      ? `"${formatCandidateDisplayName(pendingDelete.matrimonial?.candidateName) || pendingDelete.refCode}" का कार्ड डायरेक्टरी व पेंडिंग से हटकर रिसाइकिल बिन में सुरक्षित रहेगा (सिर्फ एडमिन/मास्टर एडमिन को दिखेगा)।`
                      : `"${formatCandidateDisplayName(pendingDelete.matrimonial?.candidateName) || pendingDelete.refCode}" will move to Recycle Bin (Admin/Master Admin only).`}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                autoFocus
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={deleting}
                data-testid="confirm-delete-biodata-btn"
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-700 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-red-800 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {deleting
                    ? lang === 'hi'
                      ? 'हटाया जा रहा है...'
                      : 'Deleting...'
                    : lang === 'hi'
                      ? 'हाँ, डिलीट करें'
                      : 'Yes, Delete'}
                </span>
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Admin & Master Admin Photo, Not-Available & Approval Modal */}
      {canManageDirectory && (
        <MasterBiodataEditorModal
          submission={editingProfile}
          pendingUpdateLink={
            editingUpdateLink ||
            (editingProfile ? pendingUpdateMap.get(editingProfile.id) || null : null)
          }
          existingActiveLink={
            editingProfile ? activeLinksMap.get(editingProfile.id) || null : null
          }
          lang={lang}
          canDelete={canDeleteDirectory}
          onClose={() => {
            setEditingProfile(null);
            setEditingUpdateLink(null);
          }}
          onLinkUpdated={(lnk) => {
            setActiveLinksMap((prev) => {
              const next = new Map(prev);
              next.set(lnk.submissionId, lnk);
              return next;
            });
          }}
          onSaved={(updatedSub) => {
            const resolvedLink =
              editingUpdateLink ||
              (editingProfile ? pendingUpdateMap.get(editingProfile.id) || null : null);
            if (resolvedLink && updatedSub?.status === 'approved') {
              setPendingUpdateLinks((prev) =>
                prev.filter((item) => item.token !== resolvedLink.token)
              );
            }
            if (updatedSub) {
              setProfiles((prev) => {
                const exists = prev.some((item) => item.id === updatedSub.id);
                return exists
                  ? prev.map((item) => (item.id === updatedSub.id ? updatedSub : item))
                  : [updatedSub, ...prev];
              });
            } else {
              void loadData(true);
            }
          }}
          onDelete={setPendingDelete}
        />
      )}

      {canManageDirectory && (
        <BookletExportModal
          open={bookletOpen}
          onClose={() => setBookletOpen(false)}
          profiles={profiles}
          lang={lang}
        />
      )}
    </div>
  );
}
