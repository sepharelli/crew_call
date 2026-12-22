type Message = { to: string; subject: string; text: string }
type Outgoing = Message & { from: string; key: string }

const NAME = 'Crew Call'

// Edge functions can't open the usual SMTP ports, so these are all HTTP APIs.
const providers: Record<string, (mail: Outgoing) => [url: string, headers: HeadersInit, body: object]> = {
  resend: ({ key, from, to, subject, text }) => [
    'https://api.resend.com/emails',
    { Authorization: `Bearer ${key}` },
    { from: `${NAME} <${from}>`, to: [to], subject, text },
  ],
  postmark: ({ key, from, to, subject, text }) => [
    'https://api.postmarkapp.com/email',
    { 'X-Postmark-Server-Token': key, Accept: 'application/json' },
    { From: `${NAME} <${from}>`, To: to, Subject: subject, TextBody: text },
  ],
  sendgrid: ({ key, from, to, subject, text }) => [
    'https://api.sendgrid.com/v3/mail/send',
    { Authorization: `Bearer ${key}` },
    {
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from, name: NAME },
      subject,
      content: [{ type: 'text/plain', value: text }],
    },
  ],
}

export async function sendEmail(message: Message) {
  const provider = (Deno.env.get('EMAIL_PROVIDER') || 'resend').toLowerCase()
  const key = Deno.env.get('EMAIL_API_KEY')
  const from = Deno.env.get('EMAIL_FROM')
  if (!key || !from) throw new Error("Email isn't set up yet")
  if (!Object.hasOwn(providers, provider)) throw new Error(`Unknown EMAIL_PROVIDER "${provider}"`)

  const [url, headers, body] = providers[provider]({ ...message, key, from })
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) {
    console.error(provider, res.status, await res.text())
    throw new Error(`${provider} rejected the email (${res.status})`)
  }
  await res.body?.cancel()
}
