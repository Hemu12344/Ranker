import { scheduleEffect } from '../../scheduleEffect.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
Users,
Search,
ShieldCheck,
Crown,
BriefcaseBusiness,
Eye,
UserRound,
X,
Mail,
ChevronDown,
LockKeyhole,
RefreshCw,
LoaderCircle,
AlertCircle,
CheckCircle2,
MoreVertical,
Trash2,
Save,
} from 'lucide-react'

import api from '../services/api'
import { useAuth } from '../context/authState'
import '../css/TeamMember.css'
import TeamInvitationManager from '../components/TeamInvitationManager'

const roles = [
{
id: 'owner',
label: 'Owner',
description: 'Full workspace control, including ownership and billing.',
icon: Crown,
permissions: 'Full access',
},
{
id: 'admin',
label: 'Admin',
description: 'Manage workspace settings, members and business data.',
icon: ShieldCheck,
permissions: 'Workspace management',
},
{
id: 'agency_manager',
label: 'Agency Manager',
description: 'Manage client workspaces, projects and reporting.',
icon: BriefcaseBusiness,
permissions: 'Agency operations',
},
{
id: 'member',
label: 'Member',
description: 'Work with businesses, scans and recommendations in this workspace.',
icon: UserRound,
permissions: 'Standard access',
},
{
id: 'client_viewer',
label: 'Client Viewer',
description: 'View existing reports and business performance in this workspace.',
icon: Eye,
permissions: 'Read-only access',
},
]

const getErrorMessage = (error, fallback) =>
error.response?.data?.message ||
error.message ||
fallback

