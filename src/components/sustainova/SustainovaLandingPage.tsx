import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Leaf,
  Mail,
  Phone,
  ExternalLink,
  RefreshCw,
  Award,
  FileText,
  Globe
} from 'lucide-react';
import { StudentProfile, EventItem, EventRegistration } from '../../types';
import { storageService } from '../../services/storageService';
import {
  eventService,
  DEFAULT_SUSTAINOVA_EVENT,
  getEventCountdownState,
  EventCountdownState
} from '../../services/eventService';
import { EventRegistrationModal } from '../events/EventRegistrationModal';
import { Tech4TmrwEventPage } from '../events/Tech4TmrwEventPage';

interface SustainovaLandingPageProps {
  eventIdOrSlug?: string;
  onNavigateHome?: () => void;
}

export const SustainovaLandingPage: React.FC<SustainovaLandingPageProps> = ({
  eventIdOrSlug = 'sustainova-2026',
  onNavigateHome
}) => {
  const isDefaultSustainova =
    eventIdOrSlug.toLowerCase() === 'sustainova' || eventIdOrSlug.toLowerCase() === 'sustainova-2026';

  const [event, setEvent] = useState<EventItem | null>(
    isDefaultSustainova ? DEFAULT_SUSTAINOVA_EVENT : null
  );
  const [isLoadingEvent, setIsLoadingEvent] = useState(!isDefaultSustainova);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  // Live Event Countdown Timer State (Asia/Kolkata IST)
  const [timeLeft, setTimeLeft] = useState<EventCountdownState>(() =>
    getEventCountdownState(event)
  );

  useEffect(() => {
    setTimeLeft(getEventCountdownState(event));
    const timer = setInterval(() => {
      setTimeLeft(getEventCountdownState(event));
    }, 1000);
    return () => clearInterval(timer);
  }, [event?.date, event?.endDate, event?.startTime, event?.endTime]);

  useEffect(() => {
    // 1. Subscribe to Real-Time Event Details directly from Firebase Firestore
    const unsubEvent = eventService.subscribeToEvent(eventIdOrSlug, (e) => {
      setEvent(e);
      setIsLoadingEvent(false);
    });

    // 2. Load existing students
    storageService.getStudents().then(loaded => {
      setStudents(loaded);
      setIsLoadingStudents(false);
    });

    return () => {
      unsubEvent();
    };
  }, [eventIdOrSlug]);

  // 3. Subscribe strictly to registrations belonging to the resolved event.id
  useEffect(() => {
    if (!event?.id) return;
    const unsubRegs = eventService.subscribeToRegistrations(event.id, (regs) => {
      setRegistrations(regs);
    });
    return () => unsubRegs();
  }, [event?.id]);

  // Loading state for dynamic /events/:slug routes
  if (isLoadingEvent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] p-6">
        <div className="bg-white rounded-3xl p-8 border border-emerald-200 shadow-lg text-center space-y-3 max-w-sm w-full">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
          <p className="text-sm font-bold text-stone-800">Loading Event Portal...</p>
        </div>
      </div>
    );
  }

  // Not found state if invalid event slug
  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF9F5] p-6">
        <div className="bg-white rounded-3xl p-8 border border-stone-200 shadow-lg text-center space-y-4 max-w-md w-full">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-extrabold text-stone-900">Event Not Found</h1>
          <p className="text-xs text-stone-600">
            The requested event link does not match an active event in CIVIL CONNECT.
          </p>
          <a
            href="/"
            onClick={(e) => {
              if (onNavigateHome) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl"
          >
            <span>Return to Civil Connect Portal</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    );
  }

  // Render dedicated TECH 4 TOMORROW public landing experience for /tech4tmrw
  if (
    (event.slug || '').toLowerCase() === 'tech4tmrw' ||
    event.id === 'event-1797255182171-bcfw'
  ) {
    return (
      <Tech4TmrwEventPage
        event={event}
        students={students}
        registrations={registrations}
        isLoadingStudents={isLoadingStudents}
        onNavigateHome={onNavigateHome}
      />
    );
  }

  const willingCount = registrations.filter(r => r.willingness === 'WILLING').length;
  const isCapacityFull = Boolean(event.maxCapacity && event.maxCapacity > 0 && willingCount >= event.maxCapacity);
  const isRegistrationClosed =
    event.registrationStatus === 'closed' ||
    event.registrationEnabled === false ||
    event.selfRegistrationEnabled === false ||
    isCapacityFull;

  const handleOpenRegister = () => {
    setIsRegisterModalOpen(true);
  };

  // Resolve Responsive Background URLs (Custom uploaded Firebase/Cloud URLs or clean defaults)
  const resolvedDesktopBg =
    event.desktopBgUrl || (isDefaultSustainova || event.id === 'sustainova-2026' ? '/sustainova-pc.png' : '/bgweb.png');
  const resolvedMobileBg =
    event.mobileBgUrl || (isDefaultSustainova || event.id === 'sustainova-2026' ? '/sustainova-phone.png' : '/bgmobile.png');

  const displayDate = event.endDate ? `${event.date} – ${event.endDate}` : event.date || '11 November 2026';
  const displayTime =
    event.startTime && event.endTime
      ? `${event.startTime} – ${event.endTime}`
      : event.startTime || '09:00 AM – 04:00 PM';

  const speakersList =
    event.resourcePersons && event.resourcePersons.length > 0
      ? event.resourcePersons
      : [
          {
            id: 'rp-default',
            name: event.resourcePerson || 'Dr. G. Balaji',
            designation: event.resourcePersonDesignation || 'Assistant Professor & HoD',
            department: event.resourcePersonDepartment || 'Civil Engineering, MKCE',
            institution: event.institution || ''
          }
        ];

  const primaryCoordinatorName =
    event.studentCoordinator || event.coordinators?.[0]?.name || 'HARISH PRANAV S';
  const primaryCoordinatorPhone =
    event.contactNumber || event.coordinators?.[0]?.mobile || '7845693765';
  const primaryCoordinatorEmail =
    event.contactEmail || event.coordinators?.[0]?.email || 'harishspranav259@gmail.com';

  return (
    <div className="relative min-h-screen text-stone-900 font-sans flex flex-col selection:bg-emerald-200 selection:text-emerald-950 overflow-x-hidden scroll-smooth snap-y snap-proximity">
      {/* Fullscreen Responsive Background Layers (Desktop >= 768px, Mobile < 768px) */}
      <div
        className="hidden md:block fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat transition-all duration-300"
        style={{ backgroundImage: `url('${resolvedDesktopBg}')` }}
        aria-hidden="true"
      />
      <div
        className="block md:hidden fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat transition-all duration-300"
        style={{ backgroundImage: `url('${resolvedMobileBg}')` }}
        aria-hidden="true"
      />

      {/* ========================================================= */}
      {/* A. HEADER */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-emerald-900/10 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between">
          {/* Left: Branding Suite */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white p-1 border border-emerald-200 shadow-xs shrink-0 flex items-center justify-center overflow-hidden">
              <img
                src={event.logoUrl || '/ici-logo.jpg'}
                alt={`${event.name} Logo`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs sm:text-sm font-extrabold tracking-tight text-emerald-950 leading-none">
                  MKCE
                </span>
                <span className="text-[10px] sm:text-xs text-emerald-700 font-semibold px-1.5 py-0.5 bg-emerald-50 rounded-md border border-emerald-200/60">
                  Autonomous
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-bold text-stone-700 truncate mt-0.5">
                {event.organizer || 'ICI Sustainable Engineers Club'}
              </p>
              <p className="text-[9px] sm:text-[10px] text-stone-500 font-medium truncate">
                Under {event.club || 'AAROH Student Club'} • {event.organizingDepartment || 'Civil Engineering'}
              </p>
            </div>
          </div>

          {/* Right: Simple Navigation */}
          <nav className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold text-stone-700">
            <a href="#hero" className="hover:text-emerald-700 transition-colors py-1 cursor-pointer">
              Home
            </a>
            <a href="#overview" className="hover:text-emerald-700 transition-colors py-1 hidden xs:inline-block cursor-pointer">
              Overview
            </a>
            <a href="#about" className="hover:text-emerald-700 transition-colors py-1 hidden sm:inline-block cursor-pointer">
              About
            </a>
            <a href="#contact" className="hover:text-emerald-700 transition-colors py-1 cursor-pointer">
              Contact
            </a>
            <button
              onClick={handleOpenRegister}
              disabled={isRegistrationClosed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs hover:shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{isRegistrationClosed ? 'Closed' : 'Register'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>
      </header>

      {/* ========================================================= */}
      {/* B. HERO SECTION */}
      {/* ========================================================= */}
      <section
        id="hero"
        className="sustainova-section relative z-10 flex flex-col justify-center items-center text-center px-4 sm:px-6 max-w-5xl mx-auto w-full snap-start py-6 sm:py-8"
      >
        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-emerald-200/90 text-emerald-800 text-xs font-semibold mb-4 sm:mb-6 shadow-2xs">
          <Leaf className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
          <span>{event.organizer || 'ICI Sustainable Engineers Club'}</span>
          <span className="text-emerald-400">•</span>
          <span>Under {event.club || 'AAROH Student Club, MKCE'}</span>
        </div>

        <h1 className="text-4xl xs:text-5xl sm:text-6xl md:text-7xl font-black text-emerald-950 tracking-tight leading-tight">
          {event.name || 'SUSTAINOVA'}
        </h1>

        <p className="mt-3 sm:mt-4 text-lg xs:text-xl sm:text-2xl font-bold text-emerald-800 max-w-3xl mx-auto leading-snug">
          {event.theme ||
            (event.description?.includes(' - ')
              ? event.description.split(' - ')[0]
              : event.name === 'SUSTAINOVA'
                ? 'Sustainable Innovation for Infrastructure and Industry'
                : event.description || 'Institutional Engineering Event')}
        </p>

        <p className="mt-3 text-xs sm:text-base text-stone-700 max-w-2xl mx-auto leading-relaxed">
          {event.description?.includes(' - ')
            ? event.description.split(' - ').slice(1).join(' - ')
            : event.description ||
              'A dedicated institutional symposium exploring future-proof green infrastructure, circular building systems, eco-friendly concrete technologies, and sustainable industrial frameworks.'}
        </p>

        {/* Live Event Countdown Timer */}
        <div className="mt-5 sm:mt-6 w-full max-w-lg mx-auto">
          {timeLeft.isCompleted ? (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-stone-100/90 border border-stone-300 text-stone-700 text-xs sm:text-sm font-bold shadow-2xs backdrop-blur-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Event Successfully Concluded</span>
            </div>
          ) : timeLeft.isLive ? (
            <div className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs sm:text-sm font-black shadow-lg shadow-emerald-700/20 animate-pulse">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
              <span>EVENT IS LIVE NOW</span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/90 border border-emerald-200/90 text-emerald-900 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-2.5 shadow-2xs backdrop-blur-xs">
                <Clock className="w-3.5 h-3.5 text-emerald-700 animate-spin" style={{ animationDuration: '6s' }} />
                <span>Time Left For Event</span>
              </div>

              <div className="flex items-center justify-center gap-2 sm:gap-3">
                {[
                  { label: 'Days', val: timeLeft.days, accent: 'text-emerald-950' },
                  { label: 'Hours', val: timeLeft.hours, accent: 'text-emerald-950' },
                  { label: 'Minutes', val: timeLeft.minutes, accent: 'text-emerald-950' },
                  { label: 'Seconds', val: timeLeft.seconds, accent: 'text-emerald-600' }
                ].map((box, i) => (
                  <React.Fragment key={box.label}>
                    {i > 0 && (
                      <span className="text-base sm:text-xl font-black text-emerald-600/70 -mt-2.5 sm:-mt-3">:</span>
                    )}
                    <div className="bg-white/95 backdrop-blur-md rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 border border-emerald-900/10 shadow-xs min-w-[58px] sm:min-w-[74px] flex flex-col items-center">
                      <span className={`text-xl sm:text-3xl font-black font-mono tracking-tight leading-none ${box.accent}`}>
                        {String(box.val).padStart(2, '0')}
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 mt-1">
                        {box.label}
                      </span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Prominent Green CTA Button */}
        <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
          <button
            onClick={handleOpenRegister}
            disabled={isRegistrationClosed}
            className="w-full sm:w-auto px-8 py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl shadow-emerald-700/25 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2.5 cursor-pointer ring-4 ring-emerald-600/15 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-5 h-5 text-emerald-200" />
            <span>
              {isCapacityFull
                ? 'REGISTRATION CAPACITY FULL'
                : isRegistrationClosed
                  ? 'REGISTRATION CLOSED'
                  : 'CLICK HERE TO REGISTER'}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>

          {event.brochureUrl && (
            <a
              href={event.brochureUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-5 py-4 bg-white/95 hover:bg-white text-emerald-900 font-bold text-xs sm:text-sm rounded-2xl border border-emerald-200 shadow-sm flex items-center justify-center gap-2 transition-all"
            >
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>View Brochure</span>
            </a>
          )}
        </div>

        {/* Quick event highlights ribbon */}
        <div className="mt-6 sm:mt-8 inline-flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-semibold text-stone-700 bg-white/90 backdrop-blur-xs py-2 px-4 rounded-xl border border-stone-200/80 shadow-2xs">
          <span className="flex items-center gap-1.5 text-emerald-900">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" /> {displayDate}
          </span>
          <span className="text-stone-300">•</span>
          <span className="flex items-center gap-1.5 text-emerald-900">
            <Clock className="w-3.5 h-3.5 text-emerald-600" /> {displayTime}
          </span>
          <span className="text-stone-300">•</span>
          <span className="flex items-center gap-1.5 text-emerald-900">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {event.venue || 'Ramanujan Hall, MKCE'}
          </span>
        </div>
      </section>

      {/* ========================================================= */}
      {/* C. EVENT INFORMATION SECTION */}
      {/* ========================================================= */}
      <section
        id="overview"
        className="sustainova-section relative z-10 flex flex-col justify-center items-center px-4 sm:px-6 max-w-5xl mx-auto w-full snap-start py-6 sm:py-8"
      >
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-2">
            <Leaf className="w-3 h-3 text-emerald-600" />
            <span>Event Overview</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-stone-900 tracking-tight">
            Official Event Details
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
          {/* Left Card: Schedule & Venue */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 sm:p-7 border border-emerald-900/10 shadow-sm space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100/90 text-emerald-800 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Event Schedule & Location</h3>
                <p className="text-xs text-stone-500">Essential timing and venue details</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex items-start justify-between py-2 border-b border-stone-100 gap-2">
                <span className="font-semibold text-stone-500">Event Name:</span>
                <span className="font-bold text-emerald-900 text-right">{event.name || 'SUSTAINOVA'}</span>
              </div>
              <div className="flex items-start justify-between py-2 border-b border-stone-100 gap-2">
                <span className="font-semibold text-stone-500">Event Date:</span>
                <span className="font-bold text-stone-900 text-right">{displayDate}</span>
              </div>
              <div className="flex items-start justify-between py-2 border-b border-stone-100 gap-2">
                <span className="font-semibold text-stone-500">Event Time:</span>
                <span className="font-bold text-stone-900 text-right">
                  {displayTime}
                  {event.reportingTime && (
                    <span className="block text-[11px] text-stone-500 font-medium">
                      Reporting: {event.reportingTime}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-start justify-between py-2 gap-2">
                <span className="font-semibold text-stone-500">Venue:</span>
                <div className="text-right">
                  <span className="font-bold text-emerald-800 flex items-center gap-1 justify-end">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> {event.venue}
                  </span>
                  {(event.building || event.room) && (
                    <span className="block text-[11px] text-stone-500">
                      {[event.building, event.room].filter(Boolean).join(', ')}
                    </span>
                  )}
                  {event.googleMapsUrl && (
                    <a
                      href={event.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline mt-0.5"
                    >
                      <span>View Map</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Card: Resource Persons */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-6 sm:p-7 border border-emerald-900/10 shadow-sm space-y-4 sm:space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-lime-100/90 text-lime-900 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  {speakersList.length > 1 ? 'Resource Persons' : 'Resource Person'}
                </h3>
                <p className="text-xs text-stone-500">Distinguished expert(s) delivering the session</p>
              </div>
            </div>

            {speakersList.length === 1 ? (
              <div className="space-y-3 text-xs sm:text-sm">
                {speakersList[0].profileImage && (
                  <div className="flex items-center gap-3 pb-2">
                    <img
                      src={speakersList[0].profileImage}
                      alt={speakersList[0].name}
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-200"
                    />
                    {speakersList[0].bio && (
                      <p className="text-xs text-stone-600 leading-snug">{speakersList[0].bio}</p>
                    )}
                  </div>
                )}
                <div className="flex items-start justify-between py-2 border-b border-stone-100">
                  <span className="font-semibold text-stone-500">Resource Person:</span>
                  <span className="font-extrabold text-stone-900 text-right">{speakersList[0].name || 'TBA'}</span>
                </div>
                <div className="flex items-start justify-between py-2 border-b border-stone-100">
                  <span className="font-semibold text-stone-500">Designation:</span>
                  <span className="font-bold text-stone-800 text-right">{speakersList[0].designation || '—'}</span>
                </div>
                <div className="flex items-start justify-between py-2 border-b border-stone-100">
                  <span className="font-semibold text-stone-500">Department:</span>
                  <span className="font-bold text-emerald-900 text-right">{speakersList[0].department || '—'}</span>
                </div>
                <div className="flex items-start justify-between py-2">
                  <span className="font-semibold text-stone-500">Host Organization:</span>
                  <span className="font-bold text-stone-700 text-right">{event.organizer || 'ICI Sustainable Engineers Club'}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {speakersList.map((rp) => (
                  <div key={rp.id} className="p-3 bg-stone-50 rounded-xl border border-stone-200/70 flex items-center gap-3">
                    {rp.profileImage ? (
                      <img src={rp.profileImage} alt={rp.name} className="w-11 h-11 rounded-xl object-cover shrink-0 border border-stone-200" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-extrabold text-stone-900 text-xs sm:text-sm truncate">{rp.name}</div>
                      <div className="text-[11px] text-stone-600 truncate">
                        {[rp.designation, rp.department].filter(Boolean).join(' • ')}
                      </div>
                      {rp.institution && <div className="text-[10px] text-emerald-800 font-semibold truncate">{rp.institution}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* D. ABOUT SECTION */}
      {/* ========================================================= */}
      <section
        id="about"
        className="sustainova-section relative z-10 flex flex-col justify-center items-center px-4 sm:px-6 max-w-5xl mx-auto w-full snap-start py-6 sm:py-8"
      >
        <div className="bg-gradient-to-br from-emerald-900/95 via-teal-950/95 to-emerald-950/95 backdrop-blur-md text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-emerald-700/30 relative overflow-hidden w-full">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800/70 text-emerald-200 text-xs font-semibold mb-4 border border-emerald-700/50 shadow-2xs">
              <Leaf className="w-3.5 h-3.5 text-emerald-300" />
              <span>{event.category || 'Workshop Focus & Objectives'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-4">
              About {event.name || 'SUSTAINOVA'}
            </h2>

            <p className="text-xs sm:text-base text-emerald-100/95 leading-relaxed space-y-3 font-normal">
              {event.description?.includes(' - ')
                ? event.description.split(' - ').slice(1).join(' - ')
                : event.description ||
                  'SUSTAINOVA brings together aspiring student engineers and innovators to address critical challenges in modern infrastructure and industrial sustainability.'}
            </p>

            {(event.termsAndConditions || event.additionalInstructions) && (
              <div className="mt-4 p-3.5 rounded-2xl bg-emerald-950/50 border border-emerald-800/60 text-xs text-emerald-100/90 space-y-1">
                {event.additionalInstructions && (
                  <p><strong>Instructions:</strong> {event.additionalInstructions}</p>
                )}
                {event.termsAndConditions && (
                  <p><strong>Terms:</strong> {event.termsAndConditions}</p>
                )}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-emerald-800/70 text-xs text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{event.theme || 'Green Infrastructure Design'}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{event.organizingDepartment || 'Civil Engineering'} Initiative</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Department Attendance Credit</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* E. REGISTRATION CTA & CONTACT ASSISTANCE DESK */}
      {/* ========================================================= */}
      <section
        id="contact"
        className="sustainova-section relative z-10 flex flex-col justify-center items-center px-4 sm:px-6 max-w-5xl mx-auto w-full snap-start py-6 sm:py-8 space-y-5"
      >
        {/* Join the Movement CTA Card */}
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 border border-emerald-900/10 shadow-sm text-center w-full max-w-4xl mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs">
            <Leaf className="w-6 h-6" />
          </div>

          <h2 className="text-xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            {event.registrationFormTitle || `Join ${event.name || 'the Movement'}`}
          </h2>

          <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto leading-relaxed">
            {event.registrationInstructions ||
              `Existing MKCE students across departments are invited to confirm their participation for ${event.name || 'SUSTAINOVA'}. Registration requires verifying your student record from the institutional database.`}
          </p>

          <div className="pt-1">
            <button
              onClick={handleOpenRegister}
              disabled={isRegistrationClosed}
              className="px-8 py-3.5 sm:py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl shadow-emerald-700/20 hover:-translate-y-0.5 active:translate-y-0 transition-all inline-flex items-center gap-2.5 cursor-pointer ring-4 ring-emerald-600/10 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-5 h-5 text-emerald-200" />
              <span>{isRegistrationClosed ? 'REGISTRATION CLOSED' : 'CLICK HERE TO REGISTER'}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contact & Student Assistance Desk */}
        <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-5 sm:p-7 border border-emerald-900/10 shadow-sm w-full max-w-4xl mx-auto space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Help & Student Assistance
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 mt-0.5">
                Event Contact & Query Desk
              </h3>
              <p className="text-xs text-stone-600">
                Facing any issues with registration, student details not appearing, or need event assistance? Contact directly:
              </p>
            </div>
            <div className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 shrink-0 self-start sm:self-auto">
              Direct Support
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-stone-400 block tracking-wider">Event Coordinator</span>
                <span className="text-xs sm:text-sm font-extrabold text-stone-900 block truncate">
                  {primaryCoordinatorName}
                </span>
              </div>
            </div>

            <a
              href={`tel:${primaryCoordinatorPhone}`}
              className="p-3.5 bg-emerald-50 hover:bg-emerald-100/90 text-emerald-950 rounded-2xl border border-emerald-200 flex items-center gap-3 transition-colors cursor-pointer group shadow-2xs"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-emerald-800 block tracking-wider">Click to Call Directly</span>
                <span className="text-xs sm:text-sm font-black font-mono block truncate">{primaryCoordinatorPhone}</span>
              </div>
            </a>

            <a
              href={`mailto:${primaryCoordinatorEmail}`}
              className="p-3.5 bg-emerald-50 hover:bg-emerald-100/90 text-emerald-950 rounded-2xl border border-emerald-200 flex items-center gap-3 transition-colors cursor-pointer group shadow-2xs"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase text-emerald-800 block tracking-wider">Click to Send Email</span>
                <span className="text-xs sm:text-sm font-bold block truncate">{primaryCoordinatorEmail}</span>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* F. FOOTER */}
      {/* ========================================================= */}
      <footer className="relative z-10 mt-auto bg-stone-900 text-stone-300 border-t border-stone-800 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={event.logoUrl || '/ici-logo.jpg'}
                  alt="Club Logo"
                  className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain"
                />
                <div>
                  <h4 className="text-sm font-bold text-white">{event.organizer || 'ICI Sustainable Engineers Club'}</h4>
                  <p className="text-[11px] text-emerald-400">Under {event.club || 'AAROH Student Club'}</p>
                </div>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed">
                Empowering future civil and multidisciplinary engineers at M.Kumarasamy College of Engineering through sustainable development initiatives and technical innovation.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="text-sm font-bold text-white">{event.organizingDepartment || 'Civil Engineering'} Department</h4>
              <p className="text-stone-400 leading-relaxed">
                {event.institution || 'M.Kumarasamy College of Engineering (Autonomous)'}
                <br />
                {event.fullAddress || 'Thalavapalayam, Karur – 639 113, Tamil Nadu, India.'}
              </p>
              <div className="pt-1 flex items-center gap-2 text-stone-400">
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                <span>civil@mkce.ac.in</span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <h4 className="text-sm font-bold text-white">Connect & Student Support</h4>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={event.instagramUrl || 'https://www.instagram.com/ici.sustainable.engineers/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-stone-800 hover:bg-emerald-800 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
                <a
                  href={event.linkedinUrl || 'https://www.linkedin.com/in/ici-sustainable-engineers-club-civil-mkce-587b09437/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl bg-stone-800 hover:bg-emerald-800 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                  aria-label="LinkedIn"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                  </svg>
                </a>
                {event.websiteUrl && (
                  <a
                    href={event.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-stone-800 hover:bg-emerald-800 text-stone-300 hover:text-white flex items-center justify-center transition-colors"
                    aria-label="Website"
                  >
                    <Globe className="w-4 h-4" />
                  </a>
                )}
                <a
                  href="/"
                  onClick={(e) => {
                    if (onNavigateHome) {
                      e.preventDefault();
                      onNavigateHome();
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <span>Civil Connect Portal</span>
                  <ExternalLink className="w-3 h-3 text-emerald-400" />
                </a>
              </div>

              <div className="pt-2 text-stone-400 space-y-1">
                <div className="text-white font-bold">{primaryCoordinatorName} (Coordinator)</div>
                <div className="flex flex-wrap items-center gap-3">
                  <a href={`tel:${primaryCoordinatorPhone}`} className="hover:text-emerald-400 flex items-center gap-1 font-mono font-bold">
                    <Phone className="w-3 h-3 text-emerald-400" /> {primaryCoordinatorPhone}
                  </a>
                  <span>•</span>
                  <a href={`mailto:${primaryCoordinatorEmail}`} className="hover:text-emerald-400 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-emerald-400" /> {primaryCoordinatorEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-stone-500">
            <span>© 2026 {event.name || 'SUSTAINOVA'} • {event.organizer || 'ICI Sustainable Engineers Club'} & {event.club || 'AAROH Club'}</span>
            <span>All existing student records protected & preserved.</span>
          </div>
        </div>
      </footer>

      {/* Shared Verified Student Registration Modal */}
      <EventRegistrationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        event={event}
        students={students}
        registrations={registrations}
        isLoadingStudents={isLoadingStudents}
        coordinatorName={primaryCoordinatorName}
        coordinatorPhone={primaryCoordinatorPhone}
        coordinatorEmail={primaryCoordinatorEmail}
        displayDate={displayDate}
      />
    </div>
  );
};
