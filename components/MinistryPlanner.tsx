import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  LayoutGrid,
  List,
  Plus,
  Check,
  CheckSquare,
  Calendar,
  Trash2,
  Edit3,
  X,
  Search,
  FolderKanban,
  User,
  Users,
  Filter,
  RotateCcw,
  ArrowLeft,
  AlertTriangle,
  GripVertical,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Member,
  ChurchTeam,
  MinistryPlanItem,
  ChurchTaskItem,
  ChurchProjectItem,
  ChurchTaskChecklistItem,
  ChurchTaskNoteItem,
  ChurchTaskAssignee,
} from '../types';
import { formatAppDate } from '../constants';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import ActionMenu from './ActionMenu';
import { DEFAULT_CHURCH_TEAMS } from './TeamsManager';
import { PageTopActions } from './BulkActionSystem';
import {
  MobileDetailBottomSheet,
  MobileDetailTriggerButton,
} from './StandardUIControls';

interface MinistryPlannerProps {
  tasks?: ChurchTaskItem[];
  projects?: ChurchProjectItem[];
  onSaveTasks?: (tasks: ChurchTaskItem[]) => void;
  onSaveProjects?: (projects: ChurchProjectItem[]) => void;
  currentUserName?: string;
  plans?: MinistryPlanItem[];
  onSavePlans?: (plans: MinistryPlanItem[]) => void;
  members: Member[];
  teams?: ChurchTeam[];
}

type TasksMainTab = 'ALL_TASKS' | 'MY_TASKS' | 'PROJECTS';
type TasksLayoutView = 'LIST' | 'BOARD';

const PRIORITY_LABELS: Record<ChurchTaskItem['priority'], string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

const PRIORITY_BADGE_CLASSES: Record<ChurchTaskItem['priority'], string> = {
  HIGH: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
  MEDIUM:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
  LOW: 'bg-velaza-50 text-velaza-700 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700',
};

const STATUS_LABELS: Record<ChurchTaskItem['status'], string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

const STATUS_BADGE_CLASSES: Record<ChurchTaskItem['status'], string> = {
  OPEN: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
  IN_PROGRESS:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70',
  COMPLETED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
};

const createInitialProjects = (): ChurchProjectItem[] => [
  {
    id: 'proj_sunday_prep',
    name: 'Sunday Service Preparation',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'proj_community_outreach',
    name: 'Community Outreach Drive',
    createdAt: new Date().toISOString(),
  },
];

const createInitialTasks = (currentUserName: string): ChurchTaskItem[] => {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'task_default_1',
      name: 'Finalize worship slides and lyric projections',
      description: 'Verify all song lyrics and sermon scripture slides for Sunday morning.',
      projectId: 'proj_sunday_prep',
      dueDate: today,
      priority: 'HIGH',
      status: 'OPEN',
      assignedToId: 'CURRENT_USER',
      assignedToName: currentUserName,
      assignees: [
        { id: 'CURRENT_USER', name: currentUserName, type: 'MEMBER' },
      ],
      checklist: [
        { id: 'chk_1', text: 'Collect song list from worship leader', completed: true },
        { id: 'chk_2', text: 'Add sermon scripture references', completed: false },
        { id: 'chk_3', text: 'Test projection display in sanctuary', completed: false },
      ],
      notes: [
        {
          id: 'note_1',
          text: 'Pastor requested NIV translation for the main reading.',
          createdAt: new Date().toISOString(),
          authorName: currentUserName,
        },
      ],
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_default_2',
      name: 'Prepare welcome packets for first-time visitors',
      description: 'Restock connection cards, pens, and welcome brochures at the lobby desk.',
      projectId: 'proj_sunday_prep',
      dueDate: today,
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      assignedToId: 'CURRENT_USER',
      assignedToName: currentUserName,
      assignees: [
        { id: 'CURRENT_USER', name: currentUserName, type: 'MEMBER' },
      ],
      checklist: [
        { id: 'chk_4', text: 'Print 25 connection cards', completed: true },
        { id: 'chk_5', text: 'Place packets at main entrance desk', completed: false },
      ],
      notes: [],
      createdAt: new Date().toISOString(),
    },
  ];
};

export const getTaskAssignees = (task: ChurchTaskItem): ChurchTaskAssignee[] => {
  if (task.assignees && task.assignees.length > 0) {
    return task.assignees;
  }
  if (task.assignedToId && task.assignedToName) {
    return [
      {
        id: task.assignedToId,
        name: task.assignedToName,
        type: task.assignedToId.startsWith('team_') ? 'TEAM' : 'MEMBER',
      },
    ];
  }
  return [];
};

