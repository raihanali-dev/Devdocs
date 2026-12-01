import React from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  LayoutDashboard,
  Target,
  BookOpen,
  BarChart3,
  FolderKanban,
  Clock,
  Rocket,
  Shield,
  Zap,
  ArrowRight,
  Terminal,
  Github,
} from 'lucide-react';

const features = [
  {
    icon: Code2,
    title: 'DSA Problem Tracker',
    description:
      'Track your problem-solving journey across platforms, categorize by topic and difficulty, and master patterns systematically.',
    gradient: 'from-primary-500/20 to-purple-500/10',
    iconColor: 'text-primary-400',
  },
  {
    icon: FolderKanban,
    title: 'Project Management',
    description:
      'Kanban boards and progress tracking to organize milestones, ship side projects faster, and keep every repo moving forward.',
    gradient: 'from-accent-500/20 to-cyan-500/10',
    iconColor: 'text-accent-400',
  },
  {
    icon: BookOpen,
    title: 'Coding Journal',
    description:
      'Document your learning journey, capture architecture notes, bug fixes, and daily reflections in one searchable space.',
    gradient: 'from-fuchsia-500/20 to-primary-500/10',
    iconColor: 'text-fuchsia-400',
  },
  {
    icon: Target,
    title: 'Goal Tracker',
    description:
      'Set and achieve your coding goals with clear deadlines, measurable milestones, and streak motivation.',
    gradient: 'from-emerald-500/20 to-accent-500/10',
    iconColor: 'text-emerald-400',
  },
  {
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description:
      'Visualize your progress with interactive charts, topic breakdowns, and weekly velocity insights.',
    gradient: 'from-accent-500/20 to-primary-500/10',
    iconColor: 'text-accent-400',
  },
  {
    icon: Clock,
    title: 'Coding Sessions',
    description:
      'Track your daily coding hours with focused session logs so you can build deep-work habits that compound.',
    gradient: 'from-primary-500/20 to-accent-500/10',
    iconColor: 'text-primary-300',
  },
];

