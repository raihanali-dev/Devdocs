import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import {
  Clock, Code2, Flame, FolderKanban, Target, TrendingUp,
  Activity, BookOpen, Zap, ArrowUpRight
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const buildDefaultWeeklyActivity = () => {
  const days = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    days.push({
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      fullDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      hours: 0,
    });
  }

  return days;
};

const DEFAULT_DASHBOARD_DATA = {
  stats: {
    totalCodingHours: 0,
    problemsSolved: 0,
    currentStreak: 0,
    activeProjects: 0,
    completedGoals: 0,
  },
  weeklyActivity: buildDefaultWeeklyActivity(),
  recentActivities: [],
  quickStats: {
    mostSolvedTopic: null,
    mostSolvedTopicCount: 0,
    bestDay: null,
    bestDayHours: 0,
    goalCompletionRate: 0,
    totalGoals: 0,
    completedGoals: 0,
  },
};

const ACTIVITY_TYPE_CONFIG = {
  problem: {
    label: 'DSA Tracker',
    link: '/dsa-tracker',
    icon: Code2,
    iconBg: 'bg-emerald-500/15 border-emerald-500/30',
    iconColor: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  },
  journal: {
    label: 'Journal',
    link: '/journal',
    icon: BookOpen,
    iconBg: 'bg-blue-500/15 border-blue-500/30',
    iconColor: 'text-blue-400',
    badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  },
  goal: {
    label: 'Goals',
    link: '/goals',
    icon: Target,
    iconBg: 'bg-pink-500/15 border-pink-500/30',
    iconColor: 'text-pink-400',
    badgeClass: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  },
  project: {
    label: 'Projects',
    link: '/projects',
    icon: FolderKanban,
    iconBg: 'bg-purple-500/15 border-purple-500/30',
    iconColor: 'text-purple-400',
    badgeClass: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  },
  session: {
    label: 'Sessions',
    link: '/analytics',
    icon: Clock,
    iconBg: 'bg-cyan-500/15 border-cyan-500/30',
    iconColor: 'text-cyan-400',
    badgeClass: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  },
};

const normalizeActivityType = (rawType = '') => {
  const type = String(rawType).toLowerCase();
  if (type.includes('problem') || type.includes('dsa')) return 'problem';
  if (type.includes('journal') || type.includes('note')) return 'journal';
  if (type.includes('goal')) return 'goal';
  if (type.includes('project')) return 'project';
  if (type.includes('session') || type.includes('coding') || type.includes('timer')) return 'session';
  return 'default';
};

const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'Just now';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return String(timestamp);

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const normalizeDashboardPayload = (raw) => {
  const payload = raw?.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
    ? raw.data
    : raw || {};

  const statsSource = payload.stats || payload;
  const quickSource = payload.quickStats || payload;

  const rawWeekly = Array.isArray(payload.weeklyActivity)
    ? payload.weeklyActivity
    : Array.isArray(payload.codingHoursWeekly)
      ? payload.codingHoursWeekly
      : null;

  const weeklyActivity = rawWeekly && rawWeekly.length > 0
    ? rawWeekly.map((item, idx) => ({
        day: item.day || item.label || item.date || `Day ${idx + 1}`,
        fullDate: item.fullDate || item.date || item.day || '',
        hours: Number(item.hours ?? item.codingHours ?? item.duration ?? item.value ?? 0),
      }))
    : buildDefaultWeeklyActivity();

  const rawActivities = Array.isArray(payload.recentActivities)
    ? payload.recentActivities
    : Array.isArray(payload.activities)
      ? payload.activities
      : [];

  const recentActivities = rawActivities.map((item, index) => ({
    id: item.id || item._id || `activity-${index}`,
    type: normalizeActivityType(item.type || item.category),
    description: item.description || item.title || item.message || 'Developer activity logged',
    meta: item.meta || item.subtitle || item.topic || item.status || '',
    timestamp: item.timestamp || item.createdAt || item.date || null,
  }));

  const completedGoalsCount = Number(statsSource.completedGoals ?? quickSource.completedGoals ?? 0);
  const totalGoalsCount = Number(quickSource.totalGoals ?? statsSource.totalGoals ?? 0);
  const computedRate = totalGoalsCount > 0
    ? Math.round((completedGoalsCount / totalGoalsCount) * 100)
    : 0;

  // Derive best day from weekly activity if backend didn't explicitly provide one
  const topWeeklyDay = weeklyActivity.reduce(
    (best, curr) => (curr.hours > best.hours ? curr : best),
    { day: null, hours: 0 }
  );

  return {
    stats: {
      totalCodingHours: Number(statsSource.totalCodingHours ?? statsSource.codingHours ?? 0),
      problemsSolved: Number(statsSource.problemsSolved ?? statsSource.solvedProblems ?? 0),
      currentStreak: Number(statsSource.currentStreak ?? statsSource.streak ?? 0),
      activeProjects: Number(statsSource.activeProjects ?? 0),
      completedGoals: completedGoalsCount,
    },
    weeklyActivity,
    recentActivities,
    quickStats: {
      mostSolvedTopic: quickSource.mostSolvedTopic || quickSource.topTopic || null,
      mostSolvedTopicCount: Number(quickSource.mostSolvedTopicCount ?? quickSource.topTopicCount ?? 0),
      bestDay: quickSource.bestDay || (topWeeklyDay.hours > 0 ? topWeeklyDay.day : null),
      bestDayHours: Number(quickSource.bestDayHours ?? topWeeklyDay.hours ?? 0),
      goalCompletionRate: Number(quickSource.goalCompletionRate ?? computedRate),
      totalGoals: totalGoalsCount,
      completedGoals: completedGoalsCount,
    },
  };
};

const CustomChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;

  const entry = payload[0];
  const hours = Number(entry.value ?? 0);
  const fullDate = entry.payload?.fullDate;

  return (
    <div className="glass-card px-3.5 py-2.5 shadow-xl border border-primary-500/30 bg-dark-900/95">
      <p className="text-xs font-medium text-gray-400">
        {fullDate && fullDate !== label ? `${label} · ${fullDate}` : label}
      </p>
      <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary-400 to-accent-400" />
        <span>{hours.toFixed(1)} hrs</span>
      </p>
    </div>
  );
};

const DashboardSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    {/* Header skeleton */}
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="space-y-2">
        <div className="h-8 w-64 bg-dark-800 rounded-lg" />
        <div className="h-4 w-80 bg-dark-800/70 rounded-lg" />
      </div>
      <div className="h-10 w-36 bg-dark-800 rounded-xl" />
    </div>

    {/* Stat cards skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {Array.from({ length: 5 }).map((_, idx) => (
        <div key={idx} className="glass-card p-6 space-y-4">
          <div className="w-12 h-12 rounded-xl bg-dark-800" />
          <div className="space-y-2">
            <div className="h-8 w-20 bg-dark-800 rounded-lg" />
            <div className="h-4 w-28 bg-dark-800/70 rounded-lg" />
          </div>
        </div>
      ))}
    </div>

    {/* Chart & Quick Stats skeleton */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="glass-card p-6 lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-6 w-44 bg-dark-800 rounded-lg" />
          <div className="h-5 w-24 bg-dark-800/70 rounded-lg" />
        </div>
        <div className="h-72 w-full bg-dark-800/40 rounded-xl" />
      </div>
      <div className="glass-card p-6 space-y-4">
        <div className="h-6 w-32 bg-dark-800 rounded-lg" />
        {Array.from({ length: 3 }).map((_, idx) => (
          <div key={idx} className="h-24 bg-dark-800/40 rounded-xl" />
        ))}
      </div>
    </div>

    {/* Recent Activities skeleton */}
    <div className="glass-card p-6 space-y-4">
      <div className="h-6 w-40 bg-dark-800 rounded-lg" />
      {Array.from({ length: 4 }).map((_, idx) => (
        <div key={idx} className="h-16 bg-dark-800/40 rounded-xl" />
      ))}
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(DEFAULT_DASHBOARD_DATA);
  const [loading, setLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const response = await api.get('/dashboard');
        if (!isMounted) return;
        setDashboard(normalizeDashboardPayload(response.data));
        setIsFallback(false);
      } catch (err) {
        if (!isMounted) return;
        // Gracefully fall back to default placeholders when API data isn't available yet
        setDashboard(DEFAULT_DASHBOARD_DATA);
        setIsFallback(true);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const { stats, weeklyActivity, recentActivities, quickStats } = dashboard;
  const totalWeeklyHours = weeklyActivity.reduce((sum, day) => sum + (Number(day.hours) || 0), 0);
  const clampedGoalRate = Math.min(100, Math.max(0, quickStats.goalCompletionRate || 0));

  const statCards = [
    {
      label: 'Total Coding Hours',
      value: `${Number.isInteger(stats.totalCodingHours) ? stats.totalCodingHours : stats.totalCodingHours.toFixed(1)}h`,
      icon: Clock,
      gradientBg: 'bg-gradient-to-br from-blue-500 to-cyan-500',
      glowShadow: 'shadow-lg shadow-blue-500/25',
      accentBorder: 'hover:border-blue-500/40',
    },
    {
      label: 'Problems Solved',
      value: stats.problemsSolved,
      icon: Code2,
      gradientBg: 'bg-gradient-to-br from-emerald-500 to-green-500',
      glowShadow: 'shadow-lg shadow-emerald-500/25',
      accentBorder: 'hover:border-emerald-500/40',
    },
    {
      label: 'Current Streak',
      value: `${stats.currentStreak} ${stats.currentStreak === 1 ? 'day' : 'days'}`,
      icon: Flame,
      gradientBg: 'bg-gradient-to-br from-orange-500 to-amber-500',
      glowShadow: 'shadow-lg shadow-orange-500/25',
      accentBorder: 'hover:border-orange-500/40',
    },
    {
      label: 'Active Projects',
      value: stats.activeProjects,
      icon: FolderKanban,
      gradientBg: 'bg-gradient-to-br from-purple-500 to-primary-500',
      glowShadow: 'shadow-lg shadow-purple-500/25',
      accentBorder: 'hover:border-purple-500/40',
    },
    {
      label: 'Completed Goals',
      value: stats.completedGoals,
      icon: Target,
      gradientBg: 'bg-gradient-to-br from-pink-500 to-rose-500',
      glowShadow: 'shadow-lg shadow-pink-500/25',
      accentBorder: 'hover:border-pink-500/40',
    },
  ];

  const activityTypeLinks = [
    { key: 'problem', label: 'Problems', to: '/dsa-tracker', icon: Code2 },
    { key: 'journal', label: 'Journal', to: '/journal', icon: BookOpen },
    { key: 'goal', label: 'Goals', to: '/goals', icon: Target },
    { key: 'project', label: 'Projects', to: '/projects', icon: FolderKanban },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Welcome back{user?.name ? `, ` : ''}
            {user?.name && <span className="gradient-text">{user.name}</span>}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Here&apos;s an overview of your coding momentum, problems, and goals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isFallback && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-dark-800/80 text-gray-400 border border-dark-700/60">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Awaiting live data
            </span>
          )}
          <Link
            to="/analytics"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium bg-dark-800/80 hover:bg-dark-700/80 text-gray-200 border border-dark-700/60 hover:border-primary-500/40 transition-all duration-200"
          >
            <TrendingUp className="w-4 h-4 text-primary-400" />
            Analytics
            <ArrowUpRight className="w-4 h-4 text-gray-400" />
          </Link>
        </div>
      </div>

      {/* Stat Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const IconComponent = card.icon;
          return (
            <div
              key={card.label}
              className={`stat-card flex flex-col justify-between gap-4 ${card.accentBorder}`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`w-11 h-11 rounded-xl ${card.gradientBg} ${card.glowShadow} flex items-center justify-center text-white`}
                >
                  <IconComponent className="w-5 h-5" />
                </div>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {card.value}
                </p>
                <p className="text-sm text-gray-400 mt-1">{card.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Weekly Activity Chart + Quick Stats Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Activity Chart */}
        <div className="glass-card p-6 lg:col-span-2 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
            <div>
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary-400" />
                Weekly Coding Activity
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Coding hours logged across the last 7 days
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xl font-bold gradient-text">
                {totalWeeklyHours.toFixed(1)} hrs
              </span>
              <p className="text-xs text-gray-400">This week</p>
            </div>
          </div>

          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={weeklyActivity}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="codingHoursGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.45} />
                    <stop offset="55%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="codingHoursStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8b6dff" />
                    <stop offset="100%" stopColor="#60a5fa" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#434347"
                  strokeOpacity={0.3}
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#adaeb3', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#adaeb3', fontSize: 12 }}
                  tickFormatter={(value) => `${value}h`}
                  allowDecimals={true}
                />
                <Tooltip
                  content={<CustomChartTooltip />}
                  cursor={{ stroke: '#7c3aed', strokeWidth: 1, strokeDasharray: '4 4' }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="url(#codingHoursStroke)"
                  strokeWidth={2.5}
                  fill="url(#codingHoursGradient)"
                  activeDot={{
                    r: 5,
                    fill: '#8b6dff',
                    stroke: '#13131d',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Stats Sidebar */}
        <div className="glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent-400" />
              Quick Stats
            </h2>
            <Link
              to="/analytics"
              className="text-xs font-medium text-primary-400 hover:text-primary-300 inline-flex items-center gap-1 transition-colors"
            >
              Details
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3.5 flex-1 flex flex-col justify-center">
            {/* Most Solved DSA Topic */}
            <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-emerald-500/30 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  Most Solved DSA Topic
                </span>
                <Code2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-base font-semibold text-white truncate">
                {quickStats.mostSolvedTopic || 'No topic data yet'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {quickStats.mostSolvedTopic
                  ? `${quickStats.mostSolvedTopicCount} problems solved`
                  : 'Solve DSA problems to track top topics'}
              </p>
            </div>

            {/* Best Day This Week */}
            <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-orange-500/30 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  Best Day This Week
                </span>
                <Flame className="w-4 h-4 text-orange-400" />
              </div>
              <p className="text-base font-semibold text-white">
                {quickStats.bestDay || 'No sessions yet'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {quickStats.bestDayHours > 0
                  ? `${quickStats.bestDayHours.toFixed(1)} coding hours logged`
                  : 'Log a session to set your weekly peak'}
              </p>
            </div>

            {/* Goal Completion Rate */}
            <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700/50 hover:border-pink-500/30 transition-colors">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  Goal Completion Rate
                </span>
                <Target className="w-4 h-4 text-pink-400" />
              </div>
              <div className="flex items-baseline justify-between">
                <p className="text-xl font-bold text-white">{clampedGoalRate}%</p>
                <span className="text-xs text-gray-400">
                  {quickStats.totalGoals > 0
                    ? `${quickStats.completedGoals} of ${quickStats.totalGoals} goals`
                    : `${stats.completedGoals} completed`}
                </span>
              </div>
              <div className="w-full h-2 bg-dark-900 rounded-full overflow-hidden mt-2.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-500 to-pink-500 transition-all duration-500"
                  style={{ width: `${clampedGoalRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="glass-card p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary-400" />
              Recent Activities
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Latest updates across your DSA practice, journal, goals, and projects
            </p>
          </div>

          {/* View All links for each activity type */}
          <div className="flex flex-wrap items-center gap-2">
            {activityTypeLinks.map((item) => {
              const TypeIcon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-dark-800/60 hover:bg-dark-700/80 text-gray-300 hover:text-white border border-dark-700/50 hover:border-primary-500/40 transition-all duration-200"
                >
                  <TypeIcon className="w-3.5 h-3.5 text-primary-400" />
                  View All {item.label}
                  <ArrowUpRight className="w-3 h-3 text-gray-400" />
                </Link>
              );
            })}
          </div>
        </div>

        {recentActivities.length > 0 ? (
          <div className="divide-y divide-dark-800/80">
            {recentActivities.map((activity) => {
              const config = ACTIVITY_TYPE_CONFIG[activity.type] || {
                label: 'Activity',
                link: '/analytics',
                icon: Activity,
                iconBg: 'bg-primary-500/15 border-primary-500/30',
                iconColor: 'text-primary-400',
                badgeClass: 'bg-primary-500/10 text-primary-400 border-primary-500/20',
              };
              const ActivityIcon = config.icon;

              return (
                <div
                  key={activity.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${config.iconBg}`}
                    >
                      <ActivityIcon className={`w-4 h-4 ${config.iconColor}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-100 truncate">
                        {activity.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border ${config.badgeClass}`}
                        >
                          {config.label}
                        </span>
                        {activity.meta && (
                          <span className="text-xs text-gray-400 truncate">
                            {activity.meta}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          {formatTimestamp(activity.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={config.link}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-primary-400 shrink-0 transition-colors self-end sm:self-center"
                  >
                    View All
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 px-4 text-center rounded-xl bg-dark-800/30 border border-dashed border-dark-700/70">
            <div className="w-12 h-12 rounded-2xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center mx-auto mb-3">
              <Activity className="w-6 h-6 text-primary-400" />
            </div>
            <p className="text-sm font-medium text-gray-200">
              No recent activities recorded yet
            </p>
            <p className="text-xs text-gray-400 mt-1 max-w-md mx-auto">
              Start solving DSA problems, writing dev journal entries, updating projects, or completing goals to see your timeline here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
