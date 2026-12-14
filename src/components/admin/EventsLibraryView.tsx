import React, { useState } from 'react';
import {
  EventItem,
  EventRegistration,
  EventAttendanceRecord,
  StudentProfile,
  EventLifecycleStatus
} from '../../types';
import {
  computeEventLifecycleStatus,
  recordBelongsToEvent
} from '../../services/eventService';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Plus,
  Edit3,
  ExternalLink,
  ArrowRight,
  Archive,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  AlertTriangle,
  X
} from 'lucide-react';

interface EventsLibraryViewProps {
  events: EventItem[];
  allRegistrations: EventRegistration[];
  allAttendance: EventAttendanceRecord[];
  students: StudentProfile[];
  onOpenDashboard: (eventId: string, initialTab?: 'registrations' | 'attendance' | 'exports' | 'details') => void;
  onCreateEvent: () => void;
  onEditEvent: (event: EventItem) => void;
  onArchiveEvent: (event: EventItem, archive: boolean) => Promise<void>;
}

const STATUS_BADGE_STYLES: Record<EventLifecycleStatus, string> = {
  Upcoming: 'bg-blue-600/90 text-white border-blue-400/50',
  Ongoing: 'bg-emerald-600/90 text-white border-emerald-400/50',
  Completed: 'bg-slate-800/90 text-white border-slate-600/50',
  Archived: 'bg-amber-700/90 text-white border-amber-500/50'
};

