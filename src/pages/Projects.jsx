import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { 
  FolderKanban, Plus, Edit, Trash2, ExternalLink, Github, Calendar,
  CheckCircle2, Circle, X, Clock, AlertCircle, ChevronDown, ChevronUp
} from 'lucide-react';

const KANBAN_COLUMNS = [
  {
    id: 'planning',
    title: 'Planning / To Do',
    shortTitle: 'Planning',
    accentBorder: 'border-t-blue-500',
    headerBg: 'bg-blue-500/10',
    dotColor: 'bg-blue-400',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    iconColor: 'text-blue-400',
    Icon: Circle,
  },
  {
    id: 'in-progress',
    title: 'In Progress',
    shortTitle: 'In Progress',
    accentBorder: 'border-t-amber-500',
    headerBg: 'bg-amber-500/10',
    dotColor: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    iconColor: 'text-amber-400',
    Icon: Clock,
  },
  {
    id: 'completed',
    title: 'Completed',
    shortTitle: 'Completed',
    accentBorder: 'border-t-emerald-500',
    headerBg: 'bg-emerald-500/10',
    dotColor: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    iconColor: 'text-emerald-400',
    Icon: CheckCircle2,
  },
];

const ON_HOLD_COLUMN = {
  id: 'on-hold',
  title: 'On Hold',
  shortTitle: 'On Hold',
  accentBorder: 'border-t-purple-500',
  headerBg: 'bg-purple-500/10',
  dotColor: 'bg-purple-400',
  badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  iconColor: 'text-purple-400',
  Icon: Clock,
};

const STATUS_OPTIONS = [
  { value: 'planning', label: 'Planning / To Do' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'on-hold', label: 'On Hold' },
];

const PRIORITY_STYLES = {
  low: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  medium: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/30',
  high: 'bg-red-500/15 text-red-400 border border-red-500/30',
};

const INITIAL_FORM_STATE = {
  title: '',
  description: '',
  status: 'planning',
  priority: 'medium',
  techStackInput: '',
  githubLink: '',
  liveLink: '',
  deadline: '',
  completionPercentage: 0,
  tasks: [],
};

const getProjectId = (project) => project?._id || project?.id;
const getTaskId = (task) => task?._id || task?.id;

