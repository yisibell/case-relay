export interface PlaywrightRun {
  id: string
  site?: string
  environment: string
  startedAt: string
  passed: number
  failed: number
  flaky: number
  skipped: number
  errors: number
}
