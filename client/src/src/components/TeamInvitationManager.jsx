import { scheduleEffect } from '../../scheduleEffect.js'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
Mail,
Send,
RefreshCw,
Trash2,
Clock3,
ShieldCheck,
LoaderCircle,
} from 'lucide-react'

import api from '../services/api'
import { useAuth } from '../context/authState'
import '../css/TeamInvitationManager.css'

const ROLE_LABELS = {
admin: 'Admin',
agency_manager: 'Agency Manager',
member: 'Member',
client_viewer: 'Client Viewer',
}

export default function TeamInvitationManager({onPendingChange}) {
const { user } = useAuth()

const currentRole =
user?.workspaceRole || user?.role || ''

const availableRoles = useMemo(() => {
if (currentRole === 'owner') {
return ['admin', 'agency_manager', 'member', 'client_viewer']
}

if (currentRole === 'admin') {
return ['member', 'client_viewer']
}

return []
}, [currentRole])

const [email, setEmail] = useState('')
const [selectedRole, setRole] = useState('member')
const role = availableRoles.includes(selectedRole) ? selectedRole : (availableRoles[0] || 'member')
const [invitations, setInvitations] = useState([])
const [loading, setLoading] = useState(true)
const [sending, setSending] = useState(false)
const [revokingId, setRevokingId] = useState(null)
const [error, setError] = useState('')
const [success, setSuccess] = useState('')

const loadInvitations = useCallback(async () => {
setLoading(true)
setError('')

try {
const response = await api.get('/workspaces/invitations')
setInvitations(response.data.data.invitations || [])
} catch (err) {
setError(
err.response?.data?.message ||
'Unable to load invitations.'
)
} finally {
setLoading(false)
}
}, [])

useEffect(() => scheduleEffect(() => {
loadInvitations()
}), [loadInvitations])


const sendInvitation = async (event) => {
event.preventDefault()
setSending(true)
setError('')
setSuccess('')

try {
const response = await api.post('/workspaces/invitations', {
email: email.trim().toLowerCase(),
role,
})

setSuccess(
response.data.message || 'Invitation email sent successfully.'
)
setEmail('')
await loadInvitations()
} catch (err) {
setError(
err.response?.data?.message ||
'Unable to send invitation. Check your email configuration.'
)
} finally {
setSending(false)
}
}

const revokeInvitation = async (invitationId) => {
const confirmed = window.confirm(
'Are you sure you want to revoke this invitation?'
)

if (!confirmed) return

setRevokingId(invitationId)
setError('')
setSuccess('')

try {
const response = await api.delete(
`/workspaces/invitations/${invitationId}`
)

setSuccess(response.data.message || 'Invitation revoked.')
await loadInvitations()
} catch (err) {
setError(
err.response?.data?.message ||
'Unable to revoke invitation.'
)
} finally {
setRevokingId(null)
}
}

const pendingCount=invitations.filter(item=>item.status==='pending'&&new Date(item.expiresAt)>new Date()).length
useEffect(()=>{onPendingChange?.(pendingCount)},[pendingCount,onPendingChange])
if(!availableRoles.length)return null
return (
<section className="team-invitation-manager">
<div className="tim-heading">
<div>
<div className="tim-eyebrow">
<ShieldCheck size={14} />
WORKSPACE ACCESS
</div>
<h2>Invite team members</h2>
<p>
Invite people to collaborate in this Grovaya workspace.
</p>
</div>

<div className="tim-pending-count">
<strong>{pendingCount}</strong>
<span>Pending</span>
</div>
</div>

<form className="tim-form" onSubmit={sendInvitation}>
<label className="tim-field">
<span>Email address</span>
<div className="tim-input">
<Mail size={16} />
<input
type="email"
value={email}
onChange={(event) => setEmail(event.target.value)}
placeholder="colleague@example.com"
maxLength={254}
required
/>
</div>
</label>

<label className="tim-field tim-role-field">
<span>Workspace role</span>
<select
value={role}
onChange={(event) => setRole(event.target.value)}
>
{availableRoles.map((item) => (
<option key={item} value={item}>
{ROLE_LABELS[item]}
</option>
))}
</select>
</label>

<button
className="tim-send-button"
type="submit"
disabled={sending || !email.trim()}
>
{sending ? (
<LoaderCircle size={16} className="tim-spin" />
) : (
<Send size={16} />
)}
{sending ? 'Sending...' : 'Send invitation'}
</button>
</form>

{error && <div className="tim-message tim-error">{error}</div>}
{success && <div className="tim-message tim-success">{success}</div>}

<div className="tim-list-heading">
<div>
<h3>Workspace invitations</h3>
<p>Invitation history and current status.</p>
</div>

<button
type="button"
className="tim-refresh"
onClick={loadInvitations}
disabled={loading}
title="Refresh invitations"
>
<RefreshCw size={15} className={loading ? 'tim-spin' : ''} />
</button>
</div>

{loading ? (
<div className="tim-empty">
<LoaderCircle size={21} className="tim-spin" />
Loading invitations...
</div>
) : invitations.length === 0 ? (
<div className="tim-empty">
No invitations have been sent from this workspace.
</div>
) : (
<div className="tim-list">
{invitations.map((invitation) => {
const expired =
invitation.status === 'pending' &&
new Date(invitation.expiresAt) <= new Date()

const status = expired ? 'expired' : invitation.status

return (
<div className="tim-row" key={invitation.id}>
<div className="tim-avatar">
<Mail size={17} />
</div>

<div className="tim-info">
<strong>{invitation.email}</strong>
<span>
{ROLE_LABELS[invitation.role] || invitation.role}
{' · '}
{new Date(invitation.createdAt).toLocaleDateString()}
</span>
</div>

<span className={`tim-status ${status}`}>
{status}
</span>

{status === 'pending' && availableRoles.includes(invitation.role) && (
<button
type="button"
className="tim-revoke"
onClick={() => revokeInvitation(invitation.id)}
disabled={revokingId === invitation.id}
title="Revoke invitation"
>
{revokingId === invitation.id ? (
<LoaderCircle size={15} className="tim-spin" />
) : (
<Trash2 size={15} />
)}
</button>
)}

{status === 'expired' && (
<Clock3 className="tim-expired-icon" size={15} />
)}
</div>
)
})}
</div>
)}
</section>
)
}
