import React, { useState, useEffect } from 'react';
import {
  EventItem,
  EventResourcePerson,
  EventCoordinator,
  EventCustomField,
  EventRegistrationStatus,
  EventTimelineItem,
  EventJuryCriterion
} from '../../types';
import { eventService } from '../../services/eventService';
import { CivilMiniLoader } from '../common/PortalLoader';
import {
  DEFAULT_TECH4TMRW_TIMELINE,
  DEFAULT_TECH4TMRW_TIMELINE_NOTE,
  DEFAULT_TECH4TMRW_JURY_CRITERIA
} from '../../data/eventDefaults';
import {
  X,
  Calendar,
  MapPin,
  Users,
  Phone,
  Settings,
  Image as ImageIcon,
  Sliders,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Monitor,
  Smartphone,
  Sparkles,
  ExternalLink
} from 'lucide-react';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (savedEvent: EventItem, isEdit: boolean) => void;
}

type FormSectionKey =
  | 'basic'
  | 'datetime'
  | 'venue'
  | 'speakers'
  | 'coordinators'
  | 'registration'
  | 'visuals'
  | 'additional';

const SECTION_TABS: { key: FormSectionKey; label: string; short: string; icon: React.ReactNode }[] = [
  { key: 'basic', label: 'A. Basic Info', short: 'Basic', icon: <FileText className="w-3.5 h-3.5" /> },
  { key: 'datetime', label: 'B. Date & Time', short: 'Schedule', icon: <Calendar className="w-3.5 h-3.5" /> },
  { key: 'venue', label: 'C. Venue', short: 'Venue', icon: <MapPin className="w-3.5 h-3.5" /> },
  { key: 'speakers', label: 'D. Resource Persons', short: 'Speakers', icon: <Users className="w-3.5 h-3.5" /> },
  { key: 'coordinators', label: 'E. Coordinators', short: 'Contacts', icon: <Phone className="w-3.5 h-3.5" /> },
  { key: 'registration', label: 'F. Registration', short: 'Reg Setup', icon: <Settings className="w-3.5 h-3.5" /> },
  { key: 'visuals', label: 'G. Backgrounds & Visuals', short: 'Backgrounds', icon: <ImageIcon className="w-3.5 h-3.5" /> },
  { key: 'additional', label: 'H. Additional & Custom', short: 'Extra', icon: <Sliders className="w-3.5 h-3.5" /> }
];

function createEmptyResourcePerson(): EventResourcePerson {
  return {
    id: `rp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    designation: '',
    department: '',
    institution: '',
    profileImage: '',
    bio: ''
  };
}

function createEmptyCoordinator(): EventCoordinator {
  return {
    id: `coord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    role: '',
    mobile: '',
    email: ''
  };
}

