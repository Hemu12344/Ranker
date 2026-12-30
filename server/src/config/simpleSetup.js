// Default off. Production always requires an exact workspace ID.
export function simpleSetupEnabled(workspaceId, env=process.env) {
  const ids=(env.SIMPLE_SETUP_WORKSPACES || '').split(',').map(value=>value.trim())
  return /^[0-9a-f]{24}$/i.test(String(workspaceId)) &&
    (ids.includes(String(workspaceId)) || (env.NODE_ENV==='test' && ids.includes('*')))
}