const steps = [
  {
    number: '01',
    icon: Shield,
    title: 'Create Account',
    description:
      'Sign up in seconds and spin up your private, personalized developer workspace.',
  },
  {
    number: '02',
    icon: LayoutDashboard,
    title: 'Track Your Progress',
    description:
      'Log solved DSA problems, manage Kanban tasks, write journal entries, and time coding sessions.',
  },
  {
    number: '03',
    icon: Rocket,
    title: 'Achieve Your Goals',
    description:
      'Spot patterns in your analytics dashboard, stay consistent, and hit every engineering milestone.',
  },
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-dark-950 text-gray-100 relative overflow-hidden">
      {/* Decorative Background Blobs & Grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[520px] h-[520px] bg-primary-600/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[480px] h-[480px] bg-accent-600/20 rounded-full blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 w-[420px] h-[420px] bg-primary-500/15 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-dark-700/40 bg-dark-950/70 backdrop-blur-xl sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/25 group-hover:scale-105 transition-transform">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight gradient-text">
              DevDock
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-gray-100 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-gray-100 transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-gray-300 hover:text-white px-4 py-2 rounded-xl hover:bg-dark-800/60 transition-all"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="btn-primary text-sm py-2 px-4 inline-flex items-center gap-1.5"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 lg:pt-28 lg:pb-32">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card border-primary-500/30 text-xs sm:text-sm text-primary-300 mb-6">
                <Zap className="w-4 h-4 text-primary-400" />
                <span>Built for focused, consistent engineering growth</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
                Your Personal{' '}
                <span className="gradient-text">Developer Command Center</span>
              </h1>

              <p className="text-base sm:text-lg text-gray-400 max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                Stop scattering your growth across spreadsheets, sticky notes, and tabs.
                Track your progress, manage projects on Kanban boards, document your
                learning, and master DSA from one unified dark-mode cockpit.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link
                  to="/register"
                  className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-base px-7 py-3.5"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link
                  to="/login"
                  className="btn-secondary w-full sm:w-auto inline-flex items-center justify-center gap-2 text-base px-7 py-3.5"
                >
                  <span>Login</span>
                </Link>
              </div>

              <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-gray-400">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-primary-400" />
                  <span>DSA Mastery</span>
                </div>
                <div className="flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-accent-400" />
                  <span>Project Kanban</span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary-400" />
                  <span>Live Analytics</span>
                </div>
              </div>
            </div>

            {/* Hero Visual / Animated Floating Elements */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md">
                {/* Main Preview Card */}
                <div className="glass-card p-6 border-primary-500/30 animate-glow relative z-10">
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                        <LayoutDashboard className="w-4 h-4 text-primary-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-100">
                          Command Overview
                        </p>
                        <p className="text-xs text-gray-400">Weekly Momentum</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      +18% streak
                    </span>
                  </div>

                  {/* Mock Code / Progress Bars */}
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-dark-950/70 border border-dark-700/50">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-gray-300 font-medium flex items-center gap-1.5">
                          <Code2 className="w-3.5 h-3.5 text-primary-400" />
                          Graphs & Dynamic Programming
                        </span>
                        <span className="font-mono text-primary-400">42 / 60</span>
                      </div>
                      <div className="h-2 rounded-full bg-dark-800 overflow-hidden">
                        <div className="h-full w-[70%] rounded-full bg-gradient-to-r from-primary-600 to-accent-500" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-xl bg-dark-950/70 border border-dark-700/50">
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                          <Clock className="w-3.5 h-3.5 text-accent-400" />
                          <span>Deep Work</span>
                        </div>
                        <p className="text-xl font-bold text-gray-100 font-mono">24.5h</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-dark-950/70 border border-dark-700/50">
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
                          <Target className="w-3.5 h-3.5 text-primary-400" />
                          <span>Goals Hit</span>
                        </div>
                        <p className="text-xl font-bold text-gray-100 font-mono">9 / 10</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-dark-950/80 border border-dark-700/50 font-mono text-xs text-gray-400">
                      <span className="text-primary-400">$</span> devdock log --dsa{' '}
                      <span className="text-accent-400">&quot;LRU Cache&quot;</span>{' '}
                      <span className="text-emerald-400">--solved</span>
                    </div>
                  </div>
                </div>

                {/* Floating Card Top-Right */}
                <div className="hidden sm:flex items-center gap-2.5 glass-card px-4 py-2.5 border-accent-500/30 shadow-xl absolute -top-6 -right-6 z-20 animate-float">
                  <div className="w-8 h-8 rounded-lg bg-accent-500/20 flex items-center justify-center">
                    <Rocket className="w-4 h-4 text-accent-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-100">14-Day Streak</p>
                    <p className="text-[11px] text-gray-400">Keep shipping</p>
                  </div>
                </div>

                {/* Floating Card Bottom-Left */}
                <div
                  className="hidden sm:flex items-center gap-2.5 glass-card px-4 py-2.5 border-primary-500/30 shadow-xl absolute -bottom-6 -left-6 z-20 animate-float"
                  style={{ animationDelay: '2.5s' }}
                >
                  <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                    <Terminal className="w-4 h-4 text-primary-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-100">Journal Synced</p>
                    <p className="text-[11px] text-gray-400">3 notes today</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="features"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-dark-700/30"
        >
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-primary-400">
              Everything You Need
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-4">
              Built for the Full{' '}
              <span className="gradient-text">Developer Workflow</span>
            </h2>
            <p className="text-gray-400">
              Six tightly integrated modules designed to keep your interview prep,
              side projects, and daily learning structured and measurable.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="glass-card p-6 hover:border-primary-500/40 hover:-translate-y-1 transition-all duration-300 group"
                >
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} border border-dark-700/60 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}
                  >
                    <Icon className={`w-6 h-6 ${feature.iconColor}`} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-100 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-dark-700/30"
        >
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-accent-400">
              Simple Workflow
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-4">
              How <span className="gradient-text">DevDock</span> Works
            </h2>
            <p className="text-gray-400">
              Go from scattered notes to crystal-clear execution in three simple steps.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 relative">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="glass-card p-7 relative hover:border-accent-500/40 transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-600/30 to-accent-600/20 border border-primary-500/30 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-primary-400" />
                    </div>
                    <span className="text-3xl font-extrabold font-mono text-dark-700">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-100 mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom CTA Banner */}
          <div className="mt-16 glass-card p-8 sm:p-10 border-primary-500/30 bg-gradient-to-r from-primary-900/30 via-dark-900/60 to-accent-900/30 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-100 mb-2">
                Ready to take command of your dev journey?
              </h3>
              <p className="text-gray-400 text-sm sm:text-base">
                Join DevDock and turn daily coding effort into visible progress.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-primary whitespace-nowrap inline-flex items-center gap-2 px-7 py-3.5"
            >
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-dark-700/40 bg-dark-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold gradient-text">DevDock</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-400">
            <a href="#features" className="hover:text-gray-100 transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-gray-100 transition-colors">
              How It Works
            </a>
            <Link to="/login" className="hover:text-gray-100 transition-colors">
              Login
            </Link>
            <Link to="/register" className="hover:text-gray-100 transition-colors">
              Register
            </Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gray-100 transition-colors"
            >
              <Github className="w-4 h-4" />
              <span>GitHub</span>
            </a>
          </div>

          <p className="text-sm text-gray-400">Made with ❤️ for developers</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
