'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  listSchedules,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  updateScheduleMessage,
  triggerScheduleNow,
  cronToHuman,
} from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import {
  FiMail, FiCalendar, FiClock, FiPlay, FiPause, FiRefreshCw,
  FiCheckCircle, FiAlertCircle, FiSend, FiTrendingUp,
  FiMapPin, FiExternalLink, FiBriefcase, FiSave, FiActivity,
} from 'react-icons/fi'

const INITIAL_SCHEDULE_ID = '69a3c52f25d4d77f732f7c4a'
const DIGEST_AGENT_ID = '69a3c52826c363d650771ae7'

interface TopOpportunity {
  job_title?: string
  company_name?: string
  location?: string
  application_url?: string
}

interface DigestResult {
  digest_status?: string
  jobs_compiled?: string
  email_sent_to?: string
  digest_summary?: string
  top_opportunities?: TopOpportunity[]
  market_insights?: string
}

interface DailyDigestSectionProps {
  digestLoading: boolean
  digestResult: DigestResult | null
  onSendDigest: (message: string) => void
  digestStatus: string
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-white">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-white">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-gray-300">{line.slice(2)}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-gray-300">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-gray-300">{line}</p>
      })}
    </div>
  )
}

export default function DailyDigestSection({
  digestLoading,
  digestResult,
  onSendDigest,
  digestStatus,
}: DailyDigestSectionProps) {
  const [email, setEmail] = useState('')
  const [emailSaved, setEmailSaved] = useState(false)
  const [prefRoles, setPrefRoles] = useState('')
  const [prefLocations, setPrefLocations] = useState('')
  const [prefSkills, setPrefSkills] = useState('')

  const [scheduleId, setScheduleId] = useState(INITIAL_SCHEDULE_ID)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleMsg, setScheduleMsg] = useState('')
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [emailSaving, setEmailSaving] = useState(false)

  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    const res = await listSchedules()
    if (res.success) {
      const found = res.schedules.find(s => s.id === scheduleId || s.agent_id === DIGEST_AGENT_ID)
      if (found) {
        setSchedule(found)
        if (found.id !== scheduleId) setScheduleId(found.id)
      }
    }
    setScheduleLoading(false)
  }, [scheduleId])

  const loadLogs = useCallback(async () => {
    if (!scheduleId) return
    setLogsLoading(true)
    const res = await getScheduleLogs(scheduleId, { limit: 10 })
    if (res.success) {
      setLogs(Array.isArray(res.executions) ? res.executions : [])
    }
    setLogsLoading(false)
  }, [scheduleId])

  useEffect(() => {
    loadSchedule()
    loadLogs()
  }, [loadSchedule, loadLogs])

  const handleSaveEmail = async () => {
    if (!email.trim()) return
    setEmailSaving(true)
    setScheduleMsg('')
    const baseMsg = `Search for the latest fresher job openings (0-2 years experience) and compile a daily digest. Send the digest email to ${email.trim()}.`
    const result = await updateScheduleMessage(scheduleId, baseMsg)
    if (result.success && result.newScheduleId) {
      setScheduleId(result.newScheduleId)
      setEmailSaved(true)
      setScheduleMsg('Email saved to schedule successfully')
      await loadSchedule()
    } else {
      setScheduleMsg(`Failed to save email: ${result.error ?? 'Unknown error'}`)
    }
    setEmailSaving(false)
  }

  const handleToggleSchedule = async () => {
    if (!schedule) return
    setScheduleLoading(true)
    setScheduleMsg('')
    if (schedule.is_active) {
      await pauseSchedule(schedule.id)
    } else {
      if (!emailSaved) {
        setScheduleMsg('Please save a recipient email before activating the schedule.')
        setScheduleLoading(false)
        return
      }
      await resumeSchedule(schedule.id)
    }
    await loadSchedule()
    setScheduleLoading(false)
  }

  const handleTriggerNow = async () => {
    if (!scheduleId) return
    setScheduleLoading(true)
    setScheduleMsg('')
    const res = await triggerScheduleNow(scheduleId)
    if (res.success) {
      setScheduleMsg('Schedule triggered successfully. Check logs for results.')
      setTimeout(() => loadLogs(), 5000)
    } else {
      setScheduleMsg(`Trigger failed: ${res.error ?? 'Unknown error'}`)
    }
    setScheduleLoading(false)
  }

  const handleSendTestDigest = () => {
    if (!email.trim()) return
    const parts = ['Search for the latest fresher job openings (0-2 years experience)']
    if (prefRoles.trim()) parts.push(`for the following roles: ${prefRoles.trim()}`)
    if (prefLocations.trim()) parts.push(`in locations: ${prefLocations.trim()}`)
    if (prefSkills.trim()) parts.push(`with skills in: ${prefSkills.trim()}`)
    parts.push(`Send the digest email to ${email.trim()}.`)
    onSendDigest(parts.join('. '))
  }

  const topOpps = Array.isArray(digestResult?.top_opportunities) ? digestResult.top_opportunities : []

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Email & Preferences Configuration */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2 text-lg">
              <FiMail className="text-blue-400" /> Email & Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Recipient Email *</Label>
              <div className="flex gap-2">
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setEmailSaved(false) }}
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 flex-1"
                />
                <Button
                  onClick={handleSaveEmail}
                  disabled={!email.trim() || emailSaving}
                  className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
                >
                  {emailSaving ? <FiRefreshCw className="animate-spin" size={16} /> : <FiSave size={16} />}
                  <span className="ml-1.5">{emailSaving ? 'Saving...' : 'Save'}</span>
                </Button>
              </div>
              {emailSaved && (
                <p className="text-green-400 text-xs mt-1 flex items-center gap-1">
                  <FiCheckCircle size={12} /> Email synced with schedule
                </p>
              )}
            </div>
            <Separator className="bg-gray-800" />
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Preferred Roles (comma-separated)</Label>
              <Input
                placeholder="e.g. Software Engineer, Data Analyst, QA Tester"
                value={prefRoles}
                onChange={(e) => setPrefRoles(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
              />
            </div>
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Preferred Locations</Label>
              <Input
                placeholder="e.g. Bangalore, Remote, Mumbai"
                value={prefLocations}
                onChange={(e) => setPrefLocations(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
              />
            </div>
            <div>
              <Label className="text-gray-300 text-sm mb-1.5 block">Preferred Skills</Label>
              <Input
                placeholder="e.g. React, Python, SQL, Java"
                value={prefSkills}
                onChange={(e) => setPrefSkills(e.target.value)}
                className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
              />
            </div>
            <Button
              onClick={handleSendTestDigest}
              disabled={digestLoading || !email.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {digestLoading ? (
                <span className="flex items-center gap-2"><FiRefreshCw className="animate-spin" size={14} /> Sending Digest...</span>
              ) : (
                <span className="flex items-center gap-2"><FiSend size={14} /> Send Test Digest</span>
              )}
            </Button>
            {digestStatus && (
              <p className={`text-sm text-center ${digestStatus.includes('Error') || digestStatus.includes('Failed') ? 'text-red-400' : 'text-green-400'}`}>
                {digestStatus}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Schedule Management */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2 text-lg">
              <FiCalendar className="text-indigo-400" /> Schedule Management
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {scheduleLoading && !schedule ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full bg-gray-800" />
                <Skeleton className="h-8 w-3/4 bg-gray-800" />
                <Skeleton className="h-8 w-1/2 bg-gray-800" />
              </div>
            ) : (
              <>
                {/* Status Indicator */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-800/50 border border-gray-700/50">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${schedule?.is_active ? 'bg-green-400 shadow-lg shadow-green-400/30' : 'bg-gray-500'}`} />
                    <div>
                      <p className="text-white font-medium text-sm">
                        {schedule?.is_active ? 'Active' : 'Paused'}
                      </p>
                      <p className="text-gray-400 text-xs">Daily Digest Schedule</p>
                    </div>
                  </div>
                  <Switch
                    checked={schedule?.is_active ?? false}
                    onCheckedChange={handleToggleSchedule}
                    disabled={scheduleLoading || (!emailSaved && !schedule?.is_active)}
                  />
                </div>
                {!emailSaved && !schedule?.is_active && (
                  <p className="text-yellow-400 text-xs flex items-center gap-1">
                    <FiAlertCircle size={12} /> Save a recipient email to activate the schedule
                  </p>
                )}

                {/* Schedule Details */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1.5"><FiClock size={13} /> Frequency</span>
                    <span className="text-white">{schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Not set'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1.5"><FiCalendar size={13} /> Timezone</span>
                    <span className="text-white">{schedule?.timezone ?? 'Asia/Kolkata'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1.5"><FiActivity size={13} /> Next Run</span>
                    <span className="text-white text-xs">{schedule?.next_run_time ? new Date(schedule.next_run_time).toLocaleString() : 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400 flex items-center gap-1.5"><FiClock size={13} /> Last Run</span>
                    <span className="text-white text-xs">{schedule?.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Never'}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleTriggerNow}
                    disabled={scheduleLoading}
                    className="flex-1 border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
                  >
                    <FiPlay size={13} className="mr-1.5" /> Run Now
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { loadSchedule(); loadLogs() }}
                    disabled={scheduleLoading}
                    className="border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
                  >
                    <FiRefreshCw size={13} className={scheduleLoading ? 'animate-spin' : ''} />
                  </Button>
                </div>

                {scheduleMsg && (
                  <p className={`text-xs text-center ${scheduleMsg.includes('Failed') || scheduleMsg.includes('failed') || scheduleMsg.includes('Please') ? 'text-red-400' : 'text-green-400'}`}>
                    {scheduleMsg}
                  </p>
                )}
              </>
            )}

            {/* Execution History */}
            <Separator className="bg-gray-800" />
            <div>
              <h4 className="text-white font-medium text-sm mb-3 flex items-center gap-1.5">
                <FiActivity size={14} className="text-indigo-400" /> Execution History
              </h4>
              {logsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-8 w-full bg-gray-800" />)}
                </div>
              ) : logs.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">No executions yet</p>
              ) : (
                <ScrollArea className="h-[200px]">
                  <div className="space-y-2">
                    {logs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-2.5 rounded-lg bg-gray-800/40 border border-gray-700/30 text-xs">
                        <div className="flex items-center gap-2">
                          {log.success ? (
                            <FiCheckCircle className="text-green-400 shrink-0" size={14} />
                          ) : (
                            <FiAlertCircle className="text-red-400 shrink-0" size={14} />
                          )}
                          <span className="text-gray-300">{log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}</span>
                        </div>
                        <Badge variant="outline" className={`text-xs ${log.success ? 'text-green-400 border-green-700/30' : 'text-red-400 border-red-700/30'}`}>
                          {log.success ? 'Success' : 'Failed'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Digest Results */}
      {digestLoading && (
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-6 w-1/3 bg-gray-800" />
            <Skeleton className="h-4 w-full bg-gray-800" />
            <Skeleton className="h-4 w-4/5 bg-gray-800" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {[1, 2].map(i => (
                <Skeleton key={i} className="h-24 w-full bg-gray-800 rounded-lg" />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {digestResult && !digestLoading && (
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2 text-lg">
              <FiTrendingUp className="text-green-400" /> Digest Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Status Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/30">
                <p className="text-gray-400 text-xs mb-1">Status</p>
                <p className="text-white font-medium text-sm flex items-center gap-1.5">
                  <FiCheckCircle className="text-green-400" size={14} />
                  {digestResult.digest_status ?? 'Completed'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/30">
                <p className="text-gray-400 text-xs mb-1">Jobs Compiled</p>
                <p className="text-white font-semibold text-lg">{digestResult.jobs_compiled ?? '0'}</p>
              </div>
              <div className="p-3 rounded-lg bg-gray-800/50 border border-gray-700/30">
                <p className="text-gray-400 text-xs mb-1">Sent To</p>
                <p className="text-blue-400 font-medium text-sm truncate">{digestResult.email_sent_to ?? email || 'N/A'}</p>
              </div>
            </div>

            {/* Digest Summary */}
            {digestResult.digest_summary && (
              <div className="p-4 rounded-lg bg-gray-800/30 border border-gray-700/30">
                <h4 className="text-white font-medium text-sm mb-2">Summary</h4>
                {renderMarkdown(digestResult.digest_summary)}
              </div>
            )}

            {/* Top Opportunities */}
            {topOpps.length > 0 && (
              <div>
                <h4 className="text-white font-medium text-sm mb-3 flex items-center gap-1.5">
                  <FiBriefcase className="text-blue-400" size={14} /> Top Opportunities
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {topOpps.map((opp, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-gray-800/40 border border-gray-700/30 space-y-1.5">
                      <p className="text-white font-medium text-sm">{opp.job_title ?? 'Untitled'}</p>
                      <p className="text-blue-400 text-xs">{opp.company_name ?? ''}</p>
                      {opp.location && (
                        <p className="text-gray-400 text-xs flex items-center gap-1"><FiMapPin size={11} /> {opp.location}</p>
                      )}
                      {opp.application_url && (
                        <a href={opp.application_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-xs mt-1 transition-colors">
                          Apply <FiExternalLink size={11} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Market Insights */}
            {digestResult.market_insights && (
              <div className="p-4 rounded-lg bg-indigo-900/20 border border-indigo-700/30">
                <h4 className="text-white font-medium text-sm mb-2 flex items-center gap-1.5">
                  <FiTrendingUp className="text-indigo-400" size={14} /> Market Insights
                </h4>
                {renderMarkdown(digestResult.market_insights)}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!digestResult && !digestLoading && (
        <Card className="bg-gray-900/50 border-gray-800 border-dashed">
          <CardContent className="p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-indigo-900/30 flex items-center justify-center mx-auto mb-4">
              <FiMail className="text-indigo-400" size={28} />
            </div>
            <h3 className="text-white font-semibold text-lg mb-2">Daily Digest Not Sent Yet</h3>
            <p className="text-gray-400 text-sm max-w-md mx-auto">
              Configure your email and preferences above, then click "Send Test Digest" to receive a curated summary of job openings. You can also activate the schedule for automatic daily delivery.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
