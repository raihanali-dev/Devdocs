import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { BarChart3, TrendingUp, Code2, Target, FolderKanban, Flame, Clock, Award } from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, Legend 
} from 'recharts';

const COLORS = {
  primary: '#7c3aed',
  accent: '#3b82f6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
};

const TOPIC_PALETTE = [
  COLORS.primary,
  COLORS.accent,
  COLORS.success,
  COLORS.warning,
  COLORS.info,
  COLORS.danger,
  '#8b6dff',
  '#ec4899',
];

const PROJECT_STATUS_META = [
  { key: 'Planning', color: COLORS.info, badgeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  { key: 'In Progress', color: COLORS.accent, badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  { key: 'Completed', color: COLORS.success, badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { key: 'On Hold', color: COLORS.warning, badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
];

const unwrapPayload = (res) => {
  if (!res || res.status !== 'fulfilled') return null;
  const raw = res.value?.data;
  if (raw && typeof raw === 'object' && 'data' in raw && raw.data !== undefined) {
    return raw.data;
  }
  return raw ?? null;
};

const toNumber = (val, fallback = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const extractHours = (entry) => {
  if (!entry || typeof entry !== 'object') return 0;
  if (entry.hours !== undefined) return Math.round(toNumber(entry.hours) * 100) / 100;
  if (entry.totalHours !== undefined) return Math.round(toNumber(entry.totalHours) * 100) / 100;
  if (entry.durationHours !== undefined) return Math.round(toNumber(entry.durationHours) * 100) / 100;
  const mins = entry.minutes ?? entry.totalMinutes ?? entry.duration ?? 0;
  return Math.round((toNumber(mins) / 60) * 100) / 100;
};

const formatShortDate = (dateObj) =>
  dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const formatDayName = (dateObj) =>
  dateObj.toLocaleDateString('en-US', { weekday: 'short' });

const formatLocalDateKey = (d) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toDateKey = (input) => {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : formatLocalDateKey(input);
  }
  const str = String(input).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return null;
  return formatLocalDateKey(d);
};

const buildDateWindow = (numDays) => {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = numDays - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push({
      dateKey: toDateKey(d),
      day: formatDayName(d),
      label: formatShortDate(d),
      hours: 0,
    });
  }
  return days;
};

const normalizeActivitySeries = (sessionsStats, dashboardData) => {
  const rawDaily =
    sessionsStats?.dailyActivity ||
    sessionsStats?.last30Days ||
    sessionsStats?.dailyHours ||
    sessionsStats?.dailyStats ||
    sessionsStats?.daily ||
    sessionsStats?.sessionsByDay ||
    dashboardData?.monthlyActivity ||
    dashboardData?.dailyActivity ||
    [];

  const rawWeekly =
    sessionsStats?.weeklyActivity ||
    sessionsStats?.last7Days ||
    dashboardData?.weeklyActivity ||
    [];

  const monthlyWindow = buildDateWindow(30);
  const monthlyMap = new Map(monthlyWindow.map((item) => [item.dateKey, item]));

  if (Array.isArray(rawDaily)) {
    rawDaily.forEach((entry) => {
      const dateStr = entry?.date || entry?._id || entry?.dayDate;
      const key = dateStr ? toDateKey(dateStr) : null;
      if (key && monthlyMap.has(key)) {
        monthlyMap.get(key).hours += extractHours(entry);
      }
    });
  } else if (rawDaily && typeof rawDaily === 'object') {
    Object.entries(rawDaily).forEach(([dateStr, val]) => {
      const key = toDateKey(dateStr);
      if (key && monthlyMap.has(key)) {
        const hrs = typeof val === 'number' ? val : extractHours(val);
        monthlyMap.get(key).hours += hrs;
      }
    });
  }

  let weeklyWindow = buildDateWindow(7);
  const weeklyMap = new Map(weeklyWindow.map((item) => [item.dateKey, item]));

  if (Array.isArray(rawWeekly) && rawWeekly.length > 0) {
    const hasDates = rawWeekly.some((e) => Boolean(e?.date || e?.dayDate || (e?._id && !Number.isNaN(new Date(e._id).getTime()))));
    if (hasDates) {
      const monthlyHadData = monthlyWindow.some((d) => d.hours > 0);
      rawWeekly.forEach((entry) => {
        const key = toDateKey(entry?.date || entry?.dayDate || entry?._id);
        const hrs = extractHours(entry);
        if (key && weeklyMap.has(key)) {
          weeklyMap.get(key).hours += hrs;
        }
        if (!monthlyHadData && key && monthlyMap.has(key)) {
          monthlyMap.get(key).hours += hrs;
        }
      });
    } else {
      weeklyWindow = rawWeekly.slice(-7).map((entry, idx) => ({
        dateKey: `day-${idx}`,
        day: entry?.day || entry?.name || entry?.label || `Day ${idx + 1}`,
        label: entry?.date || entry?.day || entry?.label || `Day ${idx + 1}`,
        hours: extractHours(entry),
      }));
    }
  } else {
    weeklyWindow = monthlyWindow.slice(-7);
  }

  // Round values cleanly
  monthlyWindow.forEach((d) => {
    d.hours = Math.round(d.hours * 100) / 100;
  });
  weeklyWindow.forEach((d) => {
    d.hours = Math.round(d.hours * 100) / 100;
  });

  // Group 30 days into 4 weeks (or use backend weeklyTrend if available)
  const raw4Weeks = sessionsStats?.weeklyTrend || sessionsStats?.last4Weeks || [];
  let monthlyWeekly = [];
  if (Array.isArray(raw4Weeks) && raw4Weeks.length > 0) {
    monthlyWeekly = raw4Weeks.slice(-4).map((w, idx) => ({
      label: w?.week || w?.label || w?.name || `Week ${idx + 1}`,
      hours: extractHours(w),
    }));
  } else {
    const chunkSizes = [7, 7, 8, 8];
    let offset = 0;
    monthlyWeekly = chunkSizes.map((size, idx) => {
      const slice = monthlyWindow.slice(offset, offset + size);
      offset += size;
      const sum = slice.reduce((acc, item) => acc + item.hours, 0);
      return {
        label: `Week ${idx + 1}`,
        hours: Math.round(sum * 100) / 100,
      };
    });
  }

  return { weeklyWindow, monthlyWindow, monthlyWeekly };
};

const normalizeProblems = (problemsStats, dashboardData) => {
  const source = problemsStats || dashboardData?.problemStats || dashboardData?.problems || {};
  const rawDiff =
    source.byDifficulty ||
    source.difficultyStats ||
    source.difficulties ||
    source.difficulty ||
    null;

  const diffCounts = { Easy: 0, Medium: 0, Hard: 0 };

  if (Array.isArray(rawDiff)) {
    rawDiff.forEach((item) => {
      const key = String(item?._id || item?.difficulty || item?.name || '').trim().toLowerCase();
      const count = toNumber(item?.count ?? item?.value ?? item?.total ?? item?.solved);
      if (key === 'easy') diffCounts.Easy += count;
      else if (key === 'medium') diffCounts.Medium += count;
      else if (key === 'hard') diffCounts.Hard += count;
    });
  } else if (rawDiff && typeof rawDiff === 'object') {
    Object.entries(rawDiff).forEach(([k, v]) => {
      const key = k.trim().toLowerCase();
      const count = toNumber(typeof v === 'object' ? v?.count ?? v?.value ?? v?.solved : v);
      if (key === 'easy') diffCounts.Easy += count;
      else if (key === 'medium') diffCounts.Medium += count;
      else if (key === 'hard') diffCounts.Hard += count;
    });
  } else {
    diffCounts.Easy = toNumber(source.easy ?? source.Easy);
    diffCounts.Medium = toNumber(source.medium ?? source.Medium);
    diffCounts.Hard = toNumber(source.hard ?? source.Hard);
  }

  const totalByDiff = diffCounts.Easy + diffCounts.Medium + diffCounts.Hard;
  const totalProblems = Math.max(
    toNumber(source.total ?? source.solved ?? source.totalSolved ?? totalByDiff),
    totalByDiff
  );

  const difficultyDistribution = [
    { name: 'Easy', value: diffCounts.Easy, color: COLORS.success },
    { name: 'Medium', value: diffCounts.Medium, color: COLORS.warning },
    { name: 'Hard', value: diffCounts.Hard, color: COLORS.danger },
  ].map((d) => ({
    ...d,
    percentage: totalByDiff > 0 ? Math.round((d.value / totalByDiff) * 100) : 0,
  }));

  const rawTopics =
    source.byTopic ||
    source.topicStats ||
    source.topics ||
    source.byTag ||
    source.tags ||
    null;

  let topicEntries = [];
  if (Array.isArray(rawTopics)) {
    topicEntries = rawTopics.map((item) => ({
      name: String(item?._id || item?.topic || item?.name || item?.tag || 'Other'),
      value: toNumber(item?.count ?? item?.value ?? item?.total ?? item?.solved),
    }));
  } else if (rawTopics && typeof rawTopics === 'object') {
    topicEntries = Object.entries(rawTopics).map(([name, val]) => ({
      name,
      value: toNumber(typeof val === 'object' ? val?.count ?? val?.value ?? val?.solved : val),
    }));
  }

  topicEntries = topicEntries
    .filter((t) => t.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const topicTotal = topicEntries.reduce((sum, t) => sum + t.value, 0);
  const topicDistribution = topicEntries.map((t, idx) => ({
    ...t,
    color: TOPIC_PALETTE[idx % TOPIC_PALETTE.length],
    percentage: topicTotal > 0 ? Math.round((t.value / topicTotal) * 100) : 0,
  }));

  return {
    totalProblems,
    totalByDiff,
    difficultyDistribution,
    topicDistribution,
  };
};

const normalizeProjectStatusKey = (rawStatus) => {
  const cleaned = String(rawStatus || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ');
  if (cleaned === 'planning' || cleaned === 'planned') return 'Planning';
  if (cleaned === 'in progress' || cleaned === 'active' || cleaned === 'ongoing') return 'In Progress';
  if (cleaned === 'completed' || cleaned === 'done' || cleaned === 'finished') return 'Completed';
  if (cleaned === 'on hold' || cleaned === 'paused' || cleaned === 'hold') return 'On Hold';
  return 'Planning';
};

const normalizeProjects = (projectsPayload, dashboardData) => {
  const list = Array.isArray(projectsPayload)
    ? projectsPayload
    : Array.isArray(projectsPayload?.projects)
      ? projectsPayload.projects
      : null;

  const counts = {
    Planning: 0,
    'In Progress': 0,
    Completed: 0,
    'On Hold': 0,
  };

  if (list) {
    list.forEach((proj) => {
      const key = normalizeProjectStatusKey(proj?.status);
      counts[key] += 1;
    });
  } else {
    const byStatus =
      projectsPayload?.byStatus ||
      dashboardData?.projectsByStatus ||
      dashboardData?.projectStats?.byStatus ||
      null;
    if (byStatus && typeof byStatus === 'object') {
      Object.entries(byStatus).forEach(([k, v]) => {
        const key = normalizeProjectStatusKey(k);
        counts[key] += toNumber(v);
      });
    }
  }

  const total = Object.values(counts).reduce((sum, c) => sum + c, 0);
  const statuses = PROJECT_STATUS_META.map((meta) => ({
    ...meta,
    count: counts[meta.key],
    percentage: total > 0 ? Math.round((counts[meta.key] / total) * 100) : 0,
  }));

  return { total, statuses };
};

const normalizeGoals = (goalsStats, dashboardData) => {
  const src = goalsStats || dashboardData?.goalStats || dashboardData?.goals || {};
  const byStatus = src.byStatus || {};

  const completed = toNumber(
    src.completed ?? src.completedGoals ?? byStatus.completed ?? byStatus.Completed
  );
  let total = toNumber(
    src.total ?? src.totalGoals ?? (
      completed +
      toNumber(src.active ?? src.inProgress ?? byStatus.active ?? byStatus['in-progress']) +
      toNumber(src.pending ?? src.paused ?? byStatus.pending)
    )
  );

  if (total < completed) total = completed;

  const explicitRate = src.completionRate ?? src.achievementRate ?? src.percentage;
  const percentage =
    total > 0
      ? Math.round((completed / total) * 100)
      : Math.min(100, Math.max(0, Math.round(toNumber(explicitRate))));

  const remaining = Math.max(0, total - completed);

  return {
    completed,
    total,
    remaining,
    percentage,
  };
};

const normalizeStreak = (sessionsStats, dashboardData, monthlyWindow) => {
  const current = toNumber(
    sessionsStats?.currentStreak ??
      sessionsStats?.streak?.current ??
      dashboardData?.currentStreak ??
      dashboardData?.streak?.current ??
      (typeof dashboardData?.streak === 'number' ? dashboardData.streak : 0)
  );

  const longest = Math.max(
    current,
    toNumber(
      sessionsStats?.longestStreak ??
        sessionsStats?.streak?.longest ??
        sessionsStats?.bestStreak ??
        dashboardData?.longestStreak ??
        dashboardData?.streak?.longest ??
        dashboardData?.bestStreak
    )
  );

  const rawCalendar =
    sessionsStats?.streakCalendar ||
    dashboardData?.streakCalendar ||
    null;

  const calendarDays = monthlyWindow.map((day, idx) => {
    let hours = day.hours;
    if (Array.isArray(rawCalendar) && rawCalendar[idx] !== undefined) {
      const c = rawCalendar[idx];
      hours = typeof c === 'number' ? c : extractHours(c);
    }
    let level = 0;
    if (hours > 0 && hours < 1) level = 1;
    else if (hours >= 1 && hours < 2.5) level = 2;
    else if (hours >= 2.5 && hours < 4.5) level = 3;
    else if (hours >= 4.5) level = 4;
    return {
      dateKey: day.dateKey,
      label: day.label,
      day: day.day,
      hours: Math.round(hours * 100) / 100,
      level,
    };
  });

  return { current, longest, calendarDays };
};

const CustomChartTooltip = ({ active, payload, label, unit = 'hrs' }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-dark-900/95 backdrop-blur-md border border-dark-700/80 rounded-xl px-3.5 py-2.5 shadow-xl">
      {label && <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <div key={idx} className="flex items-center gap-2 text-sm">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: entry.color || COLORS.primary }}
          />
          <span className="text-gray-300">{entry.name || 'Value'}:</span>
          <span className="font-semibold text-white">
            {entry.value} {unit}
          </span>
        </div>
      ))}
    </div>
  );
};

const PieTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  const pct = item?.payload?.percentage;
  return (
    <div className="bg-dark-900/95 backdrop-blur-md border border-dark-700/80 rounded-xl px-3.5 py-2.5 shadow-xl">
      <div className="flex items-center gap-2 text-sm">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: item?.payload?.color || item?.color || COLORS.primary }}
        />
        <span className="font-medium text-white">{item.name}:</span>
        <span className="text-gray-300 font-semibold">
          {item.value}
          {pct !== undefined ? ` (${pct}%)` : ''}
        </span>
      </div>
    </div>
  );
};

const renderDifficultyLabel = ({ cx, cy, midAngle, outerRadius, percent, value, name }) => {
  if (!value || percent < 0.03) return null;
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 18;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="#e5e7eb"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={12}
      fontWeight={500}
    >
      {`${name}: ${value} (${Math.round(percent * 100)}%)`}
    </text>
  );
};

const renderTopicLabel = ({ cx, cy, midAngle, outerRadius, percent, value }) => {
  if (!value || percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 15;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="#d1d5db"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontSize={11}
      fontWeight={500}
    >
      {`${value} (${Math.round(percent * 100)}%)`}
    </text>
  );
};

const EmptyChartState = ({ icon: Icon, message }) => (
  <div className="h-64 flex flex-col items-center justify-center text-center px-4">
    <div className="w-12 h-12 rounded-xl bg-dark-800/80 border border-dark-700/60 flex items-center justify-center mb-3">
      <Icon className="w-6 h-6 text-gray-500" />
    </div>
    <p className="text-sm text-gray-400">{message}</p>
  </div>
);

const AnalyticsSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="h-9 w-48 bg-dark-800 rounded-xl" />
      <div className="h-8 w-36 bg-dark-800 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="glass-card p-5 h-28 bg-dark-900/60" />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="glass-card p-6 h-80 bg-dark-900/60" />
      <div className="glass-card p-6 h-80 bg-dark-900/60" />
    </div>
    <div className="glass-card p-6 h-80 bg-dark-900/60" />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="glass-card p-6 h-72 bg-dark-900/60" />
      <div className="glass-card p-6 h-72 bg-dark-900/60" />
      <div className="glass-card p-6 h-72 bg-dark-900/60" />
    </div>
  </div>
);

const STREAK_LEVEL_CLASSES = [
  'bg-dark-800/80 border-dark-700/50',
  'bg-primary-900/60 border-primary-700/40',
  'bg-primary-700/60 border-primary-600/50',
  'bg-primary-500/80 border-primary-400/60',
  'bg-emerald-500/90 border-emerald-400/70',
];

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [trendMode, setTrendMode] = useState('daily'); // 'daily' | 'weekly'
  const [trendChartType, setTrendChartType] = useState('area'); // 'area' | 'line'
  const [data, setData] = useState({
    weeklyActivity: [],
    monthlyDaily: [],
    monthlyWeekly: [],
    difficultyDistribution: [],
    topicDistribution: [],
    totalProblems: 0,
    totalByDiff: 0,
    projectStats: { total: 0, statuses: PROJECT_STATUS_META.map((m) => ({ ...m, count: 0, percentage: 0 })) },
    goalStats: { completed: 0, total: 0, remaining: 0, percentage: 0 },
    streak: { current: 0, longest: 0, calendarDays: [] },
    summary: { weeklyHours: 0, monthlyHours: 0, activeDays: 0 },
  });

  useEffect(() => {
    let isMounted = true;

    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);

      try {
        const results = await Promise.allSettled([
          api.get('/sessions/stats'),
          api.get('/problems/stats'),
          api.get('/goals/stats'),
          api.get('/projects'),
          api.get('/dashboard'),
        ]);

        if (!isMounted) return;

        const allFailed = results.every((r) => r.status === 'rejected');
        if (allFailed) {
          setError('Unable to load analytics data. Please try again.');
          setLoading(false);
          return;
        }

        const [sessionsRes, problemsRes, goalsRes, projectsRes, dashboardRes] = results;
        const sessionsStats = unwrapPayload(sessionsRes);
        const problemsStats = unwrapPayload(problemsRes);
        const goalsStats = unwrapPayload(goalsRes);
        const projectsPayload = unwrapPayload(projectsRes);
        const dashboardData = unwrapPayload(dashboardRes);

        const { weeklyWindow, monthlyWindow, monthlyWeekly } = normalizeActivitySeries(
          sessionsStats,
          dashboardData
        );

        const problems = normalizeProblems(problemsStats, dashboardData);
        const projectStats = normalizeProjects(projectsPayload, dashboardData);
        const goalStats = normalizeGoals(goalsStats, dashboardData);
        const streak = normalizeStreak(sessionsStats, dashboardData, monthlyWindow);

        const weeklyHours = Math.round(
          weeklyWindow.reduce((sum, d) => sum + d.hours, 0) * 10
        ) / 10;

        const computedMonthlyHours =
          Math.round(monthlyWindow.reduce((sum, d) => sum + d.hours, 0) * 10) / 10;
        const monthlyHours =
          computedMonthlyHours > 0
            ? computedMonthlyHours
            : Math.round(
                toNumber(sessionsStats?.totalHours ?? dashboardData?.totalHours) * 10
              ) / 10;

        const activeDays = monthlyWindow.filter((d) => d.hours > 0).length;

        setData({
          weeklyActivity: weeklyWindow,
          monthlyDaily: monthlyWindow,
          monthlyWeekly,
          difficultyDistribution: problems.difficultyDistribution,
          topicDistribution: problems.topicDistribution,
          totalProblems: problems.totalProblems,
          totalByDiff: problems.totalByDiff,
          projectStats,
          goalStats,
          streak,
          summary: {
            weeklyHours,
            monthlyHours,
            activeDays,
          },
        });
      } catch (err) {
        if (isMounted) {
          setError('An unexpected error occurred while loading analytics.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAnalytics();
    return () => {
      isMounted = false;
    };
  }, []);

  const hasWeeklyData = data.weeklyActivity.some((d) => d.hours > 0);
  const monthlySeries = trendMode === 'daily' ? data.monthlyDaily : data.monthlyWeekly;
  const hasMonthlyData = monthlySeries.some((d) => d.hours > 0);
  const hasDifficultyData = data.difficultyDistribution.some((d) => d.value > 0);
  const hasTopicData = data.topicDistribution.length > 0;

  const goalChartData =
    data.goalStats.total > 0
      ? [
          {
            name: 'Completed',
            value: data.goalStats.completed,
            color: COLORS.success,
            percentage: data.goalStats.percentage,
          },
          {
            name: 'Remaining',
            value: data.goalStats.remaining,
            color: '#2a2a3d',
            percentage: 100 - data.goalStats.percentage,
          },
        ]
      : [{ name: 'No Goals', value: 1, color: '#2a2a3d', percentage: 0 }];

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        <AnalyticsSkeleton />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 border border-primary-500/30 flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Analytics
            </h1>
            <p className="text-sm text-gray-400">
              Track your coding momentum, problem solving, and project progress
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-dark-900/70 border border-dark-700/60 text-xs font-medium text-gray-300 self-start sm:self-auto">
          <Clock className="w-3.5 h-3.5 text-primary-400" />
          <span>Last 30 days</span>
        </div>
      </div>

      {error && (
        <div className="glass-card border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Weekly Hours
            </span>
            <Clock className="w-4 h-4 text-primary-400" />
          </div>
          <div className="text-2xl font-bold text-white">{data.summary.weeklyHours} hrs</div>
          <p className="text-xs text-gray-400 mt-1">
            {data.summary.monthlyHours} hrs over last 30 days
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              DSA Problems
            </span>
            <Code2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">{data.totalProblems}</div>
          <p className="text-xs text-gray-400 mt-1">
            {data.topicDistribution.length} topics practiced
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Goal Achievement
            </span>
            <Target className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-white">{data.goalStats.percentage}%</div>
          <p className="text-xs text-gray-400 mt-1">
            {data.goalStats.completed} of {data.goalStats.total} goals completed
          </p>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Coding Streak
            </span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white">{data.streak.current} days</div>
          <p className="text-xs text-gray-400 mt-1">
            Longest streak: {data.streak.longest} days
          </p>
        </div>
      </div>

      {/* Row 1: Weekly Coding Activity + Monthly Activity Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Weekly Coding Activity */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-primary-500/15 text-primary-400">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Weekly Coding Activity</h2>
                <p className="text-xs text-gray-400">Hours coded per day (last 7 days)</p>
              </div>
            </div>
            <span className="text-sm font-semibold text-primary-400">
              {data.summary.weeklyHours} hrs total
            </span>
          </div>

          {hasWeeklyData ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.weeklyActivity} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="purpleBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b6dff" stopOpacity={1} />
                      <stop offset="100%" stopColor={COLORS.primary} stopOpacity={0.75} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2d2d3d" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="#84858c"
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#84858c"
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals
                  />
                  <Tooltip content={<CustomChartTooltip unit="hrs" />} cursor={{ fill: 'rgba(124, 58, 237, 0.08)' }} />
                  <Bar
                    dataKey="hours"
                    name="Coding Hours"
                    fill="url(#purpleBarGradient)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartState
              icon={Clock}
              message="No coding sessions recorded in the last 7 days yet."
            />
          )}
        </div>

        {/* 3. Monthly Activity Trend */}
        <div className="glass-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/15 text-blue-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Monthly Activity Trend</h2>
                <p className="text-xs text-gray-400">
                  {trendMode === 'daily' ? 'Daily coding hours (last 30 days)' : 'Weekly totals (last 4 weeks)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex bg-dark-800/80 border border-dark-700/60 rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTrendMode('daily')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    trendMode === 'daily'
                      ? 'bg-blue-500/20 text-blue-400 font-medium'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  30 Days
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('weekly')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    trendMode === 'weekly'
                      ? 'bg-blue-500/20 text-blue-400 font-medium'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  4 Weeks
                </button>
              </div>
              <div className="flex bg-dark-800/80 border border-dark-700/60 rounded-lg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTrendChartType('area')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    trendChartType === 'area'
                      ? 'bg-dark-700 text-white font-medium'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  Area
                </button>
                <button
                  type="button"
                  onClick={() => setTrendChartType('line')}
                  className={`px-2 py-1 rounded-md transition-colors ${
                    trendChartType === 'line'
                      ? 'bg-dark-700 text-white font-medium'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  Line
                </button>
              </div>
            </div>
          </div>

          {hasMonthlyData ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                {trendChartType === 'area' ? (
                  <AreaChart data={monthlySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="blueAreaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.accent} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={COLORS.accent} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d2d3d" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#84858c"
                      tick={{ fill: '#9ca3af', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval={trendMode === 'daily' ? 4 : 0}
                    />
                    <YAxis
                      stroke="#84858c"
                      tick={{ fill: '#9ca3af', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomChartTooltip unit="hrs" />} />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      name="Coding Hours"
                      stroke={COLORS.accent}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#blueAreaGradient)"
                      activeDot={{ r: 5, fill: COLORS.accent, stroke: '#fff', strokeWidth: 1.5 }}
                    />
                  </AreaChart>
                ) : (
                  <LineChart data={monthlySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#2d2d3d" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#84858c"
                      tick={{ fill: '#9ca3af', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      interval={trendMode === 'daily' ? 4 : 0}
                    />
                    <YAxis
                      stroke="#84858c"
                      tick={{ fill: '#9ca3af', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomChartTooltip unit="hrs" />} />
                    <Line
                      type="monotone"
                      dataKey="hours"
                      name="Coding Hours"
                      stroke={COLORS.accent}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: COLORS.accent }}
                      activeDot={{ r: 5, fill: COLORS.accent, stroke: '#fff', strokeWidth: 1.5 }}
                    />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChartState
              icon={TrendingUp}
              message="Log coding sessions to see your 30-day activity trend."
            />
          )}
        </div>
      </div>

      {/* 2. DSA Problem Distribution */}
      <div className="glass-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">DSA Problem Distribution</h2>
              <p className="text-xs text-gray-400">Breakdown by difficulty level and top topics</p>
            </div>
          </div>
          <span className="text-sm font-medium text-gray-300">
            Total Solved: <span className="text-white font-semibold">{data.totalProblems}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Difficulty PieChart */}
          <div className="bg-dark-950/40 border border-dark-800/80 rounded-xl p-5">
            <h3 className="text-sm font-medium text-gray-200 mb-3">By Difficulty</h3>
            {hasDifficultyData ? (
              <>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.difficultyDistribution.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={68}
                        paddingAngle={3}
                        label={renderDifficultyLabel}
                        labelLine={{ stroke: '#4c4d52' }}
                      >
                        {data.difficultyDistribution
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                          ))}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                      <Legend
                        verticalAlign="bottom"
                        height={28}
                        formatter={(value) => <span className="text-xs text-gray-300">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-3">
                  {data.difficultyDistribution.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-lg bg-dark-900/70 border border-dark-800 px-3 py-2 text-center"
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span>{item.name}</span>
                      </div>
                      <div className="text-base font-bold text-white mt-0.5">{item.value}</div>
                      <div className="text-[11px] text-gray-400">{item.percentage}%</div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyChartState icon={Code2} message="No DSA problems tracked by difficulty yet." />
            )}
          </div>

          {/* Topics PieChart */}
          <div className="bg-dark-950/40 border border-dark-800/80 rounded-xl p-5">
            <h3 className="text-sm font-medium text-gray-200 mb-3">
              By Topic (Top {Math.min(8, Math.max(5, data.topicDistribution.length))})
            </h3>
            {hasTopicData ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.topicDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={66}
                        paddingAngle={2}
                        label={renderTopicLabel}
                        labelLine={{ stroke: '#4c4d52' }}
                      >
                        {data.topicDistribution.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {data.topicDistribution.map((topic) => (
                    <div key={topic.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: topic.color }}
                          />
                          <span className="text-gray-200 truncate">{topic.name}</span>
                        </div>
                        <span className="text-gray-400 shrink-0 font-medium">
                          {topic.value} ({topic.percentage}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-dark-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${topic.percentage}%`,
                            backgroundColor: topic.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyChartState icon={Code2} message="Solve and tag DSA problems to view topic distribution." />
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Project Completion Stats + Goal Achievement Rate + Coding Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 4. Project Completion Stats */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-cyan-500/15 text-cyan-400">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">Project Completion</h2>
                  <p className="text-xs text-gray-400">Projects grouped by status</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-dark-800 text-gray-300 border border-dark-700">
                {data.projectStats.total} total
              </span>
            </div>

            {data.projectStats.total > 0 ? (
              <div className="space-y-4">
                {data.projectStats.statuses.map((status) => (
                  <div key={status.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className={`px-2 py-0.5 rounded-md text-xs font-medium border ${status.badgeClass}`}>
                        {status.key}
                      </span>
                      <span className="text-xs text-gray-300 font-medium">
                        {status.count} {status.count === 1 ? 'project' : 'projects'} ({status.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-dark-800/90 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${status.percentage}%`,
                          backgroundColor: status.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyChartState icon={FolderKanban} message="No projects created yet." />
            )}
          </div>
        </div>

        {/* 5. Goal Achievement Rate */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Goal Achievement Rate</h2>
                <p className="text-xs text-gray-400">Completed vs total goals</p>
              </div>
            </div>
          </div>

          <div className="relative h-52 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={goalChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={82}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {goalChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                {data.goalStats.total > 0 && <Tooltip content={<PieTooltip />} />}
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-bold text-white">
                {data.goalStats.percentage}%
              </span>
              <span className="text-xs text-gray-400">Achieved</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-dark-800/80 text-center">
            <div>
              <p className="text-xs text-gray-400">Completed</p>
              <p className="text-base font-semibold text-emerald-400">{data.goalStats.completed}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Remaining</p>
              <p className="text-base font-semibold text-gray-200">{data.goalStats.remaining}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Total</p>
              <p className="text-base font-semibold text-white">{data.goalStats.total}</p>
            </div>
          </div>
        </div>

        {/* 6. Coding Streak */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/15 text-amber-400">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">Coding Streak</h2>
                  <p className="text-xs text-gray-400">Consistency over last 30 days</p>
                </div>
              </div>
              <span className="text-xs text-gray-400">
                {data.summary.activeDays}/30 active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="rounded-xl bg-dark-950/60 border border-amber-500/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-amber-400 font-medium mb-1">
                  <Flame className="w-3.5 h-3.5" />
                  <span>Current Streak</span>
                </div>
                <div className="text-2xl font-bold text-white">
                  {data.streak.current} <span className="text-xs font-normal text-gray-400">days</span>
                </div>
              </div>

              <div className="rounded-xl bg-dark-950/60 border border-primary-500/20 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-primary-400 font-medium mb-1">
                  <Award className="w-3.5 h-3.5" />
                  <span>Longest Streak</span>
                </div>
                <div className="text-2xl font-bold text-white">
                  {data.streak.longest} <span className="text-xs font-normal text-gray-400">days</span>
                </div>
              </div>
            </div>

            {/* 30-Day Streak Heatmap */}
            <div>
              <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
                <span>30-Day Activity</span>
                <div className="flex items-center gap-1">
                  <span>Less</span>
                  {STREAK_LEVEL_CLASSES.map((cls, idx) => (
                    <span key={idx} className={`w-2.5 h-2.5 rounded-sm border ${cls}`} />
                  ))}
                  <span>More</span>
                </div>
              </div>
              <div className="grid grid-cols-10 gap-1.5">
                {data.streak.calendarDays.map((day) => (
                  <div
                    key={day.dateKey}
                    title={`${day.label}: ${day.hours} hrs`}
                    className={`aspect-square rounded-md border transition-transform hover:scale-110 ${
                      STREAK_LEVEL_CLASSES[day.level]
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
