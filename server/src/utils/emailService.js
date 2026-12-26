import nodemailer from 'nodemailer'

const getTransporter = () => {
  const provider = process.env.MAIL_PROVIDER || 'smtp'

  // Brevo HTTPS API
  if (provider === 'brevo') {
    const apiKey = process.env.BREVO_API_KEY
    const senderEmail = process.env.BREVO_SENDER_EMAIL

    if (!apiKey || !senderEmail) {
      throw new Error('Brevo email service is not configured.')
    }

    return {
      async sendMail({ to, subject, text, html }) {
        const recipients = (Array.isArray(to) ? to : [to])
          .map(recipient => {
            if (typeof recipient === 'string') {
              return { email: recipient }
            }

            return {
              email: recipient.address,
              name: recipient.name || '',
            }
          })

        const payload = {
          sender: {
            name: 'RankAI',
            email: senderEmail,
          },
          to: recipients,
          subject,
          ...(html
            ? { htmlContent: html }
            : { textContent: text }),
        }

        const response = await fetch(
          'https://api.brevo.com/v3/smtp/email',
          {
            method: 'POST',
            headers: {
              'api-key': apiKey,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(15000),
          }
        )

        if (!response.ok) {
          console.error('Brevo email delivery failed', {
            status: response.status,
          })

          throw new Error('Email delivery failed.')
        }

        const result = await response.json()

        return {
          messageId: result.messageId,
        }
      },
    }
  }

  // Gmail SMTP for local development
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
  } = process.env

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS) {
    throw new Error('SMTP service is not configured.')
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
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
