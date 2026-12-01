import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Target, Plus, Edit, Trash2, X, Calendar, CheckCircle2, Clock, AlertTriangle, Flag } from 'lucide-react';

const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];

const TYPE_BADGE_STYLES = {
  daily: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  weekly: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  monthly: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
};

const PRIORITY_STYLES = {
  low: {
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    icon: 'text-emerald-400',
    label: 'Low',
  },
  medium: {
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    icon: 'text-amber-400',
    label: 'Medium',
  },
  high: {
    badge: 'bg-red-500/10 text-red-400 border-red-500/25',
    icon: 'text-red-400',
    label: 'High',
  },
};

const STATUS_BADGE_STYLES = {
  pending: 'bg-gray-500/15 text-gray-300 border-gray-500/30',
  in_progress: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  overdue: 'bg-red-500/15 text-red-400 border-red-500/30',
};

const STATUS_LABELS = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  overdue: 'Overdue',
};

const INITIAL_FORM_STATE = {
  title: '',
  description: '',
  type: 'daily',
  priority: 'medium',
  deadline: '',
  progress: 0,
  status: 'pending',
};

/**
 * Parse a YYYY-MM-DD or ISO date string into a local midnight Date object
 * to avoid UTC timezone off-by-one shifts.
 */
const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const datePart = String(dateStr).split('T')[0];
  const parts = datePart.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
};

