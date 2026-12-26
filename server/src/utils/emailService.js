import nodemailer from 'nodemailer'

const getTransporter = () => {
const {
SMTP_HOST,
SMTP_PORT,
SMTP_SECURE,
SMTP_USER,
SMTP_PASS,
} = process.env

if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
throw new Error(
'Email service is not configured. Please configure SMTP settings.'
)
}

return nodemailer.createTransport({
host: SMTP_HOST,
port: Number(SMTP_PORT),
connectionTimeout: 10000,
greetingTimeout: 10000,
socketTimeout: 20000,
secure: SMTP_SECURE === 'true',
auth: {
user: SMTP_USER,
pass: SMTP_PASS,
},
})
}

export const sendInvitationEmail = async ({
email,
inviterName,
workspaceName,
role,
invitationUrl,
expiresAt,
}) => {
const transporter = getTransporter()

const from = process.env.MAIL_FROM || process.env.SMTP_FROM || process.env.SMPT_FROM || process.env.SMTP_USER

const expiryText = new Date(expiresAt).toLocaleString('en-IN', {
dateStyle: 'medium',
timeStyle: 'short',
timeZone: 'Asia/Kolkata',
})

return transporter.sendMail({
from,
to: email,
subject: `You're invited to join ${workspaceName} on RankAI`,
text: `
Hello,

${inviterName} has invited you to join ${workspaceName} on RankAI.

Your assigned role: ${role}

Accept your invitation using this link:
${invitationUrl}

This invitation expires on ${expiryText}.

If you were not expecting this invitation, you can ignore this email.

RankAI Team
`.trim(),

html: `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:28px;color:#24213a">
<h2 style="color:#7c3aed">You're invited to RankAI</h2>

<p>Hello,</p>

<p>
<strong>${escapeHtml(inviterName)}</strong> has invited you to join
<strong>${escapeHtml(workspaceName)}</strong>.
</p>

<p>
Your assigned role:
<strong>${escapeHtml(role.replaceAll('_', ' '))}</strong>
</p>

<a
href="${escapeHtml(invitationUrl)}"
style="display:inline-block;padding:13px 22px;background:#7c3aed;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold"
>
Accept Invitation
</a>

<p style="margin-top:22px;font-size:13px;color:#777">
This invitation expires on ${escapeHtml(expiryText)}.
</p>

<p style="font-size:12px;color:#888">
If you were not expecting this invitation, you can ignore this email.
</p>

<p>RankAI Team</p>
</div>
`,
})
}

const escapeHtml = (value = '') => {
return String(value).replace(/[&<>"']/g, (character) => {
const entities = {
'&': '&amp;',
'<': '&lt;',
'>': '&gt;',
'"': '&quot;',
"'": '&#39;',
}

return entities[character]
})
}
export {getTransporter}
