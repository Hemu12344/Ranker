// Only run the synthetic mobile journey against the private test fixture.
export function mobilePilot(env=process.env) {
  return env.NODE_ENV==='test' && env.MOBILE_SIGNUP_PILOT==='true' &&
    env.SIMPLE_SETUP_WORKSPACES==='*' && typeof env.MOBILE_OTP_SECRET==='string' && env.MOBILE_OTP_SECRET.length>=32 &&
    env.MOBILE_OTP_SECRET!==env.JWT_SECRET
}
