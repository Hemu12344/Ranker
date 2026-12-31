// Default off. Production always requires an exact workspace ID.
export function simpleSetupEnabled(workspaceId, env=process.env) {
  const ids=(env.SIMPLE_SETUP_WORKSPACES || '').split(',').map(value=>value.trim())
  return /^[0-9a-f]{24}$/i.test(String(workspaceId)) &&
    (ids.includes(String(workspaceId)) || (env.NODE_ENV==='test' && ids.includes('*')))
}

// Separate rollout switch for URL and portfolio entry. Keep legacy setup available.
export function adaptiveEntryEnabled(workspaceId, env=process.env) {
  return simpleSetupEnabled(workspaceId,env) && simpleSetupEnabled(workspaceId,{
    NODE_ENV:env.NODE_ENV, SIMPLE_SETUP_WORKSPACES:env.ADAPTIVE_ENTRY_WORKSPACES,
  })
}
