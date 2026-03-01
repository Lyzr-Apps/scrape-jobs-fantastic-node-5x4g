'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiSearch, FiBriefcase, FiMapPin, FiClock, FiBookmark, FiExternalLink, FiDollarSign, FiTrendingUp, FiUsers, FiAward } from 'react-icons/fi'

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

interface JobSearchSectionProps {
  loading: boolean
  searchSummary: SearchSummary | null
  jobListings: JobListing[]
  onSearch: (message: string) => void
  bookmarkedIds: string[]
  onToggleBookmark: (job: JobListing) => void
  statusMessage: string
}

function getPortalColor(portal?: string): string {
  const p = (portal ?? '').toLowerCase()
  if (p.includes('linkedin')) return 'bg-blue-600/20 text-blue-400 border-blue-500/30'
  if (p.includes('indeed')) return 'bg-purple-600/20 text-purple-400 border-purple-500/30'
  if (p.includes('naukri')) return 'bg-teal-600/20 text-teal-400 border-teal-500/30'
  if (p.includes('glassdoor')) return 'bg-green-600/20 text-green-400 border-green-500/30'
  return 'bg-gray-600/20 text-gray-400 border-gray-500/30'
}

function makeBookmarkKey(job: JobListing): string {
  return `${job.job_title ?? ''}_${job.company_name ?? ''}_${job.location ?? ''}`
}

