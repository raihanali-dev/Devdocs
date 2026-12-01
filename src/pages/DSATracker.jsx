import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { Code2, Plus, Search, Filter, Edit, Trash2, ExternalLink, X, Clock } from 'lucide-react';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const TOPICS = [
  'Array',
  'Linked List',
  'Stack',
  'Queue',
  'Tree',
  'Graph',
  'Dynamic Programming',
  'Greedy',
  'Backtracking',
  'Binary Search',
  'Sorting',
  'Hashing',
  'String',
  'Math',
  'Bit Manipulation',
  'Heap',
  'Trie',
  'Two Pointers',
  'Sliding Window',
  'Other',
];

const PLATFORMS = ['LeetCode', 'HackerRank', 'CodeForces', 'GeeksForGeeks', 'Other'];

const DIFFICULTY_STYLES = {
  Easy: {
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-400',
    statBorder: 'border-emerald-500/20 hover:border-emerald-500/40',
    statText: 'text-emerald-400',
  },
  Medium: {
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
    statBorder: 'border-amber-500/20 hover:border-amber-500/40',
    statText: 'text-amber-400',
  },
  Hard: {
    badge: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    dot: 'bg-rose-400',
    statBorder: 'border-rose-500/20 hover:border-rose-500/40',
    statText: 'text-rose-400',
  },
};

const INITIAL_FORM_STATE = {
  name: '',
  difficulty: 'Medium',
  topic: 'Array',
  platform: 'LeetCode',
  link: '',
  notes: '',
  timeSpent: '',
};

const extractProblemsList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.problems)) return payload.problems;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const computeStats = (list) => {
  return list.reduce(
    (acc, item) => {
      acc.total += 1;
      if (item.difficulty === 'Easy') acc.easy += 1;
      else if (item.difficulty === 'Medium') acc.medium += 1;
      else if (item.difficulty === 'Hard') acc.hard += 1;
      return acc;
    },
    { total: 0, easy: 0, medium: 0, hard: 0 }
  );
};

const normalizeStatsPayload = (statsPayload) => {
  if (!statsPayload || typeof statsPayload !== 'object') return null;
  const easy = statsPayload.easy ?? statsPayload.Easy ?? 0;
  const medium = statsPayload.medium ?? statsPayload.Medium ?? 0;
  const hard = statsPayload.hard ?? statsPayload.Hard ?? 0;
  const total = statsPayload.total ?? statsPayload.totalSolved ?? easy + medium + hard;
  return { total, easy, medium, hard };
};

const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatTimeSpent = (minutes) => {
  const mins = Number(minutes);
  if (!mins || mins <= 0) return '—';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
};

const isSafeHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const DSATracker = () => {
  const [problems, setProblems] = useState([]);
  const [stats, setStats] = useState({ total: 0, easy: 0, medium: 0, hard: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Add / Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProblem, setEditingProblem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Refresh trigger after mutations
  const [refreshTick, setRefreshTick] = useState(0);

  const hasActiveFilters =
    difficultyFilter !== 'All' || topicFilter !== 'All' || searchInput.trim() !== '';

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch problems with query params
  useEffect(() => {
    let isMounted = true;

    const fetchProblems = async () => {
      setLoading(true);
      setError('');

      try {
        const params = {};
        if (difficultyFilter !== 'All') params.difficulty = difficultyFilter;
        if (topicFilter !== 'All') params.topic = topicFilter;
        if (debouncedSearch) params.search = debouncedSearch;

        const { data } = await api.get('/problems', { params });
        if (!isMounted) return;

        const list = extractProblemsList(data);
        setProblems(list);

        const apiStats = normalizeStatsPayload(data?.stats);
        if (apiStats) {
          setStats(apiStats);
        } else if (
          difficultyFilter === 'All' &&
          topicFilter === 'All' &&
          !debouncedSearch
        ) {
          setStats(computeStats(list));
        } else {
          // Ensure overall stats stay accurate even when filters are active
          try {
            const allRes = await api.get('/problems');
            if (!isMounted) return;
            const allList = extractProblemsList(allRes.data);
            setStats(computeStats(allList));
          } catch {
            // Keep existing stats if secondary lookup fails
          }
        }
      } catch (err) {
        if (!isMounted) return;
        setError(
          err.response?.data?.message ||
            'Failed to load DSA problems. Please try again.'
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProblems();

    return () => {
      isMounted = false;
    };
  }, [difficultyFilter, topicFilter, debouncedSearch, refreshTick]);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
      } else if (isModalOpen && !submitting) {
        setIsModalOpen(false);
        setEditingProblem(null);
        setFormErrors({});
        setSubmitError('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, submitting, deleteTarget, deleting]);

  const clearFilters = () => {
    setDifficultyFilter('All');
    setTopicFilter('All');
    setSearchInput('');
    setDebouncedSearch('');
  };

  const openAddModal = () => {
    setEditingProblem(null);
    setFormData(INITIAL_FORM_STATE);
    setFormErrors({});
    setSubmitError('');
    setIsModalOpen(true);
  };

  const openEditModal = (problem) => {
    setEditingProblem(problem);
    setFormData({
      name: problem.name || '',
      difficulty: problem.difficulty || 'Medium',
      topic: problem.topic || 'Array',
      platform: problem.platform || 'LeetCode',
      link: problem.link || '',
      notes: problem.notes || '',
      timeSpent:
        problem.timeSpent !== undefined && problem.timeSpent !== null && problem.timeSpent !== 0
          ? String(problem.timeSpent)
          : '',
    });
    setFormErrors({});
    setSubmitError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingProblem(null);
    setFormErrors({});
    setSubmitError('');
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Problem name is required.';
    } else if (formData.name.trim().length > 150) {
      errors.name = 'Problem name must be 150 characters or fewer.';
    }

    if (!DIFFICULTIES.includes(formData.difficulty)) {
      errors.difficulty = 'Please select a valid difficulty.';
    }

    if (!TOPICS.includes(formData.topic)) {
      errors.topic = 'Please select a valid topic.';
    }

    if (!PLATFORMS.includes(formData.platform)) {
      errors.platform = 'Please select a valid platform.';
    }

    const trimmedLink = formData.link.trim();
    if (trimmedLink && !isSafeHttpUrl(trimmedLink)) {
      errors.link = 'Please enter a valid URL starting with http:// or https://.';
    }

    if (formData.timeSpent !== '') {
      const minutes = Number(formData.timeSpent);
      if (Number.isNaN(minutes) || minutes < 0) {
        errors.timeSpent = 'Time spent must be 0 or more minutes.';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setSubmitError('');

    const payload = {
      name: formData.name.trim(),
      difficulty: formData.difficulty,
      topic: formData.topic,
      platform: formData.platform,
      link: formData.link.trim(),
      notes: formData.notes.trim(),
      timeSpent: formData.timeSpent === '' ? 0 : Math.round(Number(formData.timeSpent)),
    };

    try {
      if (editingProblem) {
        const targetId = editingProblem._id || editingProblem.id;
        await api.put(`/problems/${targetId}`, payload);
      } else {
        await api.post('/problems', payload);
      }
      setIsModalOpen(false);
      setEditingProblem(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          `Failed to ${editingProblem ? 'update' : 'create'} problem. Please try again.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const targetId = deleteTarget._id || deleteTarget.id;
      await api.delete(`/problems/${targetId}`);
      setDeleteTarget(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete problem. Please try again.'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-600/25 to-accent-500/25 border border-primary-500/30 flex items-center justify-center shadow-lg shadow-primary-500/10 shrink-0">
            <Code2 className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-100">
              DSA Tracker
            </h2>
            <p className="text-sm text-gray-400 mt-0.5">
              Log solved algorithms, track patterns, and review your progress.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="btn-primary inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Add Problem</span>
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4 sm:p-5 border-primary-500/20 hover:border-primary-500/40 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Total Solved
            </span>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary-500/15 text-primary-300 border border-primary-500/30">
              All
            </span>
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-gray-100 mt-2">
            {stats.total}
          </p>
        </div>

        {DIFFICULTIES.map((level) => {
          const style = DIFFICULTY_STYLES[level];
          const count = stats[level.toLowerCase()] ?? 0;

          return (
            <div
              key={level}
              className={`glass-card p-4 sm:p-5 transition-all duration-300 ${style.statBorder}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  {level}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${style.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                  {level}
                </span>
              </div>
              <p className={`text-2xl sm:text-3xl font-bold mt-2 ${style.statText}`}>
                {count}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
          <Filter className="w-3.5 h-3.5 text-primary-400" />
          <span>Filter Problems</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="relative lg:col-span-5">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by problem name..."
              aria-label="Search problem name"
              className="input-field pl-10 py-2.5 text-sm"
            />
          </div>

          {/* Difficulty Filter */}
          <div className="lg:col-span-2">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Filter by difficulty"
              className="input-field py-2.5 text-sm cursor-pointer"
            >
              <option value="All" className="bg-dark-900 text-gray-100">
                All Difficulties
              </option>
              {DIFFICULTIES.map((diff) => (
                <option key={diff} value={diff} className="bg-dark-900 text-gray-100">
                  {diff}
                </option>
              ))}
            </select>
          </div>

          {/* Topic Filter */}
          <div className="lg:col-span-3">
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by topic"
              className="input-field py-2.5 text-sm cursor-pointer"
            >
              <option value="All" className="bg-dark-900 text-gray-100">
                All Topics
              </option>
              {TOPICS.map((topic) => (
                <option key={topic} value={topic} className="bg-dark-900 text-gray-100">
                  {topic}
                </option>
              ))}
            </select>
          </div>

          {/* Clear Filters */}
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="btn-secondary w-full py-2.5 px-4 text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <X className="w-4 h-4" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="glass-card border-rose-500/30 bg-rose-500/10 px-4 py-3 flex items-center justify-between gap-3 text-sm text-rose-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-rose-500/20 transition-colors"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Problem List / Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="py-16 px-4 flex flex-col items-center justify-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500" />
            <p className="text-sm text-gray-400">Loading solved problems...</p>
          </div>
        ) : problems.length === 0 ? (
          <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
            <div className="relative mb-5">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30 flex items-center justify-center">
                <Code2 className="w-10 h-10 text-primary-400" />
              </div>
              <div className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-dark-900 border border-dark-700 flex items-center justify-center">
                {hasActiveFilters ? (
                  <Search className="w-4 h-4 text-amber-400" />
                ) : (
                  <Plus className="w-4 h-4 text-emerald-400" />
                )}
              </div>
            </div>

            <h3 className="text-lg font-semibold text-gray-100">
              {hasActiveFilters ? 'No matching problems found' : 'No DSA problems tracked yet'}
            </h3>
            <p className="text-sm text-gray-400 max-w-md mt-1.5">
              {hasActiveFilters
                ? 'Try adjusting your difficulty, topic, or search keywords to find what you are looking for.'
                : 'Start building your problem-solving log by adding your first LeetCode, CodeForces, or HackerRank problem.'}
            </p>

            <div className="mt-6">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-secondary inline-flex items-center gap-2 text-sm"
                >
                  <X className="w-4 h-4" />
                  <span>Clear Filters</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="btn-primary inline-flex items-center gap-2 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Your First Problem</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-dark-700/60 bg-dark-900/60 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    <th className="py-3.5 px-5">Name</th>
                    <th className="py-3.5 px-4">Difficulty</th>
                    <th className="py-3.5 px-4">Topic</th>
                    <th className="py-3.5 px-4">Platform</th>
                    <th className="py-3.5 px-4">Date Solved</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-700/40">
                  {problems.map((problem) => {
                    const diffStyle =
                      DIFFICULTY_STYLES[problem.difficulty] || DIFFICULTY_STYLES.Medium;
                    const validLink = isSafeHttpUrl(problem.link);

                    return (
                      <tr
                        key={problem._id}
                        className="hover:bg-dark-800/35 transition-colors group"
                      >
                        <td className="py-4 px-5 max-w-xs">
                          <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-gray-100 truncate">
                                  {problem.name}
                                </span>
                                {validLink && (
                                  <a
                                    href={problem.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open problem link"
                                    aria-label={`Open ${problem.name} link`}
                                    className="text-gray-400 hover:text-primary-400 transition-colors shrink-0"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                              {(problem.notes || Number(problem.timeSpent) > 0) && (
                                <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                                  {Number(problem.timeSpent) > 0 && (
                                    <span className="inline-flex items-center gap-1 text-gray-400 shrink-0">
                                      <Clock className="w-3 h-3 text-accent-400" />
                                      {formatTimeSpent(problem.timeSpent)}
                                    </span>
                                  )}
                                  {problem.notes && (
                                    <span className="truncate text-gray-500">
                                      {problem.notes}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border ${diffStyle.badge}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${diffStyle.dot}`} />
                            {problem.difficulty}
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-dark-800/80 text-gray-200 border border-dark-700/60">
                            {problem.topic}
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-300">
                          {problem.platform || 'LeetCode'}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-400">
                          {formatDate(problem.solvedAt || problem.createdAt)}
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(problem)}
                              title="Edit problem"
                              aria-label={`Edit ${problem.name}`}
                              className="p-2 rounded-lg text-gray-400 hover:text-primary-300 hover:bg-primary-500/15 transition-colors"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(problem)}
                              title="Delete problem"
                              aria-label={`Delete ${problem.name}`}
                              className="p-2 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-dark-700/50">
              {problems.map((problem) => {
                const diffStyle =
                  DIFFICULTY_STYLES[problem.difficulty] || DIFFICULTY_STYLES.Medium;
                const validLink = isSafeHttpUrl(problem.link);

                return (
                  <div key={problem._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-gray-100 truncate">
                            {problem.name}
                          </h4>
                          {validLink && (
                            <a
                              href={problem.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${problem.name} link`}
                              className="text-gray-400 hover:text-primary-400 shrink-0"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                          {problem.platform || 'LeetCode'} &bull;{' '}
                          {formatDate(problem.solvedAt || problem.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-full border shrink-0 ${diffStyle.badge}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${diffStyle.dot}`} />
                        {problem.difficulty}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-dark-800/80 text-gray-200 border border-dark-700/60">
                        {problem.topic}
                      </span>
                      {Number(problem.timeSpent) > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-gray-300 bg-dark-800/50 border border-dark-700/40">
                          <Clock className="w-3 h-3 text-accent-400" />
                          {formatTimeSpent(problem.timeSpent)}
                        </span>
                      )}
                    </div>

                    {problem.notes && (
                      <p className="text-xs text-gray-400 line-clamp-2">
                        {problem.notes}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(problem)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-300 hover:text-primary-300 bg-dark-800/70 hover:bg-primary-500/15 border border-dark-700/60 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(problem)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Problem Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="dsa-modal-title"
        >
          <div
            className="glass-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl border-dark-600/60"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-dark-700/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-500/15 border border-primary-500/30 flex items-center justify-center">
                  <Code2 className="w-5 h-5 text-primary-400" />
                </div>
                <h3 id="dsa-modal-title" className="text-lg font-semibold text-gray-100">
                  {editingProblem ? 'Edit Problem' : 'Add Solved Problem'}
                </h3>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-dark-800 transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {submitError && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300">
                  {submitError}
                </div>
              )}

              {/* Problem Name */}
              <div>
                <label
                  htmlFor="problem-name"
                  className="block text-sm font-medium text-gray-300 mb-1.5"
                >
                  Problem Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="problem-name"
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  placeholder="e.g., Two Sum, LRU Cache, Course Schedule"
                  className={`input-field py-2.5 text-sm ${
                    formErrors.name ? 'border-rose-500/60 focus:border-rose-500' : ''
                  }`}
                  autoFocus
                />
                {formErrors.name && (
                  <p className="text-xs text-rose-400 mt-1">{formErrors.name}</p>
                )}
              </div>

              {/* Difficulty & Topic */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="problem-difficulty"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Difficulty <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="problem-difficulty"
                    value={formData.difficulty}
                    onChange={(e) => handleFieldChange('difficulty', e.target.value)}
                    className="input-field py-2.5 text-sm cursor-pointer"
                  >
                    {DIFFICULTIES.map((diff) => (
                      <option key={diff} value={diff} className="bg-dark-900 text-gray-100">
                        {diff}
                      </option>
                    ))}
                  </select>
                  {formErrors.difficulty && (
                    <p className="text-xs text-rose-400 mt-1">{formErrors.difficulty}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="problem-topic"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Topic <span className="text-rose-400">*</span>
                  </label>
                  <select
                    id="problem-topic"
                    value={formData.topic}
                    onChange={(e) => handleFieldChange('topic', e.target.value)}
                    className="input-field py-2.5 text-sm cursor-pointer"
                  >
                    {TOPICS.map((topic) => (
                      <option key={topic} value={topic} className="bg-dark-900 text-gray-100">
                        {topic}
                      </option>
                    ))}
                  </select>
                  {formErrors.topic && (
                    <p className="text-xs text-rose-400 mt-1">{formErrors.topic}</p>
                  )}
                </div>
              </div>

              {/* Platform & Time Spent */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="problem-platform"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Platform
                  </label>
                  <select
                    id="problem-platform"
                    value={formData.platform}
                    onChange={(e) => handleFieldChange('platform', e.target.value)}
                    className="input-field py-2.5 text-sm cursor-pointer"
                  >
                    {PLATFORMS.map((platform) => (
                      <option
                        key={platform}
                        value={platform}
                        className="bg-dark-900 text-gray-100"
                      >
                        {platform}
                      </option>
                    ))}
                  </select>
                  {formErrors.platform && (
                    <p className="text-xs text-rose-400 mt-1">{formErrors.platform}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="problem-time"
                    className="block text-sm font-medium text-gray-300 mb-1.5"
                  >
                    Time Spent (minutes)
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="problem-time"
                      type="number"
                      min="0"
                      step="1"
                      value={formData.timeSpent}
                      onChange={(e) => handleFieldChange('timeSpent', e.target.value)}
                      placeholder="e.g., 25"
                      className={`input-field pl-10 py-2.5 text-sm ${
                        formErrors.timeSpent ? 'border-rose-500/60 focus:border-rose-500' : ''
                      }`}
                    />
                  </div>
                  {formErrors.timeSpent && (
                    <p className="text-xs text-rose-400 mt-1">{formErrors.timeSpent}</p>
                  )}
                </div>
              </div>

              {/* Problem Link */}
              <div>
                <label
                  htmlFor="problem-link"
                  className="block text-sm font-medium text-gray-300 mb-1.5"
                >
                  Problem Link (URL)
                </label>
                <input
                  id="problem-link"
                  type="url"
                  value={formData.link}
                  onChange={(e) => handleFieldChange('link', e.target.value)}
                  placeholder="https://leetcode.com/problems/two-sum/"
                  className={`input-field py-2.5 text-sm ${
                    formErrors.link ? 'border-rose-500/60 focus:border-rose-500' : ''
                  }`}
                />
                {formErrors.link && (
                  <p className="text-xs text-rose-400 mt-1">{formErrors.link}</p>
                )}
              </div>

              {/* Notes */}
              <div>
                <label
                  htmlFor="problem-notes"
                  className="block text-sm font-medium text-gray-300 mb-1.5"
                >
                  Notes & Approach
                </label>
                <textarea
                  id="problem-notes"
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => handleFieldChange('notes', e.target.value)}
                  placeholder="Key intuition, time/space complexity, edge cases..."
                  className="input-field py-2.5 text-sm resize-y"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-700/60">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="btn-secondary py-2.5 px-5 text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary py-2.5 px-6 text-sm inline-flex items-center gap-2"
                >
                  {submitting && (
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                  )}
                  <span>
                    {submitting
                      ? editingProblem
                        ? 'Updating...'
                        : 'Creating...'
                      : editingProblem
                      ? 'Update Problem'
                      : 'Create Problem'}
                  </span>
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
          onClick={() => !deleting && setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div
            className="glass-card w-full max-w-md p-6 shadow-2xl border-rose-500/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="delete-modal-title" className="text-lg font-semibold text-gray-100">
                  Delete Problem
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  Are you sure you want to delete{' '}
                  <span className="font-medium text-gray-200">{deleteTarget.name}</span>?
                  This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-secondary py-2 px-4 text-sm disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="bg-rose-600 hover:bg-rose-500 text-white font-medium py-2 px-5 rounded-xl text-sm transition-all duration-200 inline-flex items-center gap-2 disabled:opacity-50"
              >
                {deleting && (
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                )}
                <span>{deleting ? 'Deleting...' : 'Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DSATracker;
