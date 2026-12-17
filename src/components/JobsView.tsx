import {
  BookOpenCheck,
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Globe2,
  GraduationCap,
  Landmark,
  LayoutGrid,
  List,
  MapPin,
  Newspaper,
  Search,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { STATE_AGRI_PORTALS } from '../data/starterJobs';
import {
  BLOG_CATEGORY_LABELS,
  BlogCategory,
  BlogPost,
  GOVT_JOB_CATEGORIES,
  INDIAN_AGRI_STATES,
  JOB_CATEGORY_LABELS,
  JobCategory,
  JobPosting,
  PRIVATE_JOB_CATEGORIES,
} from '../types';

interface JobsViewProps {
  jobs: JobPosting[];
  blogs: BlogPost[];
}

type JobsWorkspaceMode = 'ALL' | 'GOVT' | 'PRIVATE' | 'STATES' | 'BLOGS';
type JobLayoutMode = 'table' | 'grid';
type QualificationFilter = 'ALL' | 'BSC' | 'MSC_PHD' | 'DIPLOMA_12TH';

const GOVT_OFFICIAL_PORTALS = [
  { name: 'ICAR Vacancies', url: 'https://icar.org.in/vacancies', desc: 'ICAR Institutes & Projects' },
  { name: 'ASRB Recruitment', url: 'https://asrb.org.in', desc: 'ARS, NET & Technical T-3/T-4' },
  { name: 'IBPS (AFO)', url: 'https://www.ibps.in', desc: 'Specialist Agriculture Officer' },
  { name: 'NABARD Careers', url: 'https://www.nabard.org/careers.aspx', desc: 'Grade A & B Rural Officers' },
  { name: 'KVK Portal', url: 'https://kvk.icar.gov.in', desc: 'SMS & KVK Notices' },
  { name: 'NCS Govt Portal', url: 'https://www.ncs.gov.in', desc: 'Central & State Agri Jobs' },
];

const PRIVATE_CAREER_PORTALS = [
  { name: 'IFFCO Careers', url: 'https://www.iffco.in', desc: 'Agri Graduate Trainee & Sales' },
  { name: 'Bayer CropScience', url: 'https://www.bayer.in/en/careers', desc: 'Field Officer, R&D & Advisory' },
  { name: 'Coromandel Intl.', url: 'https://www.coromandel.biz/careers/', desc: 'Fertilizer & Agronomy Roles' },
  { name: 'UPL Careers', url: 'https://www.upl-ltd.com/careers', desc: 'Crop Protection & Territory Mgr' },
  { name: 'Syngenta India', url: 'https://www.syngenta.co.in/careers', desc: 'Seed & Field Operations' },
  { name: 'Mahyco Seeds', url: 'https://www.mahyco.com/careers/', desc: 'Seed Production & Breeding' },
];

export function JobsView({ jobs, blogs }: JobsViewProps) {
  const [workspaceMode, setWorkspaceMode] = useState<JobsWorkspaceMode>('ALL');
  const [layoutMode, setLayoutMode] = useState<JobLayoutMode>('table');
  const [qualFilter, setQualFilter] = useState<QualificationFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | JobCategory>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [includeCentralInState, setIncludeCentralInState] = useState(true);
  const [blogCategory, setBlogCategory] = useState<'ALL' | BlogCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeJob, setActiveJob] = useState<JobPosting | null>(null);
  const [activeBlog, setActiveBlog] = useState<BlogPost | null>(null);

  const matchesJobFilters = (job: JobPosting) => {
    // Workspace sector enforcement
    if (workspaceMode === 'GOVT' && job.jobType !== 'GOVT') return false;
    if (workspaceMode === 'PRIVATE' && job.jobType !== 'PRIVATE') return false;

    // Category filter
    if (categoryFilter !== 'ALL' && job.jobCategory !== categoryFilter) {
      return false;
    }

    // State filter (exact state or optionally include All India / Central openings)
    if (stateFilter !== 'ALL') {
      const jobStateLower = (job.state || '').toLowerCase();
      const jobLocLower = (job.location || '').toLowerCase();
      const targetLower = stateFilter.toLowerCase();
      const directMatch =
        jobStateLower === targetLower ||
        jobStateLower.includes(targetLower) ||
        jobLocLower.includes(targetLower);
      const isCentral =
        jobStateLower.includes('all india') ||
        jobStateLower.includes('central') ||
        jobLocLower.includes('all india') ||
        jobLocLower.includes('pan india');
      if (!directMatch && !(includeCentralInState && isCentral)) {
        return false;
      }
    }

    // Qualification filter
    const qual = job.qualification.toLowerCase();
    if (qualFilter === 'BSC' && !qual.includes('b.sc') && !qual.includes('bsc') && !qual.includes('graduate') && !qual.includes('b.tech')) {
      return false;
    }
    if (
      qualFilter === 'MSC_PHD' &&
      !qual.includes('m.sc') &&
      !qual.includes('msc') &&
      !qual.includes('ph.d') &&
      !qual.includes('phd') &&
      !qual.includes('net') &&
      !qual.includes('post')
    ) {
      return false;
    }
    if (
      qualFilter === 'DIPLOMA_12TH' &&
      !qual.includes('10th') &&
      !qual.includes('12th') &&
      !qual.includes('diploma') &&
      !qual.includes('iti')
    ) {
      return false;
    }

    // Text search
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const haystack = `${job.title} ${job.organization} ${job.state} ${job.location} ${job.qualification} ${job.vacancies} ${job.description} ${JOB_CATEGORY_LABELS[job.jobCategory] || ''}`.toLowerCase();
    return haystack.includes(q);
  };

  const filteredJobs = useMemo(() => {
    const list = jobs.filter(matchesJobFilters);
    if (stateFilter !== 'ALL') {
      const target = stateFilter.toLowerCase();
      return [...list].sort((a, b) => {
        const aDirect = a.state.toLowerCase() === target || a.location.toLowerCase().includes(target) ? 0 : 1;
        const bDirect = b.state.toLowerCase() === target || b.location.toLowerCase().includes(target) ? 0 : 1;
        if (aDirect !== bDirect) return aDirect - bDirect;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      });
    }
    return list;
  }, [jobs, workspaceMode, categoryFilter, stateFilter, includeCentralInState, qualFilter, searchQuery]);

  const totalGovtCount = useMemo(() => jobs.filter((j) => j.jobType === 'GOVT').length, [jobs]);
  const totalPrivateCount = useMemo(() => jobs.filter((j) => j.jobType === 'PRIVATE').length, [jobs]);
  const fellowshipCount = useMemo(
    () => jobs.filter((j) => j.jobCategory === 'FELLOWSHIP' || j.jobCategory === 'WALK_IN').length,
    [jobs]
  );
  const bankingCount = useMemo(
    () => jobs.filter((j) => j.jobCategory === 'BANKING_PSU').length,
    [jobs]
  );
  const stateDeptCount = useMemo(
    () => jobs.filter((j) => j.jobCategory === 'STATE_DEPT' || j.jobCategory === 'KVK_SAU').length,
    [jobs]
  );

  const filteredStatePortals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return STATE_AGRI_PORTALS;
    return STATE_AGRI_PORTALS.filter(
      (s) =>
        s.state.toLowerCase().includes(q) ||
        s.boardName.toLowerCase().includes(q) ||
        s.keyExams.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((post) => {
      if (blogCategory !== 'ALL' && post.category !== blogCategory) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.titleHi.toLowerCase().includes(q) ||
        post.examTag.toLowerCase().includes(q) ||
        post.eligibility.toLowerCase().includes(q) ||
        post.syllabusSummary.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q)
      );
    });
  }, [blogs, blogCategory, searchQuery]);

  const switchWorkspace = (mode: JobsWorkspaceMode) => {
    setWorkspaceMode(mode);
    setCategoryFilter('ALL');
  };

  const handleOpenStateBoard = (stateName: string) => {
    setStateFilter(stateName);
    setCategoryFilter('ALL');
    setWorkspaceMode('ALL');
  };

  const availableCategoriesForMode: JobCategory[] =
    workspaceMode === 'GOVT'
      ? GOVT_JOB_CATEGORIES
      : workspaceMode === 'PRIVATE'
      ? PRIVATE_JOB_CATEGORIES
      : [...GOVT_JOB_CATEGORIES, ...PRIVATE_JOB_CATEGORIES];

  const hasActiveFilters =
    categoryFilter !== 'ALL' || stateFilter !== 'ALL' || qualFilter !== 'ALL' || searchQuery.trim() !== '';

  const resetAllJobFilters = () => {
    setCategoryFilter('ALL');
    setStateFilter('ALL');
    setQualFilter('ALL');
    setSearchQuery('');
  };

  const sectionHeaderTitle =
    workspaceMode === 'GOVT'
      ? 'Government Agriculture, ICAR, Research & Banking Jobs'
      : workspaceMode === 'PRIVATE'
      ? 'Private Sector Agriculture, Seed, Fertilizer & Agritech Jobs'
      : 'All Agriculture Jobs & Active Career Boards (Govt + Private)';

  const sectionHeaderSubtitle =
    workspaceMode === 'GOVT'
      ? 'Central & State Agriculture Officer, ICAR JRF/SRF/YP fellowships, KVK, University Walk-ins, IBPS AFO & Admit Cards.'
      : workspaceMode === 'PRIVATE'
      ? 'Private agribusiness openings in Crop Protection, Seeds, Fertilizers, Agritech, Dairy & Field Sales/Advisory.'
      : 'Complete directory across Central/State Government departments, ICAR research fellowships, Banking/PSU, and Private Agribusiness.';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Career Desk Header + Primary Workspace Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
              Agri Lakshya Career, State &amp; Recruitment Portal
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#1A2327] text-balance">
              Agriculture Jobs Board (Govt, Private &amp; State-Wise)
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
              Explore All Jobs, dedicated Government &amp; ICAR vacancies, Private Agribusiness careers, State-wise Recruitment Boards, Walk-in interviews, and Vacancy Blogs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium self-start">
            <button
              type="button"
              onClick={() => switchWorkspace('ALL')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                workspaceMode === 'ALL'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 text-[#2E7D20]" />
              <span>All Jobs ({jobs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => switchWorkspace('GOVT')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                workspaceMode === 'GOVT'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              <Landmark className="w-3.5 h-3.5 text-[#2E7D20]" />
              <span>Govt Jobs ({totalGovtCount})</span>
            </button>
            <button
              type="button"
              onClick={() => switchWorkspace('PRIVATE')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                workspaceMode === 'PRIVATE'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              <Sprout className="w-3.5 h-3.5 text-sky-700" />
              <span>Private Jobs ({totalPrivateCount})</span>
            </button>
            <button
              type="button"
              onClick={() => switchWorkspace('STATES')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                workspaceMode === 'STATES'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5 text-[#2E7D20]" />
              <span>State-Wise ({STATE_AGRI_PORTALS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => switchWorkspace('BLOGS')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                workspaceMode === 'BLOGS'
                  ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-[#1A2327]'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 text-[#2E7D20]" />
              <span>Vacancy Blogs ({blogs.length})</span>
            </button>
          </div>
        </div>

        {/* KrishiSuvidha-style Sector Quick Jump Strip */}
        {(workspaceMode === 'ALL' || workspaceMode === 'GOVT' || workspaceMode === 'PRIVATE') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('GOVT');
                setCategoryFilter((prev) => (prev === 'STATE_DEPT' ? 'ALL' : 'STATE_DEPT'));
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                workspaceMode === 'GOVT' && categoryFilter === 'STATE_DEPT'
                  ? 'bg-[#EEF7EC] border-[#2E7D20]'
                  : 'bg-slate-50 border-slate-200 hover:border-[#2E7D20]/60'
              }`}
            >
              <p className="text-xs font-semibold text-[#2E7D20]">Govt &amp; State Dept</p>
              <p className="mt-1 text-sm font-bold text-[#1A2327]">
                ICAR, ASRB, SAU, KVK &amp; ADO
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {stateDeptCount} Dept &amp; KVK Boards
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('GOVT');
                setCategoryFilter((prev) => (prev === 'FELLOWSHIP' ? 'ALL' : 'FELLOWSHIP'));
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                categoryFilter === 'FELLOWSHIP'
                  ? 'bg-[#EEF7EC] border-[#2E7D20]'
                  : 'bg-slate-50 border-slate-200 hover:border-[#2E7D20]/60'
              }`}
            >
              <p className="text-xs font-semibold text-[#2E7D20]">Research &amp; Walk-Ins</p>
              <p className="mt-1 text-sm font-bold text-[#1A2327]">
                JRF, SRF, Young Professional &amp; RA
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {fellowshipCount} Research &amp; Walk-In Tracks
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('GOVT');
                setCategoryFilter((prev) => (prev === 'BANKING_PSU' ? 'ALL' : 'BANKING_PSU'));
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                categoryFilter === 'BANKING_PSU'
                  ? 'bg-[#EEF7EC] border-[#2E7D20]'
                  : 'bg-slate-50 border-slate-200 hover:border-[#2E7D20]/60'
              }`}
            >
              <p className="text-xs font-semibold text-[#2E7D20]">Banking &amp; PSU Agri</p>
              <p className="mt-1 text-sm font-bold text-[#1A2327]">
                IBPS AFO, NABARD, FCI &amp; NSC
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {bankingCount} Officer Channels
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('PRIVATE');
                setCategoryFilter('ALL');
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                workspaceMode === 'PRIVATE'
                  ? 'bg-sky-50 border-sky-600'
                  : 'bg-slate-50 border-slate-200 hover:border-sky-600/60'
              }`}
            >
              <p className="text-xs font-semibold text-sky-700">Private Agribusiness</p>
              <p className="mt-1 text-sm font-bold text-[#1A2327]">
                Seed, Fertilizer, Agritech &amp; Dairy
              </p>
              <p className="mt-1 text-xs font-mono tabular-nums text-slate-600">
                {totalPrivateCount} Private Openings
              </p>
            </button>
          </div>
        )}

        {/* Search, State Selector, Category & Qualification Toolbar */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    workspaceMode === 'BLOGS'
                      ? 'Search vacancy blog, eligibility, syllabus...'
                      : workspaceMode === 'STATES'
                      ? 'Search state, PSC board, or university...'
                      : 'Search post (JRF, AFO, ADO), state, company...'
                  }
                  className="pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white w-64 sm:w-72 max-w-full focus:outline-none focus:border-[#2E7D20]"
                />
              </div>

              {(workspaceMode === 'ALL' || workspaceMode === 'GOVT' || workspaceMode === 'PRIVATE') && (
                <>
                  <select
                    aria-label="Filter by State"
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#1A2327] focus:outline-none focus:border-[#2E7D20]"
                  >
                    <option value="ALL">All States &amp; Central</option>
                    {INDIAN_AGRI_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  {stateFilter !== 'ALL' && stateFilter !== 'All India / Central' && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeCentralInState}
                        onChange={(e) => setIncludeCentralInState(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[#2E7D20]"
                      />
                      <span>+ All India</span>
                    </label>
                  )}
                </>
              )}
            </div>

            {workspaceMode === 'BLOGS' ? (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setBlogCategory('ALL')}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    blogCategory === 'ALL'
                      ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-[#1A2327]'
                  }`}
                >
                  All Guides ({blogs.length})
                </button>
                {(Object.keys(BLOG_CATEGORY_LABELS) as BlogCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBlogCategory(cat)}
                    className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      blogCategory === cat
                        ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-[#1A2327]'
                    }`}
                  >
                    {BLOG_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            ) : workspaceMode !== 'STATES' ? (
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium">
                {(
                  [
                    { id: 'ALL', label: 'All Qualifications' },
                    { id: 'BSC', label: 'B.Sc. Agri / Grad' },
                    { id: 'MSC_PHD', label: 'M.Sc. / Ph.D.' },
                    { id: 'DIPLOMA_12TH', label: '10th / 12th / Diploma' },
                  ] as { id: QualificationFilter; label: string }[]
                ).map((qf) => (
                  <button
                    key={qf.id}
                    type="button"
                    onClick={() => setQualFilter(qf.id)}
                    className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      qualFilter === qf.id
                        ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-[#1A2327]'
                    }`}
                  >
                    {qf.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Sub-Category Filter Strip for Active Sector */}
          {(workspaceMode === 'ALL' || workspaceMode === 'GOVT' || workspaceMode === 'PRIVATE') && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === 'ALL'
                    ? 'bg-[#1A2327] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All Categories
              </button>
              {availableCategoriesForMode.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? workspaceMode === 'PRIVATE'
                        ? 'bg-sky-700 text-white'
                        : 'bg-[#2E7D20] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {JOB_CATEGORY_LABELS[cat]}
                </button>
              ))}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllJobFilters}
                  className="px-3 py-1.5 rounded-md font-semibold text-red-700 bg-red-50 hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* JOBS BOARD SECTION (ALL / GOVT / PRIVATE) */}
      {(workspaceMode === 'ALL' || workspaceMode === 'GOVT' || workspaceMode === 'PRIVATE') && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <p
                  className={`text-xs font-semibold uppercase tracking-wider ${
                    workspaceMode === 'PRIVATE' ? 'text-sky-700' : 'text-[#2E7D20]'
                  }`}
                >
                  {workspaceMode === 'GOVT'
                    ? 'Government · ICAR · SAU · KVK · Banking · Walk-In'
                    : workspaceMode === 'PRIVATE'
                    ? 'Seeds · Fertilizers · Crop Care · Agritech · Dairy'
                    : 'All India Govt + Private Agriculture Career Board'}
                  {stateFilter !== 'ALL' ? ` · ${stateFilter}` : ''}
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-[#1A2327] flex items-center gap-2">
                  {workspaceMode === 'PRIVATE' ? (
                    <Sprout className="w-5 h-5 text-sky-700 shrink-0" />
                  ) : workspaceMode === 'GOVT' ? (
                    <Landmark className="w-5 h-5 text-[#2E7D20] shrink-0" />
                  ) : (
                    <Briefcase className="w-5 h-5 text-[#2E7D20] shrink-0" />
                  )}
                  <span>{sectionHeaderTitle}</span>
                  <span className="text-sm font-mono tabular-nums text-slate-500 font-semibold">
                    ({filteredJobs.length})
                  </span>
                </h2>
                <p className="text-xs text-slate-600 mt-1">{sectionHeaderSubtitle}</p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setLayoutMode('table')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded transition-colors whitespace-nowrap ${
                    layoutMode === 'table'
                      ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-[#1A2327]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>Board View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('grid')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded transition-colors whitespace-nowrap ${
                    layoutMode === 'grid'
                      ? 'bg-white text-[#1A2327] font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-[#1A2327]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Cards</span>
                </button>
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
                <p className="text-base font-semibold text-[#1A2327]">
                  No job notices match the current State / Category / Qualification filter
                </p>
                <p className="text-xs text-slate-600 max-w-lg mx-auto">
                  Try clearing filters or switching to All States. Admins can also publish new state-specific or private openings from Admin Panel → Govt &amp; Pvt Jobs.
                </p>
                <button
                  type="button"
                  onClick={resetAllJobFilters}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-[#2E7D20] rounded-lg"
                >
                  Show All Jobs
                </button>
              </div>
            ) : layoutMode === 'table' ? (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <th className="py-3 px-4 font-semibold">Post &amp; Organization</th>
                      <th className="py-3 px-4 font-semibold">Sector &amp; State</th>
                      <th className="py-3 px-4 font-semibold">Qualification &amp; Pay</th>
                      <th className="py-3 px-4 font-semibold">Last Date</th>
                      <th className="py-3 px-4 font-semibold text-right">Details / Apply</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredJobs.map((job) => {
                      const isJobGovt = job.jobType === 'GOVT';
                      return (
                        <tr key={job.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 max-w-sm">
                            <button
                              type="button"
                              onClick={() => setActiveJob(job)}
                              className="text-left font-bold text-[#1A2327] hover:text-[#2E7D20] leading-snug"
                            >
                              {job.title}
                            </button>
                            <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                              <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate">{job.organization}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-700">
                            <div className="font-semibold">
                              <span className={isJobGovt ? 'text-[#2E7D20]' : 'text-sky-700'}>
                                {isJobGovt ? 'Govt' : 'Private'}
                              </span>
                              {' · '}
                              <span>{job.state || 'All India'}</span>
                            </div>
                            <div className="text-slate-500 mt-0.5">
                              {JOB_CATEGORY_LABELS[job.jobCategory]}
                              {job.vacancies ? ` · ${job.vacancies}` : ''}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-slate-700 max-w-xs">
                            <div className="line-clamp-1">
                              {job.qualification || 'Agriculture / Allied'}
                            </div>
                            {job.salary && (
                              <div className="font-mono text-[#2E7D20] font-semibold mt-0.5">
                                {job.salary}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                            {job.lastDate || 'Open / Walk-in'}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => setActiveJob(job)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                            {job.applyUrl && (
                              <a
                                href={job.applyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white rounded-lg ${
                                  isJobGovt
                                    ? 'bg-[#2E7D20] hover:bg-[#256619]'
                                    : 'bg-sky-700 hover:bg-sky-800'
                                }`}
                              >
                                <span>Apply</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredJobs.map((job) => {
                  const isJobGovt = job.jobType === 'GOVT';
                  return (
                    <article
                      key={job.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className={`font-semibold ${isJobGovt ? 'text-[#2E7D20]' : 'text-sky-700'}`}>
                            {isJobGovt ? 'Govt Job' : 'Private Job'} · {job.state || 'All India'}
                          </span>
                          {job.lastDate && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600 shrink-0">
                              <Calendar className="w-3.5 h-3.5" />
                              {job.lastDate}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 text-base font-bold text-[#1A2327] leading-snug">
                          {job.title}
                        </h3>

                        <div className="mt-2 space-y-1 text-xs text-slate-600">
                          <p className="flex items-center gap-1.5 font-medium text-slate-700">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{job.organization}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {job.location || job.state || 'All India'}
                            </span>
                          </p>
                          {job.vacancies && (
                            <p className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{job.vacancies}</span>
                            </p>
                          )}
                        </div>

                        {(job.qualification || job.salary) && (
                          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                            {job.qualification && (
                              <p>
                                <strong className="text-slate-700">Qualification:</strong>{' '}
                                {job.qualification}
                              </p>
                            )}
                            {job.salary && (
                              <p>
                                <strong className="text-slate-700">Pay / CTC:</strong>{' '}
                                <span className="font-mono font-semibold text-[#2E7D20]">
                                  {job.salary}
                                </span>
                              </p>
                            )}
                          </div>
                        )}

                        {job.description && (
                          <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {job.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveJob(job)}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Full Details</span>
                        </button>
                        {job.applyUrl ? (
                          <a
                            href={job.applyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                              isJobGovt
                                ? 'bg-[#2E7D20] hover:bg-[#256619]'
                                : 'bg-sky-700 hover:bg-sky-800'
                            }`}
                          >
                            <span>Apply / Portal</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">Link pending</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Quick State-Wise Jump Strip */}
            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">
                  State-Wise Agriculture Jobs Quick Filter
                </p>
                <button
                  type="button"
                  onClick={() => switchWorkspace('STATES')}
                  className="text-xs font-semibold text-[#2E7D20] hover:underline"
                >
                  Open Full 22-State Recruitment Directory →
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setStateFilter('ALL')}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    stateFilter === 'ALL'
                      ? 'bg-[#1A2327] border-[#1A2327] text-white font-semibold'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#2E7D20]'
                  }`}
                >
                  All States
                </button>
                {INDIAN_AGRI_STATES.slice(0, 14).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStateFilter(st)}
                    className={`px-2.5 py-1 rounded border transition-colors ${
                      stateFilter === st
                        ? 'bg-[#2E7D20] border-[#2E7D20] text-white font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#2E7D20]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Official Portals Strip */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              {workspaceMode !== 'PRIVATE' && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Official Government, ICAR, Banking &amp; KVK Recruitment Portals
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {GOVT_OFFICIAL_PORTALS.map((portal) => (
                      <a
                        key={portal.name}
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#2E7D20]/60 transition-colors flex flex-col justify-between gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#1A2327] truncate">
                            {portal.name}
                          </span>
                          <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        </div>
                        <span className="text-[11px] text-slate-500 truncate">{portal.desc}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {workspaceMode !== 'GOVT' && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Official Private Agribusiness, Seed, Fertilizer &amp; Agritech Career Portals
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {PRIVATE_CAREER_PORTALS.map((portal) => (
                      <a
                        key={portal.name}
                        href={portal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-sky-600/60 transition-colors flex flex-col justify-between gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#1A2327] truncate">
                            {portal.name}
                          </span>
                          <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        </div>
                        <span className="text-[11px] text-slate-500 truncate">{portal.desc}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* STATE-WISE RECRUITMENT BOARDS DIRECTORY */}
      {workspaceMode === 'STATES' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="pb-4 border-b border-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7D20]">
              State-Wise Agriculture Departments, PSCs &amp; Agricultural Universities
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-[#1A2327]">
              India State-Wise Agriculture Jobs Directory ({filteredStatePortals.length})
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Click "View State Jobs" on any state card to filter Agri Lakshya jobs for that state, or open the state&apos;s official recruitment board directly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStatePortals.map((item) => {
              const matchingCount = jobs.filter(
                (j) =>
                  j.state.toLowerCase() === item.state.toLowerCase() ||
                  j.location.toLowerCase().includes(item.state.toLowerCase())
              ).length;

              return (
                <article
                  key={item.state}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#2E7D20]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#2E7D20]">{item.state}</span>
                      <span className="font-mono tabular-nums">
                        {matchingCount} {matchingCount === 1 ? 'Board' : 'Boards'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-[#1A2327]">
                      {item.boardName}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {item.keyExams}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenStateBoard(item.state)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1A2327] hover:bg-[#2E7D20] rounded-lg whitespace-nowrap"
                    >
                      View State Jobs
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E7D20] hover:underline whitespace-nowrap"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* VACANCY BLOGS & EXAM GUIDES */}
      {workspaceMode === 'BLOGS' &&
        (filteredBlogs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2.5">
            <Newspaper className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-base font-semibold text-[#1A2327]">
              No vacancy blogs or exam guides match your filter
            </p>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              Administrators can publish detailed vacancy guides with eligibility, exam level, syllabus breakdown, and official Google Drive PDF notices in the Admin Panel under Vacancy Blogs.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredBlogs.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#2E7D20]">
                      {BLOG_CATEGORY_LABELS[post.category]}
                      {post.examTag ? ` · ${post.examTag}` : ''}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {post.publishDate || 'Latest'}
                    </span>
                  </div>

                  <h2 className="mt-2.5 text-lg font-bold text-[#1A2327] leading-snug">
                    {post.title}
                  </h2>
                  {post.titleHi && (
                    <p className="mt-1 text-xs font-medium text-slate-500">{post.titleHi}</p>
                  )}

                  {(post.level || post.eligibility) && (
                    <div className="mt-3.5 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                      {post.level && (
                        <p className="flex items-start gap-1.5">
                          <BookOpenCheck className="w-3.5 h-3.5 text-[#2E7D20] shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-[#1A2327]">Exam Level:</strong> {post.level}
                          </span>
                        </p>
                      )}
                      {post.eligibility && (
                        <p className="flex items-start gap-1.5">
                          <GraduationCap className="w-3.5 h-3.5 text-[#2E7D20] shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-[#1A2327]">Eligibility:</strong>{' '}
                            {post.eligibility}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  {post.syllabusSummary && (
                    <p className="mt-3 text-xs text-slate-600 line-clamp-2">
                      <strong className="text-slate-700">Syllabus &amp; Pattern:</strong>{' '}
                      {post.syllabusSummary}
                    </p>
                  )}

                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {post.content}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {post.resourceUrl ? (
                    <a
                      href={post.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1A2327] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#2E7D20]" />
                      <span>Notice / Drive PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">Exam Guide</span>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveBlog(post)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1A2327] hover:bg-[#2E7D20] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Read Full Blog &amp; Syllabus</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ))}

      {/* Job Detail Reader Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <p
                  className={`text-xs font-semibold ${
                    activeJob.jobType === 'GOVT' ? 'text-[#2E7D20]' : 'text-sky-700'
                  }`}
                >
                  {activeJob.jobType === 'GOVT'
                    ? 'Government Agriculture Job'
                    : 'Private Agribusiness Job'}
                  {' · '}
                  {JOB_CATEGORY_LABELS[activeJob.jobCategory]}
                  {activeJob.lastDate ? ` · Last Date: ${activeJob.lastDate}` : ''}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#1A2327] leading-snug">
                  {activeJob.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-600">{activeJob.organization}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                aria-label="Close"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700">
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 w-40 text-slate-700">
                        Organization
                      </th>
                      <td className="py-2.5 px-4 text-[#1A2327]">{activeJob.organization}</td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        State / Region
                      </th>
                      <td className="py-2.5 px-4">{activeJob.state || 'All India / Central'}</td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        Job Location
                      </th>
                      <td className="py-2.5 px-4">{activeJob.location || 'All India'}</td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        Vacancies / Posts
                      </th>
                      <td className="py-2.5 px-4 font-mono">
                        {activeJob.vacancies || 'Refer Notification'}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        Qualification
                      </th>
                      <td className="py-2.5 px-4">
                        {activeJob.qualification || 'Refer Official Notice'}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        Pay Scale / Salary
                      </th>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#2E7D20]">
                        {activeJob.salary || 'As per norms'}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-4 font-semibold bg-slate-50 text-slate-700">
                        Last Date / Walk-in
                      </th>
                      <td className="py-2.5 px-4 font-mono">
                        {activeJob.lastDate || 'Check Official Notification'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {activeJob.description && (
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#1A2327]">
                    Vacancy Highlights &amp; How to Apply
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeJob.description}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 sm:px-6 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {activeJob.applyUrl ? (
                <a
                  href={activeJob.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg whitespace-nowrap ${
                    activeJob.jobType === 'GOVT'
                      ? 'bg-[#2E7D20] hover:bg-[#256619]'
                      : 'bg-sky-700 hover:bg-sky-800'
                  }`}
                >
                  <span>Apply Online / Official Notification Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-500">Official link pending</span>
              )}

              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Blog Reader Modal */}
      {activeBlog && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#2E7D20]">
                  {BLOG_CATEGORY_LABELS[activeBlog.category]}
                  {activeBlog.examTag ? ` · ${activeBlog.examTag}` : ''}
                  {activeBlog.publishDate ? ` · ${activeBlog.publishDate}` : ''}
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#1A2327] leading-snug">
                  {activeBlog.title}
                </h2>
                {activeBlog.titleHi && (
                  <p className="mt-1 text-xs font-medium text-slate-500">{activeBlog.titleHi}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveBlog(null)}
                aria-label="Close"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700 leading-relaxed">
              {(activeBlog.level || activeBlog.eligibility || activeBlog.syllabusSummary) && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs sm:text-sm">
                  {activeBlog.level && (
                    <p>
                      <strong className="text-[#1A2327]">Exam Level &amp; Stage:</strong>{' '}
                      {activeBlog.level}
                    </p>
                  )}
                  {activeBlog.eligibility && (
                    <p>
                      <strong className="text-[#1A2327]">Eligibility Criteria:</strong>{' '}
                      {activeBlog.eligibility}
                    </p>
                  )}
                  {activeBlog.syllabusSummary && (
                    <p>
                      <strong className="text-[#1A2327]">Syllabus &amp; Exam Pattern:</strong>{' '}
                      {activeBlog.syllabusSummary}
                    </p>
                  )}
                </div>
              )}

              <div className="whitespace-pre-line text-slate-700 leading-relaxed">
                {activeBlog.content}
              </div>
            </div>

            <div className="p-4 sm:px-6 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {activeBlog.resourceUrl ? (
                <a
                  href={activeBlog.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Open Official Notice / Google Drive PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-500">Agri Lakshya Exam Guide</span>
              )}

              <button
                type="button"
                onClick={() => setActiveBlog(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
              >
                Close Article
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
