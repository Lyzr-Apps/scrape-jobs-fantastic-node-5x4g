'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { FiSearch, FiBookmark, FiMail, FiBriefcase, FiZap } from 'react-icons/fi'
import JobSearchSection from './sections/JobSearchSection'
import BookmarksSection from './sections/BookmarksSection'
import DailyDigestSection from './sections/DailyDigestSection'

// --- Agent IDs ---
const SEARCH_AGENT_ID = '69a3c513fccde7e03cda0e70'
const DIGEST_AGENT_ID = '69a3c52826c363d650771ae7'

// --- Interfaces ---
interface JobListing {
  job_title?: string
  company_name?: string
  location?: string
  experience_required?: string
  salary_range?: string
  job_type?: string
  posted_date?: string
  source_portal?: string
  application_url?: string
  description_summary?: string
}

interface SearchSummary {
  total_jobs_found?: string
  search_query?: string
  top_companies?: string
  top_skills?: string
}

interface DigestResult {
  digest_status?: string
  jobs_compiled?: string
  email_sent_to?: string
  digest_summary?: string
  top_opportunities?: Array<{
    job_title?: string
    company_name?: string
    location?: string
    application_url?: string
  }>
  market_insights?: string
}

// --- Sample Data ---
const SAMPLE_SUMMARY: SearchSummary = {
  total_jobs_found: '24',
  search_query: 'Software Engineer in Bangalore',
  top_companies: 'Google, Microsoft, Infosys, TCS, Flipkart',
  top_skills: 'React, Python, Java, SQL, AWS',
}

const SAMPLE_JOBS: JobListing[] = [
  { job_title: 'Junior Software Engineer', company_name: 'Google India', location: 'Bangalore', experience_required: '0-1 years', salary_range: '8-12 LPA', job_type: 'Full-time', posted_date: '2 days ago', source_portal: 'LinkedIn', application_url: 'https://linkedin.com', description_summary: 'Join our engineering team to build scalable solutions. Work with cutting-edge technologies in a collaborative environment.' },
  { job_title: 'Frontend Developer', company_name: 'Flipkart', location: 'Bangalore', experience_required: '0-2 years', salary_range: '6-10 LPA', job_type: 'Full-time', posted_date: '1 day ago', source_portal: 'Naukri', application_url: 'https://naukri.com', description_summary: 'Build responsive user interfaces using React and TypeScript. Collaborate with design and backend teams.' },
  { job_title: 'Data Analyst Intern', company_name: 'Microsoft', location: 'Hyderabad', experience_required: '0 years', salary_range: '40K/month', job_type: 'Internship', posted_date: '3 days ago', source_portal: 'Indeed', application_url: 'https://indeed.com', description_summary: 'Analyze large datasets, create visualizations, and support decision-making processes using Python and SQL.' },
  { job_title: 'QA Engineer', company_name: 'Infosys', location: 'Pune', experience_required: '0-1 years', salary_range: '4-6 LPA', job_type: 'Full-time', posted_date: '5 days ago', source_portal: 'Glassdoor', application_url: 'https://glassdoor.com', description_summary: 'Responsible for testing web applications, writing test cases, and ensuring software quality across releases.' },
  { job_title: 'Backend Developer', company_name: 'TCS', location: 'Remote', experience_required: '0-2 years', salary_range: '5-8 LPA', job_type: 'Contract', posted_date: 'Today', source_portal: 'LinkedIn', application_url: 'https://linkedin.com', description_summary: 'Develop RESTful APIs and microservices using Node.js and Java. Deploy on cloud infrastructure.' },
]

const SAMPLE_DIGEST: DigestResult = {
  digest_status: 'Completed',
  jobs_compiled: '18',
  email_sent_to: 'user@example.com',
  digest_summary: "Today's digest features 18 fresh job openings across top companies. Key highlights include multiple openings at FAANG companies for entry-level roles.",
  top_opportunities: [
    { job_title: 'Associate SDE', company_name: 'Amazon', location: 'Bangalore', application_url: 'https://amazon.jobs' },
    { job_title: 'Graduate Trainee', company_name: 'Deloitte', location: 'Mumbai', application_url: 'https://deloitte.com' },
    { job_title: 'ML Engineer Intern', company_name: 'Spotify', location: 'Remote', application_url: 'https://spotify.com' },
  ],
  market_insights: '- **Tech hiring** remains strong in Q1 2025\n- **Remote roles** increased by 15% compared to last month\n- **Top skills in demand**: React, Python, Cloud (AWS/GCP)\n- Bangalore leads with 40% of all fresher openings',
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Bookmark Helpers ---
const BOOKMARKS_KEY = 'jobscout_bookmarks'

function makeBookmarkKey(job: JobListing): string {
  return `${job.job_title ?? ''}_${job.company_name ?? ''}_${job.location ?? ''}`
}

function loadBookmarks(): JobListing[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveBookmarks(bookmarks: JobListing[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks))
  } catch { /* ignore */ }
}

