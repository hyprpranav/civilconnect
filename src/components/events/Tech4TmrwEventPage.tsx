import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Leaf,
  Mail,
  Phone,
  ExternalLink,
  Award,
  Lightbulb,
  Users,
  Cpu,
  Target,
  Presentation,
  Scale,
  Compass,
  Building2,
  FileText,
  Globe,
  Info
} from 'lucide-react';
import { StudentProfile, EventItem, EventRegistration } from '../../types';
import {
  getEventCountdownState,
  EventCountdownState
} from '../../services/eventService';
import {
  DEFAULT_TECH4TMRW_TIMELINE,
  DEFAULT_TECH4TMRW_TIMELINE_NOTE,
  DEFAULT_TECH4TMRW_JURY_CRITERIA,
  TECH4TMRW_PROCESS_STEPS
} from '../../data/eventDefaults';
import { EventRegistrationModal } from './EventRegistrationModal';

interface Tech4TmrwEventPageProps {
  event: EventItem;
  students: StudentProfile[];
  registrations: EventRegistration[];
  isLoadingStudents: boolean;
  onNavigateHome?: () => void;
}

export const Tech4TmrwEventPage: React.FC<Tech4TmrwEventPageProps> = ({
  event,
  students,
  registrations,
  isLoadingStudents,
  onNavigateHome
}) => {
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  // Live Asia/Kolkata (IST) Countdown & Event Status
  const [countdown, setCountdown] = useState<EventCountdownState>(() =>
    getEventCountdownState(event)
  );

  useEffect(() => {
    setCountdown(getEventCountdownState(event));
    const timer = setInterval(() => {
      setCountdown(getEventCountdownState(event));
    }, 1000);
    return () => clearInterval(timer);
  }, [event.date, event.endDate, event.startTime, event.endTime]);

  const willingCount = registrations.filter(r => r.willingness === 'WILLING').length;
  const isCapacityFull = Boolean(event.maxCapacity && event.maxCapacity > 0 && willingCount >= event.maxCapacity);
  const isRegistrationClosed =
    event.registrationStatus === 'closed' ||
    event.registrationEnabled === false ||
    event.selfRegistrationEnabled === false ||
    isCapacityFull;

  const resolvedDesktopBg = event.desktopBgUrl || '/bgweb.png';
  const resolvedMobileBg = event.mobileBgUrl || '/bgmobile.png';

  const displayDate = event.endDate ? `${event.date} – ${event.endDate}` : event.date;
  const displayTime =
    event.startTime && event.endTime
      ? `${event.startTime} – ${event.endTime}`
      : event.startTime || '09:00 AM – 05:00 PM';

  const coordinatorName = event.studentCoordinator || event.coordinators?.[0]?.name || 'HARISH PRANAV S';
  const coordinatorPhone = event.contactNumber || event.coordinators?.[0]?.mobile || '7845693765';
  const coordinatorEmail = event.contactEmail || event.coordinators?.[0]?.email || 'harishspranav259@gmail.com';

  const timelineEntries =
    event.timeline && event.timeline.length > 0 ? event.timeline : DEFAULT_TECH4TMRW_TIMELINE;
  const timelineNote = event.timelineNote || DEFAULT_TECH4TMRW_TIMELINE_NOTE;
  const juryCriteria =
    event.juryCriteria && event.juryCriteria.length > 0 ? event.juryCriteria : DEFAULT_TECH4TMRW_JURY_CRITERIA;
  const actualJuryMembers = event.resourcePersons && event.resourcePersons.length > 0 ? event.resourcePersons : [];

  const highlightCards = [
    {
      icon: <Users className="w-5 h-5" />,
      title: 'Interdisciplinary Collaboration',
      text: 'Bridge civil, tech, and engineering disciplines to solve multifaceted challenges together.'
    },
    {
      icon: <Lightbulb className="w-5 h-5" />,
      title: 'Innovation & Creative Thinking',
      text: 'Move beyond textbook theory with original, impact-driven ideation and brainstorming.'
    },
    {
      icon: <Compass className="w-5 h-5" />,
      title: 'Cross-Department Teams',
      text: 'Form diverse teams of 4–5 members combining complementary perspectives and skills.'
    },
    {
      icon: <Target className="w-5 h-5" />,
      title: 'Real-World Problem Solving',
      text: 'Identify practical community, infrastructure, and sustainability challenges.'
    },
    {
      icon: <Presentation className="w-5 h-5" />,
      title: 'Idea Development & Pitching',
      text: 'Refine concepts throughout the day and present your final solution clearly.'
    },
    {
      icon: <Award className="w-5 h-5" />,
      title: 'Jury Evaluation & Recognition',
      text: 'Receive constructive review from the jury panel, recognition, and awards.'
    }
  ];

  const getTimelineIcon = (index: number) => {
    const IconComponents = [Sparkles, Users, Cpu, Presentation, Scale, Award, CheckCircle2];
    const Icon = IconComponents[index % IconComponents.length];
    return <Icon className="w-4 h-4" />;
  };

  return (
    <div className="relative min-h-screen text-slate-900 font-sans flex flex-col selection:bg-emerald-200 selection:text-emerald-950 overflow-x-hidden scroll-smooth">
      {/* Uploaded Responsive Backgrounds (Desktop >= 768px, Mobile < 768px) */}
      <div
        className="hidden md:block fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${resolvedDesktopBg}')` }}
        aria-hidden="true"
      />
      <div
        className="block md:hidden fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${resolvedMobileBg}')` }}
        aria-hidden="true"
      />
      {/* Subtle readability veil over background */}
      <div
        className="fixed inset-0 pointer-events-none z-0 bg-gradient-to-b from-white/55 via-emerald-50/45 to-white/65"
        aria-hidden="true"
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-emerald-900/10 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3">
          {/* Left: Finalized Transparent TECH 4 TOMORROW Logo & Title */}
          <div className="flex items-center gap-3 min-w-0">
            {event.logoUrl && (
              <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white/95 p-1 border border-emerald-200 shadow-xs shrink-0 flex items-center justify-center overflow-hidden">
                <img
                  src={event.logoUrl}
                  alt="TECH 4 TOMORROW Logo"
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs sm:text-sm font-black tracking-tight text-slate-900 truncate">
                  TECH 4 TOMORROW
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold tracking-wider">
                  TMRW
                </span>
              </div>
              <p className="text-[10px] sm:text-xs font-semibold text-slate-600 truncate">
                {event.organizer || 'ICI Sustainable Engineers Club'} • MKCE
              </p>
            </div>
          </div>

          {/* Right: Clean Navigation */}
          <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-semibold text-slate-700">
            <a href="#hero" className="hover:text-emerald-700 transition-colors hidden sm:inline-block">
              Home
            </a>
            <a href="#about" className="hover:text-emerald-700 transition-colors hidden md:inline-block">
              About
            </a>
            <a href="#timeline" className="hover:text-emerald-700 transition-colors">
              Timeline
            </a>
            <a href="#jury" className="hover:text-emerald-700 transition-colors hidden md:inline-block">
              Jury
            </a>
            <a href="#contact" className="hover:text-emerald-700 transition-colors hidden sm:inline-block">
              Contact
            </a>
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(true)}
              disabled={isRegistrationClosed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{isRegistrationClosed ? 'Closed' : 'Register'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 space-y-12 sm:space-y-16 pb-16">
        {/* ========================================================= */}
        {/* 1. HERO SECTION */}
        {/* ========================================================= */}
        <section
          id="hero"
          className="min-h-[calc(100dvh-5rem)] flex flex-col justify-center items-center text-center px-4 sm:px-6 max-w-5xl mx-auto pt-8 pb-10"
        >
          {/* Finalized Transparent Logo Showcase */}
          {event.logoUrl && (
            <div className="mb-4 sm:mb-5 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white/85 backdrop-blur-md p-2.5 border border-emerald-200/80 shadow-lg flex items-center justify-center overflow-hidden">
              <img
                src={event.logoUrl}
                alt="TECH 4 TOMORROW Official Logo"
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {/* Organizer & Identifier Badges */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-emerald-200 text-emerald-900 text-[11px] sm:text-xs font-bold mb-4 shadow-2xs">
            <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white font-black tracking-wider text-[10px]">
              TMRW
            </span>
            <span>{event.organizer || 'ICI Sustainable Engineers Club'}</span>
            <span className="text-emerald-400">•</span>
            <span>Under {event.club || 'AAROH Student Club, MKCE'}</span>
          </div>

          {/* Main Event Title */}
          <h1 className="text-3xl xs:text-4xl sm:text-6xl md:text-7xl font-black text-slate-950 tracking-tight leading-tight">
            TECH 4 TOMORROW
          </h1>

          {/* Subtitle */}
          <p className="mt-3 text-base sm:text-xl md:text-2xl font-extrabold bg-gradient-to-r from-emerald-800 via-teal-700 to-blue-800 bg-clip-text text-transparent max-w-3xl">
            {event.theme || 'Technology-Driven Innovation for a Sustainable Tomorrow'}
          </p>

          {/* Short Introduction */}
          <p className="mt-3 text-xs sm:text-base text-slate-700 max-w-2xl mx-auto font-medium leading-relaxed bg-white/75 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-white/80 shadow-2xs">
            Connect across disciplines. Collaborate with new minds. Transform ideas into innovative solutions for tomorrow.
          </p>

          {/* Firebase Metadata Chips (Date, Venue, Reg Status) */}
          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs font-bold bg-white/92 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-emerald-900/10 shadow-xs">
            <span className="flex items-center gap-1.5 text-slate-800">
              <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{displayDate}</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1.5 text-slate-800">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{displayTime} IST</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1.5 text-slate-800">
              <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{event.venue}</span>
            </span>
            <span className="text-slate-300">•</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                isRegistrationClosed
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {isCapacityFull ? 'Capacity Full' : isRegistrationClosed ? 'Registration Closed' : 'Registration Open'}
            </span>
          </div>

          {/* IST Live Countdown / Live / Completed Status Widget */}
          <div className="mt-6 w-full max-w-lg mx-auto">
            {countdown.phase === 'COMPLETED' ? (
              <div className="bg-white/95 backdrop-blur-md border-2 border-emerald-500/40 rounded-3xl p-5 sm:p-6 shadow-md space-y-2">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>EVENT CONDUCTED SUCCESSFULLY</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                  Thank you to everyone who participated in TECH 4 TOMORROW. Your ideas, collaboration, and creativity made this event meaningful.
                </p>
              </div>
            ) : countdown.phase === 'EVENT_LIVE' ? (
              <div className="inline-flex flex-col items-center gap-2 bg-emerald-700 text-white px-7 py-4 rounded-3xl shadow-xl shadow-emerald-900/20 border border-emerald-400/40">
                <div className="inline-flex items-center gap-2.5 text-sm sm:text-base font-black tracking-wider">
                  <span className="w-3 h-3 rounded-full bg-white animate-ping" />
                  <span>EVENT LIVE</span>
                </div>
                <p className="text-[11px] sm:text-xs text-emerald-100 font-medium">
                  Active Session: {displayTime} IST • {event.venue}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-900 text-white text-[10px] sm:text-xs font-black uppercase tracking-widest mb-3 shadow-xs">
                  <Clock className="w-3.5 h-3.5 text-emerald-300" />
                  <span>COMING SOON</span>
                </div>

                <div className="flex items-center justify-center gap-2 sm:gap-3">
                  {[
                    { label: 'Days', val: countdown.days, color: 'text-slate-950' },
                    { label: 'Hours', val: countdown.hours, color: 'text-slate-950' },
                    { label: 'Minutes', val: countdown.minutes, color: 'text-slate-950' },
                    { label: 'Seconds', val: countdown.seconds, color: 'text-emerald-600' }
                  ].map((box, idx) => (
                    <React.Fragment key={box.label}>
                      {idx > 0 && (
                        <span className="text-lg sm:text-2xl font-black text-emerald-700/70 -mt-3">:</span>
                      )}
                      <div className="bg-white/95 backdrop-blur-md rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 border border-emerald-900/10 shadow-sm min-w-[60px] sm:min-w-[78px] flex flex-col items-center">
                        <span className={`text-xl sm:text-3xl font-black font-mono leading-none ${box.color}`}>
                          {String(box.val).padStart(2, '0')}
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-800 mt-1">
                          {box.label}
                        </span>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
                <p className="text-[11px] text-slate-600 font-semibold mt-2">
                  Countdown to {displayDate} • {event.startTime || '09:00 AM'} IST
                </p>
              </div>
            )}
          </div>

          {/* Prominent Registration CTA */}
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(true)}
              disabled={isRegistrationClosed}
              className="w-full sm:w-auto min-h-[52px] px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer ring-4 ring-emerald-600/15 disabled:opacity-60 disabled:cursor-not-allowed"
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

            <a
              href="#timeline"
              className="w-full sm:w-auto min-h-[52px] px-6 py-3.5 bg-white/95 hover:bg-white text-slate-800 font-bold text-xs sm:text-sm rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center gap-2 transition-all"
            >
              <Clock className="w-4 h-4 text-blue-600" />
              <span>View Event Schedule</span>
            </a>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 2. ABOUT THE EVENT */}
        {/* ========================================================= */}
        <section id="about" className="px-4 sm:px-6 max-w-5xl mx-auto">
          <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 text-white rounded-3xl p-6 sm:p-10 shadow-xl border border-emerald-700/30 grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
            <div className="lg:col-span-3 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/70 text-emerald-200 text-xs font-bold border border-emerald-700/60">
                <Leaf className="w-3.5 h-3.5 text-emerald-300" />
                <span>About the Event</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Where Disciplines Meet to Build Tomorrow
              </h2>

              <div className="space-y-3 text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                <p>
                  TECH 4 TOMORROW is an interdisciplinary ideation and innovation challenge that brings together students from different academic departments to collaborate, explore real-world problems, and develop innovative solutions.
                </p>
                <p>
                  Students form diverse teams of 4–5 members, exchange perspectives, develop ideas, and present their solutions before a jury panel.
                </p>
                <p>
                  The event encourages creativity, teamwork, problem-solving, interdisciplinary learning, and innovation for a sustainable future.
                </p>
              </div>
            </div>

            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              {[
                { label: 'Team Size', value: '4–5 Members', sub: 'Cross-department squads' },
                { label: 'Format', value: 'Full-Day Ideathon', sub: `${displayTime} IST` },
                { label: 'Venue', value: event.room || 'CH-03', sub: event.building || event.venue },
                { label: 'Evaluation', value: 'Jury Pitch', sub: 'Innovation & Impact' }
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 space-y-1"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block">
                    {stat.label}
                  </span>
                  <div className="text-sm sm:text-base font-black text-white">{stat.value}</div>
                  <div className="text-[11px] text-emerald-100/80 truncate">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 3. EVENT HIGHLIGHTS */}
        {/* ========================================================= */}
        <section id="highlights" className="px-4 sm:px-6 max-w-5xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Event Highlights</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Built for Creative Collaboration
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {highlightCards.map((item) => (
              <div
                key={item.title}
                className="bg-white/95 backdrop-blur-sm rounded-2xl p-5 border border-emerald-900/10 shadow-xs hover:shadow-md transition-shadow space-y-2.5"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* 4. HOW THE EVENT WORKS */}
        {/* ========================================================= */}
        <section id="process" className="px-4 sm:px-6 max-w-6xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-200 text-blue-800 text-[11px] font-bold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>How the Event Works</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              From Connection to Final Pitch
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {TECH4TMRW_PROCESS_STEPS.map((st) => (
              <div
                key={st.step}
                className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-2 relative"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black font-mono px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900">
                    {st.step}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 hidden lg:block" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                    {st.label}
                  </h3>
                  <p className="text-[11px] text-slate-600 mt-1 leading-snug">{st.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* 5. EVENT TIMELINE (CENTRALIZED EDITABLE SCHEDULE) */}
        {/* ========================================================= */}
        <section id="timeline" className="px-4 sm:px-6 max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
              <span>Event Timeline</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Full-Day Schedule ({displayDate})
            </h2>
            {event.reportingTime && (
              <p className="text-xs text-slate-600 font-semibold">
                Reporting Time: {event.reportingTime} IST
              </p>
            )}
          </div>

          <div className="space-y-3">
            {timelineEntries.map((slot, index) => (
              <div
                key={slot.id || index}
                className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 sm:p-5 border border-emerald-900/10 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 hover:border-emerald-400/70 transition-colors"
              >
                <div className="flex items-center gap-3 sm:w-56 shrink-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    {getTimelineIcon(index)}
                  </div>
                  <span className="text-xs sm:text-sm font-black font-mono text-emerald-950 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200/80">
                    {slot.time}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {slot.title}
                  </h3>
                  {slot.description && (
                    <p className="text-xs text-slate-600 mt-0.5 leading-snug">{slot.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Mandatory Small Timeline Note */}
          <div className="p-3.5 bg-amber-50/95 backdrop-blur-xs border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs text-amber-950">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">{timelineNote}</p>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 6. JURY REVIEW AND EVALUATION */}
        {/* ========================================================= */}
        <section id="jury" className="px-4 sm:px-6 max-w-5xl mx-auto space-y-6">
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-8 border border-emerald-900/10 shadow-sm space-y-6">
            <div className="text-center space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold uppercase tracking-wider">
                <Scale className="w-3.5 h-3.5 text-blue-600" />
                <span>Evaluation Framework</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                JURY REVIEW & IDEA PITCHING
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
                Teams present their developed ideas to the jury panel. Proposed evaluation dimensions:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {juryCriteria.map((criterion, idx) => (
                <div
                  key={criterion.id || idx}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {criterion.title}
                    </h3>
                  </div>
                  {criterion.description && (
                    <p className="text-[11px] text-slate-600 pl-6 leading-snug">
                      {criterion.description}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Load Actual Jury Details from Firebase if Available */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                Jury Panel
              </h3>
              {actualJuryMembers.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {actualJuryMembers.map((jury) => (
                    <div
                      key={jury.id}
                      className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3"
                    >
                      {jury.profileImage ? (
                        <img
                          src={jury.profileImage}
                          alt={jury.name}
                          className="w-12 h-12 rounded-xl object-cover border border-emerald-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                          <Award className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-slate-900 truncate">{jury.name}</div>
                        <div className="text-xs text-slate-600 truncate">
                          {[jury.designation, jury.department].filter(Boolean).join(' • ')}
                        </div>
                        {jury.institution && (
                          <div className="text-[11px] text-emerald-800 font-semibold truncate">{jury.institution}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                  Jury panel members are coordinated by the organizing committee and will be announced at the venue.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 7. REGISTRATION SECTION */}
        {/* ========================================================= */}
        <section id="register" className="px-4 sm:px-6 max-w-4xl mx-auto">
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-10 border border-emerald-900/10 shadow-sm text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Student Participation</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {event.registrationFormTitle || 'Register for TECH 4 TOMORROW'}
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              {event.registrationInstructions ||
                'Verify your student record using your Register Number, Name, or Mobile Number to confirm your participation.'}
            </p>

            {(event.registrationStartDate || event.registrationClosingDate) && (
              <div className="text-xs font-semibold text-slate-600">
                {event.registrationStartDate && <span>Opens: {event.registrationStartDate}</span>}
                {event.registrationStartDate && event.registrationClosingDate && <span className="mx-2">•</span>}
                {event.registrationClosingDate && <span>Closes: {event.registrationClosingDate}</span>}
              </div>
            )}

            <div className="pt-2">
              {isRegistrationClosed ? (
                <div className="inline-flex items-center gap-2 px-6 py-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs sm:text-sm font-bold">
                  <span>
                    {isCapacityFull
                      ? 'Registration capacity has been filled for this event.'
                      : 'Registrations are currently closed for TECH 4 TOMORROW.'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(true)}
                  className="w-full sm:w-auto min-h-[52px] px-8 py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-lg hover:shadow-xl transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer ring-4 ring-emerald-600/10"
                >
                  <Sparkles className="w-5 h-5 text-emerald-200" />
                  <span>CLICK HERE TO REGISTER</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* 8. ORGANIZERS AND COORDINATORS & 9. CONTACT INFORMATION */}
        {/* ========================================================= */}
        <section id="contact" className="px-4 sm:px-6 max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 8. Organizers & Coordinators */}
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-7 border border-emerald-900/10 shadow-xs space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Organizers & Coordinators</h3>
                <p className="text-xs text-slate-500">Institutional hosts & event leads</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between py-1.5 border-b border-slate-100 gap-2">
                <span className="text-slate-500 font-semibold">Organized By:</span>
                <span className="font-bold text-slate-900 text-right">{event.organizer || 'ICI Sustainable Engineers Club'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 gap-2">
                <span className="text-slate-500 font-semibold">Student Club:</span>
                <span className="font-bold text-emerald-800 text-right">{event.club || 'AAROH Student Club, MKCE'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100 gap-2">
                <span className="text-slate-500 font-semibold">Department:</span>
                <span className="font-bold text-slate-800 text-right">{event.organizingDepartment || 'Civil Engineering'}</span>
              </div>
              {event.facultyCoordinator && (
                <div className="flex justify-between py-1.5 border-b border-slate-100 gap-2">
                  <span className="text-slate-500 font-semibold">Faculty Coordinator:</span>
                  <span className="font-extrabold text-slate-900 text-right">{event.facultyCoordinator}</span>
                </div>
              )}
              <div className="flex justify-between py-1.5 gap-2">
                <span className="text-slate-500 font-semibold">Student Coordinator:</span>
                <span className="font-extrabold text-slate-900 text-right">{coordinatorName}</span>
              </div>

              {event.coordinators && event.coordinators.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  {event.coordinators.map(c => (
                    <div key={c.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/70 text-xs flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{c.name}</div>
                        <div className="text-[11px] text-slate-500">{c.role}</div>
                      </div>
                      {c.mobile && (
                        <a href={`tel:${c.mobile}`} className="font-mono font-bold text-emerald-700 hover:underline">
                          {c.mobile}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 9. Contact Information & Venue */}
          <div className="bg-white/95 backdrop-blur-sm rounded-3xl p-6 sm:p-7 border border-emerald-900/10 shadow-xs space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Contact & Venue</h3>
                <p className="text-xs text-slate-500">Direct helpdesk & campus directions</p>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={`tel:${coordinatorPhone}`}
                className="p-3.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 rounded-2xl border border-emerald-200 flex items-center gap-3 transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-emerald-800 block tracking-wider">Call Coordinator ({coordinatorName})</span>
                  <span className="text-sm font-black font-mono block truncate">{coordinatorPhone}</span>
                </div>
              </a>

              <a
                href={`mailto:${coordinatorEmail}`}
                className="p-3.5 bg-blue-50 hover:bg-blue-100 text-blue-950 rounded-2xl border border-blue-200 flex items-center gap-3 transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-blue-800 block tracking-wider">Official Event Support Email</span>
                  <span className="text-xs sm:text-sm font-bold block truncate">{coordinatorEmail}</span>
                </div>
              </a>

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs space-y-1">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{event.venue}</span>
                </div>
                {(event.building || event.room || event.fullAddress) && (
                  <p className="text-slate-600 pl-5">
                    {[event.building, event.room, event.fullAddress].filter(Boolean).join(' • ')}
                  </p>
                )}
                {event.googleMapsUrl && (
                  <a
                    href={event.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pl-5 inline-flex items-center gap-1 text-blue-700 font-bold hover:underline pt-0.5"
                  >
                    <span>Open Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {event.brochureUrl && (
                <a
                  href={event.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Download Event Brochure</span>
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ========================================================= */}
      {/* 10. FOOTER */}
      {/* ========================================================= */}
      <footer className="relative z-10 mt-auto bg-slate-950 text-slate-300 border-t border-slate-800 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                {event.logoUrl && (
                  <img
                    src={event.logoUrl}
                    alt="TECH 4 TOMORROW Logo"
                    className="w-10 h-10 rounded-xl bg-white p-1 object-contain"
                  />
                )}
                <div>
                  <h4 className="text-sm font-extrabold text-white">TECH 4 TOMORROW (TMRW)</h4>
                  <p className="text-[11px] text-emerald-400">
                    {event.organizer || 'ICI Sustainable Engineers Club'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Technology-Driven Innovation for a Sustainable Tomorrow • {event.club || 'AAROH Student Club, MKCE'}.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="text-sm font-bold text-white">{event.organizingDepartment || 'Civil Engineering'} Department</h4>
              <p className="text-slate-400 leading-relaxed">
                {event.institution || 'M.Kumarasamy College of Engineering (Autonomous)'}
                <br />
                {event.fullAddress || 'Thalavapalayam, Karur - 639113, Tamil Nadu'}
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <h4 className="text-sm font-bold text-white">Connect & Portal</h4>
              <div className="flex flex-wrap items-center gap-2.5">
                {event.instagramUrl && (
                  <a
                    href={event.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-emerald-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    aria-label="Instagram"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                    </svg>
                  </a>
                )}
                {event.linkedinUrl && (
                  <a
                    href={event.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-emerald-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    aria-label="LinkedIn"
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                    </svg>
                  </a>
                )}
                {event.websiteUrl && (
                  <a
                    href={event.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-emerald-800 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    aria-label="Event Website"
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
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <span>Civil Connect Portal</span>
                  <ExternalLink className="w-3 h-3 text-emerald-400" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>© 2026 TECH 4 TOMORROW • ICI Sustainable Engineers Club & AAROH Student Club • MKCE</span>
            <span>All existing student & registration records protected.</span>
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
        coordinatorName={coordinatorName}
        coordinatorPhone={coordinatorPhone}
        coordinatorEmail={coordinatorEmail}
        displayDate={displayDate}
      />
    </div>
  );
};
