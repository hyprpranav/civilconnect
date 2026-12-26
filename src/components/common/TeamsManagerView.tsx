import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Sparkles, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Crown, 
  X, 
  Save, 
  Building2, 
  Filter, 
  Layers, 
  Hash, 
  Calendar, 
  UserCheck, 
  AlertCircle,
  FileText,
  Send,
  Eye,
  Info
} from 'lucide-react';
import { TeamFormation, TeamMember, StudentProfile, UserAccount, Department, TeamProposalRequest } from '../../types';
import { storageService } from '../../services/storageService';
import { teamService } from '../../services/teamService';
import { CivilMiniLoader } from './PortalLoader';

interface TeamsManagerViewProps {
  currentUser: UserAccount;
  students: StudentProfile[];
  staffAccounts?: UserAccount[];
  onTeamUpdated?: () => void;
}

const AVAILABLE_ROLES = [
  'Team Leader',
  'Core Technical Engineer',
  'Hardware & Structural Prototyper',
  'Software & IoT Specialist',
  'Research & Documentation Lead',
  'Presentation & Pitching Specialist',
  'Operations & Logistics Lead'
];

const COMPETITION_REQUIREMENTS: Record<string, string[]> = {
  'Smart India Hackathon': [
    'Team Leader',
    'Hardware Development',
    'Software Development',
    'Presentation and Pitching',
    'Documentation',
    'Research and Development'
  ],
  'MSME / Government Scheme': [
    'Team Leader',
    'Research and Development',
    'Documentation',
    'Project Management',
    'Presentation and Pitching'
  ],
  'Technical Symposium': [
    'Team Leader',
    'Software Development',
    'Hardware Development',
    'Presentation and Pitching',
    'Documentation'
  ],
  'General Engineering': []
};