function createEmptyCustomField(): EventCustomField {
  return {
    id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: '',
    type: 'text',
    required: false,
    placeholder: '',
    options: []
  };
}

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  editingEvent,
  onClose,
  onSaved
}) => {
  const isEdit = Boolean(editingEvent);
  const [activeSection, setActiveSection] = useState<FormSectionKey>('basic');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStepLabel, setSaveStepLabel] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Controlled Form State (Sections A - H)
  const [eventId, setEventId] = useState('');
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [theme, setTheme] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [organizingDepartment, setOrganizingDepartment] = useState('');
  const [club, setClub] = useState('');
  const [institution, setInstitution] = useState('');

  // B. Date & Time
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [registrationStartDate, setRegistrationStartDate] = useState('');
  const [registrationClosingDate, setRegistrationClosingDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [reportingTime, setReportingTime] = useState('');

  // C. Venue
  const [venue, setVenue] = useState('');
  const [building, setBuilding] = useState('');
  const [room, setRoom] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');

  // D. Resource Persons
  const [resourcePersons, setResourcePersons] = useState<EventResourcePerson[]>([]);
  const [pendingSpeakerFiles, setPendingSpeakerFiles] = useState<Record<string, { file: File; previewUrl: string }>>({});

  // E. Coordinators & Contacts
  const [facultyCoordinator, setFacultyCoordinator] = useState('');
  const [studentCoordinator, setStudentCoordinator] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [coordinators, setCoordinators] = useState<EventCoordinator[]>([]);

  // F. Registration Config
  const [registrationStatus, setRegistrationStatus] = useState<EventRegistrationStatus>('open');
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [selfRegistrationEnabled, setSelfRegistrationEnabled] = useState(true);
  const [registrationFormTitle, setRegistrationFormTitle] = useState('');
  const [registrationInstructions, setRegistrationInstructions] = useState('');
  const [maxCapacity, setMaxCapacity] = useState<string>('');
  const [registrationConfirmationMessage, setRegistrationConfirmationMessage] = useState('');

  // G. Visuals & Backgrounds (Existing saved URLs + pending File uploads)
  const [desktopBgUrl, setDesktopBgUrl] = useState('');
  const [mobileBgUrl, setMobileBgUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  const [pendingDesktopBg, setPendingDesktopBg] = useState<{ file: File; previewUrl: string } | null>(null);
  const [pendingMobileBg, setPendingMobileBg] = useState<{ file: File; previewUrl: string } | null>(null);
  const [pendingBanner, setPendingBanner] = useState<{ file: File; previewUrl: string } | null>(null);
  const [pendingLogo, setPendingLogo] = useState<{ file: File; previewUrl: string } | null>(null);

  // H. Additional Settings
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [brochureUrl, setBrochureUrl] = useState('');
  const [brochureName, setBrochureName] = useState('');
  const [pendingBrochure, setPendingBrochure] = useState<File | null>(null);
  const [termsAndConditions, setTermsAndConditions] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [customFields, setCustomFields] = useState<EventCustomField[]>([]);
  const [timeline, setTimeline] = useState<EventTimelineItem[]>([]);
  const [timelineNote, setTimelineNote] = useState('');
  const [juryCriteria, setJuryCriteria] = useState<EventJuryCriterion[]>([]);

  // Initialize / Populate form whenever modal opens or editingEvent changes
  useEffect(() => {
    if (!isOpen) return;

    setActiveSection('basic');
    setErrorMsg(null);
    setIsSaving(false);
    setSaveStepLabel('');
    setPendingDesktopBg(null);
    setPendingMobileBg(null);
    setPendingBanner(null);
    setPendingLogo(null);
    setPendingBrochure(null);
    setPendingSpeakerFiles({});

    if (editingEvent) {
      setEventId(editingEvent.id);
      setName(editingEvent.name || '');
      setShortName(editingEvent.shortName || '');
      setSlug(editingEvent.slug || '');
      setDescription(editingEvent.description || '');
      setCategory(editingEvent.category || 'Workshop & Technical Event');
      setTheme(editingEvent.theme || '');
      setOrganizer(editingEvent.organizer || 'ICI Sustainable Engineers Club');
      setOrganizingDepartment(editingEvent.organizingDepartment || 'Civil Engineering');
      setClub(editingEvent.club || 'AAROH Student Club, MKCE');
      setInstitution(editingEvent.institution || 'M.Kumarasamy College of Engineering (Autonomous)');

      setIsMultiDay(Boolean(editingEvent.isMultiDay || (editingEvent.endDate && editingEvent.endDate !== editingEvent.date)));
      setDate(editingEvent.date || '');
      setEndDate(editingEvent.endDate || '');
      setRegistrationStartDate(editingEvent.registrationStartDate || '');
      setRegistrationClosingDate(editingEvent.registrationClosingDate || '');
      setStartTime(editingEvent.startTime || '09:00 AM');
      setEndTime(editingEvent.endTime || '04:00 PM');
      setReportingTime(editingEvent.reportingTime || '');

      setVenue(editingEvent.venue || '');
      setBuilding(editingEvent.building || '');
      setRoom(editingEvent.room || '');
      setFullAddress(editingEvent.fullAddress || '');
      setGoogleMapsUrl(editingEvent.googleMapsUrl || '');

      // Resource Persons: populate array or fallback to legacy single resource person
      if (editingEvent.resourcePersons && editingEvent.resourcePersons.length > 0) {
        setResourcePersons(editingEvent.resourcePersons.map(rp => ({ ...rp })));
      } else if (editingEvent.resourcePerson) {
        setResourcePersons([
          {
            id: 'rp-primary',
            name: editingEvent.resourcePerson || '',
            designation: editingEvent.resourcePersonDesignation || '',
            department: editingEvent.resourcePersonDepartment || '',
            institution: '',
            profileImage: '',
            bio: ''
          }
        ]);
      } else {
        setResourcePersons([createEmptyResourcePerson()]);
      }

      setFacultyCoordinator(editingEvent.facultyCoordinator || '');
      setStudentCoordinator(editingEvent.studentCoordinator || '');
      setContactNumber(editingEvent.contactNumber || '');
      setContactEmail(editingEvent.contactEmail || '');
      setCoordinators(
        editingEvent.coordinators && editingEvent.coordinators.length > 0
          ? editingEvent.coordinators.map(c => ({ ...c }))
          : []
      );

      setRegistrationStatus(editingEvent.registrationStatus || 'open');
      setRegistrationEnabled(editingEvent.registrationEnabled !== false);
      setSelfRegistrationEnabled(editingEvent.selfRegistrationEnabled !== false);
      setRegistrationFormTitle(editingEvent.registrationFormTitle || '');
      setRegistrationInstructions(editingEvent.registrationInstructions || '');
      setMaxCapacity(
        editingEvent.maxCapacity !== undefined && editingEvent.maxCapacity !== null
          ? String(editingEvent.maxCapacity)
          : ''
      );
      setRegistrationConfirmationMessage(editingEvent.registrationConfirmationMessage || '');

      setDesktopBgUrl(editingEvent.desktopBgUrl || '');
      setMobileBgUrl(editingEvent.mobileBgUrl || '');
      setBannerUrl(editingEvent.bannerUrl || '');
      setLogoUrl(editingEvent.logoUrl || '');

      setWebsiteUrl(editingEvent.websiteUrl || '');
      setInstagramUrl(editingEvent.instagramUrl || '');
      setLinkedinUrl(editingEvent.linkedinUrl || '');
      setWhatsappUrl(editingEvent.whatsappUrl || '');
      setBrochureUrl(editingEvent.brochureUrl || '');
      setBrochureName(editingEvent.brochureName || '');
      setTermsAndConditions(editingEvent.termsAndConditions || '');
      setAdditionalInstructions(editingEvent.additionalInstructions || '');
      setCustomFields(editingEvent.customFields ? editingEvent.customFields.map(f => ({ ...f })) : []);

      const isTech4TmrwEdit =
        (editingEvent.slug || '').toLowerCase() === 'tech4tmrw' ||
        editingEvent.id === 'event-1797255182171-bcfw';
      setTimeline(
        editingEvent.timeline && editingEvent.timeline.length > 0
          ? editingEvent.timeline.map(item => ({ ...item }))
          : isTech4TmrwEdit
            ? DEFAULT_TECH4TMRW_TIMELINE.map(item => ({ ...item }))
            : []
      );
      setTimelineNote(
        editingEvent.timelineNote !== undefined
          ? editingEvent.timelineNote
          : isTech4TmrwEdit
            ? DEFAULT_TECH4TMRW_TIMELINE_NOTE
            : ''
      );
      setJuryCriteria(
        editingEvent.juryCriteria && editingEvent.juryCriteria.length > 0
          ? editingEvent.juryCriteria.map(c => ({ ...c }))
          : isTech4TmrwEdit
            ? DEFAULT_TECH4TMRW_JURY_CRITERIA.map(c => ({ ...c }))
            : []
      );
    } else {
      // Fresh Create Mode Defaults
      const newId = `event-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setEventId(newId);
      setName('');
      setShortName('');
      setSlug('');
      setDescription('');
      setCategory('Technical Workshop');
      setTheme('');
      setOrganizer('ICI Sustainable Engineers Club');
      setOrganizingDepartment('Civil Engineering');
      setClub('AAROH Student Club, MKCE');
      setInstitution('M.Kumarasamy College of Engineering (Autonomous)');

      setIsMultiDay(false);
      setDate('');
      setEndDate('');
      setRegistrationStartDate('');
      setRegistrationClosingDate('');
      setStartTime('09:00 AM');
      setEndTime('04:00 PM');
      setReportingTime('08:45 AM');

      setVenue('');
      setBuilding('');
      setRoom('');
      setFullAddress('Thalavapalayam, Karur - 639113, Tamil Nadu');
      setGoogleMapsUrl('');

      setResourcePersons([createEmptyResourcePerson()]);

      setFacultyCoordinator('');
      setStudentCoordinator('HARISH PRANAV S');
      setContactNumber('7845693765');
      setContactEmail('harishspranav259@gmail.com');
      setCoordinators([]);

      setRegistrationStatus('open');
      setRegistrationEnabled(true);
      setSelfRegistrationEnabled(true);
      setRegistrationFormTitle('');
      setRegistrationInstructions('');
      setMaxCapacity('');
      setRegistrationConfirmationMessage('');

      setDesktopBgUrl('');
      setMobileBgUrl('');
      setBannerUrl('');
      setLogoUrl('');

      setWebsiteUrl('');
      setInstagramUrl('https://www.instagram.com/ici.sustainable.engineers/');
      setLinkedinUrl('https://www.linkedin.com/in/ici-sustainable-engineers-club-civil-mkce-587b09437/');
      setWhatsappUrl('');
      setBrochureUrl('');
      setBrochureName('');
      setTermsAndConditions('');
      setAdditionalInstructions('');
      setCustomFields([]);
      setTimeline([]);
      setTimelineNote('');
      setJuryCriteria([]);
    }
  }, [isOpen, editingEvent]);

  // Cleanup preview object URLs on unmount
  useEffect(() => {
    return () => {
      if (pendingDesktopBg?.previewUrl) URL.revokeObjectURL(pendingDesktopBg.previewUrl);
      if (pendingMobileBg?.previewUrl) URL.revokeObjectURL(pendingMobileBg.previewUrl);
      if (pendingBanner?.previewUrl) URL.revokeObjectURL(pendingBanner.previewUrl);
      if (pendingLogo?.previewUrl) URL.revokeObjectURL(pendingLogo.previewUrl);
      Object.values(pendingSpeakerFiles).forEach(v => URL.revokeObjectURL(v.previewUrl));
    };
  }, [pendingDesktopBg, pendingMobileBg, pendingBanner, pendingLogo, pendingSpeakerFiles]);

  if (!isOpen) return null;

  const handleImageSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<{ file: File; previewUrl: string } | null>>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = eventService.validateAssetFile(file, false);
    if (!validation.isValid) {
      setErrorMsg(validation.error || 'Invalid image selected.');
      return;
    }
    setErrorMsg(null);
    setter({ file, previewUrl: URL.createObjectURL(file) });
  };

  const handleSpeakerImageSelect = (personId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = eventService.validateAssetFile(file, false);
    if (!validation.isValid) {
      setErrorMsg(validation.error || 'Invalid speaker image.');
      return;
    }
    setErrorMsg(null);
    setPendingSpeakerFiles(prev => ({
      ...prev,
      [personId]: { file, previewUrl: URL.createObjectURL(file) }
    }));
  };

  const handleBrochureSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = eventService.validateAssetFile(file, true);
    if (!validation.isValid) {
      setErrorMsg(validation.error || 'Invalid PDF brochure.');
      return;
    }
    setErrorMsg(null);
    setPendingBrochure(file);
    setBrochureName(file.name);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // 1. Validate required fields
    if (!name.trim()) {
      setErrorMsg('Event Title is required (Section A).');
      setActiveSection('basic');
      return;
    }
    if (!date.trim()) {
      setErrorMsg('Event Start Date is required (Section B).');
      setActiveSection('datetime');
      return;
    }
    if (!venue.trim()) {
      setErrorMsg('Venue Name is required (Section C).');
      setActiveSection('venue');
      return;
    }

    setIsSaving(true);

    try {
      const targetId = editingEvent ? editingEvent.id : eventId;
      let finalDesktopBg = desktopBgUrl;
      let finalMobileBg = mobileBgUrl;
      let finalBanner = bannerUrl;
      let finalLogo = logoUrl;
      let finalBrochureUrl = brochureUrl;
      let finalBrochureName = brochureName;

      // 2. Upload selected images & documents to Firebase Storage
      if (pendingDesktopBg) {
        setSaveStepLabel('Uploading Desktop Background...');
        const res = await eventService.uploadEventAsset(pendingDesktopBg.file, targetId, 'desktop-bg');
        finalDesktopBg = res.url;
      }
      if (pendingMobileBg) {
        setSaveStepLabel('Uploading Mobile Background...');
        const res = await eventService.uploadEventAsset(pendingMobileBg.file, targetId, 'mobile-bg');
        finalMobileBg = res.url;
      }
      if (pendingBanner) {
        setSaveStepLabel('Uploading Event Card Banner...');
        const res = await eventService.uploadEventAsset(pendingBanner.file, targetId, 'banner');
        finalBanner = res.url;
      }
      if (pendingLogo) {
        setSaveStepLabel('Uploading Event Logo...');
        const res = await eventService.uploadEventAsset(pendingLogo.file, targetId, 'logo');
        finalLogo = res.url;
      }
      if (pendingBrochure) {
        setSaveStepLabel('Uploading Brochure PDF...');
        const res = await eventService.uploadEventAsset(pendingBrochure, targetId, 'brochure');
        finalBrochureUrl = res.url;
        finalBrochureName = pendingBrochure.name;
      }

      // Upload speaker images if pending
      const finalSpeakers: EventResourcePerson[] = [];
      for (const rp of resourcePersons) {
        const cleanName = rp.name.trim();
        if (!cleanName && !rp.designation.trim()) continue;
        let finalImg = rp.profileImage || '';
        const pendingImg = pendingSpeakerFiles[rp.id];
        if (pendingImg) {
          setSaveStepLabel(`Uploading photo for ${cleanName || 'Speaker'}...`);
          const res = await eventService.uploadEventAsset(pendingImg.file, targetId, 'resource-person');
          finalImg = res.url;
        }
        finalSpeakers.push({
          ...rp,
          name: cleanName,
          designation: rp.designation.trim(),
          department: rp.department.trim(),
          institution: (rp.institution || '').trim(),
          bio: (rp.bio || '').trim(),
          profileImage: finalImg
        });
      }

      const finalCoordinators = coordinators
        .filter(c => c.name.trim() || c.mobile.trim() || c.email.trim())
        .map(c => ({
          ...c,
          name: c.name.trim(),
          role: c.role.trim(),
          mobile: c.mobile.trim(),
          email: c.email.trim()
        }));

      const finalCustomFields = customFields
        .filter(cf => cf.label.trim())
        .map(cf => ({
          ...cf,
          label: cf.label.trim(),
          placeholder: (cf.placeholder || '').trim()
        }));

      const isSustainova = targetId === 'sustainova-2026';
      const cleanedCustomSlug = slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '');

      const reservedSlugs = new Set(['login', 'dashboard', 'admin', 'staff', 'officer', 'student', 'assets', 'events', 'event']);
      if (!isSustainova && cleanedCustomSlug) {
        if (cleanedCustomSlug === 'sustainova' || reservedSlugs.has(cleanedCustomSlug)) {
          setIsSaving(false);
          setActiveSection('basic');
          setErrorMsg(`"${cleanedCustomSlug}" is a reserved portal route. Please enter a different short URL name.`);
          return;
        }
        const existingEvents = await eventService.getEvents(true);
        const duplicateSlug = existingEvents.find(
          ev => ev.id !== targetId && (ev.slug || '').toLowerCase() === cleanedCustomSlug
        );
        if (duplicateSlug) {
          setIsSaving(false);
          setActiveSection('basic');
          setErrorMsg(`Short URL "/${cleanedCustomSlug}" is already used by "${duplicateSlug.name}". Please choose a unique short URL.`);
          return;
        }
      }

      const resolvedSlug = isSustainova
        ? 'sustainova'
        : cleanedCustomSlug || (await eventService.generateUniqueSlug(shortName.trim() || name.trim(), targetId));

      const primarySpeaker = finalSpeakers[0];
      const parsedCap = maxCapacity.trim() ? parseInt(maxCapacity.trim(), 10) : null;

      setSaveStepLabel('Saving Event in Firebase Firestore...');

      const payload: EventItem = {
        ...(editingEvent || {}),
        id: targetId,
        name: name.trim(),
        shortName: shortName.trim() || undefined,
        slug: resolvedSlug,
        description: description.trim(),
        category: category.trim() || undefined,
        theme: theme.trim() || undefined,
        organizer: organizer.trim() || 'ICI Sustainable Engineers Club',
        organizingDepartment: organizingDepartment.trim() || undefined,
        club: club.trim() || 'AAROH Student Club, MKCE',
        institution: institution.trim() || undefined,

        isMultiDay,
        date: date.trim(),
        endDate: isMultiDay && endDate.trim() ? endDate.trim() : undefined,
        registrationStartDate: registrationStartDate.trim() || undefined,
        registrationClosingDate: registrationClosingDate.trim() || undefined,
        startTime: startTime.trim() || '09:00 AM',
        endTime: endTime.trim() || '04:00 PM',
        reportingTime: reportingTime.trim() || undefined,

        venue: venue.trim(),
        building: building.trim() || undefined,
        room: room.trim() || undefined,
        fullAddress: fullAddress.trim() || undefined,
        googleMapsUrl: googleMapsUrl.trim() || undefined,

        resourcePerson: primarySpeaker?.name || editingEvent?.resourcePerson || '',
        resourcePersonDesignation: primarySpeaker?.designation || editingEvent?.resourcePersonDesignation || '',
        resourcePersonDepartment: primarySpeaker?.department || editingEvent?.resourcePersonDepartment || '',
        resourcePersons: finalSpeakers,

        facultyCoordinator: facultyCoordinator.trim() || undefined,
        studentCoordinator: studentCoordinator.trim() || undefined,
        contactNumber: contactNumber.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        coordinators: finalCoordinators,

        registrationStatus: registrationEnabled ? registrationStatus : 'closed',
        registrationEnabled,
        selfRegistrationEnabled,
        registrationFormTitle: registrationFormTitle.trim() || undefined,
        registrationInstructions: registrationInstructions.trim() || undefined,
        maxCapacity: parsedCap && !isNaN(parsedCap) && parsedCap > 0 ? parsedCap : null,
        registrationConfirmationMessage: registrationConfirmationMessage.trim() || undefined,
        customFields: finalCustomFields,

        desktopBgUrl: finalDesktopBg || undefined,
        mobileBgUrl: finalMobileBg || undefined,
        bannerUrl: finalBanner || undefined,
        logoUrl: finalLogo || undefined,

        websiteUrl: websiteUrl.trim() || undefined,
        instagramUrl: instagramUrl.trim() || undefined,
        linkedinUrl: linkedinUrl.trim() || undefined,
        whatsappUrl: whatsappUrl.trim() || undefined,
        brochureUrl: finalBrochureUrl || undefined,
        brochureName: finalBrochureName || undefined,
        termsAndConditions: termsAndConditions.trim() || undefined,
        additionalInstructions: additionalInstructions.trim() || undefined,
        timeline: timeline
          .map(item => ({
            ...item,
            time: item.time.trim(),
            title: item.title.trim(),
            description: (item.description || '').trim() || undefined
          }))
          .filter(item => item.time || item.title),
        timelineNote: timelineNote.trim() || undefined,
        juryCriteria: juryCriteria
          .map(crit => ({
            ...crit,
            title: crit.title.trim(),
            description: (crit.description || '').trim() || undefined
          }))
          .filter(crit => crit.title),

        isArchived: editingEvent?.isArchived || false,
        createdAt: editingEvent?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const saved = await eventService.saveEvent(payload, { isEdit });
      onSaved(saved, isEdit);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save event to Firebase.');
    } finally {
      setIsSaving(false);
      setSaveStepLabel('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/65 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-blue-950 to-emerald-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate">
                {isEdit ? `Edit Event: ${editingEvent?.name}` : 'Create New Institutional Event'}
              </h3>
              <p className="text-[11px] text-slate-300 truncate">
                {isEdit
                  ? `Updating Firestore document "${editingEvent?.id}" (registrations preserved)`
                  : 'Configure schedule, venue, speakers, custom backgrounds & registration settings'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs Navigation */}
        <div className="bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-2.5 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {SECTION_TABS.map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveSection(tab.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                activeSection === tab.key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {tab.icon}
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">{tab.short}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Form Body */}
        <form noValidate onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs">
            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 flex items-center gap-2.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* SECTION A: BASIC INFORMATION */}
            {activeSection === 'basic' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">A. Basic Event Information</h4>
                  <p className="text-[11px] text-slate-500">Core event identity, organizer club, and institutional details.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Title *</label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      required
                      placeholder="e.g. SUSTAINOVA 2026"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Short Event Name</label>
                    <input
                      type="text"
                      value={shortName}
                      onChange={e => setShortName(e.target.value)}
                      placeholder="e.g. SUSTAINOVA"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Category</label>
                    <input
                      type="text"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      placeholder="e.g. Technical Workshop, Symposium, Hackathon"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Theme</label>
                    <input
                      type="text"
                      value={theme}
                      onChange={e => setTheme(e.target.value)}
                      placeholder="e.g. Sustainable Innovation for Infrastructure"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Event Description</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    rows={3}
                    placeholder="Detailed overview and objectives of the event..."
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Organizer Name</label>
                    <input
                      type="text"
                      value={organizer}
                      onChange={e => setOrganizer(e.target.value)}
                      placeholder="e.g. ICI Sustainable Engineers Club"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Organizing Club / Association</label>
                    <input
                      type="text"
                      value={club}
                      onChange={e => setClub(e.target.value)}
                      placeholder="e.g. AAROH Student Club, MKCE"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Organizing Department</label>
                    <input
                      type="text"
                      value={organizingDepartment}
                      onChange={e => setOrganizingDepartment(e.target.value)}
                      placeholder="e.g. Civil Engineering"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Academic Institution</label>
                    <input
                      type="text"
                      value={institution}
                      onChange={e => setInstitution(e.target.value)}
                      placeholder="e.g. M.Kumarasamy College of Engineering"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Highlighted Short URL Path Box */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50/70 to-blue-50/70 border-2 border-emerald-300/90 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="font-extrabold text-emerald-950 text-xs sm:text-sm flex items-center gap-1.5">
                      <span>Public Short URL Path (After Slash) *</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
                        {eventId === 'sustainova-2026' ? 'Locked' : 'Direct Link'}
                      </span>
                    </label>
                    <span className="text-[11px] font-mono font-bold text-emerald-800 bg-white/90 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      /{eventId === 'sustainova-2026' ? 'sustainova' : (slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'short-url')}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="px-3 py-2.5 bg-white border border-emerald-200 rounded-xl text-emerald-900 font-mono font-bold text-xs shrink-0">
                      {typeof window !== 'undefined' ? window.location.origin : 'https://cvlconnect.vercel.app'}/
                    </span>
                    {eventId === 'sustainova-2026' ? (
                      <input
                        type="text"
                        value="sustainova"
                        readOnly
                        className="flex-1 px-3.5 py-2.5 bg-emerald-100/60 border border-emerald-300 rounded-xl font-mono font-extrabold text-emerald-950 cursor-not-allowed"
                      />
                    ) : (
                      <input
                        type="text"
                        value={slug}
                        onChange={e =>
                          setSlug(
                            e.target.value
                              .toLowerCase()
                              .replace(/\s+/g, '-')
                              .replace(/[^a-z0-9-]/g, '')
                          )
                        }
                        placeholder="e.g. technova26 (short link name, separate from header title)"
                        className="flex-1 px-3.5 py-2.5 bg-white border-2 border-emerald-400 rounded-xl font-mono font-extrabold text-sm text-emerald-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-2xs"
                      />
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-900/80 font-medium">
                    This short name controls only the web link (like <code className="bg-white/80 px-1 rounded font-mono font-bold">/sustainova</code>). Your full <strong>Event Title</strong> above will still appear in the page header.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION B: DATE AND TIME */}
            {activeSection === 'datetime' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">B. Date & Time Configuration</h4>
                    <p className="text-[11px] text-slate-500">Supports single-day workshops and multi-day events.</p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMultiDay}
                      onChange={e => setIsMultiDay(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-bold text-blue-900">Multi-Day Event</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Start Date *</label>
                    <input
                      type="text"
                      value={date}
                      onChange={e => setDate(e.target.value)}
                      required
                      placeholder="e.g. 11 November 2026 or 2026-12-20"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  {isMultiDay && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Event End Date</label>
                      <input
                        type="text"
                        value={endDate}
                        onChange={e => setEndDate(e.target.value)}
                        placeholder="e.g. 12 November 2026"
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Start Time</label>
                    <input
                      type="text"
                      value={startTime}
                      onChange={e => setStartTime(e.target.value)}
                      placeholder="09:00 AM"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event End Time</label>
                    <input
                      type="text"
                      value={endTime}
                      onChange={e => setEndTime(e.target.value)}
                      placeholder="04:00 PM"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Reporting Time</label>
                    <input
                      type="text"
                      value={reportingTime}
                      onChange={e => setReportingTime(e.target.value)}
                      placeholder="08:45 AM"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Registration Start Date</label>
                    <input
                      type="text"
                      value={registrationStartDate}
                      onChange={e => setRegistrationStartDate(e.target.value)}
                      placeholder="e.g. 01 November 2026"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Registration Closing Date</label>
                    <input
                      type="text"
                      value={registrationClosingDate}
                      onChange={e => setRegistrationClosingDate(e.target.value)}
                      placeholder="e.g. 10 November 2026"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION C: VENUE INFORMATION */}
            {activeSection === 'venue' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">C. Venue Information</h4>
                  <p className="text-[11px] text-slate-500">Location details and optional Google Maps directions link.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Venue Name *</label>
                  <input
                    type="text"
                    value={venue}
                    onChange={e => setVenue(e.target.value)}
                    required
                    placeholder="e.g. Ramanujan Hall, MKCE"
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Building / Block</label>
                    <input
                      type="text"
                      value={building}
                      onChange={e => setBuilding(e.target.value)}
                      placeholder="e.g. Dr. APJ Abdul Kalam Block"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Room / Hall</label>
                    <input
                      type="text"
                      value={room}
                      onChange={e => setRoom(e.target.value)}
                      placeholder="e.g. Seminar Hall 104"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Address</label>
                  <textarea
                    value={fullAddress}
                    onChange={e => setFullAddress(e.target.value)}
                    rows={2}
                    placeholder="Campus address..."
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Google Maps Location URL</label>
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={e => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>
            )}

            {/* SECTION D: RESOURCE PERSONS */}
            {activeSection === 'speakers' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">D. Resource Persons / Guests</h4>
                    <p className="text-[11px] text-slate-500">Add one or multiple distinguished speakers or guests.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResourcePersons(prev => [...prev, createEmptyResourcePerson()])}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Speaker</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {resourcePersons.map((rp, idx) => {
                    const previewUrl = pendingSpeakerFiles[rp.id]?.previewUrl || rp.profileImage;
                    return (
                      <div key={rp.id} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-800">
                            Resource Person #{idx + 1}
                          </span>
                          {resourcePersons.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setResourcePersons(prev => prev.filter(p => p.id !== rp.id))}
                              className="text-rose-600 hover:text-rose-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                            <input
                              type="text"
                              value={rp.name}
                              onChange={e =>
                                setResourcePersons(prev =>
                                  prev.map(p => (p.id === rp.id ? { ...p, name: e.target.value } : p))
                                )
                              }
                              placeholder="e.g. Dr. G. Balaji"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Designation</label>
                            <input
                              type="text"
                              value={rp.designation}
                              onChange={e =>
                                setResourcePersons(prev =>
                                  prev.map(p => (p.id === rp.id ? { ...p, designation: e.target.value } : p))
                                )
                              }
                              placeholder="e.g. Assistant Professor & HoD"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Department</label>
                            <input
                              type="text"
                              value={rp.department}
                              onChange={e =>
                                setResourcePersons(prev =>
                                  prev.map(p => (p.id === rp.id ? { ...p, department: e.target.value } : p))
                                )
                              }
                              placeholder="e.g. Civil Engineering"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Institution / Organization</label>
                            <input
                              type="text"
                              value={rp.institution || ''}
                              onChange={e =>
                                setResourcePersons(prev =>
                                  prev.map(p => (p.id === rp.id ? { ...p, institution: e.target.value } : p))
                                )
                              }
                              placeholder="e.g. MKCE / Industry Partner"
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Profile Image (Optional)</label>
                            <div className="flex items-center gap-3">
                              {previewUrl && (
                                <img
                                  src={previewUrl}
                                  alt={rp.name || 'Speaker'}
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-300"
                                />
                              )}
                              <label className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>{previewUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={e => handleSpeakerImageSelect(rp.id, e)}
                                />
                              </label>
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Short Biography (Optional)</label>
                            <textarea
                              value={rp.bio || ''}
                              onChange={e =>
                                setResourcePersons(prev =>
                                  prev.map(p => (p.id === rp.id ? { ...p, bio: e.target.value } : p))
                                )
                              }
                              rows={2}
                              placeholder="Brief speaker expertise..."
                              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION E: COORDINATORS AND CONTACTS */}
            {activeSection === 'coordinators' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">E. Coordinators & Contact Information</h4>
                  <p className="text-[11px] text-slate-500">Primary helpline contacts and additional faculty/student coordinators.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Faculty Coordinator</label>
                    <input
                      type="text"
                      value={facultyCoordinator}
                      onChange={e => setFacultyCoordinator(e.target.value)}
                      placeholder="e.g. Prof. A. Kumar"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Student Coordinator</label>
                    <input
                      type="text"
                      value={studentCoordinator}
                      onChange={e => setStudentCoordinator(e.target.value)}
                      placeholder="e.g. HARISH PRANAV S"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Contact Number</label>
                    <input
                      type="tel"
                      value={contactNumber}
                      onChange={e => setContactNumber(e.target.value)}
                      placeholder="e.g. 7845693765"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Official Contact Email</label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={e => setContactEmail(e.target.value)}
                      placeholder="e.g. civil@mkce.ac.in"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="font-bold text-slate-800">Additional Coordinators / Contact Persons</span>
                  <button
                    type="button"
                    onClick={() => setCoordinators(prev => [...prev, createEmptyCoordinator()])}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Contact Person</span>
                  </button>
                </div>

                {coordinators.length === 0 && (
                  <p className="text-[11px] text-slate-400 italic">
                    No extra contact persons added yet. Click "+ Add Contact Person" to list more coordinators.
                  </p>
                )}

                <div className="space-y-3">
                  {coordinators.map((c, idx) => (
                    <div key={c.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Name #{idx + 1}</label>
                        <input
                          type="text"
                          value={c.name}
                          onChange={e =>
                            setCoordinators(prev => prev.map(x => (x.id === c.id ? { ...x, name: e.target.value } : x)))
                          }
                          placeholder="Full name"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Role / Responsibility</label>
                        <input
                          type="text"
                          value={c.role}
                          onChange={e =>
                            setCoordinators(prev => prev.map(x => (x.id === c.id ? { ...x, role: e.target.value } : x)))
                          }
                          placeholder="e.g. Registration Desk"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
                        <input
                          type="tel"
                          value={c.mobile}
                          onChange={e =>
                            setCoordinators(prev => prev.map(x => (x.id === c.id ? { ...x, mobile: e.target.value } : x)))
                          }
                          placeholder="Phone"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="flex items-end gap-1.5">
                        <div className="flex-1">
                          <label className="block font-bold text-slate-700 mb-1">Email</label>
                          <input
                            type="email"
                            value={c.email}
                            onChange={e =>
                              setCoordinators(prev => prev.map(x => (x.id === c.id ? { ...x, email: e.target.value } : x)))
                            }
                            placeholder="Email"
                            className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setCoordinators(prev => prev.filter(x => x.id !== c.id))}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                          title="Remove contact"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION F: REGISTRATION CONFIGURATION */}
            {activeSection === 'registration' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">F. Registration Configuration</h4>
                  <p className="text-[11px] text-slate-500">Control registration state, self-registration portal access, limits, and messages.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="font-bold text-slate-800 block">Enable Registration</span>
                      <span className="text-[10px] text-slate-500">Allow submissions</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={registrationEnabled}
                      onChange={e => setRegistrationEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                  </label>

                  <label className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between cursor-pointer">
                    <div>
                      <span className="font-bold text-slate-800 block">Self Registration</span>
                      <span className="text-[10px] text-slate-500">Public student lookup</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={selfRegistrationEnabled}
                      onChange={e => setSelfRegistrationEnabled(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600"
                    />
                  </label>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Registration Status</label>
                    <select
                      value={registrationStatus}
                      onChange={e => setRegistrationStatus(e.target.value as EventRegistrationStatus)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900"
                    >
                      <option value="open">Open</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Registration Form Title</label>
                    <input
                      type="text"
                      value={registrationFormTitle}
                      onChange={e => setRegistrationFormTitle(e.target.value)}
                      placeholder={`e.g. ${name || 'Event'} Student Registration`}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Maximum Capacity (Optional - leave blank for unlimited)</label>
                    <input
                      type="number"
                      min={1}
                      value={maxCapacity}
                      onChange={e => setMaxCapacity(e.target.value)}
                      placeholder="Unlimited if empty"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Registration Instructions</label>
                  <textarea
                    value={registrationInstructions}
                    onChange={e => setRegistrationInstructions(e.target.value)}
                    rows={2}
                    placeholder="Instructions displayed above the student search / registration step..."
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Confirmation Success Message</label>
                  <textarea
                    value={registrationConfirmationMessage}
                    onChange={e => setRegistrationConfirmationMessage(e.target.value)}
                    rows={2}
                    placeholder={`e.g. Congratulations! You have successfully registered for ${name || 'this event'}.`}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            )}

            {/* SECTION G: EVENT BACKGROUNDS & VISUAL CUSTOMIZATION */}
            {activeSection === 'visuals' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">G. Event Background & Visual Customization</h4>
                  <p className="text-[11px] text-slate-500">
                    Upload custom responsive backgrounds and branding images to Cloudinary Cloud CDN. Existing images are retained if you do not replace them.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* 1. Desktop / PC Background */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Monitor className="w-4 h-4 text-blue-600" /> Desktop / PC Background
                      </span>
                      {(pendingDesktopBg || desktopBgUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingDesktopBg(null);
                            setDesktopBgUrl('');
                          }}
                          className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {(pendingDesktopBg?.previewUrl || desktopBgUrl) ? (
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-300 bg-white">
                        <img
                          src={pendingDesktopBg?.previewUrl || desktopBgUrl}
                          alt="Desktop background preview"
                          className="w-full h-full object-cover"
                        />
                        {pendingDesktopBg && (
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded-md">
                            New File Selected
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="aspect-video rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                        <Monitor className="w-6 h-6 mb-1" />
                        <span className="text-[11px]">Default portal background active if none uploaded</span>
                      </div>
                    )}

                    <label className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{desktopBgUrl || pendingDesktopBg ? 'Replace Desktop Background' : 'Upload Desktop Background'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={e => handleImageSelect(e, setPendingDesktopBg)} />
                    </label>
                  </div>

                  {/* 2. Mobile Phone Background */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-600" /> Mobile Phone Background
                      </span>
                      {(pendingMobileBg || mobileBgUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingMobileBg(null);
                            setMobileBgUrl('');
                          }}
                          className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {(pendingMobileBg?.previewUrl || mobileBgUrl) ? (
                      <div className="relative h-44 w-28 mx-auto rounded-xl overflow-hidden border border-slate-300 bg-white">
                        <img
                          src={pendingMobileBg?.previewUrl || mobileBgUrl}
                          alt="Mobile background preview"
                          className="w-full h-full object-cover"
                        />
                        {pendingMobileBg && (
                          <span className="absolute bottom-1.5 left-1.5 right-1.5 text-center px-1.5 py-0.5 bg-blue-600 text-white text-[9px] font-bold rounded-md">
                            New Selected
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="h-44 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                        <Smartphone className="w-6 h-6 mb-1" />
                        <span className="text-[11px]">Portrait background for mobile screens</span>
                      </div>
                    )}

                    <label className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{mobileBgUrl || pendingMobileBg ? 'Replace Mobile Background' : 'Upload Mobile Background'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={e => handleImageSelect(e, setPendingMobileBg)} />
                    </label>
                  </div>

                  {/* 3. Event Card Thumbnail / Banner */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800">Event Card Thumbnail / Banner</span>
                      {(pendingBanner || bannerUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingBanner(null);
                            setBannerUrl('');
                          }}
                          className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {(pendingBanner?.previewUrl || bannerUrl) ? (
                      <div className="aspect-video rounded-xl overflow-hidden border border-slate-300 bg-white">
                        <img
                          src={pendingBanner?.previewUrl || bannerUrl}
                          alt="Banner preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-video rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                        <ImageIcon className="w-6 h-6 mb-1" />
                        <span className="text-[11px]">Displayed on Events Library cards</span>
                      </div>
                    )}

                    <label className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bannerUrl || pendingBanner ? 'Replace Banner' : 'Upload Card Banner'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={e => handleImageSelect(e, setPendingBanner)} />
                    </label>
                  </div>

                  {/* 4. Event Logo (Optional) */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-slate-800">Event Logo (Optional)</span>
                      {(pendingLogo || logoUrl) && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingLogo(null);
                            setLogoUrl('');
                          }}
                          className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {(pendingLogo?.previewUrl || logoUrl) ? (
                      <div className="w-24 h-24 mx-auto rounded-2xl overflow-hidden border border-slate-300 bg-white p-1.5">
                        <img
                          src={pendingLogo?.previewUrl || logoUrl}
                          alt="Logo preview"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="h-24 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-3 text-center">
                        <span className="text-[11px]">Optional club / event emblem</span>
                      </div>
                    )}

                    <label className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{logoUrl || pendingLogo ? 'Replace Logo' : 'Upload Event Logo'}</span>
                      <input type="file" accept="image/*" className="hidden" onChange={e => handleImageSelect(e, setPendingLogo)} />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION H: ADDITIONAL SETTINGS & CUSTOM FIELDS */}
            {activeSection === 'additional' && (
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-2">
                  <h4 className="text-sm font-extrabold text-slate-900">H. Additional Event Settings & Custom Fields</h4>
                  <p className="text-[11px] text-slate-500">Social links, brochure PDF upload, terms, and custom student registration fields.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Event Website URL</label>
                    <input
                      type="url"
                      value={websiteUrl}
                      onChange={e => setWebsiteUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">WhatsApp Group URL</label>
                    <input
                      type="url"
                      value={whatsappUrl}
                      onChange={e => setWhatsappUrl(e.target.value)}
                      placeholder="https://chat.whatsapp.com/..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Instagram URL</label>
                    <input
                      type="url"
                      value={instagramUrl}
                      onChange={e => setInstagramUrl(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">LinkedIn URL</label>
                    <input
                      type="url"
                      value={linkedinUrl}
                      onChange={e => setLinkedinUrl(e.target.value)}
                      placeholder="https://linkedin.com/..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                {/* Brochure PDF */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-extrabold text-slate-800 block">Event Brochure / PDF</span>
                    <span className="text-[11px] text-slate-500 block truncate">
                      {pendingBrochure ? `Selected: ${pendingBrochure.name}` : brochureName || brochureUrl || 'No brochure uploaded'}
                    </span>
                    {brochureUrl && !pendingBrochure && (
                      <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-blue-600 hover:underline inline-flex items-center gap-1 mt-0.5">
                        <span>Open Current Brochure</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <label className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{brochureUrl || pendingBrochure ? 'Replace PDF' : 'Upload PDF Brochure'}</span>
                    <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleBrochureSelect} />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Terms and Conditions</label>
                    <textarea
                      value={termsAndConditions}
                      onChange={e => setTermsAndConditions(e.target.value)}
                      rows={2}
                      placeholder="Attendance rules, eligibility, ID card requirement..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Additional Instructions</label>
                    <textarea
                      value={additionalInstructions}
                      onChange={e => setAdditionalInstructions(e.target.value)}
                      rows={2}
                      placeholder="Any items to bring, dress code, etc."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                {/* Custom Registration Fields */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-slate-800 block">Custom Registration Fields</span>
                      <span className="text-[11px] text-slate-500">Add extra questions shown during student event registration.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomFields(prev => [...prev, createEmptyCustomField()])}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Field</span>
                    </button>
                  </div>

                  {customFields.map((cf, idx) => (
                    <div key={cf.id} className="p-3 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Field Label #{idx + 1}</label>
                        <input
                          type="text"
                          value={cf.label}
                          onChange={e =>
                            setCustomFields(prev => prev.map(f => (f.id === cf.id ? { ...f, label: e.target.value } : f)))
                          }
                          placeholder="e.g. T-Shirt Size / Team Name"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Type</label>
                        <select
                          value={cf.type}
                          onChange={e =>
                            setCustomFields(prev =>
                              prev.map(f => (f.id === cf.id ? { ...f, type: e.target.value as any } : f))
                            )
                          }
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl font-semibold"
                        >
                          <option value="text">Short Text</option>
                          <option value="textarea">Long Text</option>
                          <option value="number">Number</option>
                          <option value="select">Dropdown Options</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          {cf.type === 'select' ? 'Options (comma-separated)' : 'Placeholder'}
                        </label>
                        <input
                          type="text"
                          value={cf.type === 'select' ? (cf.options || []).join(', ') : (cf.placeholder || '')}
                          onChange={e => {
                            const val = e.target.value;
                            setCustomFields(prev =>
                              prev.map(f =>
                                f.id === cf.id
                                  ? cf.type === 'select'
                                    ? { ...f, options: val.split(',').map(s => s.trim()).filter(Boolean) }
                                    : { ...f, placeholder: val }
                                  : f
                              )
                            );
                          }}
                          placeholder={cf.type === 'select' ? 'S, M, L, XL' : 'Optional hint...'}
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 pb-1">
                        <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cf.required)}
                            onChange={e =>
                              setCustomFields(prev =>
                                prev.map(f => (f.id === cf.id ? { ...f, required: e.target.checked } : f))
                              )
                            }
                            className="rounded text-blue-600"
                          />
                          <span>Required</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setCustomFields(prev => prev.filter(f => f.id !== cf.id))}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                          title="Remove field"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Centralized Event Schedule Timeline */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">Event Schedule Timeline</h5>
                      <p className="text-[11px] text-slate-500">
                        Manage the public landing page schedule cards in chronological order.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setTimeline(prev => [
                          ...prev,
                          {
                            id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            time: '',
                            title: '',
                            description: ''
                          }
                        ])
                      }
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Timeline Slot</span>
                    </button>
                  </div>

                  {timeline.map((slot, idx) => (
                    <div
                      key={slot.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                    >
                      <div className="sm:col-span-3">
                        <label className="block font-bold text-slate-700 mb-1">Time #{idx + 1}</label>
                        <input
                          type="text"
                          value={slot.time}
                          onChange={e =>
                            setTimeline(prev =>
                              prev.map(item => (item.id === slot.id ? { ...item, time: e.target.value } : item))
                            )
                          }
                          placeholder="e.g. 9:00 AM - 10:00 AM"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block font-bold text-slate-700 mb-1">Activity Title</label>
                        <input
                          type="text"
                          value={slot.title}
                          onChange={e =>
                            setTimeline(prev =>
                              prev.map(item => (item.id === slot.id ? { ...item, title: e.target.value } : item))
                            )
                          }
                          placeholder="Welcome & Introduction"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block font-bold text-slate-700 mb-1">Short Description</label>
                        <input
                          type="text"
                          value={slot.description || ''}
                          onChange={e =>
                            setTimeline(prev =>
                              prev.map(item => (item.id === slot.id ? { ...item, description: e.target.value } : item))
                            )
                          }
                          placeholder="Concise session summary..."
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setTimeline(prev => prev.filter(item => item.id !== slot.id))}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                          title="Remove slot"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Timeline Footnote</label>
                    <input
                      type="text"
                      value={timelineNote}
                      onChange={e => setTimelineNote(e.target.value)}
                      placeholder="Optional note shown below the timeline..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                {/* Jury Evaluation Dimensions */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="font-extrabold text-slate-900 text-xs sm:text-sm">Jury Evaluation Dimensions</h5>
                      <p className="text-[11px] text-slate-500">
                        Editable judging parameters displayed in the Jury Review &amp; Idea Pitching section.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setJuryCriteria(prev => [
                          ...prev,
                          {
                            id: `jc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            title: '',
                            description: ''
                          }
                        ])
                      }
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Criterion</span>
                    </button>
                  </div>

                  {juryCriteria.map((criterion, idx) => (
                    <div
                      key={criterion.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-2xl grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                    >
                      <div className="sm:col-span-5">
                        <label className="block font-bold text-slate-700 mb-1">Criterion #{idx + 1}</label>
                        <input
                          type="text"
                          value={criterion.title}
                          onChange={e =>
                            setJuryCriteria(prev =>
                              prev.map(c => (c.id === criterion.id ? { ...c, title: e.target.value } : c))
                            )
                          }
                          placeholder="e.g. Innovation and Originality"
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <label className="block font-bold text-slate-700 mb-1">Description (optional)</label>
                        <input
                          type="text"
                          value={criterion.description || ''}
                          onChange={e =>
                            setJuryCriteria(prev =>
                              prev.map(c => (c.id === criterion.id ? { ...c, description: e.target.value } : c))
                            )
                          }
                          placeholder="What the jury evaluates..."
                          className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-xl"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setJuryCriteria(prev => prev.filter(c => c.id !== criterion.id))}
                          className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
                          title="Remove criterion"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer Actions */}
          <div className="p-4 sm:px-6 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="text-[11px] text-slate-500 font-medium">
              {saveStepLabel ? (
                <span className="text-blue-700 font-bold flex items-center gap-1.5">
                  <CivilMiniLoader className="w-3.5 h-3.5" />
                  {saveStepLabel}
                </span>
              ) : (
                <span>Stored permanently in Firebase Firestore & Cloudinary Cloud CDN</span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <CivilMiniLoader className="w-3.5 h-3.5" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isEdit ? 'Save Changes' : 'Save & Publish Event'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
