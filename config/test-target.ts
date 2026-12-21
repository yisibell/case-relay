import config from './env/test-sites.json' with { type: 'json' }

export function validName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(value) &&
    value.trim() === value
  )
}

export function resolveTarget(
  selected = process.env.TEST_ENV,
  settings: {
    site: string
    defaultEnv: string
    environments: Record<string, string>
  } = config,
) {
  const { site, defaultEnv, environments } = settings
  if (!validName(site))
    throw new Error(
      'config/env/test-sites.json 的 site 需要填写站点名称，可用中英文、数字、空格、点、短横线和下划线。',
    )
  if (
    !environments ||
    typeof environments !== 'object' ||
    Array.isArray(environments) ||
    !Object.keys(environments).length
  )
    throw new Error(
      'config/env/test-sites.json 的 environments 至少需要一个环境地址。',
    )
  for (const [key, value] of Object.entries(environments)) {
    if (!validName(key)) throw new Error('请检查 environments 中的环境名称。')
    const url =
      typeof value === 'string' && /^https?:\/\//i.test(value)
        ? URL.parse(value)
        : null
    if (!url || url.username || url.password || /\s/.test(value))
      throw new Error(
        `environments.${key} 需要完整的 HTTP(S) 地址，不能包含空白或登录凭据。`,
      )
  }
  const options = Object.keys(environments).join('、')
  if (!validName(defaultEnv) || !Object.hasOwn(environments, defaultEnv))
    throw new Error('defaultEnv 必须是已配置的环境，可选值为 ' + options)
  const environment = selected?.trim() || defaultEnv
  if (!Object.hasOwn(environments, environment))
    throw new Error(`未配置环境「${environment}」，可选值为 ${options}`)
  return { site, environment, baseURL: environments[environment] }
}