export const TeamsManagerView: React.FC<TeamsManagerViewProps> = ({
  currentUser,
  students,
  staffAccounts = [],
  onTeamUpdated
}) => {
  const isAdmin = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN';
  const guideAccounts = useMemo(() => {
    const accounts = currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN'
      ? [currentUser, ...staffAccounts]
      : staffAccounts;
    return Array.from(new Map(accounts.map(account => [account.uid, account])).values());
  }, [currentUser, staffAccounts]);

  const [teams, setTeams] = useState<TeamFormation[]>([]);
  const [teamProposals, setTeamProposals] = useState<TeamProposalRequest[]>([]);
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'finalised' | 'drafts' | 'proposals'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('ALL');

  // Proposal Action States
  const [proposalActionLoading, setProposalActionLoading] = useState<string | null>(null);
  const [rejectingProposal, setRejectingProposal] = useState<TeamProposalRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Modal State for Create / Edit Team
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);

  // Form Fields
  const [formTeamName, setFormTeamName] = useState('');
  const [formTeamNumber, setFormTeamNumber] = useState('');
  const [formTeamCode, setFormTeamCode] = useState('TM-001'); // Auto-generated team code e.g. TM-001
  const [formTargetSize, setFormTargetSize] = useState<number>(5);
  const [formDomain, setFormDomain] = useState('');
  const [formTargetCompetition, setFormTargetCompetition] = useState('Smart India Hackathon / Technical Symposium');
  const [formNotes, setFormNotes] = useState('');
  const [formMembers, setFormMembers] = useState<TeamMember[]>([]);
  const [formGuideUid, setFormGuideUid] = useState('');

  // Deletion Security PIN state (927624)
  const [teamToDelete, setTeamToDelete] = useState<TeamFormation | null>(null);
  const [deletePinInput, setDeletePinInput] = useState('');
  const [deletePinError, setDeletePinError] = useState<string | null>(null);

  // Member search inside modal
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberRosterPage, setMemberRosterPage] = useState(1);
  const memberPageSize = 15;
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Algorithmic Assistant State
  const [isAutoSuggestOpen, setIsAutoSuggestOpen] = useState(false);
  const [autoDomain, setAutoDomain] = useState('Smart Infrastructure');
  const [autoDraft, setAutoDraft] = useState<TeamFormation | null>(null);

  // Load teams on mount
  const loadTeams = async () => {
    try {
      const allTeams = await storageService.getTeams();
      setTeams(allTeams);
    } catch (err) {
      console.error('Failed to load teams', err);
    }
  };

  useEffect(() => {
    const unsubscribeTeams = storageService.subscribeToTeams(setTeams);
    const unsub = storageService.subscribeToTeamRequests(requests => {
      setTeamProposals(requests);
    });
    return () => {
      unsubscribeTeams();
      unsub();
    };
  }, []);

  const handleApproveProposal = async (req: TeamProposalRequest) => {
    setProposalActionLoading(req.id);
    try {
      const created = await storageService.approveTeamRequest(req.id, currentUser);
      if (created) {
        await loadTeams();
        if (onTeamUpdated) onTeamUpdated();
        setFeedback({
          type: 'success',
          text: `Proposal "${req.teamName}" approved! Official squad formed with code ${created.teamCode || created.teamNumber}.`
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to approve proposal.' });
    } finally {
      setProposalActionLoading(null);
    }
  };

  const handleRejectProposal = async () => {
    if (!rejectingProposal) return;
    setProposalActionLoading(rejectingProposal.id);
    try {
      await storageService.rejectTeamRequest(rejectingProposal.id, currentUser, rejectionReason.trim());
      setFeedback({
        type: 'success',
        text: `Proposal "${rejectingProposal.teamName}" rejected.`
      });
      setRejectingProposal(null);
      setRejectionReason('');
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to reject proposal.' });
    } finally {
      setProposalActionLoading(null);
    }
  };

  // Filtered Teams based on Visibility rules:
  // - If team is 'Draft', ONLY creator sees it (or Admin if viewing admin overview)
  // - If team is 'Finalised' (or other non-draft status), all staff & admin see it
  const visibleTeams = useMemo(() => {
    return teams.filter(t => {
      const isDraft = t.status === 'Draft';
      const isCreator = (t.creatorUid && t.creatorUid === currentUser.uid) || 
                        (t.createdBy && t.createdBy.toLowerCase() === currentUser.name.toLowerCase());
      
      // If it's a draft, only creator or admin can see it
      if (isDraft && !isCreator && !isAdmin) {
        return false;
      }

      // Tab filter
      if (activeTabFilter === 'finalised' && isDraft) return false;
      if (activeTabFilter === 'drafts' && !isDraft) return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = t.teamName.toLowerCase().includes(q);
        const matchesNumber = (t.teamNumber || '').toLowerCase().includes(q);
        const matchesCode = ((t.teamCode || '') + ' ' + (t.codeNumber || '')).toLowerCase().includes(q);
        const matchesDomain = (t.projectDomain || '').toLowerCase().includes(q);
        const matchesCreator = (t.createdBy || '').toLowerCase().includes(q);
        const matchesMember = t.members.some(m => 
          m.name.toLowerCase().includes(q) || m.registerNumber.toLowerCase().includes(q)
        );

        if (!matchesName && !matchesNumber && !matchesCode && !matchesDomain && !matchesCreator && !matchesMember) {
          return false;
        }
      }

      // Domain filter
      if (domainFilter !== 'ALL' && t.projectDomain !== domainFilter) {
        return false;
      }

      return true;
    });
  }, [teams, currentUser, isAdmin, activeTabFilter, searchQuery, domainFilter]);

  // Counts for tabs
  const finalisedCount = teams.filter(t => t.status !== 'Draft').length;
  const myDraftsCount = teams.filter(t => 
    t.status === 'Draft' && 
    ((t.creatorUid && t.creatorUid === currentUser.uid) || (t.createdBy && t.createdBy.toLowerCase() === currentUser.name.toLowerCase()))
  ).length;
  const pendingProposalsCount = teamProposals.filter(p => p.status === 'Pending').length;

  // Filtered Proposals list for search and domain
  const filteredProposals = useMemo(() => {
    return teamProposals.filter(p => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = p.teamName.toLowerCase().includes(q);
        const matchesSubmitter = (p.submittedByStudentName || p.submittedByName || '').toLowerCase().includes(q) || 
                                 (p.submittedByStudentRegNo || p.submittedByRegNo || '').toLowerCase().includes(q);
        const matchesDomain = (p.projectDomain || '').toLowerCase().includes(q);
        const matchesMember = p.members.some(m => 
          (m.name || '').toLowerCase().includes(q) || (m.registerNumber || '').toLowerCase().includes(q)
        );
        if (!matchesName && !matchesSubmitter && !matchesDomain && !matchesMember) {
          return false;
        }
      }
      return true;
    });
  }, [teamProposals, searchQuery]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingTeamId(null);
    const nextNum = teams.length + 1;
    const nextFormatted = nextNum < 10 ? `00${nextNum}` : nextNum < 100 ? `0${nextNum}` : `${nextNum}`;
    setFormTeamCode(`TM-${nextFormatted}`);
    setFormTeamName(`Squad ${nextNum < 10 ? '0' + nextNum : nextNum}`);
    setFormTeamNumber(`Team ${nextNum < 10 ? '0' + nextNum : nextNum}`);
    setFormTargetSize(5);
    setFormDomain('Civil Engineering & Smart Cities');
    setFormTargetCompetition('Smart India Hackathon / Technical Symposium');
    setFormNotes('');
    setFormMembers([]);
    setFormGuideUid('');
    setMemberSearchQuery('');
    setMemberRosterPage(1);
    setFeedback(null);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (team: TeamFormation) => {
    setEditingTeamId(team.id);
    setFormTeamCode(team.teamCode || team.teamNumber || 'TM-001');
    setFormTeamName(team.teamName);
    setFormTeamNumber(team.teamNumber || '');
    setFormTargetSize(team.targetSize || 5);
    setFormDomain(team.projectDomain || '');
    setFormTargetCompetition(team.targetCompetition || '');
    setFormNotes(team.notes || '');
    setFormMembers([...team.members]);
    setFormGuideUid(team.guideUid || '');
    setMemberSearchQuery('');
    setMemberRosterPage(1);
    setFeedback(null);
    setIsModalOpen(true);
  };

  // Search candidates to add into team
  const candidateRoster = useMemo(() => {
    const q = memberSearchQuery.toLowerCase().trim();
    const existingIds = new Set(formMembers.map(m => m.studentId.toLowerCase()));
    const assignedToOtherTeam = new Set(
      teams
        .filter(team => team.id !== editingTeamId && team.status !== 'Disbanded')
        .flatMap(team => team.members.map(member => member.studentId.toLowerCase()))
    );
    const requirements = Object.entries(COMPETITION_REQUIREMENTS)
      .find(([competition]) => formTargetCompetition.includes(competition))?.[1] || [];
    const scoreCandidate = (student: StudentProfile) => {
      const values = [
        ...(student.skills?.strongestSkills || []),
        ...(student.teamStrengths?.roles || []),
        ...(student.teamStrengths?.logisticsSkills || [])
      ].map(value => value.toLowerCase());
      return requirements.filter(required =>
        values.some(value =>
          value.includes(required.toLowerCase()) ||
          required.toLowerCase().includes(value)
        )
      ).length;
    };

    return students
      .filter(s => {
        if (existingIds.has(s.id.toLowerCase())) return false;
        if (assignedToOtherTeam.has(s.id.toLowerCase())) return false;
        const reg = s.registerNumber.toLowerCase();
        const name = s.name.toLowerCase();
        const dept = (s.department || '').toLowerCase();
        return reg.includes(q) || name.includes(q) || dept.includes(q);
      })
      .sort((a, b) => scoreCandidate(b) - scoreCandidate(a))
      ;
  }, [students, teams, editingTeamId, memberSearchQuery, formMembers, formTargetCompetition]);
  const totalMemberPages = Math.max(1, Math.ceil(candidateRoster.length / memberPageSize));
  const visibleCandidates = candidateRoster.slice(
    (memberRosterPage - 1) * memberPageSize,
    memberRosterPage * memberPageSize
  );

  // Add member to form
  const handleAddMember = (student: StudentProfile) => {
    if (formMembers.length >= formTargetSize) {
      setFeedback({
        type: 'error',
        text: `Target team size is ${formTargetSize}. Increase team size to add more members.`
      });
      return;
    }

    const isFirstMember = formMembers.length === 0;
    const newMember: TeamMember = {
      studentId: student.id,
      registerNumber: student.registerNumber,
      name: student.name,
      department: student.department,
      assignedRole: isFirstMember ? 'Team Leader' : 'Core Technical Engineer',
      isLeader: isFirstMember
    };

    setFormMembers(prev => [...prev, newMember]);
    setMemberSearchQuery('');
    setFeedback(null);
  };

  // Remove member from form
  const handleRemoveMember = (studentId: string) => {
    setFormMembers(prev => prev.filter(m => m.studentId !== studentId));
  };

  // Set member role
  const handleSetMemberRole = (studentId: string, role: string) => {
    setFormMembers(prev => prev.map(m => {
      if (m.studentId === studentId) {
        return { ...m, assignedRole: role, isLeader: role === 'Team Leader' || m.isLeader };
      }
      return m;
    }));
  };

  // Set team leader
  const handleSetLeader = (studentId: string) => {
    setFormMembers(prev => prev.map(m => ({
      ...m,
      isLeader: m.studentId === studentId,
      assignedRole: m.studentId === studentId ? 'Team Leader' : (m.assignedRole === 'Team Leader' ? 'Core Technical Engineer' : m.assignedRole)
    })));
  };

  // Save Team (Draft or Finalised)
  const handleSaveTeam = async (targetStatus: 'Draft' | 'Finalised') => {
    if (!formTeamName.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a valid Team Name.' });
      return;
    }

    if (targetStatus === 'Finalised' && formMembers.length === 0) {
      setFeedback({ type: 'error', text: 'Please add at least 1 student member before confirming and finalising the team.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const now = new Date().toISOString();
      const existingTeam = editingTeamId ? teams.find(t => t.id === editingTeamId) : null;
      const nextNum = teams.length + 1;
      const nextFormatted = nextNum < 10 ? `00${nextNum}` : nextNum < 100 ? `0${nextNum}` : `${nextNum}`;

      const teamToSave: TeamFormation = {
        id: editingTeamId || `team_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        teamCode: formTeamCode.trim() || `TM-${nextFormatted}`,
        teamNumber: formTeamNumber.trim() || `Team ${nextNum < 10 ? '0' + nextNum : nextNum}`,
        teamName: formTeamName.trim(),
        targetSize: Number(formTargetSize) || 5,
        projectDomain: formDomain.trim() || 'General Engineering',
        members: formMembers,
        targetCompetition: formTargetCompetition.trim(),
        createdBy: existingTeam ? existingTeam.createdBy : currentUser.name,
        creatorUid: existingTeam ? existingTeam.creatorUid : currentUser.uid,
        creatorRole: existingTeam ? existingTeam.creatorRole : currentUser.role,
        guideUid: isAdmin ? formGuideUid || undefined : existingTeam?.guideUid,
        guideName: isAdmin ? guideAccounts.find(account => account.uid === formGuideUid)?.name : existingTeam?.guideName,
        guideEmail: isAdmin ? guideAccounts.find(account => account.uid === formGuideUid)?.email : existingTeam?.guideEmail,
        createdAt: existingTeam ? existingTeam.createdAt : now,
        updatedAt: now,
        status: targetStatus,
        notes: formNotes.trim()
      };

      await storageService.saveTeam(teamToSave);
      await loadTeams();
      if (onTeamUpdated) onTeamUpdated();

      setFeedback({
        type: 'success',
        text: targetStatus === 'Draft' 
          ? 'Team saved as Draft! It remains privately within your dashboard until finalised.'
          : 'Team confirmed and finalised! It is now published and visible to all faculty and staff.'
      });

      setTimeout(() => {
        setIsModalOpen(false);
      }, 1000);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save team.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Quick Finalise Draft Team directly from card
  const handleQuickFinalise = async (team: TeamFormation) => {
    try {
      const updated: TeamFormation = {
        ...team,
        status: 'Finalised',
        updatedAt: new Date().toISOString()
      };
      await storageService.saveTeam(updated);
      await loadTeams();
      if (onTeamUpdated) onTeamUpdated();
    } catch (err) {
      console.error('Failed to quick finalise team', err);
    }
  };

  // Request Delete Team with 6-Digit PIN
  const handleRequestDeleteTeam = (team: TeamFormation) => {
    setTeamToDelete(team);
    setDeletePinInput('');
    setDeletePinError(null);
  };

  // Confirm delete with 6-Digit PIN (927624)
  const handleConfirmDeleteWithPin = async () => {
    if (!teamToDelete) return;

    if (deletePinInput.trim() !== '927624') {
      setDeletePinError('Invalid 6-digit security PIN. Only authorized personnel can delete squads.');
      return;
    }

    try {
      await storageService.deleteTeam(teamToDelete.id);
      await loadTeams();
      if (onTeamUpdated) onTeamUpdated();
      setTeamToDelete(null);
    } catch (err) {
      console.error('Failed to delete team', err);
      setDeletePinError('Failed to delete squad. Please try again.');
    }
  };

  // Algorithmic Assistant Handler
  const handleGenerateAlgorithmicDraft = async () => {
    try {
      const activeStudents = students.filter(s => !s.isArchived);
      const assignedIds = await teamService.getAssignedStudentIds();
      const unassigned = activeStudents.filter(s => !assignedIds.has(s.id.toLowerCase()));

      let candidates = unassigned.length >= 4 ? unassigned : activeStudents;
      if (candidates.length < 3) {
        alert('Not enough registered students available to form a complementary team.');
        return;
      }

      const shuffled = [...candidates].sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 5);

      const generatedMembers: TeamMember[] = selected.map((s, index) => {
        let role = 'Core Technical Specialist';
        let isLeader = false;
        if (index === 0) {
          role = 'Team Leader & Coordinator';
          isLeader = true;
        } else if (index === 1) {
          role = 'Hardware & Structural Prototyper';
        } else if (index === 2) {
          role = 'Software & IoT Specialist';
        } else if (index === 3) {
          role = 'Research & Documentation Lead';
        } else {
          role = 'Presentation & Pitching Specialist';
        }

        return {
          studentId: s.id,
          registerNumber: s.registerNumber,
          name: s.name,
          department: s.department,
          assignedRole: role,
          isLeader
        };
      });

      const nextNum = teams.length + 1;
      const nextFormatted = nextNum < 10 ? `00${nextNum}` : nextNum < 100 ? `0${nextNum}` : `${nextNum}`;
      const draft: TeamFormation = {
        id: `auto_${Date.now()}`,
        teamCode: `TM-${nextFormatted}`,
        teamNumber: `Team ${nextNum < 10 ? '0' + nextNum : nextNum}`,
        teamName: `CIVIL Vanguard Squad ${nextNum}`,
        targetSize: 5,
        projectDomain: autoDomain,
        members: generatedMembers,
        targetCompetition: 'Smart India Hackathon',
        createdBy: currentUser.name,
        creatorUid: currentUser.uid,
        creatorRole: currentUser.role,
        createdAt: new Date().toISOString(),
        status: 'Draft'
      };

      setAutoDraft(draft);
    } catch (err) {
      console.error('Auto draft failed', err);
    }
  };

  // Import auto draft into editor
  const handleImportAutoDraft = () => {
    if (!autoDraft) return;
    setEditingTeamId(null);
    setFormTeamCode(autoDraft.teamCode || 'TM-001');
    setFormTeamName(autoDraft.teamName);
    setFormTeamNumber(autoDraft.teamNumber || '');
    setFormTargetSize(autoDraft.targetSize || 5);
    setFormDomain(autoDraft.projectDomain);
    setFormTargetCompetition(autoDraft.targetCompetition || '');
    setFormNotes('Generated via Algorithmic Complementary Matcher');
    setFormMembers(autoDraft.members);
    setAutoDraft(null);
    setIsAutoSuggestOpen(false);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">

      {/* TOP HEADER & ACTION BANNER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 mb-2">
            <Layers className="w-3.5 h-3.5 text-blue-700" />
            Institutional Team Command & Squad Management
          </div>
          <h2 className="text-xl font-bold font-serif text-slate-900 tracking-tight">
            Project & Hackathon Teams
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Create multidisciplinary squads, assign custom 6-digit institutional codes (<code className="font-mono text-blue-900 font-bold bg-blue-50 px-1 py-0.5 rounded">927624</code>), draft privately, and finalise for department-wide visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsAutoSuggestOpen(!isAutoSuggestOpen)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-blue-700" />
            <span>AI Matcher Assistant</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-teal-300" />
            <span>Create New Team</span>
          </button>
        </div>
      </div>

      {/* ALGORITHMIC ASSISTANT DRAWER */}
      {isAutoSuggestOpen && (
        <div className="bg-gradient-to-br from-blue-50 via-indigo-50/40 to-slate-50 border border-blue-200 rounded-2xl p-5 space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-700" />
              <div>
                <h4 className="text-sm font-bold text-slate-900 font-serif">
                  Intelligent Complementary Team Matcher
                </h4>
                <p className="text-xs text-slate-500">
                  Auto-pairs 1 Team Leader, 2 Tech (Hardware/Software), 1 Research, and 1 Pitching Specialist from unassigned cohort students.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsAutoSuggestOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Project Domain / Theme:
              </label>
              <input
                type="text"
                value={autoDomain}
                onChange={e => setAutoDomain(e.target.value)}
                placeholder="e.g. Smart Cities, Green Infrastructure, Structural AI"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl text-slate-900"
              />
            </div>
            <button
              onClick={handleGenerateAlgorithmicDraft}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-900 hover:bg-indigo-950 rounded-xl shadow-xs sm:self-end cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              Generate Draft Suggestion
            </button>
          </div>

          {/* Auto draft preview */}
          {autoDraft && (
            <div className="bg-white rounded-xl border border-indigo-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Generated Draft</span>
                  <h5 className="text-sm font-bold text-slate-900 font-serif">{autoDraft.teamName} ({autoDraft.teamNumber})</h5>
                </div>
                <button
                  onClick={handleImportAutoDraft}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-2xs cursor-pointer"
                >
                  Edit & Save This Team
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {autoDraft.members.map(m => (
                  <div key={m.studentId} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{m.name}</span>
                      {m.isLeader && <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 rounded">Leader</span>}
                    </div>
                    <div className="text-[11px] font-mono text-blue-900">{m.registerNumber}</div>
                    <div className="text-[10px] text-teal-800 font-semibold">{m.assignedRole}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* FILTER TABS & SEARCH BAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl self-start sm:self-auto text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTabFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTabFilter === 'all'
                  ? 'bg-white text-blue-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Visible ({visibleTeams.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTabFilter('finalised')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTabFilter === 'finalised'
                  ? 'bg-white text-emerald-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Finalised Teams ({finalisedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabFilter('drafts')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTabFilter === 'drafts'
                  ? 'bg-white text-amber-800 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>My Drafts ({myDraftsCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabFilter('proposals')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTabFilter === 'proposals'
                  ? 'bg-white text-indigo-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Send className="w-3.5 h-3.5 text-indigo-600" />
              <span>Student Proposals ({teamProposals.length})</span>
              {pendingProposalsCount > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[10px] font-black animate-pulse">
                  {pendingProposalsCount}
                </span>
              )}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search team, number, code, member..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* PROPOSALS OR TEAMS GRID */}
      {activeTabFilter === 'proposals' ? (
        filteredProposals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
              <Send className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800 font-serif">
              No Student Proposals Found
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Students can propose custom squads and submit requests from their Team & Cohort section using the "Create Your Team & Submit Request" feature.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredProposals.map(proposal => {
              const isPending = proposal.status === 'Pending';
              const isApproved = proposal.status === 'Approved';
              const isRejected = proposal.status === 'Rejected';

              return (
                <div
                  key={proposal.id}
                  className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col justify-between overflow-hidden ${
                    isPending
                      ? 'border-amber-300 ring-2 ring-amber-100/50 shadow-xs'
                      : isApproved
                      ? 'border-emerald-200 bg-emerald-50/20'
                      : 'border-slate-200 opacity-80'
                  }`}
                >
                  {/* Card Header */}
                  <div className={`p-4 sm:p-5 border-b space-y-2.5 ${
                    isPending ? 'bg-amber-50/40 border-amber-200/60' : isApproved ? 'bg-emerald-50/40 border-emerald-200/60' : 'bg-slate-50 border-slate-100'
                  }`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                            isPending
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : isApproved
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : 'bg-rose-100 text-rose-900 border-rose-300'
                          }`}>
                            {isPending && <Clock className="w-3 h-3 text-amber-600 animate-pulse" />}
                            {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                            {isRejected && <X className="w-3 h-3 text-rose-600" />}
                            <span>{proposal.status} Proposal</span>
                          </span>

                          {proposal.resultingTeamCode && (
                            <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-teal-50 text-teal-900 border border-teal-300 flex items-center gap-1">
                              <Hash className="w-3 h-3 text-teal-700" />
                              <span>{proposal.resultingTeamCode}</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-base font-bold font-serif text-slate-900 mt-2">
                          {proposal.teamName}
                        </h3>
                        <div className="text-xs text-indigo-900 font-semibold mt-0.5">
                          Domain: {proposal.projectDomain}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-bold text-slate-700 font-mono">
                          {proposal.members.length} / {proposal.targetSize}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">Members</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-[11px] text-slate-600">
                      <span className="flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                        <span>Proposed by: <strong className="text-slate-800">{proposal.submittedByStudentName || proposal.submittedByName}</strong> ({proposal.submittedByStudentRegNo || proposal.submittedByRegNo})</span>
                      </span>
                      <span className="flex items-center gap-1 text-slate-400 font-mono text-[10px]">
                        <Calendar className="w-3 h-3" />
                        {new Date(proposal.submissionDate || proposal.submittedAt || Date.now()).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 sm:p-5 space-y-4 flex-1">
                    {/* Target Competition */}
                    <div className="text-xs text-slate-600">
                      <strong className="text-slate-800">Target Event: </strong>
                      <span>{proposal.targetCompetition || 'Hackathon / Project Exhibition'}</span>
                    </div>

                    {/* Concept Notes */}
                    {proposal.notes && (
                      <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 italic">
                        "{proposal.notes}"
                      </div>
                    )}

                    {/* Proposed Member Roster */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 font-serif flex items-center justify-between">
                        <span>Proposed Squad Roster</span>
                        <span>Role Allocation</span>
                      </div>

                      <div className="space-y-1.5">
                        {proposal.members.map((member, idx) => (
                          <div
                            key={idx}
                            className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              member.isLeader ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200/70'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {member.isLeader ? (
                                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                              ) : (
                                <div className="w-4 h-4 rounded-full bg-slate-200 text-slate-600 text-[10px] flex items-center justify-center font-bold">
                                  {idx + 1}
                                </div>
                              )}
                              <div className="truncate">
                                <div className="font-bold text-slate-900 truncate">
                                  {member.name}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {member.registerNumber} • {member.department}
                                </div>
                              </div>
                            </div>

                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0 ${
                              member.isLeader ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-blue-50 text-blue-900 border-blue-200'
                            }`}>
                              {member.assignedRole || (member.isLeader ? 'Team Leader' : 'Core Engineer')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Audit Info for Approved or Rejected */}
                    {isApproved && (
                      <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <div>Approved by <strong>{proposal.reviewedBy || proposal.reviewedByName || 'Staff / Admin'}</strong> on {new Date(proposal.reviewedAt || proposal.submissionDate || proposal.submittedAt || Date.now()).toLocaleDateString()}</div>
                          {proposal.resultingTeamCode && (
                            <div className="text-[11px] text-emerald-700 font-mono">Created Team ID: <strong>{proposal.resultingTeamCode}</strong></div>
                          )}
                        </div>
                      </div>
                    )}

                    {isRejected && (
                      <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <div>Rejected by <strong>{proposal.reviewedBy || proposal.reviewedByName || 'Staff / Admin'}</strong> on {new Date(proposal.reviewedAt || proposal.submissionDate || proposal.submittedAt || Date.now()).toLocaleDateString()}</div>
                          {(proposal.rejectionReason || proposal.reviewFeedback) && (
                            <div className="text-[11px] text-rose-700 mt-1">Feedback: "{proposal.rejectionReason || proposal.reviewFeedback}"</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Footer */}
                  {isPending && (
                    <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingProposal(proposal);
                          setRejectionReason('');
                        }}
                        disabled={proposalActionLoading === proposal.id}
                        className="px-3.5 py-2 text-xs font-bold text-rose-700 hover:text-rose-800 bg-white hover:bg-rose-50 border border-rose-300 rounded-xl transition-colors cursor-pointer"
                      >
                        Reject Proposal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveProposal(proposal)}
                        disabled={proposalActionLoading === proposal.id}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {proposalActionLoading === proposal.id ? (
                          <CivilMiniLoader className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Approve & Form Squad</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        visibleTeams.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800 font-serif">
              No Teams Found
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeTabFilter === 'drafts'
                ? 'You do not have any private draft teams. Create a team and choose "Save as Draft" to work on it privately.'
                : 'No project teams have been registered matching your criteria. Click "Create New Team" to form the first squad.'}
            </p>
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Team Now</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {visibleTeams.map(team => {
            const isDraft = team.status === 'Draft';
            const isCreator = (team.creatorUid && team.creatorUid === currentUser.uid) || 
                              (team.createdBy && team.createdBy.toLowerCase() === currentUser.name.toLowerCase());
            const targetSize = team.targetSize || 5;
            const currentCount = team.members.length;

            return (
              <div 
                key={team.id}
                className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col justify-between overflow-hidden ${
                  isDraft 
                    ? 'border-dashed border-amber-300 ring-2 ring-amber-100/50' 
                    : 'border-slate-200 shadow-2xs'
                }`}
              >
                {/* Team Card Top Header */}
                <div className={`p-4 sm:p-5 border-b space-y-3 ${
                  isDraft ? 'bg-amber-50/40 border-amber-200/60' : 'bg-slate-50/50 border-slate-100'
                }`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Team Number Badge */}
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-blue-100 text-blue-950 border border-blue-200 flex items-center gap-1">
                          <Hash className="w-3 h-3 text-blue-700" />
                          {team.teamNumber || 'Team --'}
                        </span>

                        {/* Team Code Badge */}
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-teal-50 text-teal-900 border border-teal-300 flex items-center gap-1" title="Unique Team ID">
                          <Hash className="w-3 h-3 text-teal-700" />
                          <strong>{team.teamCode || team.teamNumber || 'TM-001'}</strong>
                        </span>

                        {/* Status Badge */}
                        {isDraft ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600" /> Draft (Private)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Finalised
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold font-serif text-slate-900 mt-2">
                        {team.teamName}
                      </h3>
                      <div className="text-xs text-teal-800 font-semibold mt-0.5">
                        Domain: {team.projectDomain}
                      </div>
                    </div>

                    {/* Member Count Pill */}
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-slate-700 font-mono">
                        {currentCount} / {targetSize}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Members</span>
                    </div>
                  </div>

                  {/* Creator Attribution Info */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                      Created by: <strong className="text-slate-800">{team.createdBy}</strong> ({team.creatorRole || 'Staff'})
                    </span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                      Guide: <strong className="text-slate-800">{team.guideName || 'Not assigned'}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(team.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>

                {/* Member Roster List */}
                <div className="p-4 sm:p-5 space-y-2.5 flex-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span>Assigned Squad Members:</span>
                    {team.targetCompetition && (
                      <span className="text-[10px] font-semibold text-slate-500 font-normal">
                        Target: {team.targetCompetition}
                      </span>
                    )}
                  </div>

                  {team.members.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No members assigned yet. Click "Edit Team" to add students.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {team.members.map(member => (
                        <div 
                          key={member.studentId}
                          className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs space-y-1 hover:bg-white hover:border-slate-300 transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 truncate max-w-[150px]">
                              {member.name}
                            </span>
                            {member.isLeader && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-0.5">
                                <Crown className="w-2.5 h-2.5 text-amber-600" /> Leader
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-blue-900">
                            {member.registerNumber}
                          </div>
                          <div className="text-[10px] font-semibold text-teal-700 truncate">
                            {member.assignedRole}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {team.notes && (
                    <div className="text-[11px] text-slate-500 bg-slate-100/60 p-2 rounded-lg border border-slate-200 mt-2">
                      <strong>Notes:</strong> {team.notes}
                    </div>
                  )}
                </div>

                {/* Team Card Actions */}
                <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* Quick Finalise Button if Draft */}
                    {isDraft && (isCreator || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleQuickFinalise(team)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-2xs cursor-pointer"
                        title="Finalise and publish to all staff and admin"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm & Finalise</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    {/* Edit Team Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(team)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                      title="Edit squad details, code ID, and members"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-800" />
                      <span>Edit Details</span>
                    </button>

                    {/* Delete Team Button */}
                    <button
                      type="button"
                      onClick={() => handleRequestDeleteTeam(team)}
                      className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete this squad with 6-digit authorization PIN"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      {/* TEAM CREATION & EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white p-5 shrink-0 relative">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-800 text-teal-300 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-serif text-white">
                    {editingTeamId ? 'Edit Team Details & Roster' : 'Create New Project Team'}
                  </h3>
                  <p className="text-xs text-slate-300">
                    Configure team number, 6-digit code (<span className="font-mono text-teal-300">927624</span>), target size, and assign members.
                  </p>
                </div>
              </div>
            </div>

            {/* Feedback Alert */}
            {feedback && (
              <div className={`px-5 py-3 text-xs font-semibold flex items-center gap-2 ${
                feedback.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200' : 'bg-rose-50 text-rose-800 border-b border-rose-200'
              }`}>
                {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Modal Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-slate-50/50">
              
              {/* Basic Team Info */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-serif border-b border-slate-100 pb-2">
                  1. Team Identifiers & Dimensions
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Team Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Team Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Smart Hydrology Pioneers"
                      value={formTeamName}
                      onChange={e => setFormTeamName(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Team Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Team Number *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Team 01, Squad 04"
                      value={formTeamNumber}
                      onChange={e => setFormTeamNumber(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-semibold border border-slate-300 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Team Code / ID (Auto-generated or custom e.g. TM-001) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Team Code / ID *</span>
                      <span className="text-[10px] text-teal-700 font-mono font-semibold">e.g. TM-001</span>
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      placeholder="e.g. TM-001"
                      value={formTeamCode}
                      onChange={e => setFormTeamCode(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold text-blue-950 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Target Team Size */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Team Size (Capacity) *
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={formTargetSize}
                      onChange={e => setFormTargetSize(parseInt(e.target.value, 10) || 5)}
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white text-slate-900 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Target Competition */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Competition
                    </label>
                    <select
                      value={Object.keys(COMPETITION_REQUIREMENTS).find(competition => formTargetCompetition.includes(competition)) || 'General Engineering'}
                      onChange={e => setFormTargetCompetition(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white text-slate-900"
                    >
                      {Object.keys(COMPETITION_REQUIREMENTS).map(competition => (
                        <option key={competition} value={competition}>{competition}</option>
                      ))}
                    </select>
                    {(Object.entries(COMPETITION_REQUIREMENTS)
                      .find(([competition]) => formTargetCompetition.includes(competition))?.[1] || []).length > 0 && (
                      <p className="mt-1 text-[10px] text-slate-500">
                        Matching students are prioritized for the required skills.
                      </p>
                    )}
                    {isAdmin && (
                      <select
                        value={formGuideUid}
                        onChange={e => setFormGuideUid(e.target.value)}
                        className="mt-2 w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white text-slate-900"
                        aria-label="Assign team guide"
                      >
                        <option value="">No guide assigned</option>
                        {guideAccounts.map(account => (
                          <option key={account.uid} value={account.uid}>
                            {account.name} ({account.role})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* Domain Focus */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Project Domain / Problem Statement Focus:
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Structural Health Monitoring, GIS & Remote Sensing, Green Concrete"
                    value={formDomain}
                    onChange={e => setFormDomain(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white text-slate-900"
                  />
                </div>
              </div>

              {/* Members Selection & Search */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-serif">
                    2. Add Student Members ({formMembers.length} / {formTargetSize})
                  </h4>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    formMembers.length === formTargetSize 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : formMembers.length > formTargetSize 
                      ? 'bg-rose-100 text-rose-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {formMembers.length === formTargetSize ? 'Capacity Reached' : `${formTargetSize - formMembers.length} slots left`}
                  </span>
                </div>

                {/* Student Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search candidate by Roll No, Register No (e.g. 9276...), or Name to add..."
                    value={memberSearchQuery}
                    onChange={e => setMemberSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />

                  {/* Dropdown Candidate Matches */}
                  {visibleCandidates.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-20 max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {visibleCandidates.map(candidate => (
                        <div
                          key={candidate.id}
                          className="p-2.5 flex items-center justify-between hover:bg-blue-50/60 transition-colors"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-bold text-slate-900">{candidate.name}</div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {candidate.registerNumber} • {candidate.department} ({candidate.academicYear})
                            </div>
                            <div className="text-[10px] font-semibold text-slate-600">
                              Profile: {candidate.profileCompletionPercentage}% • {
                                candidate.verificationStatus === 'verified' || candidate.profileStatus === 'verified'
                                  ? 'Verified'
                                  : candidate.verificationStatus === 'pending' || candidate.profileStatus === 'pending_review'
                                  ? 'Pending verification'
                                  : 'Incomplete'
                              }
                            </div>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {(candidate.skills?.strongestSkills || []).slice(0, 5).map(skill => (
                                <span key={skill} className="px-1.5 py-0.5 rounded bg-blue-50 text-[9px] font-semibold text-blue-800">
                                  {skill}
                                </span>
                              ))}
                              {(candidate.teamStrengths?.roles || []).slice(0, 3).map(role => (
                                <span key={role} className="px-1.5 py-0.5 rounded bg-teal-50 text-[9px] font-semibold text-teal-800">
                                  {role}
                                </span>
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {(candidate.skills?.strongestSkills || []).slice(0, 5).map(skill => (
                                <span key={skill} className="px-1.5 py-0.5 rounded bg-blue-50 text-[9px] font-semibold text-blue-800">
                                  {skill}
                                </span>
                              ))}
                              {(candidate.teamStrengths?.roles || []).slice(0, 3).map(role => (
                                <span key={role} className="px-1.5 py-0.5 rounded bg-teal-50 text-[9px] font-semibold text-teal-800">
                                  {role}
                                </span>
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddMember(candidate)}
                            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-lg shadow-2xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                      ))}
                      {totalMemberPages > 1 && (
                        <div className="sticky bottom-0 flex items-center justify-between bg-white p-2 text-[10px] font-semibold text-slate-600 border-t">
                          <button type="button" disabled={memberRosterPage === 1} onClick={() => setMemberRosterPage(page => page - 1)}>Previous</button>
                          <span>Page {memberRosterPage} of {totalMemberPages}</span>
                          <button type="button" disabled={memberRosterPage === totalMemberPages} onClick={() => setMemberRosterPage(page => page + 1)}>Next</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Selected Members List */}
                {formMembers.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                    No members added yet. Search by roll number or name above to build the squad.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {formMembers.map((member, idx) => (
                      <div 
                        key={member.studentId}
                        className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-900 text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">{member.name}</span>
                              {member.isLeader && (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-0.5">
                                  <Crown className="w-2.5 h-2.5 text-amber-600" /> Leader
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {member.registerNumber} • {member.department}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pl-9 sm:pl-0">
                          {/* Role Selection */}
                          <select
                            value={member.assignedRole}
                            onChange={e => handleSetMemberRole(member.studentId, e.target.value)}
                            className="px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-900"
                          >
                            {AVAILABLE_ROLES.map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>

                          {/* Leader Toggle Button */}
                          <button
                            type="button"
                            onClick={() => handleSetLeader(member.studentId)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              member.isLeader
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-white text-slate-400 border-slate-200 hover:text-amber-700'
                            }`}
                            title="Make Team Leader"
                          >
                            <Crown className="w-3.5 h-3.5" />
                          </button>

                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member.studentId)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remove from team"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Notes */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Internal Administrative Notes / Objectives:
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional internal remarks for faculty mentors or evaluation jury..."
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white text-slate-900"
                />
              </div>
            </div>

            {/* Modal Footer (Save as Draft vs Confirm & Finalise) */}
            <div className="bg-white border-t border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-500">
                Created by: <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.role})
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSaving}
                  className="w-1/3 sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                {/* SAVE AS DRAFT BUTTON */}
                <button
                  type="button"
                  onClick={() => handleSaveTeam('Draft')}
                  disabled={isSaving}
                  className="w-1/3 sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                  title="Save privately in your dashboard only. Other staff and students will not see it."
                >
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Save as Draft</span>
                </button>

                {/* CONFIRM & FINALISE BUTTON */}
                <button
                  type="button"
                  onClick={() => handleSaveTeam('Finalised')}
                  disabled={isSaving}
                  className="w-1/3 sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-950 rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                  title="Confirm and publish to all staff, admin, and faculty dashboards."
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-300" />
                  <span>Confirm & Finalise</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6-DIGIT PIN DELETION CONFIRMATION MODAL */}
      {teamToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-200 max-w-md w-full p-6 space-y-5 animate-scaleUp">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-slate-900 font-serif">
                  Delete Squad Authorization
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  You are attempting to delete <strong className="text-slate-800">{teamToDelete.teamName}</strong> ({teamToDelete.teamCode || teamToDelete.teamNumber}). This action will disband the team and cannot be undone.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTeamToDelete(null);
                  setDeletePinInput('');
                  setDeletePinError(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 bg-rose-50/70 border border-rose-200/80 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-900">
                <ShieldCheck className="w-4 h-4 text-rose-700" />
                <span>Institutional PIN Required</span>
              </div>
              <p className="text-[11px] text-rose-700 leading-relaxed">
                Please enter the 6-digit administrative security code to confirm squad removal from the portal.
              </p>
              <input
                type="password"
                maxLength={6}
                autoFocus
                placeholder="Enter 6-Digit PIN"
                value={deletePinInput}
                onChange={e => {
                  setDeletePinInput(e.target.value);
                  if (deletePinError) setDeletePinError(null);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && deletePinInput.trim().length === 6) {
                    handleConfirmDeleteWithPin();
                  }
                }}
                className="w-full text-center tracking-[0.4em] font-mono text-base font-bold px-3 py-2 border border-rose-300 rounded-xl bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
              />
              {deletePinError && (
                <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{deletePinError}</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setTeamToDelete(null);
                  setDeletePinInput('');
                  setDeletePinError(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteWithPin}
                disabled={deletePinInput.trim().length < 6}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Confirm Deletion</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT PROPOSAL MODAL */}
      {rejectingProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-rose-600">
                <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 font-serif">
                    Reject Team Proposal
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    "{rejectingProposal.teamName}"
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectingProposal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Reason / Feedback for Students (Optional):
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Please balance members across different departments or re-assign the lead..."
                value={rejectionReason}
                onChange={e => setRejectionReason(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 bg-slate-50 focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRejectingProposal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRejectProposal}
                disabled={proposalActionLoading === rejectingProposal.id}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {proposalActionLoading === rejectingProposal.id ? (
                  <CivilMiniLoader className="w-3.5 h-3.5" />
                ) : (
                  <X className="w-3.5 h-3.5" />
                )}
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
