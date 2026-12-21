import { resolveTarget } from '../config/test-target.ts'

const { site, environment, baseURL } = resolveTarget()
console.log(`站点 ${site} · 环境 ${environment}\n${baseURL}`)
