'use client'

import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FiBookmark, FiMapPin, FiClock, FiDollarSign, FiExternalLink, FiTrash2, FiInbox } from 'react-icons/fi'

interface BookmarkedJob {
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

interface BookmarksSectionProps {
  bookmarks: BookmarkedJob[]
  onRemoveBookmark: (job: BookmarkedJob) => void
}

function getPortalColor(portal?: string): string {
  const p = (portal ?? '').toLowerCase()
  if (p.includes('linkedin')) return 'bg-blue-600/20 text-blue-400 border-blue-500/30'
  if (p.includes('indeed')) return 'bg-purple-600/20 text-purple-400 border-purple-500/30'
  if (p.includes('naukri')) return 'bg-teal-600/20 text-teal-400 border-teal-500/30'
  if (p.includes('glassdoor')) return 'bg-green-600/20 text-green-400 border-green-500/30'
  return 'bg-gray-600/20 text-gray-400 border-gray-500/30'
}

export default function BookmarksSection({ bookmarks, onRemoveBookmark }: BookmarksSectionProps) {
  if (bookmarks.length === 0) {
    return (
      <Card className="bg-gray-900/50 border-gray-800 border-dashed">
        <CardContent className="p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-yellow-900/30 flex items-center justify-center mx-auto mb-4">
            <FiInbox className="text-yellow-400" size={28} />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No Bookmarked Jobs</h3>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Jobs you bookmark from search results will appear here. Switch to the Search tab and save jobs you are interested in.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-white font-semibold text-lg flex items-center gap-2">
          <FiBookmark className="text-yellow-400" /> Saved Jobs
        </h2>
        <span className="text-gray-400 text-sm">{bookmarks.length} job{bookmarks.length !== 1 ? 's' : ''} saved</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bookmarks.map((job, idx) => (
          <Card key={idx} className="bg-gray-900 border-gray-800 hover:border-gray-700 transition-all duration-300">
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
                  onClick={() => onRemoveBookmark(job)}
                  className="border-red-700/40 bg-red-900/20 text-red-400 hover:bg-red-900/40 hover:text-red-300 text-sm"
                >
                  <FiTrash2 size={14} />
                  <span className="ml-1.5">Remove</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
