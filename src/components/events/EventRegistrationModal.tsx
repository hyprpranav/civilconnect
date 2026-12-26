import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Leaf,
  ShieldCheck,
  Mail,
  Phone,
  ChevronRight,
  X,
  HelpCircle
} from 'lucide-react';
import { CivilMiniLoader } from '../common/PortalLoader';
import confetti from 'canvas-confetti';
import { StudentProfile, EventItem, EventRegistration } from '../../types';
import { eventService, formatDisplayTimestamp } from '../../services/eventService';

interface EventRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem;
  students: StudentProfile[];
  registrations: EventRegistration[];
  isLoadingStudents?: boolean;
  coordinatorName: string;
  coordinatorPhone: string;
  coordinatorEmail: string;
  displayDate: string;
  brandAccent?: 'emerald' | 'tech';
}

export const EventRegistrationModal: React.FC<EventRegistrationModalProps> = ({
  isOpen,
  onClose,
  event,
  students,
  registrations,
  isLoadingStudents = false,
  coordinatorName,
  coordinatorPhone,
  coordinatorEmail,
  displayDate
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [matchedStudents, setMatchedStudents] = useState<StudentProfile[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [customResponses, setCustomResponses] = useState<Record<string, string>>({});
  const [existingReg, setExistingReg] = useState<EventRegistration | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [registeredWillingness, setRegisteredWillingness] = useState<'WILLING' | 'NOT_WILLING' | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const willingCount = registrations.filter(r => r.willingness === 'WILLING').length;
  const isCapacityFull = Boolean(event.maxCapacity && event.maxCapacity > 0 && willingCount >= event.maxCapacity);
  const isRegistrationClosed =
    event.registrationStatus === 'closed' ||
    event.registrationEnabled === false ||
    event.selfRegistrationEnabled === false ||
    isCapacityFull;

  const handleClose = () => {
    if (registrationSuccess) {
      setSearchQuery('');
      setSelectedStudent(null);
      setMatchedStudents([]);
      setExistingReg(null);
      setRegistrationSuccess(false);
      setRegisteredWillingness(null);
      setCustomResponses({});
    }
    onClose();
  };

  const selectStudentForVerification = async (student: StudentProfile) => {
    setSelectedStudent(student);
    setMatchedStudents([]);
    setSearchError(null);
    setCustomResponses({});

    const normStudent = (student.normalizedRegisterNumber || student.id || student.registerNumber)
      .toLowerCase()
      .trim();
    const existing = await eventService.getRegistrationForStudent(event.id, normStudent);
    if (existing) {
      setExistingReg(existing);
    } else {
      const inList = registrations.find(
        r =>
          r.studentId.toLowerCase() === normStudent ||
          r.studentRegisterNumber.toLowerCase() === normStudent
      );
      setExistingReg(inList || null);
    }
  };

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setSearchError('Please enter your Register Number, Name or Mobile Number.');
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setSelectedStudent(null);
    setExistingReg(null);
    setRegistrationSuccess(false);

    try {
      const results = eventService.searchStudentsForRegistration(query, students);
      if (results.length === 0) {
        setMatchedStudents([]);
        setSearchError('No matching student found. Please verify your details.');
      } else if (results.length === 1) {
        selectStudentForVerification(results[0]);
      } else {
        setMatchedStudents(results);
      }
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirmWillingness = async (willingness: 'WILLING' | 'NOT_WILLING') => {
    if (!selectedStudent || isRegistrationClosed) return;

    if (willingness === 'WILLING' && event.customFields && event.customFields.length > 0) {
      for (const cf of event.customFields) {
        if (cf.required && !(customResponses[cf.id] || '').trim()) {
          setSearchError(`Please fill in the required field: "${cf.label}".`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    setSearchError(null);

    try {
      const result = await eventService.registerStudent({
        eventId: event.id,
        student: selectedStudent,
        willingness,
        customResponses
      });

      if (result.alreadyRegistered) {
        setExistingReg(result.registration || null);
        setSearchError('YOU HAVE ALREADY REGISTERED FOR THIS EVENT.');
      } else if (result.success && result.registration) {
        setExistingReg(result.registration);
        setRegisteredWillingness(willingness);
        setRegistrationSuccess(true);
        if (willingness === 'WILLING') {
          try {
            confetti({
              particleCount: 80,
              spread: 60,
              origin: { y: 0.6 }
            });
          } catch {}
        }
      } else {
        setSearchError(result.error || 'Failed to complete registration. Please try again.');
      }
    } catch (err: any) {
      setSearchError(err?.message || 'Error saving registration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-stone-950/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-xl w-full max-h-[94dvh] sm:max-h-[90vh] flex flex-col overflow-hidden border border-emerald-900/15">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0 overflow-hidden p-1">
              {event.logoUrl ? (
                <img src={event.logoUrl} alt={event.name} className="w-full h-full object-contain" />
              ) : (
                <Leaf className="w-5 h-5 text-emerald-300" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold truncate leading-tight">
                {event.registrationFormTitle || `${event.name || 'Event'} Registration`}
              </h3>
              <p className="text-xs text-emerald-200 truncate">
                Student Search & Participation Confirmation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-emerald-200 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
            aria-label="Close registration modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {isRegistrationClosed ? (
            <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
              <h4 className="text-base font-extrabold text-rose-950">
                {isCapacityFull ? 'Registration Capacity Reached' : 'Registration is Currently Closed'}
              </h4>
              <p className="text-xs text-rose-800">
                {isCapacityFull
                  ? `All available slots for ${event.name} have been filled.`
                  : `New registrations for ${event.name} are not being accepted at this time. Contact the coordinator for assistance.`}
              </p>
            </div>
          ) : (
            <>
              {/* Step 1: Mobile-Friendly Search Field */}
              <div className="space-y-3">
                <label className="block text-sm font-extrabold text-stone-800">
                  Verify Your Student Record
                </label>

                <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5 w-full">
                  <div className="relative flex-1 w-full">
                    <Search className="w-5 h-5 text-emerald-700 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Enter your Register Number, Name or Mobile Number"
                      className="w-full min-h-[52px] pl-12 pr-4 py-3.5 bg-stone-50 border-2 border-stone-300 rounded-2xl text-sm sm:text-base font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-4 focus:ring-emerald-600/15 focus:border-emerald-600 focus:bg-white transition-all shadow-2xs"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSearching || isLoadingStudents}
                    className="w-full sm:w-auto min-h-[52px] px-6 py-3.5 bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white text-sm sm:text-base font-extrabold rounded-2xl shadow-md transition-all shrink-0 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isSearching || isLoadingStudents ? (
                      <>
                        <CivilMiniLoader className="w-4 h-4" />
                        <span>{isLoadingStudents ? 'Connecting...' : 'Searching...'}</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Search</span>
                      </>
                    )}
                  </button>
                </form>

                <p className="text-xs text-stone-500 font-medium">
                  Searches directly against the institutional student roster ({students.length} records).
                </p>

                {/* Direct Coordinator Helpdesk Box */}
                <div className="p-3.5 bg-emerald-50/75 border border-emerald-200 rounded-2xl text-xs space-y-2">
                  <div className="flex items-center gap-1.5 text-emerald-950 font-bold">
                    <HelpCircle className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Facing any issues or your detail is not available?</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-stone-900">Contact {coordinatorName}:</span>
                    <a
                      href={`tel:${coordinatorPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-2xs"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{coordinatorPhone}</span>
                    </a>
                    <a
                      href={`mailto:${coordinatorEmail}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-emerald-100 text-emerald-950 border border-emerald-300 font-semibold rounded-xl text-xs transition-colors cursor-pointer max-w-full truncate"
                    >
                      <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="truncate">{coordinatorEmail}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Error / Not Found Message */}
              {searchError && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col gap-2 text-rose-800 text-xs sm:text-sm animate-shake">
                  <div className="flex items-start gap-2.5 font-bold">
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="flex-1">{searchError}</div>
                  </div>
                  <div className="pl-7 pt-1.5 text-xs text-stone-700 flex flex-wrap items-center gap-2 border-t border-rose-200/60 mt-1">
                    <span className="font-bold">Contact {coordinatorName}:</span>
                    <a
                      href={`tel:${coordinatorPhone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-lg text-xs font-mono transition-colors"
                    >
                      <Phone className="w-3 h-3" />
                      <span>{coordinatorPhone}</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Multiple Matches Disambiguation */}
              {matchedStudents.length > 1 && (
                <div className="space-y-3 bg-amber-50/75 border border-amber-200 p-4 rounded-2xl">
                  <div className="flex items-start gap-2 text-amber-950 text-xs sm:text-sm font-extrabold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>Multiple records match "{searchQuery}". Tap your profile card below:</span>
                  </div>
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-0.5">
                    {matchedStudents.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => selectStudentForVerification(st)}
                        className="w-full min-h-[60px] p-3.5 bg-white hover:bg-emerald-50 active:bg-emerald-100 border border-amber-200/90 hover:border-emerald-400 rounded-2xl text-left transition-all flex items-center justify-between gap-3 group cursor-pointer shadow-xs"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-extrabold text-sm sm:text-base text-stone-900 group-hover:text-emerald-900 truncate">
                            {st.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                            <span className="font-mono font-bold px-2 py-0.5 bg-stone-100 rounded-lg text-stone-800">
                              {st.registerNumber}
                            </span>
                            <span className="truncate">{st.department}</span>
                            {st.academicYear && (
                              <span className="text-emerald-700 font-semibold">• {st.academicYear}</span>
                            )}
                          </div>
                        </div>
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white text-xs font-bold shrink-0 transition-colors flex items-center gap-1">
                          <span>Select</span>
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Verified Student Information Card */}
              {selectedStudent && (
                <div className="space-y-4">
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between border-b border-emerald-200/70 pb-2.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                          Verified Student Record
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full border border-emerald-300">
                        MKCE Student
                      </span>
                    </div>

                    <div className="space-y-2.5 text-xs sm:text-sm">
                      <div className="flex justify-between items-center py-1 border-b border-emerald-100/80 gap-2">
                        <span className="text-stone-500 font-medium">Student Name:</span>
                        <span className="font-extrabold text-stone-900 text-right">{selectedStudent.name}</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-emerald-100/80 gap-2">
                        <span className="text-stone-500 font-medium">Register Number:</span>
                        <span className="font-mono font-bold text-emerald-950 text-right">{selectedStudent.registerNumber}</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-b border-emerald-100/80 gap-2">
                        <span className="text-stone-500 font-medium">Department:</span>
                        <span className="font-semibold text-stone-800 text-right">{selectedStudent.department}</span>
                      </div>
                      {selectedStudent.academicYear && (
                        <div className="flex justify-between items-center py-1 gap-2">
                          <span className="text-stone-500 font-medium">Academic Year:</span>
                          <span className="font-semibold text-stone-800 text-right">{selectedStudent.academicYear}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Duplicate Registration Warning */}
                  {existingReg && !registrationSuccess && (
                    <div className="p-4 sm:p-5 bg-amber-50 border-2 border-amber-400 rounded-2xl space-y-2 text-center">
                      <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-amber-900 uppercase tracking-wide">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        <span>YOU HAVE ALREADY REGISTERED FOR THIS EVENT.</span>
                      </div>
                      <p className="text-xs sm:text-sm text-amber-800">
                        Response recorded:{' '}
                        <span className="font-extrabold text-stone-900">
                          {existingReg.willingness === 'WILLING' ? "YES, I'M WILLING TO JOIN" : 'NOT WILLING TO PARTICIPATE'}
                        </span>
                      </p>
                      <p className="text-xs text-stone-500">
                        Registered at: {formatDisplayTimestamp(existingReg.registeredAt)}
                      </p>
                      <p className="text-xs text-amber-700 italic">
                        Contact the event administrator for assistance if a correction is required.
                      </p>
                    </div>
                  )}

                  {/* Step 3: Willingness Confirmation */}
                  {!existingReg && !registrationSuccess && (
                    <div className="space-y-4 pt-1">
                      {event.customFields && event.customFields.length > 0 && (
                        <div className="space-y-3 p-4 bg-stone-50 border border-stone-200 rounded-2xl">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
                            Additional Registration Details
                          </div>
                          {event.customFields.map(cf => (
                            <div key={cf.id}>
                              <label className="block text-xs font-bold text-stone-700 mb-1">
                                {cf.label} {cf.required && <span className="text-rose-600">*</span>}
                              </label>
                              {cf.type === 'select' ? (
                                <select
                                  value={customResponses[cf.id] || ''}
                                  onChange={e =>
                                    setCustomResponses(prev => ({ ...prev, [cf.id]: e.target.value }))
                                  }
                                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                                >
                                  <option value="">Select an option...</option>
                                  {(cf.options || []).map(opt => (
                                    <option key={opt} value={opt}>{opt}</option>
                                  ))}
                                </select>
                              ) : cf.type === 'textarea' ? (
                                <textarea
                                  rows={2}
                                  value={customResponses[cf.id] || ''}
                                  onChange={e =>
                                    setCustomResponses(prev => ({ ...prev, [cf.id]: e.target.value }))
                                  }
                                  placeholder={cf.placeholder || ''}
                                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                                />
                              ) : (
                                <input
                                  type={cf.type === 'number' ? 'number' : 'text'}
                                  value={customResponses[cf.id] || ''}
                                  onChange={e =>
                                    setCustomResponses(prev => ({ ...prev, [cf.id]: e.target.value }))
                                  }
                                  placeholder={cf.placeholder || ''}
                                  className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-sm text-stone-900"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-2xl text-xs text-stone-600 leading-relaxed">
                        <span className="font-bold text-stone-800 block mb-1">Important Notice:</span>
                        Please confirm your participation carefully. Once submitted, your registration cannot be changed or withdrawn through the student registration page. Contact the event administrator for assistance if a correction is required.
                      </div>

                      <p className="text-sm sm:text-base font-extrabold text-stone-900 text-center">
                        Are you willing to participate in {event.name}?
                      </p>

                      <div className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleConfirmWillingness('WILLING')}
                          className="w-full min-h-[52px] py-3.5 px-5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
                          <span>YES, I'M WILLING TO JOIN</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleConfirmWillingness('NOT_WILLING')}
                          className="w-full min-h-[48px] py-3 px-4 bg-stone-100 hover:bg-stone-200 active:bg-stone-300 text-stone-700 font-bold text-xs sm:text-sm rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4 text-stone-500" />
                          <span>NOT WILLING TO PARTICIPATE</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Success Message */}
                  {registrationSuccess && (
                    <div className="p-5 bg-emerald-50 border-2 border-emerald-500 rounded-2xl text-center space-y-3 animate-fade-in">
                      <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h4 className="text-base font-extrabold text-emerald-950">
                        {registeredWillingness === 'WILLING'
                          ? event.registrationConfirmationMessage ||
                            `Congratulations! You have successfully registered for ${event.name}.`
                          : 'Your response (Not Willing) has been recorded.'}
                      </h4>
                      <p className="text-xs sm:text-sm text-stone-600">
                        Student: <span className="font-bold text-stone-900">{selectedStudent.name}</span> ({selectedStudent.registerNumber})
                      </p>
                      <p className="text-xs text-emerald-800">
                        Event Date: {displayDate} • {event.venue}
                      </p>
                      <button
                        type="button"
                        onClick={handleClose}
                        className="mt-2 w-full sm:w-auto min-h-[46px] px-8 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-2xl shadow-xs transition-colors cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-700" /> Verified Student Access
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="text-stone-600 hover:text-stone-900 font-bold cursor-pointer px-2 py-1"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
