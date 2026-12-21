export interface PlaywrightRun {
  id: string
  stages: ('jira' | 'regression')[]
  site: string
  environment: string
  startedAt: string
  passed: number
  failed: number
  flaky: number
  skipped: number
  errors: number
}