// --- Main Page ---
export default function Page() {
  const [activeTab, setActiveTab] = useState<'search' | 'bookmarks' | 'digest'>('search')
  const [useSample, setUseSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Search state
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchSummary, setSearchSummary] = useState<SearchSummary | null>(null)
  const [jobListings, setJobListings] = useState<JobListing[]>([])
  const [searchStatus, setSearchStatus] = useState('')

  // Digest state
  const [digestLoading, setDigestLoading] = useState(false)
  const [digestResult, setDigestResult] = useState<DigestResult | null>(null)
  const [digestStatus, setDigestStatus] = useState('')

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<JobListing[]>([])

  useEffect(() => {
    setBookmarks(loadBookmarks())
  }, [])

  // Sample data toggle
  useEffect(() => {
    if (useSample) {
      setSearchSummary(SAMPLE_SUMMARY)
      setJobListings(SAMPLE_JOBS)
      setDigestResult(SAMPLE_DIGEST)
    } else {
      setSearchSummary(null)
      setJobListings([])
      setDigestResult(null)
    }
    setSearchStatus('')
    setDigestStatus('')
  }, [useSample])

  const bookmarkedIds = bookmarks.map(b => makeBookmarkKey(b))

  const handleToggleBookmark = useCallback((job: JobListing) => {
    setBookmarks(prev => {
      const key = makeBookmarkKey(job)
      const exists = prev.some(b => makeBookmarkKey(b) === key)
      const updated = exists ? prev.filter(b => makeBookmarkKey(b) !== key) : [...prev, job]
      saveBookmarks(updated)
      return updated
    })
  }, [])

  const handleRemoveBookmark = useCallback((job: JobListing) => {
    setBookmarks(prev => {
      const key = makeBookmarkKey(job)
      const updated = prev.filter(b => makeBookmarkKey(b) !== key)
      saveBookmarks(updated)
      return updated
    })
  }, [])

  const handleSearch = useCallback(async (message: string) => {
    setSearchLoading(true)
    setSearchStatus('')
    setActiveAgentId(SEARCH_AGENT_ID)
    try {
      const result = await callAIAgent(message, SEARCH_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        setSearchSummary(data?.search_summary ?? null)
        const listings = Array.isArray(data?.job_listings) ? data.job_listings : []
        setJobListings(listings)
        setSearchStatus(listings.length > 0 ? `Found ${listings.length} jobs` : 'No jobs found for your criteria')
      } else {
        setSearchStatus(`Error: ${result.error ?? 'Search failed'}`)
      }
    } catch (err) {
      setSearchStatus(`Error: ${err instanceof Error ? err.message : 'Unexpected error'}`)
    } finally {
      setSearchLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleSendDigest = useCallback(async (message: string) => {
    setDigestLoading(true)
    setDigestStatus('')
    setActiveAgentId(DIGEST_AGENT_ID)
    try {
      const result = await callAIAgent(message, DIGEST_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        setDigestResult({
          digest_status: data?.digest_status,
          jobs_compiled: data?.jobs_compiled,
          email_sent_to: data?.email_sent_to,
          digest_summary: data?.digest_summary,
          top_opportunities: Array.isArray(data?.top_opportunities) ? data.top_opportunities : [],
          market_insights: data?.market_insights,
        })
        setDigestStatus('Digest sent successfully')
      } else {
        setDigestStatus(`Error: ${result.error ?? 'Digest failed'}`)
      }
    } catch (err) {
      setDigestStatus(`Error: ${err instanceof Error ? err.message : 'Unexpected error'}`)
    } finally {
      setDigestLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const tabs = [
    { id: 'search' as const, label: 'Search Jobs', icon: FiSearch, count: jobListings.length },
    { id: 'bookmarks' as const, label: 'Bookmarks', icon: FiBookmark, count: bookmarks.length },
    { id: 'digest' as const, label: 'Daily Digest', icon: FiMail, count: null },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-950 text-white">
        {/* Header */}
        <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-lg sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                  <FiBriefcase className="text-white" size={20} />
                </div>
                <div>
                  <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">JobScout</h1>
                  <p className="text-gray-500 text-xs">Fresher Job Openings Aggregator</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-gray-400 text-sm cursor-pointer hidden sm:block">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={useSample}
                  onCheckedChange={setUseSample}
                />
              </div>
            </div>
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="border-b border-gray-800 bg-gray-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <nav className="flex gap-1 -mb-px overflow-x-auto">
              {tabs.map(tab => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${isActive ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-gray-300 hover:border-gray-700'}`}
                  >
                    <Icon size={16} />
                    {tab.label}
                    {tab.count !== null && tab.count > 0 && (
                      <Badge variant="outline" className={`text-xs px-1.5 py-0 ${isActive ? 'border-blue-500/40 text-blue-400' : 'border-gray-700 text-gray-500'}`}>
                        {tab.count}
                      </Badge>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          {activeTab === 'search' && (
            <JobSearchSection
              loading={searchLoading}
              searchSummary={searchSummary}
              jobListings={jobListings}
              onSearch={handleSearch}
              bookmarkedIds={bookmarkedIds}
              onToggleBookmark={handleToggleBookmark}
              statusMessage={searchStatus}
            />
          )}

          {activeTab === 'bookmarks' && (
            <BookmarksSection
              bookmarks={bookmarks}
              onRemoveBookmark={handleRemoveBookmark}
            />
          )}

          {activeTab === 'digest' && (
            <DailyDigestSection
              digestLoading={digestLoading}
              digestResult={digestResult}
              onSendDigest={handleSendDigest}
              digestStatus={digestStatus}
            />
          )}
        </main>

        {/* Agent Status Footer */}
        <footer className="border-t border-gray-800 bg-gray-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
              <span className="font-medium text-gray-400 flex items-center gap-1.5"><FiZap size={12} className="text-indigo-400" /> Powered by AI Agents</span>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === SEARCH_AGENT_ID ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
                <span className={activeAgentId === SEARCH_AGENT_ID ? 'text-green-400' : ''}>Job Search Agent</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === DIGEST_AGENT_ID ? 'bg-green-400 animate-pulse' : 'bg-gray-600'}`} />
                <span className={activeAgentId === DIGEST_AGENT_ID ? 'text-green-400' : ''}>Daily Digest Agent</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  )
}