export const EventsLibraryView: React.FC<EventsLibraryViewProps> = ({
  events,
  allRegistrations,
  allAttendance,
  students,
  onOpenDashboard,
  onCreateEvent,
  onEditEvent,
  onArchiveEvent
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active' | 'Upcoming' | 'Ongoing' | 'Completed' | 'Archived'>('active');
  const [archiveTarget, setArchiveTarget] = useState<{ event: EventItem; archive: boolean } | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const totalRoster = students.length;

  const filteredEvents = events.filter(ev => {
    const lifecycle = computeEventLifecycleStatus(ev);

    if (statusFilter === 'active') {
      if (lifecycle === 'Archived') return false;
    } else if (lifecycle !== statusFilter) {
      return false;
    }

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (ev.name || '').toLowerCase().includes(q) ||
      (ev.venue || '').toLowerCase().includes(q) ||
      (ev.category || '').toLowerCase().includes(q) ||
      (ev.organizer || '').toLowerCase().includes(q)
    );
  });

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);
    try {
      await onArchiveEvent(archiveTarget.event, archiveTarget.archive);
      setArchiveTarget(null);
    } finally {
      setIsArchiving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Library Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-emerald-100 text-emerald-800 rounded-xl border border-emerald-200">
                <Calendar className="w-5 h-5" />
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Events Library
                </h1>
                <p className="text-xs text-slate-500">
                  Manage institutional workshops, symposiums, registrations, attendance & custom portals independently.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="active">Active Events ({events.filter(e => !e.isArchived).length})</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="Archived">Archived ({events.filter(e => e.isArchived).length})</option>
            </select>

            <button
              onClick={onCreateEvent}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Event</span>
            </button>
          </div>
        </div>
      </div>

      {/* Event Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredEvents.map(ev => {
          const lifecycle = computeEventLifecycleStatus(ev);

          // Strict Event-Specific Filtering
          const eventRegs = allRegistrations.filter(r => recordBelongsToEvent(r.eventId, r.id, ev.id));
          const eventAtt = allAttendance.filter(a => recordBelongsToEvent(a.eventId, a.id, ev.id));

          const willingCount = eventRegs.filter(r => r.willingness === 'WILLING').length;
          const notWillingCount = eventRegs.filter(r => r.willingness === 'NOT_WILLING').length;
          const totalRegistered = eventRegs.length;
          const pendingCount = Math.max(0, totalRoster - totalRegistered);
          const presentCount = eventAtt.filter(a => a.status === 'PRESENT').length;

          const cardImage =
            ev.bannerUrl ||
            ev.desktopBgUrl ||
            (ev.id === 'sustainova-2026' ? '/sustainova-pc.png' : '');

          const publicUrl = ev.slug === 'sustainova' || ev.id === 'sustainova-2026'
            ? '/sustainova'
            : `/events/${ev.slug || ev.id}`;

          return (
            <div
              key={ev.id}
              className="bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-lg hover:border-blue-300/80 transition-all duration-200 flex flex-col overflow-hidden group"
            >
              {/* Banner Thumbnail */}
              <div
                onClick={() => onOpenDashboard(ev.id)}
                className="relative h-44 bg-gradient-to-br from-emerald-900 via-teal-900 to-blue-950 overflow-hidden cursor-pointer shrink-0"
              >
                {cardImage ? (
                  <img
                    src={cardImage}
                    alt={ev.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.35),transparent_55%)] flex items-center justify-center">
                    <Sparkles className="w-12 h-12 text-emerald-300/30" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />

                {/* Top Status Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border backdrop-blur-xs ${STATUS_BADGE_STYLES[lifecycle]}`}>
                      {lifecycle}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs ${
                      ev.registrationStatus === 'open' && ev.registrationEnabled !== false
                        ? 'bg-emerald-500/90 text-white'
                        : ev.registrationStatus === 'upcoming'
                          ? 'bg-amber-500/90 text-white'
                          : 'bg-rose-600/90 text-white'
                    }`}>
                      {ev.registrationEnabled === false ? 'CLOSED' : ev.registrationStatus}
                    </span>
                  </div>

                  {(ev.logoUrl || ev.id === 'sustainova-2026') && (
                    <div className="w-9 h-9 rounded-xl bg-white/95 p-1 shadow-md border border-white/60 shrink-0 overflow-hidden">
                      <img
                        src={ev.logoUrl || '/ici-logo.jpg'}
                        alt={`${ev.name} Logo`}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Title Overlay */}
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  {ev.category && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block truncate">
                      {ev.category}
                    </span>
                  )}
                  <h3 className="text-lg font-black tracking-tight truncate leading-snug text-white">
                    {ev.name}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                {/* Date & Venue Metadata */}
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700 font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">
                      {ev.date}
                      {ev.endDate ? ` – ${ev.endDate}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {ev.startTime} – {ev.endTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span className="truncate font-medium">{ev.venue}</span>
                  </div>
                </div>

                {/* Dynamic Event-Isolated Metrics */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                  <div className="p-2 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
                    <div className="text-sm font-black text-emerald-900">{willingCount}</div>
                    <div className="text-[10px] font-bold text-emerald-700 flex items-center justify-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Willing
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-rose-50/80 border border-rose-200/70">
                    <div className="text-sm font-black text-rose-900">{notWillingCount}</div>
                    <div className="text-[10px] font-bold text-rose-700 flex items-center justify-center gap-0.5">
                      <XCircle className="w-2.5 h-2.5" /> Not Willing
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50/80 border border-amber-200/70">
                    <div className="text-sm font-black text-amber-900">{pendingCount}</div>
                    <div className="text-[10px] font-bold text-amber-700 flex items-center justify-center gap-0.5">
                      <HelpCircle className="w-2.5 h-2.5" /> Pending
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/60">
                  <span className="flex items-center gap-1 font-semibold">
                    <Users className="w-3.5 h-3.5 text-blue-600" /> Total Regs: <strong className="text-slate-800">{totalRegistered}</strong>
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Present: <strong className="text-slate-800">{presentCount}/{willingCount}</strong>
                  </span>
                </div>

                {/* Action Controls */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenDashboard(ev.id)}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Open Event Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditEvent(ev)}
                      className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      title="Edit event parameters and backgrounds"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDashboard(ev.id, 'registrations')}
                      className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      title="View registrations for this event"
                    >
                      <Users className="w-3 h-3" />
                      <span>Regs</span>
                    </button>

                    <a
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold rounded-xl transition-colors flex items-center justify-center gap-1"
                      title="Open public registration landing page"
                    >
                      <span>Public</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {ev.id !== 'sustainova-2026' && (
                    <button
                      type="button"
                      onClick={() => setArchiveTarget({ event: ev, archive: !ev.isArchived })}
                      className="w-full py-1.5 px-3 bg-slate-50 hover:bg-amber-50 text-slate-500 hover:text-amber-800 border border-slate-200/80 hover:border-amber-200 text-[11px] font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {ev.isArchived ? (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          <span>Restore from Archive</span>
                        </>
                      ) : (
                        <>
                          <Archive className="w-3 h-3" />
                          <span>Archive Event (Preserves Data)</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Interactive "+ Create New Event" Card at the End */}
        <button
          type="button"
          onClick={onCreateEvent}
          className="min-h-[380px] rounded-3xl border-2 border-dashed border-emerald-300/90 hover:border-emerald-500 bg-white/70 hover:bg-emerald-50/50 transition-all duration-200 p-6 flex flex-col items-center justify-center text-center gap-4 group cursor-pointer shadow-2xs hover:shadow-md"
        >
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white flex items-center justify-center transition-colors shadow-xs">
            <Plus className="w-8 h-8" />
          </div>
          <div className="space-y-1.5 max-w-xs">
            <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-950">
              + Create New Event
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Launch a new workshop, seminar, or symposium with its own public link, custom desktop & mobile backgrounds, speakers, and isolated registrations.
            </p>
          </div>
          <span className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs group-hover:bg-emerald-700 transition-colors">
            Configure New Event
          </span>
        </button>
      </div>

      {/* Explicit Archive Confirmation Modal */}
      {archiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 sm:p-5 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-amber-950">
                  {archiveTarget.archive ? 'Confirm Event Archival' : 'Restore Archived Event'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setArchiveTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-700">
              <p>
                {archiveTarget.archive
                  ? `Are you sure you want to archive "${archiveTarget.event.name}"? It will move to the Archived filter, and all existing student registrations, timestamps, and attendance records will remain safely preserved in Firebase.`
                  : `Restore "${archiveTarget.event.name}" back to the active Events Library?`}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={() => setArchiveTarget(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={handleConfirmArchive}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {isArchiving ? 'Updating...' : archiveTarget.archive ? 'Yes, Archive Event' : 'Restore Event'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