export default function TeamMembers() {
const { user, workspace } = useAuth()

const [members, setMembers] = useState([])
const [search, setSearch] = useState('')
const [roleFilter, setRoleFilter] = useState('all')

const [loading, setLoading] = useState(true)
const [refreshing, setRefreshing] = useState(false)
const [error, setError] = useState('')
const [success, setSuccess] = useState('')

const [pendingCount,setPendingCount]=useState(0)

const [editingMember, setEditingMember] = useState(null)
const [savingRole, setSavingRole] = useState(false)
const [removingMember, setRemovingMember] = useState(null)

const currentRole =
user?.workspaceRole ||
workspace?.role ||
user?.role ||
''

const canManageMembers = ['owner', 'admin'].includes(currentRole)

const fetchMembers = useCallback(async (isRefresh = false) => {
if (isRefresh) {
setRefreshing(true)
} else {
setLoading(true)
}

setError('')

try {
const response = await api.get('/workspaces/members')

const data = response.data?.data?.members

if (!Array.isArray(data)) {
throw new Error('Invalid members response from server.')
}

setMembers(data)
} catch (err) {
setError(
getErrorMessage(err, 'Unable to load workspace members.')
)
} finally {
setLoading(false)
setRefreshing(false)
}
}, [])

useEffect(() => scheduleEffect(() => {
fetchMembers()
}), [fetchMembers])

const filteredMembers = useMemo(() => {
return members.filter((member) => {
const matchesSearch =
`${member.name || ''} ${member.email || ''}`
.toLowerCase()
.includes(search.trim().toLowerCase())

const matchesRole =
roleFilter === 'all' || member.role === roleFilter

return matchesSearch && matchesRole
})
}, [members, search, roleFilter])

const updateMemberRole = async () => {
if (!editingMember || !editingMember.role) return

setSavingRole(true)
setError('')
setSuccess('')

try {
const response = await api.patch(
`/workspaces/members/${editingMember.id}/role`,
{ role: editingMember.role }
)

const updatedMember = response.data?.data?.member

if (updatedMember) {
setMembers((previous) =>
previous.map((member) =>
member.id === editingMember.id
? { ...member, ...updatedMember }
: member
)
)
} else {
await fetchMembers(true)
}

setSuccess('Member role updated successfully.')
setEditingMember(null)
} catch (err) {
setError(
getErrorMessage(err, 'Unable to update member role.')
)
} finally {
setSavingRole(false)
}
}

const removeMember = async (member) => {
if (!member?.id) return

const confirmed = window.confirm(
`Remove ${member.name || member.email} from this workspace?`
)

if (!confirmed) return

setRemovingMember(member.id)
setError('')
setSuccess('')

try {
await api.delete(`/workspaces/members/${member.id}`)

setMembers((previous) =>
previous.filter((item) => item.id !== member.id)
)

setSuccess('Member removed from this workspace.')
setEditingMember(null)
} catch (err) {
setError(
getErrorMessage(err, 'Unable to remove workspace member.')
)
} finally {
setRemovingMember(null)
}
}

return (
<div className="team-page">
<header className="team-heading">
<div>
<div className="team-eyebrow">
<Users size={15} />
WORKSPACE COLLABORATION
</div>

<h1>Team Members</h1>

<p>
Manage your workspace team, roles and access permissions.
</p>
</div>

</header>
<TeamInvitationManager onPendingChange={setPendingCount}/>


{error && (
<div className="team-info-note" role="alert">
<AlertCircle size={17} />
<span>{error}</span>
<button
type="button"
onClick={() => fetchMembers(true)}
disabled={refreshing}
>
Retry
</button>
</div>
)}

{success && (
<div className="team-info-note" role="status">
<CheckCircle2 size={17} />
<span>{success}</span>
<button
type="button"
onClick={() => setSuccess('')}
aria-label="Dismiss success message"
>
<X size={15} />
</button>
</div>
)}

<section className="team-stats">
<article className="team-stat-card">
<div className="team-stat-icon purple">
<Users size={19} />
</div>
<div>
<span>Team members</span>
<strong>
{loading ? '—' : members.length}
</strong>
<small>Workspace membership records</small>
</div>
</article>

<article className="team-stat-card">
<div className="team-stat-icon blue">
<ShieldCheck size={19} />
</div>
<div>
<span>Available roles</span>
<strong>{roles.length}</strong>
<small>Workspace role types</small>
</div>
</article>

<article className="team-stat-card">
<div className="team-stat-icon green">
<Mail size={19} />
</div>
<div>
<span>Pending invitations</span>
<strong>
{loading ? '—' : pendingCount}
</strong>
<small>Unexpired invitations</small>
</div>
</article>
</section>

<section className="team-panel">
<div className="team-panel-heading">
<div>
<h2>Workspace members</h2>
<p>
People who have access to this workspace.
</p>
</div>

<button
className="team-secondary-btn"
type="button"
onClick={() => fetchMembers(true)}
disabled={refreshing || loading}
>
{refreshing ? (
<LoaderCircle size={15} className="team-spinner" />
) : (
<RefreshCw size={15} />
)}
Refresh
</button>
</div>

<div className="team-filters">
<label className="team-search">
<Search size={16} />
<input
type="search"
value={search}
onChange={(event) => setSearch(event.target.value)}
placeholder="Search members..."
/>
</label>

<label className="team-role-filter">
<select
value={roleFilter}
onChange={(event) => setRoleFilter(event.target.value)}
aria-label="Filter by role"
>
<option value="all">All roles</option>
{roles.map((role) => (
<option key={role.id} value={role.id}>
{role.label}
</option>
))}
</select>
<ChevronDown size={15} />
</label>
</div>

{loading ? (
<div className="team-empty-state">
<LoaderCircle
size={28}
className="team-spinner"
/>
<h3>Loading workspace members</h3>
<p>Fetching your latest workspace membership data.</p>
</div>
) : members.length === 0 ? (
<div className="team-empty-state">
<div className="team-empty-icon">
<Users size={27} />
</div>
<h3>Your workspace has no other members yet</h3>
<p>
Workspace membership records will appear here when
additional users join your workspace.
</p>
</div>
) : filteredMembers.length === 0 ? (
<div className="team-empty-state">
<div className="team-empty-icon">
<Search size={25} />
</div>
<h3>No matching members</h3>
<p>
Try changing your search or role filter.
</p>
</div>
) : (
<div className="team-member-list">
{filteredMembers.map((member) => {
const memberRole = roles.find(
(role) => role.id === member.role
)

const isOwner =
member.role === 'owner' ||
member.id === workspace?.owner

const canManageThisMember =
canManageMembers &&
!isOwner &&
member.id !== user?.id &&
(currentRole !== 'admin' ||
['member', 'client_viewer'].includes(member.role))

return (
<div className="team-member-row" key={member.id}>
<div className="team-avatar">
{(member.name || member.email || '?')
.charAt(0)
.toUpperCase()}
</div>

<div className="team-member-info">
<strong>
{member.name || 'Unnamed member'}
{member.id === user?.id && ' (You)'}
</strong>
<span>{member.email}</span>
<span>
{member.membershipStatus === 'invited'
? 'Invitation pending'
: member.accountStatus || 'Active'}
</span>
</div>

<span className="team-member-role">
{memberRole?.label || member.role}
</span>

{canManageThisMember && (
<div className="team-member-actions">
<button
type="button"
className="team-action-btn"
title="Change member role"
onClick={() =>
setEditingMember({
id: member.id,
name: member.name,
email: member.email,
role: member.role,
})
}
>
<MoreVertical size={17} />
</button>

<button
type="button"
className="team-action-btn team-remove-btn"
title="Remove member"
disabled={removingMember === member.id}
onClick={() => removeMember(member)}
>
{removingMember === member.id ? (
<LoaderCircle
size={16}
className="team-spinner"
/>
) : (
<Trash2 size={16} />
)}
</button>
</div>
)}
</div>
)
})}
</div>
)}
</section>

<section className="team-panel team-roles-panel">
<div className="team-panel-heading">
<div>
<h2>Roles & permissions</h2>
<p>
Understand the access levels available in Growbhaya.
</p>
</div>
<span className="team-role-count">
{roles.length} roles
</span>
</div>

<div className="team-role-list">
{roles.map((role) => {
const Icon = role.icon

return (
<article className="team-role-card" key={role.id}>
<div className="team-role-icon">
<Icon size={19} />
</div>

<div className="team-role-description">
<h3>{role.label}</h3>
<p>{role.description}</p>
</div>

<span className="team-permission-label">
{role.permissions}
</span>
</article>
)
})}
</div>
</section>

{editingMember && (
<div
className="team-modal-backdrop"
onMouseDown={(event) => {
if (event.target === event.currentTarget && !savingRole) {
setEditingMember(null)
}
}}
>
<section
className="team-invite-modal"
role="dialog"
aria-modal="true"
aria-labelledby="team-edit-title"
>
<div className="team-modal-heading">
<div className="team-modal-icon">
<ShieldCheck size={20} />
</div>

<button
className="team-modal-close"
type="button"
onClick={() => setEditingMember(null)}
disabled={savingRole}
aria-label="Close role editor"
>
<X size={19} />
</button>
</div>

<h2 id="team-edit-title">Update member role</h2>

<p>
Change workspace access for{' '}
{editingMember.name || editingMember.email}.
</p>

<form
className="team-invite-form"
onSubmit={(event) => {
event.preventDefault()
updateMemberRole()
}}
>
<label className="team-form-field">
<span>Workspace role</span>
<select
value={editingMember.role}
onChange={(event) =>
setEditingMember((previous) => ({
...previous,
role: event.target.value,
}))
}
disabled={savingRole}
>
{roles
.filter((role) => role.id !== 'owner')
.filter(
(role) =>
currentRole !== 'admin' ||
['member', 'client_viewer'].includes(role.id)
)
.map((role) => (
<option key={role.id} value={role.id}>
{role.label}
</option>
))}
</select>
</label>

<div className="team-selected-role">
<LockKeyhole size={17} />
<div>
<strong>
{roles.find(
(role) => role.id === editingMember.role
)?.permissions}
</strong>
<span>
{roles.find(
(role) => role.id === editingMember.role
)?.description}
</span>
</div>
</div>

<div className="team-modal-actions">
<button
type="button"
className="team-cancel-btn"
onClick={() => setEditingMember(null)}
disabled={savingRole}
>
Cancel
</button>

<button
type="submit"
className="team-primary-btn"
disabled={
savingRole ||
!editingMember.role
}
>
{savingRole ? (
<LoaderCircle size={15} className="team-spinner" />
) : (
<Save size={15} />
)}
Save role
</button>
</div>
</form>
</section>
</div>
)}


</div>
)
}