export default function JobSearchSection({
  loading,
  searchSummary,
  jobListings,
  onSearch,
  bookmarkedIds,
  onToggleBookmark,
  statusMessage,
}: JobSearchSectionProps) {
  const [jobTitle, setJobTitle] = useState('')
  const [location, setLocation] = useState('')
  const [skills, setSkills] = useState('')
  const [jobType, setJobType] = useState('All')
  const [experience, setExperience] = useState('0-2 years')
  const [sortBy, setSortBy] = useState('relevance')
  const [portalFilter, setPortalFilter] = useState('All')

  const handleSearch = () => {
    if (!jobTitle.trim()) return
    const parts = [`Search for ${jobTitle.trim()} jobs`]
    if (location.trim()) parts.push(`in ${location.trim()}`)
    parts.push(`for freshers with ${experience} experience`)
    if (skills.trim()) parts.push(`Skills: ${skills.trim()}`)
    if (jobType !== 'All') parts.push(`Job type: ${jobType}`)
    onSearch(parts.join('. ') + '.')
  }

  const filteredListings = React.useMemo(() => {
    let list = [...jobListings]
    if (portalFilter !== 'All') {
      list = list.filter(j => (j.source_portal ?? '').toLowerCase().includes(portalFilter.toLowerCase()))
    }
    if (sortBy === 'date') {
      list.sort((a, b) => (b.posted_date ?? '').localeCompare(a.posted_date ?? ''))
    } else if (sortBy === 'company') {
      list.sort((a, b) => (a.company_name ?? '').localeCompare(b.company_name ?? ''))
    }
    return list
  }, [jobListings, portalFilter, sortBy])

  const portals = React.useMemo(() => {
    const set = new Set<string>()
    jobListings.forEach(j => { if (j.source_portal) set.add(j.source_portal) })
    return Array.from(set)
  }, [jobListings])

  return (
    <div className="space-y-6">
      {/* Search Form */}
      <Card className="bg-gray-900 border-gray-800">
        <CardHeader className="pb-4">
          <CardTitle className="text-white flex items-center gap-2 text-lg">
            <FiSearch className="text-blue-400" /> Search Jobs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Job Title / Role *</Label>
              <Input
                placeholder="e.g. Software Engineer, Data Analyst"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
              />
            </div>
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Location</Label>
              <div className="relative">
                <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
                <Input
                  placeholder="e.g. Bangalore, Remote, Mumbai"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 pl-9"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Skills / Keywords</Label>
              <Input
                placeholder="e.g. React, Python, SQL"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
              />
            </div>
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Job Type</Label>
              <Select value={jobType} onValueChange={setJobType}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="All">All Types</SelectItem>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                  <SelectItem value="Internship">Internship</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Experience</Label>
              <Select value={experience} onValueChange={setExperience}>
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="0-1 years">0-1 years</SelectItem>
                  <SelectItem value="1-2 years">1-2 years</SelectItem>
                  <SelectItem value="0-2 years">0-2 years</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={handleSearch}
            disabled={loading || !jobTitle.trim()}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium"
          >
            {loading ? (
              <span className="flex items-center gap-2"><FiSearch className="animate-spin" /> Searching...</span>
            ) : (
              <span className="flex items-center gap-2"><FiSearch /> Search Jobs</span>
            )}
          </Button>
          {statusMessage && (
            <p className={`text-sm text-center ${statusMessage.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>
              {statusMessage}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <CardContent className="p-4 space-y-3">
                  <Skeleton className="h-4 w-3/4 bg-gray-800" />
                  <Skeleton className="h-3 w-1/2 bg-gray-800" />
                  <Skeleton className="h-3 w-2/3 bg-gray-800" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <Card key={i} className="bg-gray-900 border-gray-800">
                <CardContent className="p-5 space-y-3">
                  <Skeleton className="h-5 w-3/4 bg-gray-800" />
                  <Skeleton className="h-4 w-1/2 bg-gray-800" />
                  <Skeleton className="h-3 w-full bg-gray-800" />
                  <Skeleton className="h-3 w-4/5 bg-gray-800" />
                  <Skeleton className="h-8 w-28 bg-gray-800" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Search Summary */}
      {searchSummary && !loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-blue-900/40 to-blue-800/20 border-blue-700/30">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <FiBriefcase className="text-blue-400" size={20} />
              </div>
              <div>
                <p className="text-gray-400 text-xs">Jobs Found</p>
                <p className="text-white font-semibold text-lg">{searchSummary.total_jobs_found ?? '0'}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-indigo-900/40 to-indigo-800/20 border-indigo-700/30">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-500/20">
                <FiSearch className="text-indigo-400" size={20} />
              </div>
              <div>
                <p className="text-gray-400 text-xs">Search Query</p>
                <p className="text-white font-medium text-sm truncate max-w-[180px]">{searchSummary.search_query ?? '-'}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-900/40 to-purple-800/20 border-purple-700/30">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <FiUsers className="text-purple-400" size={20} />
              </div>
              <div>
                <p className="text-gray-400 text-xs">Top Companies</p>
                <p className="text-white font-medium text-sm truncate max-w-[180px]">{searchSummary.top_companies ?? '-'}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-teal-900/40 to-teal-800/20 border-teal-700/30">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-teal-500/20">
                <FiAward className="text-teal-400" size={20} />
              </div>
              <div>
                <p className="text-gray-400 text-xs">Top Skills</p>
                <p className="text-white font-medium text-sm truncate max-w-[180px]">{searchSummary.top_skills ?? '-'}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters and Sort */}
      {jobListings.length > 0 && !loading && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">Sort:</span>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="bg-gray-800 border-gray-700 text-white w-[140px] h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                <SelectItem value="relevance">Relevance</SelectItem>
                <SelectItem value="date">By Date</SelectItem>
                <SelectItem value="company">By Company</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">Portal:</span>
            <Select value={portalFilter} onValueChange={setPortalFilter}>
              <SelectTrigger className="bg-gray-800 border-gray-700 text-white w-[140px] h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                <SelectItem value="All">All Portals</SelectItem>
                {portals.map(p => (
                  <SelectItem key={p} value={p}>{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <span className="text-gray-500 text-sm ml-auto">{filteredListings.length} jobs shown</span>
        </div>
      )}

      {/* Job Listings Grid */}
      {filteredListings.length > 0 && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredListings.map((job, idx) => {
            const bKey = makeBookmarkKey(job)
            const isBookmarked = bookmarkedIds.includes(bKey)
            return (
              <Card key={idx} className="bg-gray-900 border-gray-800 hover:border-gray-700 transition-all duration-300 hover:shadow-lg hover:shadow-blue-900/10">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-white font-semibold text-base truncate">{job.job_title ?? 'Untitled Position'}</h3>
                      <p className="text-blue-400 font-medium text-sm">{job.company_name ?? 'Unknown Company'}</p>
                    </div>
                    {job.source_portal && (
                      <Badge variant="outline" className={`text-xs shrink-0 ${getPortalColor(job.source_portal)}`}>
                        {job.source_portal}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-gray-400">
                    {job.location && (
                      <span className="flex items-center gap-1"><FiMapPin size={12} /> {job.location}</span>
                    )}
                    {job.experience_required && (
                      <span className="flex items-center gap-1"><FiClock size={12} /> {job.experience_required}</span>
                    )}
                    {job.salary_range && (
                      <span className="flex items-center gap-1"><FiDollarSign size={12} /> {job.salary_range}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {job.job_type && (
                      <Badge variant="outline" className="bg-indigo-900/20 text-indigo-400 border-indigo-700/30 text-xs">{job.job_type}</Badge>
                    )}
                    {job.posted_date && (
                      <Badge variant="outline" className="bg-gray-800 text-gray-400 border-gray-700 text-xs">{job.posted_date}</Badge>
                    )}
                  </div>
                  {job.description_summary && (
                    <p className="text-gray-400 text-sm leading-relaxed line-clamp-3">{job.description_summary}</p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    {job.application_url && (
                      <a href={job.application_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                        Apply Now <FiExternalLink size={13} />
                      </a>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onToggleBookmark(job)}
                      className={`border-gray-700 text-sm ${isBookmarked ? 'bg-yellow-900/30 text-yellow-400 border-yellow-700/40' : 'bg-gray-800 text-gray-400 hover:text-white'}`}
                    >
                      <FiBookmark size={14} className={isBookmarked ? 'fill-yellow-400' : ''} />
                      <span className="ml-1.5">{isBookmarked ? 'Saved' : 'Save'}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && jobListings.length === 0 && !searchSummary && (
        <Card className="bg-gray-900/50 border-gray-800 border-dashed">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
              <FiBriefcase className="text-blue-400" size={28} />
            </div>
            <h3 className="text-white font-semibold text-lg mb-2">Start Your Job Search</h3>
            <p className="text-gray-400 text-sm max-w-md mx-auto">
              Enter a job title and your preferred criteria above to discover fresh opportunities curated for freshers and early-career professionals.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
