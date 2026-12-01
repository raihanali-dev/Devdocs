import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { BookOpen, Plus, Search, Edit, Trash2, X, Clock, Calendar, Tag } from 'lucide-react';

const MOOD_CONFIG = {
  productive: { label: 'Productive', emoji: '🚀', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  learning: { label: 'Learning', emoji: '📚', badgeClass: 'bg-accent-500/15 text-accent-300 border-accent-500/30' },
  struggling: { label: 'Struggling', emoji: '😤', badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  neutral: { label: 'Neutral', emoji: '😐', badgeClass: 'bg-dark-700/60 text-gray-300 border-dark-500/40' },
};

const MOOD_FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'productive', label: 'Productive' },
  { value: 'learning', label: 'Learning' },
  { value: 'struggling', label: 'Struggling' },
  { value: 'neutral', label: 'Neutral' },
];

const CONTENT_PREVIEW_LIMIT = 150;

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateInputValue = (dateValue) => {
  if (!dateValue) return getTodayDateString();
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    return dateValue.slice(0, 10);
  }
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return getTodayDateString();
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseLocalDate = (dateValue) => {
  if (!dateValue) return null;
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    const [year, month, day] = dateValue.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const parsed = new Date(dateValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDate = (dateValue) => {
  const date = parseLocalDate(dateValue);
  if (!date) return 'Unknown date';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const truncateContent = (content = '', limit = CONTENT_PREVIEW_LIMIT) => {
  if (content.length <= limit) return content;
  return `${content.slice(0, limit).trimEnd()}...`;
};

const parseCommaTags = (raw) =>
  raw
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);

const extractEntries = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.journals)) return payload.journals;
  if (Array.isArray(payload?.entries)) return payload.entries;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const createInitialFormState = () => ({
  title: '',
  content: '',
  mood: 'productive',
  tags: [],
  tagInput: '',
  codingHours: '',
  date: getTodayDateString(),
});

