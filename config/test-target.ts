import { readdirSync } from 'node:fs'
import config from '#@@/config/environment.ts'

export function validName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(value) &&
    value.trim() === value
  )
}

export function listEnvironments() {
  return readdirSync(config.util.getEnv('NODE_CONFIG_DIR'), {
    withFileTypes: true,
  })
    .filter((file) => file.isFile() && file.name.endsWith('.json'))
    .map((file) => file.name.slice(0, -5))
    .filter(
      (name) =>
        validName(name) &&
        !/^(default|local(?:-.*)?|custom-environment-variables)$/.test(name),
    )
}

export function validateEnvironment(environment: string) {
  const environments = listEnvironments()
  if (!environments.includes(environment))
    throw new Error(
      `未配置环境「${environment}」，可选值为 ${environments.join('、')}`,
    )
}

export function resolveTarget() {
  const environment = config.util.getEnv('NODE_ENV')
  validateEnvironment(environment)
  const site = config.get<unknown>('site')
  const baseURL = config.get<unknown>('baseURL')
  if (!validName(site))
    throw new Error('请在 config/env/default.json 中填写有效的站点名称 site。')
  const url =
    typeof baseURL === 'string' && /^https?:\/\//i.test(baseURL)
      ? URL.parse(baseURL)
      : null
  if (
    typeof baseURL !== 'string' ||
    !url ||
    url.username ||
    url.password ||
    /\s/.test(baseURL)
  )
    throw new Error(
      '请在 config/env/' +
        environment +
        '.json 中填写完整的 HTTP(S) 地址 baseURL，不能包含空白或登录凭据。',
    )
  return { site, environment, baseURL }
}