const parseTechStack = (input) => {
  if (Array.isArray(input)) {
    return input.map((tag) => String(tag).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
  }
  return [];
};

const formatDateInput = (value) => {
  if (!value) return '';
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
};

const parseLocalDate = (value) => {
  if (!value) return null;
  const datePart = formatDateInput(value);
  if (!datePart) return null;
  const [year, month, day] = datePart.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const formatDisplayDate = (value) => {
  const date = parseLocalDate(value);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const isProjectOverdue = (deadline, status) => {
  if (!deadline || status === 'completed') return false;
  const due = parseLocalDate(deadline);
  if (!due) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
};

const sanitizeUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^javascript:/i.test(trimmed)) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const normalizeProject = (raw) => ({
  ...raw,
  _id: getProjectId(raw),
  title: raw.title || '',
  description: raw.description || '',
  status: raw.status || 'planning',
  priority: raw.priority || 'medium',
  techStack: parseTechStack(raw.techStack),
  githubLink: raw.githubLink || raw.githubUrl || '',
  liveLink: raw.liveLink || raw.liveUrl || '',
  deadline: raw.deadline || raw.dueDate || '',
  completionPercentage: Math.min(
    100,
    Math.max(0, Number(raw.completionPercentage ?? raw.progress ?? 0) || 0)
  ),
  tasks: Array.isArray(raw.tasks)
    ? raw.tasks.map((t) => ({
        ...t,
        _id: getTaskId(t),
        title: t.title || t.name || '',
        completed: Boolean(t.completed),
      }))
    : [],
});

const extractProjectsList = (data) => {
  const list = Array.isArray(data) ? data : data?.projects || data?.data || [];
  return Array.isArray(list) ? list.map(normalizeProject) : [];
};

const extractSingleProject = (data) => {
  const item = data?.project || data?.data || data;
  return item ? normalizeProject(item) : null;
};

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedCards, setExpandedCards] = useState({});

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [taskBusyId, setTaskBusyId] = useState(null);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/projects');
      setProjects(extractProjectsList(data));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (projectId) => {
    setExpandedCards((prev) => ({
      ...prev,
      [projectId]: !prev[projectId],
    }));
  };

  const openCreateModal = (defaultStatus = 'planning') => {
    setEditingProject(null);
    setFormData({
      ...INITIAL_FORM_STATE,
      status: defaultStatus,
      tasks: [],
    });
    setNewTaskTitle('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (project) => {
    const normalized = normalizeProject(project);
    setEditingProject(normalized);
    setFormData({
      title: normalized.title,
      description: normalized.description,
      status: normalized.status,
      priority: normalized.priority,
      techStackInput: normalized.techStack.join(', '),
      githubLink: normalized.githubLink,
      liveLink: normalized.liveLink,
      deadline: formatDateInput(normalized.deadline),
      completionPercentage: normalized.completionPercentage,
      tasks: normalized.tasks,
    });
    setNewTaskTitle('');
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingProject(null);
    setFormError('');
    setNewTaskTitle('');
  };

  const syncUpdatedProject = (updatedProject) => {
    if (!updatedProject) return;
    const targetId = getProjectId(updatedProject);
    setProjects((prev) =>
      prev.map((p) => (getProjectId(p) === targetId ? updatedProject : p))
    );
    if (editingProject && getProjectId(editingProject) === targetId) {
      setEditingProject(updatedProject);
      setFormData((prev) => ({
        ...prev,
        tasks: updatedProject.tasks,
      }));
    }
  };

  const handleRemoveTechTag = (indexToRemove) => {
    const tags = parseTechStack(formData.techStackInput);
    const updated = tags.filter((_, idx) => idx !== indexToRemove);
    setFormData((prev) => ({
      ...prev,
      techStackInput: updated.join(', '),
    }));
  };

  const handleSubmitProject = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setFormError('Project title is required.');
      return;
    }

    const techStack = parseTechStack(formData.techStackInput);
    const completionValue = Math.min(
      100,
      Math.max(0, Number(formData.completionPercentage) || 0)
    );

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      status: formData.status,
      priority: formData.priority,
      techStack,
      githubLink: formData.githubLink.trim(),
      liveLink: formData.liveLink.trim(),
      deadline: formData.deadline || null,
      completionPercentage: completionValue,
    };

    try {
      setSubmitting(true);
      setFormError('');

      if (editingProject) {
        const projectId = getProjectId(editingProject);
        const { data } = await api.put(`/projects/${projectId}`, payload);
        const updated = extractSingleProject(data);
        if (updated) {
          syncUpdatedProject(updated);
        } else {
          await fetchProjects();
        }
      } else {
        const createPayload = {
          ...payload,
          tasks: formData.tasks.map((t) => ({
            title: t.title,
            completed: Boolean(t.completed),
          })),
        };
        const { data } = await api.post('/projects', createPayload);
        let created = extractSingleProject(data);

        // Fallback if backend creates project without embedding initial tasks
        if (
          created &&
          formData.tasks.length > 0 &&
          (!created.tasks || created.tasks.length === 0)
        ) {
          const createdId = getProjectId(created);
          for (const task of formData.tasks) {
            const taskRes = await api.post(`/projects/${createdId}/tasks`, {
              title: task.title,
              completed: Boolean(task.completed),
            });
            const updatedFromTask = extractSingleProject(taskRes.data);
            if (updatedFromTask) {
              created = updatedFromTask;
            }
          }
        }

        if (created) {
          setProjects((prev) => [created, ...prev]);
        } else {
          await fetchProjects();
        }
      }

      setIsModalOpen(false);
      setEditingProject(null);
      setNewTaskTitle('');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save project.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const projectId = getProjectId(deleteTarget);
    try {
      setDeleting(true);
      setError('');
      await api.delete(`/projects/${projectId}`);
      setProjects((prev) => prev.filter((p) => getProjectId(p) !== projectId));
      setDeleteTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete project.');
    } finally {
      setDeleting(false);
    }
  };

  const handleQuickStatusChange = async (project, newStatus) => {
    const projectId = getProjectId(project);
    if (project.status === newStatus) return;

    try {
      setError('');
      const { data } = await api.put(`/projects/${projectId}`, {
        status: newStatus,
      });
      const updated = extractSingleProject(data);
      if (updated) {
        syncUpdatedProject(updated);
      } else {
        setProjects((prev) =>
          prev.map((p) =>
            getProjectId(p) === projectId ? { ...p, status: newStatus } : p
          )
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update project status.');
    }
  };

  const handleAddTask = async () => {
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;

    if (!editingProject) {
      setFormData((prev) => ({
        ...prev,
        tasks: [
          ...prev.tasks,
          {
            _id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            title: trimmed,
            completed: false,
          },
        ],
      }));
      setNewTaskTitle('');
      return;
    }

    const projectId = getProjectId(editingProject);
    try {
      setTaskBusyId('adding');
      setFormError('');
      const { data } = await api.post(`/projects/${projectId}/tasks`, {
        title: trimmed,
        completed: false,
      });
      const updated = extractSingleProject(data);
      if (updated && updated.tasks) {
        syncUpdatedProject(updated);
      } else {
        const addedTask = data?.task || {
          _id: getTaskId(data) || `task-${Date.now()}`,
          title: trimmed,
          completed: false,
        };
        const updatedTasks = [...formData.tasks, addedTask];
        setFormData((prev) => ({ ...prev, tasks: updatedTasks }));
        setProjects((prev) =>
          prev.map((p) =>
            getProjectId(p) === projectId ? { ...p, tasks: updatedTasks } : p
          )
        );
      }
      setNewTaskTitle('');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to add task.');
    } finally {
      setTaskBusyId(null);
    }
  };

  const handleToggleTask = async (project, task) => {
    const taskId = getTaskId(task);
    const nextCompleted = !task.completed;

    if (!project) {
      setFormData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          getTaskId(t) === taskId ? { ...t, completed: nextCompleted } : t
        ),
      }));
      return;
    }

    const projectId = getProjectId(project);
    try {
      setTaskBusyId(taskId);
      setError('');
      const { data } = await api.put(`/projects/${projectId}/tasks/${taskId}`, {
        completed: nextCompleted,
      });
      const updated = extractSingleProject(data);
      if (updated && Array.isArray(updated.tasks)) {
        syncUpdatedProject(updated);
      } else {
        const updatedTasks = (project.tasks || []).map((t) =>
          getTaskId(t) === taskId ? { ...t, completed: nextCompleted } : t
        );
        setProjects((prev) =>
          prev.map((p) =>
            getProjectId(p) === projectId ? { ...p, tasks: updatedTasks } : p
          )
        );
        if (editingProject && getProjectId(editingProject) === projectId) {
          setFormData((prev) => ({ ...prev, tasks: updatedTasks }));
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update task.';
      if (isModalOpen) setFormError(msg);
      else setError(msg);
    } finally {
      setTaskBusyId(null);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!editingProject) {
      setFormData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => getTaskId(t) !== taskId),
      }));
      return;
    }

    const projectId = getProjectId(editingProject);
    try {
      setTaskBusyId(taskId);
      setFormError('');
      const { data } = await api.delete(`/projects/${projectId}/tasks/${taskId}`);
      const updated = extractSingleProject(data);
      if (updated && Array.isArray(updated.tasks)) {
        syncUpdatedProject(updated);
      } else {
        const updatedTasks = formData.tasks.filter((t) => getTaskId(t) !== taskId);
        setFormData((prev) => ({ ...prev, tasks: updatedTasks }));
        setProjects((prev) =>
          prev.map((p) =>
            getProjectId(p) === projectId ? { ...p, tasks: updatedTasks } : p
          )
        );
      }
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to delete task.');
    } finally {
      setTaskBusyId(null);
    }
  };

  const getCountByStatus = (status) =>
    projects.filter((p) => p.status === status).length;

  const onHoldProjects = projects.filter((p) => p.status === 'on-hold');

  const visibleColumns =
    statusFilter === 'all'
      ? KANBAN_COLUMNS
      : statusFilter === 'on-hold'
      ? [ON_HOLD_COLUMN]
      : KANBAN_COLUMNS.filter((col) => col.id === statusFilter);

  const filterButtons = [
    { id: 'all', label: 'All Projects', count: projects.length },
    { id: 'planning', label: 'Planning / To Do', count: getCountByStatus('planning') },
    { id: 'in-progress', label: 'In Progress', count: getCountByStatus('in-progress') },
    { id: 'completed', label: 'Completed', count: getCountByStatus('completed') },
    { id: 'on-hold', label: 'On Hold', count: getCountByStatus('on-hold') },
  ];

  const parsedModalTags = parseTechStack(formData.techStackInput);
  const modalCompletedTasks = formData.tasks.filter((t) => t.completed).length;

  const renderProjectCard = (project) => {
    const projectId = getProjectId(project);
    const isExpanded = Boolean(expandedCards[projectId]);
    const totalTasks = project.tasks?.length || 0;
    const completedTasks = project.tasks?.filter((t) => t.completed).length || 0;
    const overdue = isProjectOverdue(project.deadline, project.status);
    const visibleTags = isExpanded
      ? project.techStack
      : project.techStack.slice(0, 4);
    const extraTagsCount = Math.max(0, project.techStack.length - visibleTags.length);
    const githubHref = sanitizeUrl(project.githubLink);
    const liveHref = sanitizeUrl(project.liveLink);

    return (
      <div
        key={projectId}
        onClick={() => toggleExpand(projectId)}
        className="bg-dark-900/80 hover:bg-dark-900 border border-dark-700/60 hover:border-primary-500/40 rounded-xl p-4 cursor-pointer transition-all duration-200 shadow-sm hover:shadow-lg hover:shadow-primary-500/5"
      >
        {/* Top Row: Priority Badge & Actions */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
              PRIORITY_STYLES[project.priority] || PRIORITY_STYLES.medium
            }`}
          >
            {project.priority} priority
          </span>

          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => openEditModal(project)}
              title="Edit project"
              className="p-1.5 rounded-lg text-gray-400 hover:text-primary-400 hover:bg-primary-500/10 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(project)}
              title="Delete project"
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleExpand(projectId)}
              title={isExpanded ? 'Collapse details' : 'Expand details'}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-dark-800 transition-colors"
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-base font-semibold text-gray-100 mb-1.5 leading-snug">
          {project.title}
        </h3>

        {project.description && (
          <p
            className={`text-sm text-gray-400 mb-3 leading-relaxed ${
              isExpanded ? 'whitespace-pre-line text-gray-300' : 'line-clamp-2'
            }`}
          >
            {project.description}
          </p>
        )}

        {/* Tech Stack Tags */}
        {project.techStack.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {visibleTags.map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className="px-2 py-0.5 text-xs font-mono rounded-md bg-dark-800/90 text-primary-300 border border-dark-700/80"
              >
                {tag}
              </span>
            ))}
            {extraTagsCount > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-md bg-dark-800 text-gray-400 border border-dark-700/60">
                +{extraTagsCount}
              </span>
            )}
          </div>
        )}

        {/* Completion Progress Bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-gray-400">Completion</span>
            <span className="font-medium text-gray-200">
              {project.completionPercentage}%
            </span>
          </div>
          <div className="h-1.5 w-full bg-dark-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                project.completionPercentage === 100 || project.status === 'completed'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-primary-500 to-accent-500'
              }`}
              style={{ width: `${project.completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Footer: Deadline & Task Count */}
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-dark-800/80 text-xs">
          <div className="flex items-center gap-1.5">
            {project.deadline ? (
              <span
                className={`inline-flex items-center gap-1.5 ${
                  overdue ? 'text-red-400 font-medium' : 'text-gray-400'
                }`}
              >
                {overdue ? (
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                ) : (
                  <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                )}
                <span>{formatDisplayDate(project.deadline)}</span>
                {overdue && (
                  <span className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-[10px] uppercase tracking-wide">
                    Overdue
                  </span>
                )}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-gray-500">
                <Calendar className="w-3.5 h-3.5" />
                <span>No deadline</span>
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 text-gray-300 font-medium">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${
                totalTasks > 0 && completedTasks === totalTasks
                  ? 'text-emerald-400'
                  : 'text-gray-400'
              }`}
            />
            <span>
              {completedTasks}/{totalTasks}
            </span>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div
            className="mt-4 pt-3.5 border-t border-dark-700/60 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* External Links */}
            {(githubHref || liveHref) && (
              <div className="flex flex-wrap items-center gap-2">
                {githubHref && (
                  <a
                    href={githubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-dark-800 hover:bg-dark-700 text-gray-200 border border-dark-600/60 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub Repo</span>
                  </a>
                )}
                {liveHref && (
                  <a
                    href={liveHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary-500/15 hover:bg-primary-500/25 text-primary-300 border border-primary-500/30 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Live Demo</span>
                  </a>
                )}
              </div>
            )}

            {/* Quick Status Switcher */}
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-gray-500 mb-1.5">
                Move Status
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleQuickStatusChange(project, opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors border ${
                      project.status === opt.value
                        ? 'bg-primary-500/20 text-primary-300 border-primary-500/40'
                        : 'bg-dark-800/60 text-gray-400 border-dark-700/50 hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tasks Checklist */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] uppercase tracking-wider text-gray-500">
                  Tasks ({completedTasks}/{totalTasks})
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(project)}
                  className="text-xs text-primary-400 hover:text-primary-300 transition-colors"
                >
                  Manage tasks
                </button>
              </div>

              {totalTasks === 0 ? (
                <p className="text-xs text-gray-500 italic">No tasks added yet.</p>
              ) : (
                <ul className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {project.tasks.map((task) => {
                    const taskId = getTaskId(task);
                    const isBusy = taskBusyId === taskId;
                    return (
                      <li key={taskId}>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleTask(project, task)}
                          className="w-full flex items-start gap-2 text-left p-1.5 rounded-lg hover:bg-dark-800/70 transition-colors disabled:opacity-60"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={`text-xs leading-relaxed ${
                              task.completed
                                ? 'line-through text-gray-500'
                                : 'text-gray-200'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-primary-500/10 border border-primary-500/20 text-primary-400">
            <FolderKanban className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-100">
                Projects
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-500/15 text-primary-300 border border-primary-500/30">
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-0.5">
              Track builds, milestones, tech stacks, and deadlines across your Kanban board
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            openCreateModal(statusFilter === 'all' ? 'planning' : statusFilter)
          }
          className="btn-primary inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Status Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {filterButtons.map((btn) => {
          const isActive = statusFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setStatusFilter(btn.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border transition-all duration-200 ${
                isActive
                  ? 'bg-primary-500/20 text-primary-300 border-primary-500/40 shadow-sm shadow-primary-500/10'
                  : 'bg-dark-900/60 text-gray-400 border-dark-700/50 hover:text-gray-200 hover:border-dark-600'
              }`}
            >
              <span>{btn.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-xs ${
                  isActive
                    ? 'bg-primary-500/30 text-primary-200'
                    : 'bg-dark-800 text-gray-400'
                }`}
              >
                {btn.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Global Error Alert */}
      {error && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="p-1 rounded-lg hover:bg-red-500/20 text-red-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="glass-card p-12 flex flex-col items-center justify-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-primary-500" />
          <p className="text-sm text-gray-400">Loading your projects...</p>
        </div>
      ) : (
        <>
          {/* Kanban Board View */}
          <div
            className={`grid gap-6 ${
              visibleColumns.length === 1
                ? 'grid-cols-1 max-w-3xl'
                : 'grid-cols-1 lg:grid-cols-3'
            }`}
          >
            {visibleColumns.map((column) => {
              const columnProjects = projects.filter(
                (p) => p.status === column.id
              );
              const ColumnIcon = column.Icon;

              return (
                <div
                  key={column.id}
                  className={`glass-card border-t-2 ${column.accentBorder} flex flex-col overflow-hidden`}
                >
                  {/* Column Header */}
                  <div
                    className={`flex items-center justify-between px-4 py-3.5 border-b border-dark-700/50 ${column.headerBg}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${column.dotColor}`}
                      />
                      <h2 className="font-semibold text-gray-100 text-sm sm:text-base">
                        {column.title}
                      </h2>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${column.badgeClass}`}
                      >
                        {columnProjects.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCreateModal(column.id)}
                      title={`Add project to ${column.title}`}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-dark-800/70 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Scrollable Card List */}
                  <div className="p-3.5 space-y-3 overflow-y-auto max-h-[calc(100vh-310px)] min-h-[300px]">
                    {columnProjects.length === 0 ? (
                      <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center p-6 rounded-xl border border-dashed border-dark-700/70 bg-dark-950/30">
                        <ColumnIcon
                          className={`w-8 h-8 mb-2.5 opacity-70 ${column.iconColor}`}
                        />
                        <p className="text-sm font-medium text-gray-300 mb-1">
                          No projects in {column.shortTitle}
                        </p>
                        <p className="text-xs text-gray-500 mb-4">
                          Create a project or move an existing one here.
                        </p>
                        <button
                          type="button"
                          onClick={() => openCreateModal(column.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-dark-800 hover:bg-dark-700 text-gray-200 border border-dark-600/50 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Project</span>
                        </button>
                      </div>
                    ) : (
                      columnProjects.map((project) => renderProjectCard(project))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* On-Hold Projects Section (shown in 'all' view when on-hold projects exist) */}
          {statusFilter === 'all' && onHoldProjects.length > 0 && (
            <div
              className={`glass-card border-t-2 ${ON_HOLD_COLUMN.accentBorder} overflow-hidden`}
            >
              <div
                className={`flex items-center justify-between px-4 py-3.5 border-b border-dark-700/50 ${ON_HOLD_COLUMN.headerBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${ON_HOLD_COLUMN.dotColor}`}
                  />
                  <h2 className="font-semibold text-gray-100 text-sm sm:text-base">
                    On Hold
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${ON_HOLD_COLUMN.badgeClass}`}
                  >
                    {onHoldProjects.length}
                  </span>
                </div>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {onHoldProjects.map((project) => renderProjectCard(project))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Project Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="glass-card bg-dark-900 border border-dark-700/80 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-dark-700/60">
              <div className="flex items-center gap-2.5">
                <FolderKanban className="w-5 h-5 text-primary-400" />
                <h2 className="text-lg font-semibold text-gray-100">
                  {editingProject ? 'Edit Project' : 'New Project'}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-dark-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleSubmitProject}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="p-6 overflow-y-auto space-y-5">
                {formError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Project Title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g., DevDock Analytics Engine"
                    className="input-field"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Describe the project scope, goals, and architecture..."
                    className="input-field resize-y"
                  />
                </div>

                {/* Status & Priority */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          status: e.target.value,
                        }))
                      }
                      className="input-field bg-dark-900"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Priority
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          priority: e.target.value,
                        }))
                      }
                      className="input-field bg-dark-900"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                {/* Tech Stack */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">
                    Tech Stack (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.techStackInput}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        techStackInput: e.target.value,
                      }))
                    }
                    placeholder="React, Node.js, MongoDB, Tailwind CSS"
                    className="input-field"
                  />
                  {parsedModalTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {parsedModalTags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono bg-primary-500/15 text-primary-300 border border-primary-500/30"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTechTag(idx)}
                            className="hover:text-white transition-colors"
                            title={`Remove ${tag}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* GitHub Link & Live Link */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      GitHub Link
                    </label>
                    <div className="relative">
                      <Github className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="url"
                        value={formData.githubLink}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            githubLink: e.target.value,
                          }))
                        }
                        placeholder="https://github.com/user/repo"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Live Link
                    </label>
                    <div className="relative">
                      <ExternalLink className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="url"
                        value={formData.liveLink}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            liveLink: e.target.value,
                          }))
                        }
                        placeholder="https://my-project.vercel.app"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Deadline & Completion Percentage */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">
                      Deadline
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={formData.deadline}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            deadline: e.target.value,
                          }))
                        }
                        className="input-field pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-medium text-gray-300">
                        Completion Percentage
                      </label>
                      <span className="text-sm font-semibold text-primary-400">
                        {formData.completionPercentage}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={formData.completionPercentage}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            completionPercentage: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-primary-500 cursor-pointer"
                      />
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.completionPercentage}
                        onChange={(e) => {
                          const val = Math.min(
                            100,
                            Math.max(0, Number(e.target.value) || 0)
                          );
                          setFormData((prev) => ({
                            ...prev,
                            completionPercentage: val,
                          }));
                        }}
                        className="w-16 bg-dark-800/70 border border-dark-600/50 rounded-lg px-2 py-1.5 text-center text-sm text-gray-100 focus:outline-none focus:border-primary-500/50"
                      />
                    </div>
                  </div>
                </div>

                {/* Tasks Section */}
                <div className="pt-2 border-t border-dark-700/60">
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-sm font-medium text-gray-200">
                      Tasks ({modalCompletedTasks}/{formData.tasks.length})
                    </label>
                  </div>

                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTask();
                        }
                      }}
                      placeholder="Add a task and press Enter..."
                      className="input-field py-2.5"
                    />
                    <button
                      type="button"
                      onClick={handleAddTask}
                      disabled={taskBusyId === 'adding' || !newTaskTitle.trim()}
                      className="btn-secondary inline-flex items-center gap-1.5 px-4 shrink-0 disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>

                  {formData.tasks.length === 0 ? (
                    <p className="text-xs text-gray-500 italic py-2">
                      No tasks yet. Break this project down into actionable tasks.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {formData.tasks.map((task) => {
                        const taskId = getTaskId(task);
                        const isBusy = taskBusyId === taskId;
                        return (
                          <li
                            key={taskId}
                            className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-dark-800/50 border border-dark-700/50"
                          >
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleToggleTask(editingProject, task)
                              }
                              className="flex items-center gap-2.5 text-left flex-1 min-w-0 disabled:opacity-60"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-gray-400 shrink-0" />
                              )}
                              <span
                                className={`text-sm truncate ${
                                  task.completed
                                    ? 'line-through text-gray-500'
                                    : 'text-gray-200'
                                }`}
                              >
                                {task.title}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteTask(taskId)}
                              title="Delete task"
                              className="p-1 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-700/60 bg-dark-900/90">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting
                    ? 'Saving...'
                    : editingProject
                    ? 'Save Changes'
                    : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="glass-card bg-dark-900 border border-dark-700/80 w-full max-w-md p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-100">
                  Delete Project
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  Are you sure you want to delete{' '}
                  <span className="font-medium text-gray-200">
                    "{deleteTarget.title}"
                  </span>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="bg-red-600 hover:bg-red-500 text-white font-medium py-2.5 px-5 rounded-xl transition-all duration-200 active:scale-95 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