const Journal = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState(createInitialFormState);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Expanded view & delete confirmation states
  const [expandedEntry, setExpandedEntry] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search input before sending API query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchEntries = async (search = debouncedSearch) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search) {
        params.search = search;
      }
      const response = await api.get('/journals', { params });
      setEntries(extractEntries(response.data));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load journal entries. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries(debouncedSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setFormData(createInitialFormState());
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (entry, e) => {
    if (e) e.stopPropagation();
    setEditingEntry(entry);
    setFormData({
      title: entry.title || '',
      content: entry.content || '',
      mood: (entry.mood || 'neutral').toLowerCase(),
      tags: Array.isArray(entry.tags) ? entry.tags : [],
      tagInput: '',
      codingHours: entry.codingHours !== undefined && entry.codingHours !== null ? String(entry.codingHours) : '',
      date: toDateInputValue(entry.date || entry.createdAt),
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeFormModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingEntry(null);
    setFormError('');
  };

  const handleTagInputChange = (e) => {
    const value = e.target.value;
    if (value.includes(',')) {
      const parts = value.split(',');
      const trailing = parts.pop();
      const newTags = parts.map((t) => t.trim()).filter(Boolean);
      if (newTags.length > 0) {
        setFormData((prev) => ({
          ...prev,
          tags: Array.from(new Set([...prev.tags, ...newTags])),
          tagInput: trailing,
        }));
        return;
      }
    }
    setFormData((prev) => ({ ...prev, tagInput: value }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const pendingTags = parseCommaTags(formData.tagInput);
      if (pendingTags.length > 0) {
        setFormData((prev) => ({
          ...prev,
          tags: Array.from(new Set([...prev.tags, ...pendingTags])),
          tagInput: '',
        }));
      }
    } else if (e.key === 'Backspace' && !formData.tagInput && formData.tags.length > 0) {
      setFormData((prev) => ({
        ...prev,
        tags: prev.tags.slice(0, -1),
      }));
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    const trimmedTitle = formData.title.trim();
    const trimmedContent = formData.content.trim();

    if (!trimmedTitle) {
      setFormError('Please enter a title for your journal entry.');
      return;
    }
    if (!trimmedContent) {
      setFormError('Please write your coding notes before saving.');
      return;
    }

    const pendingTags = parseCommaTags(formData.tagInput);
    const mergedTags = Array.from(new Set([...formData.tags, ...pendingTags]));
    const parsedHours = formData.codingHours === '' ? 0 : Number(formData.codingHours);

    if (Number.isNaN(parsedHours) || parsedHours < 0 || parsedHours > 24) {
      setFormError('Coding hours must be between 0 and 24.');
      return;
    }

    const payload = {
      title: trimmedTitle,
      content: trimmedContent,
      mood: formData.mood,
      tags: mergedTags,
      codingHours: parsedHours,
      date: formData.date || getTodayDateString(),
    };

    setSaving(true);
    setFormError('');
    try {
      if (editingEntry) {
        const entryId = editingEntry._id || editingEntry.id;
        const response = await api.put(`/journals/${entryId}`, payload);
        const updated = response.data?.journal || response.data?.data || response.data;
        setEntries((prev) =>
          prev.map((item) => ((item._id || item.id) === entryId ? { ...item, ...payload, ...updated } : item))
        );
        if (expandedEntry && (expandedEntry._id || expandedEntry.id) === entryId) {
          setExpandedEntry((prev) => ({ ...prev, ...payload, ...updated }));
        }
      } else {
        const response = await api.post('/journals', payload);
        const created = response.data?.journal || response.data?.data || response.data;
        if (created && (created._id || created.id)) {
          setEntries((prev) => [created, ...prev]);
        } else {
          await fetchEntries(debouncedSearch);
        }
      }
      setIsModalOpen(false);
      setEditingEntry(null);
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save journal entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const requestDeleteEntry = (entry, e) => {
    if (e) e.stopPropagation();
    setDeleteTarget(entry);
  };

  const confirmDeleteEntry = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget._id || deleteTarget.id;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/journals/${targetId}`);
      setEntries((prev) => prev.filter((item) => (item._id || item.id) !== targetId));
      if (expandedEntry && (expandedEntry._id || expandedEntry.id) === targetId) {
        setExpandedEntry(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete journal entry.');
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setMoodFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const filteredAndSortedEntries = entries
    .filter((entry) => {
      if (moodFilter !== 'all') {
        const entryMood = (entry.mood || 'neutral').toLowerCase();
        if (entryMood !== moodFilter) return false;
      }

      const entryDateStr = toDateInputValue(entry.date || entry.createdAt);
      if (dateFrom && entryDateStr < dateFrom) return false;
      if (dateTo && entryDateStr > dateTo) return false;

      return true;
    })
    .sort((a, b) => {
      const dateA = parseLocalDate(a.date || a.createdAt)?.getTime() || 0;
      const dateB = parseLocalDate(b.date || b.createdAt)?.getTime() || 0;
      if (dateB !== dateA) return dateB - dateA;
      const createdA = new Date(a.createdAt || 0).getTime();
      const createdB = new Date(b.createdAt || 0).getTime();
      return createdB - createdA;
    });

  const hasActiveFilters = Boolean(searchQuery || moodFilter !== 'all' || dateFrom || dateTo);

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-primary-500/15 border border-primary-500/30 text-primary-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold gradient-text">Coding Journal</h1>
              <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-dark-800 border border-dark-600/50 text-gray-300">
                {filteredAndSortedEntries.length}{' '}
                {filteredAndSortedEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-0.5">
              Track your daily breakthroughs, learnings, and coding sessions
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Entry</span>
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="glass-card border-rose-500/40 bg-rose-500/10 px-4 py-3 flex items-center justify-between gap-3 text-rose-300 text-sm">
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

      {/* Search & Filter Bar */}
      <div className="glass-card p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search journal titles and notes..."
              className="input-field pl-10 pr-9 py-2.5 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Date Range Filter */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Filter from date"
                className="input-field pl-9 pr-3 py-2.5 text-sm w-full sm:w-auto"
              />
            </div>
            <span className="text-gray-500 text-xs">to</span>
            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Filter to date"
                className="input-field pl-9 pr-3 py-2.5 text-sm w-full sm:w-auto"
              />
            </div>
          </div>
        </div>

        {/* Mood Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {MOOD_FILTER_OPTIONS.map((option) => {
              const isActive = moodFilter === option.value;
              const moodEmoji = option.value !== 'all' ? MOOD_CONFIG[option.value]?.emoji : null;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMoodFilter(option.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all duration-200 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-primary-500/20 text-primary-300 border-primary-500/50 shadow-sm shadow-primary-500/20'
                      : 'bg-dark-800/60 text-gray-400 border-dark-700/60 hover:text-gray-200 hover:border-dark-600'
                  }`}
                >
                  {moodEmoji && <span>{moodEmoji}</span>}
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-gray-400 hover:text-primary-300 inline-flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((skeleton) => (
            <div key={skeleton} className="glass-card p-6 animate-pulse space-y-4">
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 bg-dark-700/70 rounded" />
                <div className="h-6 w-24 bg-dark-700/70 rounded-full" />
              </div>
              <div className="h-6 w-3/4 bg-dark-700/70 rounded" />
              <div className="space-y-2">
                <div className="h-3.5 w-full bg-dark-800/90 rounded" />
                <div className="h-3.5 w-5/6 bg-dark-800/90 rounded" />
              </div>
              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2">
                  <div className="h-5 w-14 bg-dark-700/60 rounded-full" />
                  <div className="h-5 w-16 bg-dark-700/60 rounded-full" />
                </div>
                <div className="h-4 w-16 bg-dark-700/60 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAndSortedEntries.length === 0 ? (
        /* Empty State */
        <div className="glass-card p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="p-4 rounded-2xl bg-dark-800/80 border border-dark-700/60 text-primary-400">
            <BookOpen className="w-10 h-10" />
          </div>
          <div className="space-y-1 max-w-md">
            <h2 className="text-lg font-semibold text-gray-100">
              {hasActiveFilters ? 'No matching journal entries' : 'Your coding journal is empty'}
            </h2>
            <p className="text-sm text-gray-400">
              {hasActiveFilters
                ? 'Try adjusting your search keywords, mood selection, or date range.'
                : 'Start documenting your daily coding wins, bugs solved, and lessons learned.'}
            </p>
          </div>
          {hasActiveFilters ? (
            <button type="button" onClick={clearFilters} className="btn-secondary text-sm">
              Reset Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-primary inline-flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Write First Entry</span>
            </button>
          )}
        </div>
      ) : (
        /* Journal Entries Card Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAndSortedEntries.map((entry) => {
            const entryId = entry._id || entry.id;
            const moodKey = (entry.mood || 'neutral').toLowerCase();
            const mood = MOOD_CONFIG[moodKey] || MOOD_CONFIG.neutral;
            const tags = Array.isArray(entry.tags) ? entry.tags : [];
            const hours = entry.codingHours ?? 0;
            const isTruncated = (entry.content || '').length > CONTENT_PREVIEW_LIMIT;

            return (
              <article
                key={entryId}
                onClick={() => setExpandedEntry(entry)}
                className="glass-card p-6 hover:border-primary-500/40 transition-all duration-300 cursor-pointer flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3">
                  {/* Card Top Meta: Date & Mood Badge */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                      <Calendar className="w-3.5 h-3.5 text-primary-400" />
                      <span>{formatDate(entry.date || entry.createdAt)}</span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${mood.badgeClass}`}
                    >
                      <span>{mood.emoji}</span>
                      <span>{mood.label}</span>
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-gray-100 group-hover:text-primary-300 transition-colors line-clamp-1">
                    {entry.title}
                  </h3>

                  {/* Content Preview */}
                  <p className="text-sm text-gray-300/90 leading-relaxed whitespace-pre-line">
                    {truncateContent(entry.content)}
                    {isTruncated && (
                      <span className="ml-1.5 text-primary-400 text-xs font-medium">
                        Read more
                      </span>
                    )}
                  </p>
                </div>

                {/* Card Footer: Tags, Hours, Actions */}
                <div className="pt-3 border-t border-dark-700/50 space-y-3">
                  {tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-dark-800/80 text-gray-300 border border-dark-600/50"
                        >
                          <Tag className="w-3 h-3 text-accent-400" />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400">
                      <Clock className="w-3.5 h-3.5 text-accent-400" />
                      <span>
                        {hours} {Number(hours) === 1 ? 'hr' : 'hrs'} coding
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => openEditModal(entry, e)}
                        className="p-2 rounded-lg bg-dark-800/70 hover:bg-primary-500/20 text-gray-400 hover:text-primary-300 border border-dark-700/60 hover:border-primary-500/40 transition-colors"
                        aria-label={`Edit ${entry.title}`}
                        title="Edit entry"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => requestDeleteEntry(entry, e)}
                        className="p-2 rounded-lg bg-dark-800/70 hover:bg-rose-500/20 text-gray-400 hover:text-rose-300 border border-dark-700/60 hover:border-rose-500/40 transition-colors"
                        aria-label={`Delete ${entry.title}`}
                        title="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Expanded Entry View Modal */}
      {expandedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/75 backdrop-blur-sm"
          onClick={() => setExpandedEntry(null)}
        >
          <div
            className="glass-card w-full max-w-2xl max-h-[85vh] flex flex-col border-dark-600/60 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-dark-700/60 flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                    <Calendar className="w-3.5 h-3.5 text-primary-400" />
                    <span>{formatDate(expandedEntry.date || expandedEntry.createdAt)}</span>
                  </span>
                  {(() => {
                    const mood =
                      MOOD_CONFIG[(expandedEntry.mood || 'neutral').toLowerCase()] || MOOD_CONFIG.neutral;
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${mood.badgeClass}`}
                      >
                        <span>{mood.emoji}</span>
                        <span>{mood.label}</span>
                      </span>
                    );
                  })()}
                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-400">
                    <Clock className="w-3.5 h-3.5 text-accent-400" />
                    <span>
                      {expandedEntry.codingHours ?? 0}{' '}
                      {Number(expandedEntry.codingHours ?? 0) === 1 ? 'hr' : 'hrs'}
                    </span>
                  </span>
                </div>
                <h2 className="text-xl font-bold text-gray-100">{expandedEntry.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setExpandedEntry(null)}
                className="p-2 rounded-xl bg-dark-800/70 hover:bg-dark-700 text-gray-400 hover:text-gray-200 transition-colors"
                aria-label="Close entry view"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <p className="text-sm sm:text-base text-gray-200 leading-relaxed whitespace-pre-wrap">
                {expandedEntry.content}
              </p>

              {Array.isArray(expandedEntry.tags) && expandedEntry.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {expandedEntry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-dark-800/90 text-gray-300 border border-dark-600/50"
                    >
                      <Tag className="w-3 h-3 text-accent-400" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 px-6 border-t border-dark-700/60 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={(e) => {
                  const target = expandedEntry;
                  setExpandedEntry(null);
                  openEditModal(target, e);
                }}
                className="btn-secondary inline-flex items-center gap-2 py-2 px-4 text-sm"
              >
                <Edit className="w-4 h-4" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setExpandedEntry(null)}
                className="btn-primary py-2 px-5 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New / Edit Entry Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/75 backdrop-blur-sm"
          onClick={closeFormModal}
        >
          <div
            className="glass-card w-full max-w-2xl max-h-[90vh] flex flex-col border-dark-600/60 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-dark-700/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-primary-400" />
                <h2 className="text-xl font-bold text-gray-100">
                  {editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                className="p-2 rounded-xl bg-dark-800/70 hover:bg-dark-700 text-gray-400 hover:text-gray-200 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEntry} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="What did you build or learn today?"
                  className="input-field"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Date</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                      className="input-field pl-10"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Mood</label>
                  <select
                    value={formData.mood}
                    onChange={(e) => setFormData((prev) => ({ ...prev, mood: e.target.value }))}
                    className="input-field"
                  >
                    {Object.entries(MOOD_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key} className="bg-dark-900 text-gray-100">
                        {cfg.emoji} {cfg.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Coding Hours
                  </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min="0"
                      max="24"
                      step="0.5"
                      value={formData.codingHours}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, codingHours: e.target.value }))
                      }
                      placeholder="0.0"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Tags <span className="text-xs text-gray-500">(comma-separated)</span>
                </label>
                <div className="relative">
                  <Tag className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={formData.tagInput}
                    onChange={handleTagInputChange}
                    onKeyDown={handleTagKeyDown}
                    placeholder="react, debugging, api..."
                    className="input-field pl-10"
                  />
                </div>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2.5">
                    {formData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-primary-500/15 text-primary-300 border border-primary-500/30"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:text-white transition-colors"
                          aria-label={`Remove tag ${tag}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Coding Notes
                </label>
                <textarea
                  rows={7}
                  value={formData.content}
                  onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="Write about what you worked on, challenges faced, key takeaways, or next steps..."
                  className="input-field resize-y min-h-[160px]"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={saving}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Saving...' : editingEntry ? 'Save Changes' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-950/75 backdrop-blur-sm"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="glass-card w-full max-w-md p-6 border-dark-600/60 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-100">Delete Journal Entry</h3>
                <p className="text-xs text-gray-400">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-gray-300">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-gray-100">"{deleteTarget.title}"</span>?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="btn-secondary py-2 px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteEntry}
                disabled={deleting}
                className="bg-rose-600 hover:bg-rose-500 text-white font-medium py-2 px-5 rounded-xl transition-all duration-200 disabled:opacity-50 text-sm"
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

export default Journal;