const formatDateInputValue = (dateStr) => {
  if (!dateStr) return '';
  const datePart = String(dateStr).split('T')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatDisplayDate = (dateStr) => {
  const date = parseLocalDate(dateStr);
  if (!date) return 'No deadline';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const getDaysUntilDeadline = (dateStr) => {
  const deadline = parseLocalDate(dateStr);
  if (!deadline) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = deadline.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

const isGoalOverdue = (goal) => {
  if (!goal || goal.status === 'completed') return false;
  if (goal.status === 'overdue') return true;
  const diffDays = getDaysUntilDeadline(goal.deadline);
  return diffDays !== null && diffDays < 0;
};

const getEffectiveStatus = (goal) => {
  if (isGoalOverdue(goal)) return 'overdue';
  return goal?.status || 'pending';
};

const getProgressBarColor = (progress) => {
  const value = Number(progress) || 0;
  if (value > 70) return 'bg-emerald-500';
  if (value >= 30) return 'bg-amber-400';
  return 'bg-red-500';
};

const getProgressTextColor = (progress) => {
  const value = Number(progress) || 0;
  if (value > 70) return 'text-emerald-400';
  if (value >= 30) return 'text-amber-400';
  return 'text-red-400';
};

const getDeadlineInfo = (goal) => {
  const diffDays = getDaysUntilDeadline(goal.deadline);
  const completed = goal.status === 'completed';

  if (diffDays === null) {
    return { text: 'No deadline', tone: 'text-gray-400', overdue: false };
  }

  if (completed) {
    return { text: 'Completed', tone: 'text-emerald-400', overdue: false };
  }

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      text: `${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} overdue`,
      tone: 'text-red-400',
      overdue: true,
    };
  }

  if (diffDays === 0) {
    return { text: 'Due today', tone: 'text-amber-400', overdue: false };
  }

  if (diffDays === 1) {
    return { text: 'Due tomorrow', tone: 'text-amber-300', overdue: false };
  }

  return { text: `${diffDays} days left`, tone: 'text-gray-400', overdue: false };
};

const Goals = () => {
  const [goals, setGoals] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    in_progress: 0,
    overdue: 0,
  });
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchGoals = async (activeType = typeFilter, activeStatus = statusFilter) => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (activeType !== 'all') params.type = activeType;
      if (activeStatus !== 'all') params.status = activeStatus;

      const response = await api.get('/goals', { params });
      const payload = response.data;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.goals)
          ? payload.goals
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
      setGoals(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load goals. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/goals/stats');
      const raw = response.data?.stats || response.data || {};
      setStats({
        total: raw.total ?? 0,
        completed: raw.completed ?? 0,
        in_progress: raw.in_progress ?? raw.inProgress ?? 0,
        overdue: raw.overdue ?? 0,
      });
    } catch {
      // Fall back gracefully without breaking the page if stats fail independently
    }
  };

  useEffect(() => {
    fetchGoals(typeFilter, statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, statusFilter]);

  useEffect(() => {
    fetchStats();
  }, []);

  const refreshAll = async () => {
    await Promise.all([fetchGoals(typeFilter, statusFilter), fetchStats()]);
  };

  const openCreateModal = () => {
    setEditingGoal(null);
    setFormData({
      ...INITIAL_FORM_STATE,
      type: typeFilter !== 'all' ? typeFilter : 'daily',
      deadline: formatDateInputValue(new Date()),
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (goal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title || '',
      description: goal.description || '',
      type: goal.type || 'daily',
      priority: goal.priority || 'medium',
      deadline: formatDateInputValue(goal.deadline),
      progress: Number(goal.progress ?? 0),
      status: goal.status || 'pending',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingGoal(null);
    setFormError('');
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'status' && value === 'completed') {
        next.progress = 100;
      }
      if (field === 'progress') {
        const numeric = Math.max(0, Math.min(100, Number(value) || 0));
        next.progress = numeric;
        if (numeric === 100 && prev.status !== 'completed') {
          next.status = 'completed';
        } else if (numeric < 100 && prev.status === 'completed') {
          next.status = 'in_progress';
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('Title is required.');
      return;
    }
    if (!formData.deadline) {
      setFormError('Deadline is required.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      type: formData.type,
      priority: formData.priority,
      deadline: formData.deadline,
      progress: Number(formData.progress),
      status: formData.status,
    };

    try {
      setSubmitting(true);
      setFormError('');
      if (editingGoal) {
        const goalId = editingGoal._id || editingGoal.id;
        await api.put(`/goals/${goalId}`, payload);
      } else {
        await api.post('/goals', payload);
      }
      setIsModalOpen(false);
      setEditingGoal(null);
      await refreshAll();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save goal. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComplete = async (goal) => {
    const goalId = goal._id || goal.id;
    const isCurrentlyCompleted = goal.status === 'completed';
    const updatedPayload = {
      title: goal.title,
      description: goal.description || '',
      type: goal.type || 'daily',
      priority: goal.priority || 'medium',
      deadline: formatDateInputValue(goal.deadline),
      status: isCurrentlyCompleted ? 'in_progress' : 'completed',
      progress: isCurrentlyCompleted ? (Number(goal.progress) === 100 ? 50 : Number(goal.progress) || 0) : 100,
    };

    try {
      setTogglingId(goalId);
      await api.put(`/goals/${goalId}`, updatedPayload);
      await refreshAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update goal status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const goalId = deleteTarget._id || deleteTarget.id;
    try {
      setDeleting(true);
      await api.delete(`/goals/${goalId}`);
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete goal.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // Sort goals by deadline ascending, then group into logical sections
  const sortedGoals = [...goals].sort((a, b) => {
    const dateA = parseLocalDate(a.deadline)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    const dateB = parseLocalDate(b.deadline)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return dateA - dateB;
  });

  const overdueGoals = sortedGoals.filter((g) => getEffectiveStatus(g) === 'overdue');
  const activeGoals = sortedGoals.filter((g) => {
    const eff = getEffectiveStatus(g);
    return eff === 'pending' || eff === 'in_progress';
  });
  const completedGoals = sortedGoals.filter((g) => getEffectiveStatus(g) === 'completed');

  const sections = [
    {
      key: 'overdue',
      title: 'Overdue',
      accent: 'text-red-400',
      badge: 'bg-red-500/15 text-red-400 border-red-500/30',
      items: overdueGoals,
    },
    {
      key: 'active',
      title: 'Active & Upcoming',
      accent: 'text-primary-400',
      badge: 'bg-primary-500/15 text-primary-300 border-primary-500/30',
      items: activeGoals,
    },
    {
      key: 'completed',
      title: 'Completed',
      accent: 'text-emerald-400',
      badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      items: completedGoals,
    },
  ].filter((section) => section.items.length > 0);

  const renderGoalCard = (goal) => {
    const goalId = goal._id || goal.id;
    const effectiveStatus = getEffectiveStatus(goal);
    const overdue = effectiveStatus === 'overdue';
    const completed = effectiveStatus === 'completed';
    const progress = completed ? 100 : Math.max(0, Math.min(100, Number(goal.progress) || 0));
    const priorityMeta = PRIORITY_STYLES[goal.priority] || PRIORITY_STYLES.medium;
    const typeStyle = TYPE_BADGE_STYLES[goal.type] || TYPE_BADGE_STYLES.daily;
    const statusStyle = STATUS_BADGE_STYLES[effectiveStatus] || STATUS_BADGE_STYLES.pending;
    const deadlineInfo = getDeadlineInfo(goal);
    const isToggling = togglingId === goalId;

    return (
      <div
        key={goalId}
        className={`glass-card p-5 flex flex-col justify-between transition-all duration-300 ${
          overdue
            ? 'border-red-500/50 bg-red-950/15 hover:border-red-400/70 shadow-lg shadow-red-500/5'
            : completed
              ? 'border-emerald-500/25 hover:border-emerald-500/40'
              : 'hover:border-primary-500/40'
        }`}
      >
        <div>
          {/* Top badges row */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${typeStyle}`}
              >
                {goal.type || 'daily'}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${priorityMeta.badge}`}
              >
                <Flag className={`w-3 h-3 ${priorityMeta.icon}`} />
                {priorityMeta.label}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusStyle}`}
            >
              {overdue && <AlertTriangle className="w-3 h-3" />}
              {completed && <CheckCircle2 className="w-3 h-3" />}
              {STATUS_LABELS[effectiveStatus] || effectiveStatus}
            </span>
          </div>

          {/* Title & Description */}
          <h3
            className={`text-lg font-semibold leading-snug mb-1.5 ${
              completed ? 'text-gray-300 line-through decoration-emerald-500/60' : 'text-gray-100'
            }`}
          >
            {goal.title}
          </h3>
          {goal.description && (
            <p className="text-sm text-gray-400 line-clamp-2 mb-4">{goal.description}</p>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {/* Deadline & Countdown */}
          <div
            className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl border ${
              overdue
                ? 'bg-red-500/10 border-red-500/30 text-red-300'
                : 'bg-dark-800/60 border-dark-700/60 text-gray-300'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Calendar className={`w-3.5 h-3.5 ${overdue ? 'text-red-400' : 'text-gray-400'}`} />
              <span>{formatDisplayDate(goal.deadline)}</span>
            </div>
            <div className={`flex items-center gap-1 font-medium ${deadlineInfo.tone}`}>
              {overdue ? (
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              <span>{deadlineInfo.text}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-400 font-medium">Progress</span>
              <span className={`font-semibold ${getProgressTextColor(progress)}`}>{progress}%</span>
            </div>
            <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden border border-dark-700/50">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(progress)}`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-dark-700/50">
            <button
              type="button"
              onClick={() => handleToggleComplete(goal)}
              disabled={isToggling}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 disabled:opacity-50 ${
                completed
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                  : 'bg-dark-800 text-gray-300 border border-dark-600/50 hover:text-emerald-300 hover:border-emerald-500/40 hover:bg-emerald-500/10'
              }`}
              title={completed ? 'Reopen goal' : 'Mark as completed'}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isToggling ? 'Updating...' : completed ? 'Completed' : 'Mark Complete'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openEditModal(goal)}
                className="p-2 rounded-lg bg-dark-800/80 text-gray-400 hover:text-primary-400 hover:bg-dark-700 border border-dark-700/50 transition-colors"
                title="Edit goal"
                aria-label={`Edit ${goal.title}`}
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(goal)}
                className="p-2 rounded-lg bg-dark-800/80 text-gray-400 hover:text-red-400 hover:bg-red-500/10 border border-dark-700/50 hover:border-red-500/30 transition-colors"
                title="Delete goal"
                aria-label={`Delete ${goal.title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-dark-950 text-gray-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30">
              <Target className="w-7 h-7 text-primary-400" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold gradient-text">Goal Tracker</h1>
              <p className="text-sm text-gray-400 mt-0.5">
                Plan, track, and hit your daily, weekly, and monthly milestones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="btn-primary inline-flex items-center justify-center gap-2 self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Add Goal</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Total Goals</span>
              <Target className="w-5 h-5 text-primary-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-gray-100 mt-2">{stats.total}</p>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Completed</span>
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-emerald-400 mt-2">{stats.completed}</p>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">In Progress</span>
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-blue-400 mt-2">{stats.in_progress}</p>
          </div>

          <div className="stat-card">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Overdue</span>
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-red-400 mt-2">{stats.overdue}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="glass-card p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Type Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 mr-1">
              Type:
            </span>
            {TYPE_OPTIONS.map((option) => {
              const active = typeFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTypeFilter(option.value)}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? 'bg-primary-500 text-white shadow-md shadow-primary-500/25'
                      : 'bg-dark-800/70 text-gray-400 hover:text-gray-100 hover:bg-dark-700/70 border border-dark-700/50'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 mr-1">
              Status:
            </span>
            {STATUS_OPTIONS.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStatusFilter(option.value)}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    active
                      ? option.value === 'overdue'
                        ? 'bg-red-500 text-white shadow-md shadow-red-500/25'
                        : 'bg-accent-600 text-white shadow-md shadow-accent-500/25'
                      : 'bg-dark-800/70 text-gray-400 hover:text-gray-100 hover:bg-dark-700/70 border border-dark-700/50'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="glass-card border-red-500/40 bg-red-500/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-red-300 text-sm">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-red-300 hover:text-white"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Goals List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((item) => (
              <div key={item} className="glass-card p-5 h-60 animate-pulse space-y-4">
                <div className="flex justify-between">
                  <div className="h-5 w-24 bg-dark-800 rounded-full" />
                  <div className="h-5 w-20 bg-dark-800 rounded-full" />
                </div>
                <div className="h-6 w-3/4 bg-dark-800 rounded-lg" />
                <div className="h-4 w-full bg-dark-800 rounded-lg" />
                <div className="h-2 w-full bg-dark-800 rounded-full mt-auto" />
              </div>
            ))}
          </div>
        ) : sortedGoals.length === 0 ? (
          <div className="glass-card p-12 text-center flex flex-col items-center justify-center">
            <div className="p-4 rounded-2xl bg-dark-800/80 border border-dark-700/60 mb-4">
              <Target className="w-10 h-10 text-primary-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-100 mb-2">No goals found</h2>
            <p className="text-sm text-gray-400 max-w-md mb-6">
              {typeFilter !== 'all' || statusFilter !== 'all'
                ? 'No goals match your current filters. Try clearing filters or create a new goal.'
                : 'Start tracking your developer milestones by creating your first daily, weekly, or monthly goal.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {(typeFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('all');
                    setStatusFilter('all');
                  }}
                  className="btn-secondary"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-primary inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add Goal</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {sections.map((section) => (
              <section key={section.key} className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <h2 className={`text-lg font-semibold ${section.accent}`}>{section.title}</h2>
                  <span
                    className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${section.badge}`}
                  >
                    {section.items.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {section.items.map(renderGoalCard)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Goal Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div className="glass-card w-full max-w-lg border-dark-600/60 bg-dark-900 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-dark-700/60">
              <div className="flex items-center gap-2.5">
                <Target className="w-5 h-5 text-primary-400" />
                <h2 id="goal-modal-title" className="text-lg font-semibold text-gray-100">
                  {editingGoal ? 'Edit Goal' : 'Add New Goal'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-dark-800 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label htmlFor="goal-title" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Title <span className="text-red-400">*</span>
                </label>
                <input
                  id="goal-title"
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => handleFormChange('title', e.target.value)}
                  placeholder="e.g., Ship authentication module"
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="goal-description"
                  className="block text-sm font-medium text-gray-300 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="goal-description"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => handleFormChange('description', e.target.value)}
                  placeholder="Optional notes, deliverables, or acceptance criteria..."
                  className="input-field resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="goal-type" className="block text-sm font-medium text-gray-300 mb-1.5">
                    Type
                  </label>
                  <select
                    id="goal-type"
                    value={formData.type}
                    onChange={(e) => handleFormChange('type', e.target.value)}
                    className="input-field"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="goal-priority"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="goal-priority"
                    value={formData.priority}
                    onChange={(e) => handleFormChange('priority', e.target.value)}
                    className="input-field"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="goal-deadline"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Deadline <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="goal-deadline"
                    type="date"
                    required
                    value={formData.deadline}
                    onChange={(e) => handleFormChange('deadline', e.target.value)}
                    className="input-field"
                  />
                </div>

                <div>
                  <label
                    htmlFor="goal-status"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="goal-status"
                    value={formData.status}
                    onChange={(e) => handleFormChange('status', e.target.value)}
                    className="input-field"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    {editingGoal?.status === 'overdue' && <option value="overdue">Overdue</option>}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="goal-progress" className="text-sm font-medium text-gray-300">
                    Progress
                  </label>
                  <span className={`text-sm font-semibold ${getProgressTextColor(formData.progress)}`}>
                    {formData.progress}%
                  </span>
                </div>
                <input
                  id="goal-progress"
                  type="range"
                  min="0"
                  max="100"
                  value={formData.progress}
                  onChange={(e) => handleFormChange('progress', e.target.value)}
                  className="w-full accent-primary-500 cursor-pointer"
                />
                <div className="w-full h-1.5 bg-dark-800 rounded-full overflow-hidden mt-1.5">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${getProgressBarColor(formData.progress)}`}
                    style={{ width: `${formData.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-700/60">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Saving...' : editingGoal ? 'Save Changes' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="glass-card w-full max-w-md border-red-500/30 bg-dark-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30">
                <Trash2 className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 id="delete-modal-title" className="text-lg font-semibold text-gray-100">
                  Delete Goal
                </h3>
                <p className="text-xs text-gray-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-gray-300">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-white">"{deleteTarget.title}"</span>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 px-6 rounded-xl transition-all duration-200 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Goals;