export const MinistryPlanner: React.FC<MinistryPlannerProps> = ({
  tasks: propTasks,
  projects: propProjects,
  onSaveTasks,
  onSaveProjects,
  currentUserName = 'Administrator',
  members,
  teams: propTeams,
}) => {
  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const effectiveTeams = useMemo(
    () =>
      propTeams && propTeams.length > 0 ? propTeams : DEFAULT_CHURCH_TEAMS,
    [propTeams]
  );

  const [localTasks, setLocalTasks] = useState<ChurchTaskItem[]>(() =>
    createInitialTasks(currentUserName)
  );
  const [localProjects, setLocalProjects] = useState<ChurchProjectItem[]>(() =>
    createInitialProjects()
  );

  const allTasks = useMemo(
    () => (propTasks !== undefined ? propTasks : localTasks),
    [propTasks, localTasks]
  );

  const allProjects = useMemo(
    () => (propProjects !== undefined ? propProjects : localProjects),
    [propProjects, localProjects]
  );

  const saveTasks = (next: ChurchTaskItem[]) => {
    setLocalTasks(next);
    onSaveTasks?.(next);
  };

  const saveProjects = (next: ChurchProjectItem[]) => {
    setLocalProjects(next);
    onSaveProjects?.(next);
  };

  // Navigation & View State
  const [activeTab, setActiveTab] = useState<TasksMainTab>('ALL_TASKS');
  const [layoutView, setLayoutView] = useState<TasksLayoutView>('LIST');

  // Search & Filter Popover State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('ALL');
  const [dueDateFilter, setDueDateFilter] = useState<string>('ALL');

  const searchInputRef = useRef<HTMLInputElement>(null);
  const filterPopoverRef = useRef<HTMLDivElement>(null);
  const assigneeDropdownRef = useRef<HTMLDivElement>(null);

  // Mobile Speed-Dial FAB State
  const [showFabMenu, setShowFabMenu] = useState(false);

  // Full-Window Task Overview State
  const [viewingTaskId, setViewingTaskId] = useState<string | null>(null);
  const [overviewChecklistInput, setOverviewChecklistInput] = useState('');
  const [overviewNoteInput, setOverviewNoteInput] = useState('');

  // Full-Window Add / Edit Task Form State
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskProjectId, setTaskProjectId] = useState<string>('');
  const [taskDueDate, setTaskDueDate] = useState<string>('');
  const [taskPriority, setTaskPriority] =
    useState<ChurchTaskItem['priority']>('MEDIUM');
  const [taskStatus, setTaskStatus] =
    useState<ChurchTaskItem['status']>('OPEN');
  const [taskAssignees, setTaskAssignees] = useState<ChurchTaskAssignee[]>([]);
  const [isAssigneePickerOpen, setIsAssigneePickerOpen] = useState(false);
  const [assigneeSearchQuery, setAssigneeSearchQuery] = useState('');
  const [taskChecklist, setTaskChecklist] = useState<ChurchTaskChecklistItem[]>(
    []
  );
  const [newChecklistText, setNewChecklistText] = useState('');
  const [taskNotes, setTaskNotes] = useState<ChurchTaskNoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');

  // Project Modal State (Project Name only, no description/subtitle)
  const [isMobileTaskDetailsOpen, setIsMobileTaskDetailsOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');

  // Confirmation Dialog State (for Delete & Edit Confirmations)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(target)
      ) {
        setIsFilterOpen(false);
      }
      if (
        assigneeDropdownRef.current &&
        !assigneeDropdownRef.current.contains(target)
      ) {
        setIsAssigneePickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Project Lookup Map
  const projectMap = useMemo(() => {
    const map = new Map<string, ChurchProjectItem>();
    allProjects.forEach(p => map.set(p.id, p));
    return map;
  }, [allProjects]);

  // All available Members and Teams for Assignee Picker (Members & Teams only, no Groups)
  const allAssigneeCandidates = useMemo<ChurchTaskAssignee[]>(() => {
    const list: ChurchTaskAssignee[] = [
      {
        id: 'CURRENT_USER',
        name: `${currentUserName} (Me)`,
        type: 'MEMBER',
      },
    ];
    activeMembers.forEach(m => {
      list.push({ id: m.id, name: m.name, type: 'MEMBER' });
    });
    effectiveTeams.forEach(t => {
      list.push({ id: `team_${t.id}`, name: t.name, type: 'TEAM' });
    });
    return list;
  }, [activeMembers, effectiveTeams, currentUserName]);

  const filteredAssigneeCandidates = useMemo(() => {
    const q = assigneeSearchQuery.trim().toLowerCase();
    if (!q) return allAssigneeCandidates;
    return allAssigneeCandidates.filter(c =>
      c.name.toLowerCase().includes(q)
    );
  }, [allAssigneeCandidates, assigneeSearchQuery]);

  const isTaskAssignedToMe = (task: ChurchTaskItem): boolean => {
    const list = getTaskAssignees(task);
    return list.some(
      a =>
        a.id === 'CURRENT_USER' ||
        a.name.trim().toLowerCase() === currentUserName.trim().toLowerCase() ||
        a.name
          .trim()
          .toLowerCase()
          .startsWith(currentUserName.trim().toLowerCase())
    );
  };

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (statusFilter !== 'ALL') count++;
    if (priorityFilter !== 'ALL') count++;
    if (projectFilter !== 'ALL') count++;
    if (activeTab === 'ALL_TASKS' && assigneeFilter !== 'ALL') count++;
    if (dueDateFilter !== 'ALL') count++;
    return count;
  }, [
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    dueDateFilter,
    activeTab,
  ]);

  // Filtered Tasks for All Tasks / My Tasks
  const filteredTasks = useMemo(() => {
    return allTasks.filter(task => {
      if (activeTab === 'MY_TASKS' && !isTaskAssignedToMe(task)) {
        return false;
      }

      if (statusFilter !== 'ALL' && task.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) {
        return false;
      }

      if (projectFilter !== 'ALL') {
        if (projectFilter === 'NONE' && task.projectId) return false;
        if (projectFilter !== 'NONE' && task.projectId !== projectFilter)
          return false;
      }

      const assignees = getTaskAssignees(task);
      if (activeTab === 'ALL_TASKS' && assigneeFilter !== 'ALL') {
        if (assigneeFilter === 'UNASSIGNED' && assignees.length > 0)
          return false;
        if (assigneeFilter === 'CURRENT_USER' && !isTaskAssignedToMe(task))
          return false;
        if (
          assigneeFilter !== 'UNASSIGNED' &&
          assigneeFilter !== 'CURRENT_USER' &&
          !assignees.some(a => a.id === assigneeFilter)
        ) {
          return false;
        }
      }

      if (dueDateFilter !== 'ALL') {
        if (dueDateFilter === 'NO_DATE' && task.dueDate) return false;
        if (dueDateFilter === 'OVERDUE') {
          if (
            !task.dueDate ||
            task.dueDate >= todayIso ||
            task.status === 'COMPLETED'
          ) {
            return false;
          }
        }
        if (dueDateFilter === 'TODAY' && task.dueDate !== todayIso)
          return false;
        if (
          dueDateFilter === 'UPCOMING' &&
          (!task.dueDate || task.dueDate <= todayIso)
        ) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const inName = task.name.toLowerCase().includes(q);
        const inDesc = (task.description || '').toLowerCase().includes(q);
        const inAssignee = assignees.some(a =>
          a.name.toLowerCase().includes(q)
        );
        const projName = task.projectId
          ? projectMap.get(task.projectId)?.name || ''
          : '';
        const inProj = projName.toLowerCase().includes(q);
        const inChecklist = task.checklist.some(c =>
          c.text.toLowerCase().includes(q)
        );
        const inNotes = task.notes.some(n =>
          n.text.toLowerCase().includes(q)
        );
        if (
          !inName &&
          !inDesc &&
          !inAssignee &&
          !inProj &&
          !inChecklist &&
          !inNotes
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    allTasks,
    activeTab,
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    dueDateFilter,
    searchQuery,
    todayIso,
    projectMap,
    currentUserName,
  ]);

  const filteredProjects = useMemo(() => {
    if (!searchQuery.trim()) return allProjects;
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter(p => p.name.toLowerCase().includes(q));
  }, [allProjects, searchQuery]);

  const myTasksCount = useMemo(
    () => allTasks.filter(t => isTaskAssignedToMe(t)).length,
    [allTasks, currentUserName]
  );

  const clearAllFilters = () => {
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setProjectFilter('ALL');
    setAssigneeFilter('ALL');
    setDueDateFilter('ALL');
  };

  // Open Full-Window Add Task Form
  const openAddTaskForm = (defaultProjectId = '') => {
    setShowFabMenu(false);
    setEditingTaskId(null);
    setTaskName('');
    setTaskDescription('');
    setTaskProjectId(defaultProjectId);
    setTaskDueDate('');
    setTaskPriority('MEDIUM');
    setTaskStatus('OPEN');
    setTaskAssignees(
      activeTab === 'MY_TASKS'
        ? [{ id: 'CURRENT_USER', name: currentUserName, type: 'MEMBER' }]
        : []
    );
    setAssigneeSearchQuery('');
    setIsAssigneePickerOpen(false);
    setTaskChecklist([]);
    setNewChecklistText('');
    setTaskNotes([]);
    setNewNoteText('');
    setViewingTaskId(null);
    setIsTaskFormOpen(true);
  };

  // Open Full-Window Edit Task Form
  const openEditTaskForm = (task: ChurchTaskItem) => {
    setShowFabMenu(false);
    setEditingTaskId(task.id);
    setTaskName(task.name);
    setTaskDescription(task.description || '');
    setTaskProjectId(task.projectId || '');
    setTaskDueDate(task.dueDate || '');
    setTaskPriority(task.priority);
    setTaskStatus(task.status);
    setTaskAssignees(getTaskAssignees(task));
    setAssigneeSearchQuery('');
    setIsAssigneePickerOpen(false);
    setTaskChecklist(task.checklist || []);
    setNewChecklistText('');
    setTaskNotes(task.notes || []);
    setNewNoteText('');
    setIsTaskFormOpen(true);
  };

  // Open Full-Window Task Overview Workspace
  const openTaskOverview = (task: ChurchTaskItem) => {
    setShowFabMenu(false);
    setIsTaskFormOpen(false);
    setOverviewChecklistInput('');
    setOverviewNoteInput('');
    setViewingTaskId(task.id);
  };

  const toggleTaskAssignee = (candidate: ChurchTaskAssignee) => {
    setTaskAssignees(prev => {
      const exists = prev.some(a => a.id === candidate.id);
      if (exists) {
        return prev.filter(a => a.id !== candidate.id);
      }
      const cleanName =
        candidate.id === 'CURRENT_USER' ? currentUserName : candidate.name;
      return [...prev, { ...candidate, name: cleanName }];
    });
  };

  const removeTaskAssignee = (id: string) => {
    setTaskAssignees(prev => prev.filter(a => a.id !== id));
  };

  const handleAddChecklistItem = () => {
    const trimmed = newChecklistText.trim();
    if (!trimmed) return;
    setTaskChecklist(prev => [
      ...prev,
      {
        id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        completed: false,
      },
    ]);
    setNewChecklistText('');
  };

  const handleToggleChecklistInModal = (chkId: string) => {
    setTaskChecklist(prev =>
      prev.map(item =>
        item.id === chkId ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleRemoveChecklistInModal = (chkId: string) => {
    setTaskChecklist(prev => prev.filter(item => item.id !== chkId));
  };

  const handleAddNoteItem = () => {
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    setTaskNotes(prev => [
      ...prev,
      {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        createdAt: new Date().toISOString(),
        authorName: currentUserName,
      },
    ]);
    setNewNoteText('');
  };

  const handleRemoveNoteInModal = (noteId: string) => {
    setTaskNotes(prev => prev.filter(n => n.id !== noteId));
  };

  const commitSaveTask = () => {
    const trimmedName = taskName.trim();
    if (!trimmedName) return;

    const finalChecklist = [...taskChecklist];
    if (newChecklistText.trim()) {
      finalChecklist.push({
        id: `chk_${Date.now()}_auto`,
        text: newChecklistText.trim(),
        completed: false,
      });
    }

    const finalNotes = [...taskNotes];
    if (newNoteText.trim()) {
      finalNotes.push({
        id: `note_${Date.now()}_auto`,
        text: newNoteText.trim(),
        createdAt: new Date().toISOString(),
        authorName: currentUserName,
      });
    }

    const primaryAssignee = taskAssignees[0];
    const combinedNames = taskAssignees.map(a => a.name).join(', ');

    if (editingTaskId) {
      const updated = allTasks.map(t =>
        t.id === editingTaskId
          ? {
              ...t,
              name: trimmedName,
              description: taskDescription.trim() || undefined,
              projectId: taskProjectId || undefined,
              dueDate: taskDueDate || undefined,
              priority: taskPriority,
              status: taskStatus,
              assignedToId: primaryAssignee?.id || undefined,
              assignedToName: combinedNames || undefined,
              assignees: taskAssignees,
              checklist: finalChecklist,
              notes: finalNotes,
            }
          : t
      );
      saveTasks(updated);
      setIsTaskFormOpen(false);
      setViewingTaskId(editingTaskId);
    } else {
      const newTask: ChurchTaskItem = {
        id: `task_${Date.now()}`,
        name: trimmedName,
        description: taskDescription.trim() || undefined,
        projectId: taskProjectId || undefined,
        dueDate: taskDueDate || undefined,
        priority: taskPriority,
        status: taskStatus,
        assignedToId: primaryAssignee?.id || undefined,
        assignedToName: combinedNames || undefined,
        assignees: taskAssignees,
        checklist: finalChecklist,
        notes: finalNotes,
        createdAt: new Date().toISOString(),
      };
      saveTasks([newTask, ...allTasks]);
      setIsTaskFormOpen(false);
    }
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskName.trim()) return;
    if (editingTaskId) {
      setConfirmDialog({
        title: 'Save Task Changes?',
        message: `Are you sure you want to save the changes to "${taskName.trim()}"?`,
        confirmLabel: 'Save Changes',
        variant: 'primary',
        onConfirm: () => {
          commitSaveTask();
          setConfirmDialog(null);
        },
      });
    } else {
      commitSaveTask();
    }
  };

  const handleToggleTaskComplete = (taskId: string) => {
    const updated = allTasks.map(t => {
      if (t.id !== taskId) return t;
      const nextStatus: ChurchTaskItem['status'] =
        t.status === 'COMPLETED' ? 'OPEN' : 'COMPLETED';
      return { ...t, status: nextStatus };
    });
    saveTasks(updated);
  };

  const handleChangeTaskStatus = (
    taskId: string,
    nextStatus: ChurchTaskItem['status']
  ) => {
    const updated = allTasks.map(t =>
      t.id === taskId ? { ...t, status: nextStatus } : t
    );
    saveTasks(updated);
  };

  // Board View 6-dot handle pointer drag-and-drop state
  const [draggingBoardTask, setDraggingBoardTask] = useState<{
    taskId: string;
    taskName: string;
    fromStatus: ChurchTaskItem['status'];
    hoverStatus: ChurchTaskItem['status'];
    pointerX: number;
    pointerY: number;
  } | null>(null);

  useEffect(() => {
    if (!draggingBoardTask) return;

    const resolveColumnUnderPoint = (x: number, y: number): ChurchTaskItem['status'] => {
      const cols = document.querySelectorAll<HTMLElement>('[data-board-status-col]');
      for (const col of cols) {
        const rect = col.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          const val = col.getAttribute('data-board-status-col') as ChurchTaskItem['status'] | null;
          if (val) return val;
        }
      }
      return draggingBoardTask.hoverStatus;
    };

    const onMove = (clientX: number, clientY: number) => {
      const nextHover = resolveColumnUnderPoint(clientX, clientY);
      setDraggingBoardTask(prev =>
        prev
          ? {
              ...prev,
              pointerX: clientX,
              pointerY: clientY,
              hoverStatus: nextHover,
            }
          : null
      );
    };

    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        e.preventDefault();
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handleFinishDrag = () => {
      setDraggingBoardTask(current => {
        if (current && current.hoverStatus !== current.fromStatus) {
          handleChangeTaskStatus(current.taskId, current.hoverStatus);
        }
        return null;
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleFinishDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleFinishDrag);
    window.addEventListener('touchcancel', handleFinishDrag);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleFinishDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleFinishDrag);
      window.removeEventListener('touchcancel', handleFinishDrag);
    };
  }, [Boolean(draggingBoardTask)]);

  const requestDeleteTask = (task: ChurchTaskItem) => {
    setConfirmDialog({
      title: 'Delete Task?',
      message: `Are you sure you want to delete "${task.name}"? This action cannot be undone.`,
      confirmLabel: 'Delete Task',
      variant: 'danger',
      onConfirm: () => {
        saveTasks(allTasks.filter(t => t.id !== task.id));
        if (viewingTaskId === task.id) setViewingTaskId(null);
        if (editingTaskId === task.id) setIsTaskFormOpen(false);
        setConfirmDialog(null);
      },
    });
  };

  // Interactive Overview Checklist & Note Handlers
  const handleToggleOverviewChecklist = (taskId: string, chkId: string) => {
    saveTasks(
      allTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              checklist: t.checklist.map(c =>
                c.id === chkId ? { ...c, completed: !c.completed } : c
              ),
            }
          : t
      )
    );
  };

  const handleAddOverviewChecklist = (taskId: string) => {
    const trimmed = overviewChecklistInput.trim();
    if (!trimmed) return;
    saveTasks(
      allTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              checklist: [
                ...t.checklist,
                {
                  id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  text: trimmed,
                  completed: false,
                },
              ],
            }
          : t
      )
    );
    setOverviewChecklistInput('');
  };

  const handleRemoveOverviewChecklist = (taskId: string, chkId: string) => {
    saveTasks(
      allTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              checklist: t.checklist.filter(c => c.id !== chkId),
            }
          : t
      )
    );
  };

  const handleAddOverviewNote = (taskId: string) => {
    const trimmed = overviewNoteInput.trim();
    if (!trimmed) return;
    saveTasks(
      allTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              notes: [
                ...t.notes,
                {
                  id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  text: trimmed,
                  createdAt: new Date().toISOString(),
                  authorName: currentUserName,
                },
              ],
            }
          : t
      )
    );
    setOverviewNoteInput('');
  };

  const handleRemoveOverviewNote = (taskId: string, noteId: string) => {
    saveTasks(
      allTasks.map(t =>
        t.id === taskId
          ? {
              ...t,
              notes: t.notes.filter(n => n.id !== noteId),
            }
          : t
      )
    );
  };

  // Project Modal Handlers (No description/subtitle)
  const openAddProjectModal = () => {
    setShowFabMenu(false);
    setEditingProjectId(null);
    setProjectName('');
    setIsProjectModalOpen(true);
  };

  const openEditProjectModal = (project: ChurchProjectItem) => {
    setShowFabMenu(false);
    setEditingProjectId(project.id);
    setProjectName(project.name);
    setIsProjectModalOpen(true);
  };

  const commitSaveProject = () => {
    const trimmed = projectName.trim();
    if (!trimmed) return;

    if (editingProjectId) {
      const updated = allProjects.map(p =>
        p.id === editingProjectId
          ? {
              ...p,
              name: trimmed,
              description: undefined,
            }
          : p
      );
      saveProjects(updated);
    } else {
      const newProj: ChurchProjectItem = {
        id: `proj_${Date.now()}`,
        name: trimmed,
        createdAt: new Date().toISOString(),
      };
      saveProjects([...allProjects, newProj]);
    }
    setIsProjectModalOpen(false);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) return;
    if (editingProjectId) {
      setConfirmDialog({
        title: 'Save Project Changes?',
        message: `Are you sure you want to update project "${projectName.trim()}"?`,
        confirmLabel: 'Save Changes',
        variant: 'primary',
        onConfirm: () => {
          commitSaveProject();
          setConfirmDialog(null);
        },
      });
    } else {
      commitSaveProject();
    }
  };

  const requestDeleteProject = (project: ChurchProjectItem) => {
    setConfirmDialog({
      title: 'Delete Project?',
      message: `Are you sure you want to delete "${project.name}"? Tasks inside this project will be kept as unlinked tasks.`,
      confirmLabel: 'Delete Project',
      variant: 'danger',
      onConfirm: () => {
        saveProjects(allProjects.filter(p => p.id !== project.id));
        saveTasks(
          allTasks.map(t =>
            t.projectId === project.id ? { ...t, projectId: undefined } : t
          )
        );
        setConfirmDialog(null);
      },
    });
  };

  const renderTaskRow = (task: ChurchTaskItem, hideProjectName = false) => {
    const isCompleted = task.status === 'COMPLETED';
    const proj = task.projectId ? projectMap.get(task.projectId) : undefined;
    const completedChecks = task.checklist.filter(c => c.completed).length;
    const totalChecks = task.checklist.length;
    const assignees = getTaskAssignees(task);
    const isOverdue =
      Boolean(task.dueDate) && task.dueDate! < todayIso && !isCompleted;

    return (
      <div
        key={task.id}
        onClick={() => openTaskOverview(task)}
        className="group flex items-start justify-between gap-3 px-4 py-3.5 bg-white dark:bg-neutral-900 hover:bg-velaza-50/50 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              handleToggleTaskComplete(task.id);
            }}
            aria-label={
              isCompleted ? 'Mark task as open' : 'Mark task as completed'
            }
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors touch-manipulation ${
              isCompleted
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-velaza-300 dark:border-neutral-600 hover:border-velaza-600 dark:hover:border-emerald-400 bg-white dark:bg-neutral-900'
            }`}
          >
            {isCompleted && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            <p
              className={`text-sm font-semibold leading-snug ${
                isCompleted
                  ? 'line-through text-velaza-400 dark:text-neutral-500'
                  : 'text-velaza-900 dark:text-white'
              }`}
            >
              {task.name}
            </p>

            {/* Boxed Status & Priority Badges + Clean Metadata */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-velaza-500 dark:text-neutral-400">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${STATUS_BADGE_CLASSES[task.status]}`}
              >
                {STATUS_LABELS[task.status]}
              </span>

              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${PRIORITY_BADGE_CLASSES[task.priority]}`}
              >
                {PRIORITY_LABELS[task.priority]}
              </span>

              {!hideProjectName && proj && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300">
                  <FolderKanban className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span className="truncate max-w-[140px]">{proj.name}</span>
                </span>
              )}

              {task.dueDate && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] ${
                    isOverdue
                      ? 'text-rose-600 dark:text-rose-400 font-semibold'
                      : 'text-velaza-600 dark:text-neutral-400'
                  }`}
                >
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formatAppDate(task.dueDate)}</span>
                </span>
              )}

              {assignees.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  {assignees.map(a => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 text-[10px] font-semibold text-velaza-700 dark:text-neutral-300"
                    >
                      {a.type === 'TEAM' ? (
                        <Users className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      ) : (
                        <User className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      )}
                      <span className="truncate max-w-[110px]">{a.name}</span>
                    </span>
                  ))}
                </div>
              )}

              {totalChecks > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-velaza-600 dark:text-neutral-400">
                  <CheckSquare className="w-3 h-3 text-emerald-600 shrink-0" />
                  <span>
                    {completedChecks}/{totalChecks}
                  </span>
                </span>
              )}

              {task.notes.length > 0 && (
                <span className="text-[11px] text-velaza-500 dark:text-neutral-400">
                  · {task.notes.length}{' '}
                  {task.notes.length === 1 ? 'note' : 'notes'}
                </span>
              )}
            </div>
          </div>
        </div>

        <div
          className="flex items-center gap-1 shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <ActionMenu
            items={[
              {
                label: 'Edit Task',
                icon: Edit3,
                onClick: () => openEditTaskForm(task),
              },
              {
                label: 'Delete Task',
                icon: Trash2,
                variant: 'danger',
                skipConfirm: true,
                onClick: () => requestDeleteTask(task),
              },
            ]}
          />
        </div>
      </div>
    );
  };

  const viewingTask = useMemo(
    () => (viewingTaskId ? allTasks.find(t => t.id === viewingTaskId) || null : null),
    [allTasks, viewingTaskId]
  );

  return (
    <div className="space-y-4 sm:space-y-5 relative pb-24">
      {/* ==================================================================== */}
      {/* FULL-WINDOW ADD / EDIT TASK WORKSPACE (Does not cover mobile header) */}
      {/* ==================================================================== */}
      {isTaskFormOpen ? (
        <div className="space-y-4 pb-24 animate-fade-in">
          {/* Standalone Back Button matching Pastoral Care & New Member Forms */}
          <div>
            <button
              type="button"
              onClick={() => setIsTaskFormOpen(false)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Tasks</span>
            </button>
          </div>

          <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs">
            <form
              onSubmit={handleSaveTask}
              data-skip-global-confirm="true"
              className="space-y-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-velaza-100 dark:border-neutral-800 pb-3.5">
                <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white tracking-tight truncate">
                  {editingTaskId ? 'Edit Task' : 'New Task'}
                </h2>
              </div>

              {/* Two-Column Desktop Layout (Left: Core Details & Assignees, Right: Checklist & Notes) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                {/* Left Column: Task Details, Schedule, Priority/Status & Assignees */}
                <div className="space-y-4 p-4 rounded-2xl bg-velaza-50/40 dark:bg-neutral-800/30 border border-velaza-200/70 dark:border-neutral-800">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Task Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={taskName}
                      onChange={e => setTaskName(e.target.value)}
                      placeholder="What needs to be done?"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={taskDescription}
                      onChange={e => setTaskDescription(e.target.value)}
                      placeholder="Optional details or instructions..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 resize-y"
                    />
                  </div>

                  {/* Side-by-Side Row 1: Due Date & Project */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Due Date
                      </label>
                      <CustomDatePicker
                        value={taskDueDate}
                        onChange={setTaskDueDate}
                        placeholder="DD/MM/YYYY"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Project
                      </label>
                      <CustomSelect
                        value={taskProjectId}
                        onChange={setTaskProjectId}
                        options={[
                          { value: '', label: 'No Project' },
                          ...allProjects.map(p => ({
                            value: p.id,
                            label: p.name,
                          })),
                        ]}
                      />
                    </div>
                  </div>

                  {/* Side-by-Side Row 2: Priority & Status */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Priority
                      </label>
                      <CustomSelect
                        value={taskPriority}
                        onChange={val =>
                          setTaskPriority(val as ChurchTaskItem['priority'])
                        }
                        options={[
                          { value: 'LOW', label: 'Low' },
                          { value: 'MEDIUM', label: 'Medium' },
                          { value: 'HIGH', label: 'High' },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Status
                      </label>
                      <CustomSelect
                        value={taskStatus}
                        onChange={val =>
                          setTaskStatus(val as ChurchTaskItem['status'])
                        }
                        options={[
                          { value: 'OPEN', label: 'Open' },
                          { value: 'IN_PROGRESS', label: 'In Progress' },
                          { value: 'COMPLETED', label: 'Completed' },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Multi-Select Assigned To (Members & Teams Only, Pin Chips) */}
                  <div ref={assigneeDropdownRef} className="relative">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Assigned To (Members &amp; Teams)
                    </label>

                    <div
                      onClick={() => setIsAssigneePickerOpen(true)}
                      className="min-h-[42px] w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex flex-wrap items-center gap-1.5 cursor-text"
                    >
                      {taskAssignees.map(assignee => (
                        <span
                          key={assignee.id}
                          onClick={e => e.stopPropagation()}
                          className={`inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-bold border ${
                            assignee.type === 'TEAM'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-velaza-50 text-velaza-800 border-velaza-200 dark:bg-neutral-800 dark:text-white dark:border-neutral-700 shadow-2xs'
                          }`}
                        >
                          {assignee.type === 'TEAM' ? (
                            <Users className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <User className="w-3 h-3 text-emerald-600 shrink-0" />
                          )}
                          <span>{assignee.name}</span>
                          <button
                            type="button"
                            onClick={() => removeTaskAssignee(assignee.id)}
                            className="p-0.5 rounded-full hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-400 hover:text-rose-600 transition-colors"
                            aria-label={`Remove ${assignee.name}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}

                      <input
                        type="text"
                        value={assigneeSearchQuery}
                        onChange={e => {
                          setAssigneeSearchQuery(e.target.value);
                          setIsAssigneePickerOpen(true);
                        }}
                        onFocus={() => setIsAssigneePickerOpen(true)}
                        placeholder={
                          taskAssignees.length === 0
                            ? 'Select members or ministry teams...'
                            : 'Add more...'
                        }
                        className="flex-1 min-w-[140px] bg-transparent text-xs sm:text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none"
                      />
                    </div>

                    {isAssigneePickerOpen && (
                      <div className="mt-1.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-xl p-2 max-h-60 overflow-y-auto space-y-2 z-30">
                        {filteredAssigneeCandidates.some(
                          c => c.type === 'TEAM'
                        ) && (
                          <div>
                            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-neutral-500">
                              Ministry Teams
                            </p>
                            <div className="space-y-0.5">
                              {filteredAssigneeCandidates
                                .filter(c => c.type === 'TEAM')
                                .map(teamItem => {
                                  const selected = taskAssignees.some(
                                    a => a.id === teamItem.id
                                  );
                                  return (
                                    <button
                                      key={teamItem.id}
                                      type="button"
                                      onClick={() =>
                                        toggleTaskAssignee(teamItem)
                                      }
                                      className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left text-xs font-semibold transition-colors ${
                                        selected
                                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                          : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 truncate">
                                        <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span className="truncate">
                                          {teamItem.name}
                                        </span>
                                      </span>
                                      {selected && (
                                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      )}
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}

                        {filteredAssigneeCandidates.some(
                          c => c.type === 'MEMBER'
                        ) && (
                          <div>
                            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-neutral-500">
                              Members
                            </p>
                            <div className="space-y-0.5">
                              {filteredAssigneeCandidates
                                .filter(c => c.type === 'MEMBER')
                                .map(memberItem => {
                                  const selected = taskAssignees.some(
                                    a => a.id === memberItem.id
                                  );
                                  return (
                                    <button
                                      key={memberItem.id}
                                      type="button"
                                      onClick={() =>
                                        toggleTaskAssignee(memberItem)
                                      }
                                      className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left text-xs font-semibold transition-colors ${
                                        selected
                                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                          : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 truncate">
                                        <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                        <span className="truncate">
                                          {memberItem.name}
                                        </span>
                                      </span>
                                      {selected && (
                                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      )}
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}

                        {filteredAssigneeCandidates.length === 0 && (
                          <p className="py-4 text-center text-xs text-velaza-400">
                            No matching members or teams found.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Checklist & Notes */}
                <div className="space-y-4 p-4 rounded-2xl bg-velaza-50/40 dark:bg-neutral-800/30 border border-velaza-200/70 dark:border-neutral-800">
                  {/* Checklist with Green + Button */}
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                      Checklist ({taskChecklist.length})
                    </label>

                    {taskChecklist.length > 0 && (
                      <div className="space-y-1.5 mb-2 max-h-48 overflow-y-auto pr-1">
                        {taskChecklist.map(item => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-700"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleChecklistInModal(item.id)
                              }
                              className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                            >
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  item.completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-velaza-300 dark:border-neutral-600 bg-white dark:bg-neutral-900'
                                }`}
                              >
                                {item.completed && (
                                  <Check className="w-3 h-3 stroke-[2.5]" />
                                )}
                              </span>
                              <span
                                className={`text-xs sm:text-sm truncate ${
                                  item.completed
                                    ? 'line-through text-velaza-400 dark:text-neutral-500'
                                    : 'text-velaza-900 dark:text-white'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveChecklistInModal(item.id)
                              }
                              className="p-1 text-velaza-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newChecklistText}
                        onChange={e => setNewChecklistText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChecklistItem();
                          }
                        }}
                        placeholder="Add a checklist item..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddChecklistItem}
                        aria-label="Add checklist item"
                        className="w-9 h-9 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* Notes with Green + Button */}
                  <div className="space-y-2 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                      Notes ({taskNotes.length})
                    </label>

                    {taskNotes.length > 0 && (
                      <div className="space-y-2 mb-2 max-h-48 overflow-y-auto pr-1">
                        {taskNotes.map(note => (
                          <div
                            key={note.id}
                            className="flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-700"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm text-velaza-900 dark:text-white whitespace-pre-wrap">
                                {note.text}
                              </p>
                              <p className="text-[11px] text-velaza-400 dark:text-neutral-500 mt-1">
                                {note.authorName ? `${note.authorName} · ` : ''}
                                {formatAppDate(note.createdAt.slice(0, 10))}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveNoteInModal(note.id)}
                              className="p-1 text-velaza-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-start gap-2">
                      <textarea
                        rows={3}
                        value={newNoteText}
                        onChange={e => setNewNoteText(e.target.value)}
                        placeholder="Write a note..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-emerald-500 resize-y"
                      />
                      <button
                        type="button"
                        onClick={handleAddNoteItem}
                        aria-label="Add note"
                        className="w-9 h-9 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Save Action Bar */}
              <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsTaskFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingTaskId ? 'Save Changes' : 'Save Task'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : viewingTask ? (
        /* ==================================================================== */
        /* FULL-WINDOW TASK OVERVIEW WORKSPACE (Separated Cards Layout)         */
        /* ==================================================================== */
        <div className="space-y-4 pb-24 animate-fade-in">
          {/* Top Header & Task Action Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setViewingTaskId(null)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Tasks</span>
            </button>
            <div className="flex items-center gap-2">
              <MobileDetailTriggerButton
                onClick={() => setIsMobileTaskDetailsOpen(true)}
                label="Details"
              />
              <ActionMenu
                items={[
                  {
                    label: 'Edit Task',
                    icon: Edit3,
                    onClick: () => openEditTaskForm(viewingTask),
                  },
                  {
                    label: 'Delete Task',
                    icon: Trash2,
                    variant: 'danger',
                    skipConfirm: true,
                    onClick: () => requestDeleteTask(viewingTask),
                  },
                ]}
              />
            </div>
          </div>

          {/* Two-Column Task Detail Workspace: Left (Checklist & Notes) | Right (Task Details & Status) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4 min-w-0">
              {/* Task Title Summary Banner */}
              <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2.5">
                <h2 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white tracking-tight">
                  {viewingTask.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${STATUS_BADGE_CLASSES[viewingTask.status]}`}
                  >
                    {STATUS_LABELS[viewingTask.status]}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold border ${PRIORITY_BADGE_CLASSES[viewingTask.priority]}`}
                  >
                    {PRIORITY_LABELS[viewingTask.priority]} Priority
                  </span>
                  {viewingTask.projectId &&
                    projectMap.get(viewingTask.projectId) && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-neutral-200">
                        <FolderKanban className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {projectMap.get(viewingTask.projectId)?.name}
                        </span>
                      </span>
                    )}
                </div>
                {viewingTask.description && (
                  <p className="text-sm text-velaza-700 dark:text-neutral-300 whitespace-pre-wrap pt-2 border-t border-velaza-100 dark:border-neutral-800">
                    {viewingTask.description}
                  </p>
                )}
              </div>

              {/* Interactive Checklist */}
              <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Checklist (
                    {viewingTask.checklist.filter(c => c.completed).length}/
                    {viewingTask.checklist.length})
                  </h3>
                </div>

                {viewingTask.checklist.length > 0 && (
                  <div className="space-y-2">
                    {viewingTask.checklist.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-700"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleOverviewChecklist(viewingTask.id, item.id)
                          }
                          className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              item.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-velaza-300 dark:border-neutral-600 bg-velaza-50 dark:bg-neutral-900'
                            }`}
                          >
                            {item.completed && (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                          </span>
                          <span
                            className={`text-sm ${
                              item.completed
                                ? 'line-through text-velaza-400 dark:text-neutral-500'
                                : 'text-velaza-900 dark:text-white font-medium'
                            }`}
                          >
                            {item.text}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveOverviewChecklist(viewingTask.id, item.id)
                          }
                          className="p-1 text-velaza-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0 cursor-pointer"
                          title="Remove checklist item"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={overviewChecklistInput}
                    onChange={e => setOverviewChecklistInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddOverviewChecklist(viewingTask.id);
                      }
                    }}
                    placeholder="Add a checklist item..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddOverviewChecklist(viewingTask.id)}
                    aria-label="Add checklist item"
                    className="w-10 h-10 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              {/* Interactive Notes */}
              <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Notes ({viewingTask.notes.length})
                </h3>

                {viewingTask.notes.length > 0 && (
                  <div className="space-y-2">
                    {viewingTask.notes.map(note => (
                      <div
                        key={note.id}
                        className="flex items-start justify-between gap-2 px-3.5 py-3 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-700"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-velaza-900 dark:text-white whitespace-pre-wrap">
                            {note.text}
                          </p>
                          <p className="text-[11px] text-velaza-400 dark:text-neutral-500 mt-1">
                            {note.authorName ? `${note.authorName} · ` : ''}
                            {formatAppDate(note.createdAt.slice(0, 10))}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveOverviewNote(viewingTask.id, note.id)
                          }
                          className="p-1 text-velaza-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0 cursor-pointer"
                          title="Delete note"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={overviewNoteInput}
                    onChange={e => setOverviewNoteInput(e.target.value)}
                    placeholder="Add a note..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none resize-y"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddOverviewNote(viewingTask.id)}
                    aria-label="Add note"
                    className="w-10 h-10 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Persistent Task Details Inspector (Desktop) */}
            <aside className="hidden lg:block lg:col-span-4 space-y-4">
              <div className="cfb-hover-card bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                  Task Details
                </h3>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-400 block">
                    Status
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['OPEN', 'IN_PROGRESS', 'COMPLETED'] as const).map(st => {
                      const isSelected = viewingTask.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleChangeTaskStatus(viewingTask.id, st)}
                          className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                              : 'bg-velaza-50/70 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                          }`}
                        >
                          {STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400">Priority</dt>
                    <dd className="font-bold text-velaza-900 dark:text-white">{PRIORITY_LABELS[viewingTask.priority]}</dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400">Due Date</dt>
                    <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">
                      {viewingTask.dueDate ? formatAppDate(viewingTask.dueDate) : 'No due date'}
                    </dd>
                  </div>
                  <div className="py-2 flex items-center justify-between gap-3">
                    <dt className="text-velaza-500 dark:text-neutral-400">Project</dt>
                    <dd className="font-bold text-velaza-900 dark:text-white truncate max-w-[60%]">
                      {(viewingTask.projectId && projectMap.get(viewingTask.projectId)?.name) || 'Unassigned'}
                    </dd>
                  </div>
                </dl>

                {getTaskAssignees(viewingTask).length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-400 block">
                      Assigned To
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {getTaskAssignees(viewingTask).map(a => (
                        <span
                          key={a.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-velaza-50/80 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200"
                        >
                          {a.type === 'TEAM' ? (
                            <Users className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <User className="w-3 h-3 text-emerald-600" />
                          )}
                          <span>{a.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Mobile Slide-Up Bottom Sheet for Task Details */}
          <MobileDetailBottomSheet
            isOpen={isMobileTaskDetailsOpen}
            onClose={() => setIsMobileTaskDetailsOpen(false)}
            title={viewingTask.name}
            subtitle={`${STATUS_LABELS[viewingTask.status]} · ${PRIORITY_LABELS[viewingTask.priority]} Priority`}
            icon={<CheckSquare className="w-4 h-4" />}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-1.5">
                {(['OPEN', 'IN_PROGRESS', 'COMPLETED'] as const).map(st => {
                  const isSelected = viewingTask.status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleChangeTaskStatus(viewingTask.id, st)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                          : 'bg-velaza-50/70 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                      }`}
                    >
                      {STATUS_LABELS[st]}
                    </button>
                  );
                })}
              </div>
              <dl className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500">Due Date</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white tabular-nums">
                    {viewingTask.dueDate ? formatAppDate(viewingTask.dueDate) : 'None'}
                  </dd>
                </div>
                <div className="py-2 flex items-center justify-between gap-3">
                  <dt className="text-velaza-500">Project</dt>
                  <dd className="font-bold text-velaza-900 dark:text-white">
                    {(viewingTask.projectId && projectMap.get(viewingTask.projectId)?.name) || 'None'}
                  </dd>
                </div>
              </dl>
              {getTaskAssignees(viewingTask).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {getTaskAssignees(viewingTask).map(a => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200"
                    >
                      <span>{a.name}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </MobileDetailBottomSheet>
        </div>
      ) : (
        /* ==================================================================== */
        /* MAIN TASKS & PROJECTS DIRECTORY VIEW                                 */
        /* ==================================================================== */
        <>
          {/* Top Header & Unified Toolbar (Expandable Search + Filter Popover + Icon View Switcher) */}
          <div className="hidden lg:flex items-center justify-between gap-2">
            <h1 className="hidden xl:block text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
              Tasks
            </h1>

            <PageTopActions includeThreeDotMenu>
              {/* Expandable Search Toggle Button */}
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(prev => {
                    const next = !prev;
                    if (next) {
                      setTimeout(() => searchInputRef.current?.focus(), 40);
                    } else {
                      setSearchQuery('');
                    }
                    return next;
                  });
                }}
                title="Search tasks"
                aria-label="Search tasks"
                className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 touch-manipulation ${
                  isSearchOpen || Boolean(searchQuery)
                    ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
              >
                <Search className="w-4 h-4" />
                {Boolean(searchQuery) && !isSearchOpen && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
                )}
              </button>

              {/* Filter Popover Icon Button (Expands inline on mobile inside Page Options) */}
              {activeTab !== 'PROJECTS' && (
                <div
                  className={isFilterOpen ? 'col-span-2 relative' : 'relative'}
                  ref={filterPopoverRef}
                >
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(prev => !prev)}
                    title="Filter Tasks"
                    aria-label="Filter Tasks"
                    data-mobile-label="Filter Tasks"
                    className={`w-full sm:w-auto relative h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-all shrink-0 touch-manipulation ${
                      isFilterOpen || activeFilterCount > 0
                        ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-500 shadow-xs'
                        : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <Filter
                      className={`w-3.5 h-3.5 ${
                        isFilterOpen || activeFilterCount > 0
                          ? 'text-white'
                          : 'text-emerald-600'
                      }`}
                    />
                    <span>Filter</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[10px] font-mono">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  {isFilterOpen && (
                    <div className="mt-2 w-full sm:absolute sm:z-[85] sm:top-auto sm:right-0 sm:mt-2 sm:w-[340px] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-lg sm:shadow-2xl p-3.5 sm:p-4 space-y-3 animate-fade-in">
                      <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Filter className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs font-bold uppercase tracking-wider text-velaza-800 dark:text-white">
                            Filter Tasks
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {activeFilterCount > 0 && (
                            <button
                              type="button"
                              onClick={clearAllFilters}
                              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Reset
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setIsFilterOpen(false)}
                            className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                              Status
                            </label>
                            <CustomSelect
                              value={statusFilter}
                              onChange={setStatusFilter}
                              options={[
                                { value: 'ALL', label: 'All Statuses' },
                                { value: 'OPEN', label: 'Open' },
                                { value: 'IN_PROGRESS', label: 'In Progress' },
                                { value: 'COMPLETED', label: 'Completed' },
                              ]}
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                              Priority
                            </label>
                            <CustomSelect
                              value={priorityFilter}
                              onChange={setPriorityFilter}
                              options={[
                                { value: 'ALL', label: 'All Priorities' },
                                { value: 'HIGH', label: 'High' },
                                { value: 'MEDIUM', label: 'Medium' },
                                { value: 'LOW', label: 'Low' },
                              ]}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                              Project
                            </label>
                            <CustomSelect
                              value={projectFilter}
                              onChange={setProjectFilter}
                              options={[
                                { value: 'ALL', label: 'All Projects' },
                                { value: 'NONE', label: 'No Project' },
                                ...allProjects.map(p => ({
                                  value: p.id,
                                  label: p.name,
                                })),
                              ]}
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                              Due Date
                            </label>
                            <CustomSelect
                              value={dueDateFilter}
                              onChange={setDueDateFilter}
                              options={[
                                { value: 'ALL', label: 'All Dates' },
                                { value: 'OVERDUE', label: 'Overdue' },
                                { value: 'TODAY', label: 'Due Today' },
                                { value: 'UPCOMING', label: 'Upcoming' },
                                { value: 'NO_DATE', label: 'No Due Date' },
                              ]}
                            />
                          </div>
                        </div>

                        {activeTab === 'ALL_TASKS' && (
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                              Assigned To
                            </label>
                            <CustomSelect
                              value={assigneeFilter}
                              onChange={setAssigneeFilter}
                              options={[
                                { value: 'ALL', label: 'All Assignees' },
                                {
                                  value: 'CURRENT_USER',
                                  label: `${currentUserName} (Me)`,
                                },
                                { value: 'UNASSIGNED', label: 'Unassigned' },
                                ...allAssigneeCandidates
                                  .filter(c => c.id !== 'CURRENT_USER')
                                  .map(c => ({
                                    value: c.id,
                                    label:
                                      c.type === 'TEAM'
                                        ? `Team: ${c.name}`
                                        : c.name,
                                  })),
                              ]}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab !== 'PROJECTS' && (
                <div
                  className="inline-flex items-center p-0.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0"
                  data-keep-menu-open="true"
                >
                  <button
                    type="button"
                    onClick={() => setLayoutView('LIST')}
                    title="List View"
                    aria-label="List View"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      layoutView === 'LIST'
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                        : 'text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutView('BOARD')}
                    title="Board View"
                    aria-label="Board View"
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                      layoutView === 'BOARD'
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                        : 'text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={openAddProjectModal}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>New Project</span>
              </button>

              <button
                type="button"
                onClick={() => openAddTaskForm()}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </PageTopActions>
          </div>

          {/* Expandable Search Input */}
          {(isSearchOpen || Boolean(searchQuery)) && (
            <div className="relative animate-fade-in">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'PROJECTS'
                    ? 'Search projects...'
                    : 'Search tasks, assignees, checklists, or notes...'
                }
                className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 focus:outline-none focus:border-velaza-500"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setIsSearchOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Main Segmented Tabs: Full-Width on Desktop & Mobile matching Pastoral Care & Appointments */}
          <div className="grid grid-cols-3 p-1 bg-velaza-100/80 dark:bg-neutral-900 border border-velaza-200/70 dark:border-neutral-800 rounded-xl gap-1 w-full">
            <button
              type="button"
              onClick={() => setActiveTab('ALL_TASKS')}
              className={`w-full px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-center transition-colors cursor-pointer ${
                activeTab === 'ALL_TASKS'
                  ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                  : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              All Tasks ({allTasks.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('MY_TASKS')}
              className={`w-full px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-center transition-colors cursor-pointer ${
                activeTab === 'MY_TASKS'
                  ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                  : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              My Tasks ({myTasksCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PROJECTS')}
              className={`w-full px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-center transition-colors cursor-pointer ${
                activeTab === 'PROJECTS'
                  ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-2xs'
                  : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
              }`}
            >
              Projects ({allProjects.length})
            </button>
          </div>

          {/* Content Area: ALL TASKS or MY TASKS */}
          {activeTab !== 'PROJECTS' && (
            <>
              {layoutView === 'LIST' ? (
                <div className="bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden divide-y divide-velaza-100 dark:divide-neutral-800">
                  {filteredTasks.length === 0 ? (
                    <div className="py-12 px-4 text-center">
                      <CheckSquare className="w-8 h-8 text-velaza-300 dark:text-neutral-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-velaza-800 dark:text-neutral-200">
                        No tasks found
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddTaskForm()}
                        className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Task</span>
                      </button>
                    </div>
                  ) : (
                    filteredTasks.map(task => renderTaskRow(task))
                  )}
                </div>
              ) : (
                /* BOARD VIEW (With Handle-Locked 6-Dot Drag & Drop Between Columns) */
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative">
                  {(['OPEN', 'IN_PROGRESS', 'COMPLETED'] as const).map(
                    statusKey => {
                      const colTasks = filteredTasks.filter(
                        t => t.status === statusKey
                      );
                      const isHoveredDropTarget =
                        draggingBoardTask &&
                        draggingBoardTask.hoverStatus === statusKey &&
                        draggingBoardTask.fromStatus !== statusKey;
                      return (
                        <div
                          key={statusKey}
                          data-board-status-col={statusKey}
                          className={`bg-white dark:bg-neutral-900 border rounded-2xl p-3.5 flex flex-col gap-3 transition-all ${
                            isHoveredDropTarget
                              ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-50/20 dark:bg-emerald-950/15'
                              : 'border-velaza-200/80 dark:border-neutral-800'
                          }`}
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-velaza-100 dark:border-neutral-800">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${STATUS_BADGE_CLASSES[statusKey]}`}
                            >
                              {STATUS_LABELS[statusKey]}
                            </span>
                            <span className="text-xs font-mono text-velaza-500 dark:text-neutral-400">
                              {colTasks.length}
                            </span>
                          </div>

                          <div className="space-y-2.5 min-h-[120px]">
                            {colTasks.length === 0 ? (
                              <p className="text-xs text-velaza-400 dark:text-neutral-500 py-6 text-center">
                                {isHoveredDropTarget
                                  ? `Drop here to mark ${STATUS_LABELS[statusKey]}`
                                  : `No tasks in ${STATUS_LABELS[statusKey].toLowerCase()}`}
                              </p>
                            ) : (
                              colTasks.map(task => {
                                const proj = task.projectId
                                  ? projectMap.get(task.projectId)
                                  : undefined;
                                const completedChecks = task.checklist.filter(
                                  c => c.completed
                                ).length;
                                const assignees = getTaskAssignees(task);
                                const isBeingDragged =
                                  draggingBoardTask?.taskId === task.id;
                                return (
                                  <div
                                    key={task.id}
                                    onClick={() => {
                                      if (!draggingBoardTask) {
                                        openTaskOverview(task);
                                      }
                                    }}
                                    className={`p-3 rounded-xl border bg-velaza-50/40 dark:bg-neutral-800/40 hover:border-velaza-300 dark:hover:border-neutral-700 cursor-pointer transition-all space-y-2 ${
                                      isBeingDragged
                                        ? 'opacity-40 scale-[0.98] border-emerald-400'
                                        : 'border-velaza-100 dark:border-neutral-800'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-1.5 min-w-0">
                                        <button
                                          type="button"
                                          aria-label="Drag task between status columns"
                                          title="Drag 6-dot handle to move task"
                                          onClick={e => e.stopPropagation()}
                                          onMouseDown={e => {
                                            e.stopPropagation();
                                            e.preventDefault();
                                            setDraggingBoardTask({
                                              taskId: task.id,
                                              taskName: task.name,
                                              fromStatus: task.status,
                                              hoverStatus: task.status,
                                              pointerX: e.clientX,
                                              pointerY: e.clientY,
                                            });
                                          }}
                                          onTouchStart={e => {
                                            e.stopPropagation();
                                            if (e.touches[0]) {
                                              if (typeof navigator !== 'undefined' && navigator.vibrate) {
                                                navigator.vibrate(20);
                                              }
                                              setDraggingBoardTask({
                                                taskId: task.id,
                                                taskName: task.name,
                                                fromStatus: task.status,
                                                hoverStatus: task.status,
                                                pointerX: e.touches[0].clientX,
                                                pointerY: e.touches[0].clientY,
                                              });
                                            }
                                          }}
                                          className="mt-0.5 p-0.5 rounded text-velaza-400 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-grab active:cursor-grabbing touch-none shrink-0"
                                        >
                                          <GripVertical className="w-4 h-4" />
                                        </button>
                                        <p
                                          className={`text-sm font-semibold leading-snug ${
                                            task.status === 'COMPLETED'
                                              ? 'line-through text-velaza-400 dark:text-neutral-500'
                                              : 'text-velaza-900 dark:text-white'
                                          }`}
                                        >
                                          {task.name}
                                        </p>
                                      </div>
                                      <div onClick={e => e.stopPropagation()}>
                                        <ActionMenu
                                          items={[
                                            {
                                              label: 'Edit Task',
                                              icon: Edit3,
                                              onClick: () =>
                                                openEditTaskForm(task),
                                            },
                                            {
                                              label: 'Delete Task',
                                              icon: Trash2,
                                              variant: 'danger',
                                              skipConfirm: true,
                                              onClick: () =>
                                                requestDeleteTask(task),
                                            },
                                          ]}
                                        />
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-velaza-500 dark:text-neutral-400">
                                      <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${PRIORITY_BADGE_CLASSES[task.priority]}`}
                                      >
                                        {PRIORITY_LABELS[task.priority]}
                                      </span>
                                      {proj && (
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300">
                                          {proj.name}
                                        </span>
                                      )}
                                      {task.dueDate && (
                                        <span className="text-[11px]">
                                          {formatAppDate(task.dueDate)}
                                        </span>
                                      )}
                                      {task.checklist.length > 0 && (
                                        <span className="font-mono text-[11px]">
                                          {completedChecks}/
                                          {task.checklist.length}
                                        </span>
                                      )}
                                    </div>

                                    {assignees.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-1">
                                        {assignees.map(a => (
                                          <span
                                            key={a.id}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[10px] font-semibold text-velaza-700 dark:text-neutral-300"
                                          >
                                            {a.type === 'TEAM' ? (
                                              <Users className="w-2.5 h-2.5 text-emerald-600" />
                                            ) : (
                                              <User className="w-2.5 h-2.5 text-emerald-600" />
                                            )}
                                            <span>{a.name}</span>
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    <div
                                      className="pt-1 flex items-center gap-1"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      {(
                                        [
                                          'OPEN',
                                          'IN_PROGRESS',
                                          'COMPLETED',
                                        ] as const
                                      ).map(st => (
                                        <button
                                          key={st}
                                          type="button"
                                          onClick={() =>
                                            handleChangeTaskStatus(task.id, st)
                                          }
                                          className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                                            task.status === st
                                              ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                              : 'text-velaza-500 hover:bg-velaza-100 dark:text-neutral-400 dark:hover:bg-neutral-800'
                                          }`}
                                        >
                                          {STATUS_LABELS[st]}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </>
          )}

          {/* Content Area: PROJECTS TAB (No descriptions/subtitles, 3-dot ActionMenu) */}
          {activeTab === 'PROJECTS' && (
            <div className="space-y-4">
              {filteredProjects.length === 0 ? (
                <div className="bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 rounded-2xl py-12 px-4 text-center">
                  <FolderKanban className="w-8 h-8 text-velaza-300 dark:text-neutral-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-velaza-800 dark:text-neutral-200">
                    No projects yet
                  </p>
                  <button
                    type="button"
                    onClick={openAddProjectModal}
                    className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Project</span>
                  </button>
                </div>
              ) : (
                filteredProjects.map(project => {
                  const projectTasks = allTasks.filter(
                    t => t.projectId === project.id
                  );
                  const completedCount = projectTasks.filter(
                    t => t.status === 'COMPLETED'
                  ).length;
                  const totalCount = projectTasks.length;
                  const progressPct =
                    totalCount > 0
                      ? Math.round((completedCount / totalCount) * 100)
                      : 0;

                  return (
                    <div
                      key={project.id}
                      className="bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 rounded-2xl overflow-hidden"
                    >
                      <div className="p-4 border-b border-velaza-100 dark:border-neutral-800 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-base font-bold text-velaza-900 dark:text-white truncate">
                            {project.name}
                          </h3>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openAddTaskForm(project.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Task</span>
                            </button>
                            <ActionMenu
                              items={[
                                {
                                  label: 'Edit Project',
                                  icon: Edit3,
                                  onClick: () => openEditProjectModal(project),
                                },
                                {
                                  label: 'Delete Project',
                                  icon: Trash2,
                                  variant: 'danger',
                                  skipConfirm: true,
                                  onClick: () => requestDeleteProject(project),
                                },
                              ]}
                            />
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-velaza-600 dark:text-neutral-400">
                            <span>
                              {completedCount} of {totalCount}{' '}
                              {totalCount === 1 ? 'task' : 'tasks'} completed
                            </span>
                            <span className="font-mono font-semibold">
                              {progressPct}%
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-velaza-100 dark:bg-neutral-800 overflow-hidden">
                            <div
                              className="h-full bg-velaza-800 dark:bg-emerald-500 transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Project Tasks List */}
                      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                        {projectTasks.length === 0 ? (
                          <div className="py-6 px-4 text-center text-xs text-velaza-400 dark:text-neutral-500">
                            No tasks in this project yet.
                          </div>
                        ) : (
                          projectTasks.map(task => renderTaskRow(task, true))
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* FLOATING SPEED-DIAL BACKDROP SCRIM (Mobile Only) */}
          <AnimatePresence>
            {showFabMenu && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowFabMenu(false)}
                className="fixed inset-0 z-40 bg-black/25 dark:bg-black/45 backdrop-blur-[2px]"
              />
            )}
          </AnimatePresence>

          {/* MOBILE FLOATING + BUTTON WITH 2 CHOICES (New Task / New Project, same size as Transactions FAB) */}
          <div className="sm:hidden fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3">
            <AnimatePresence>
              {showFabMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 16, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className="flex flex-col items-end gap-2.5 mb-1"
                >
                  {/* Choice 1: New Task */}
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 18, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 14, scale: 0.92 }}
                    transition={{
                      type: 'spring',
                      stiffness: 440,
                      damping: 28,
                      delay: 0.03,
                    }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => openAddTaskForm()}
                    className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-emerald-500/40 dark:border-emerald-500/50 shadow-2xl text-right"
                  >
                    <div>
                      <span className="block text-sm font-extrabold text-emerald-700 dark:text-emerald-300 leading-tight">
                        New Task
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shrink-0">
                      <CheckSquare className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </motion.button>

                  {/* Choice 2: New Project */}
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 14, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.92 }}
                    transition={{
                      type: 'spring',
                      stiffness: 440,
                      damping: 28,
                    }}
                    whileTap={{ scale: 0.96 }}
                    onClick={openAddProjectModal}
                    className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-velaza-300 dark:border-neutral-700 shadow-2xl text-right"
                  >
                    <div>
                      <span className="block text-sm font-extrabold text-velaza-900 dark:text-white leading-tight">
                        New Project
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-velaza-800 dark:bg-neutral-800 text-white flex items-center justify-center shadow-md shrink-0">
                      <FolderKanban className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              onClick={() => setShowFabMenu(prev => !prev)}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-neutral-900 shadow-xl transition-colors cursor-pointer ${
                showFabMenu
                  ? 'bg-neutral-900 dark:bg-neutral-700'
                  : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
              }`}
              title="Add Task or Project"
              aria-label="Add Task or Project"
              aria-expanded={showFabMenu}
            >
              <Plus
                className={`w-6 h-6 stroke-[2.5] transition-transform duration-300 ${
                  showFabMenu ? 'rotate-45' : 'rotate-0'
                }`}
              />
            </motion.button>
          </div>
        </>
      )}

      {/* ADD / EDIT PROJECT MODAL (Portal-Mounted to Eliminate Top Bleed) */}
      {isProjectModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
              <form onSubmit={handleSaveProject} data-skip-global-confirm="true">
                <div className="flex items-center justify-between px-5 py-4 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsProjectModalOpen(false)}
                      className="p-1.5 rounded-lg text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <h2 className="text-base font-bold text-velaza-900 dark:text-white">
                      {editingProjectId ? 'Edit Project' : 'New Project'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="p-1.5 rounded-lg text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <label className="block text-[11px] font-black uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                      Project Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      value={projectName}
                      onChange={e => setProjectName(e.target.value)}
                      placeholder="e.g., Easter Service Preparation"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white placeholder:text-velaza-400 dark:placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-velaza-500/20"
                    />
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-900 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {editingProjectId ? 'Save Changes' : 'Save Project'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* CONFIRMATION DIALOG FOR DELETE & EDIT */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
          <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-4 animate-fade-in">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                    : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-velaza-600 dark:text-neutral-400 leading-relaxed">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow-xs transition-colors ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MinistryPlanner;
