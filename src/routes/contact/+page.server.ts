import { fail, redirect } from '@sveltejs/kit'
import { FORM_RATE_LIMIT_CAPACITY, FORM_RATE_LIMIT_DURATION } from '$app/env/private'
import { maxMessageLength } from '#lib/contact.js'
import { sendLogMessage, sendMessage } from '#lib/server/discord.js'
import type { Actions } from './$types'

// submissions per IP address within the last FORM_RATE_LIMIT_DURATION seconds
const submissions = new Map<string, number>()

const countSubmission = (ip: string) => {
  const count = (submissions.get(ip) ?? 0) + 1
  submissions.set(ip, count)

  setTimeout(() => {
    const left = (submissions.get(ip) ?? 1) - 1
    if (left > 0) submissions.set(ip, left)
    else submissions.delete(ip)
  }, FORM_RATE_LIMIT_DURATION * 1000)

  return count
}

type Values = { message: string }

// every failure has the same shape: the values to fill the form back in, what went wrong
// (a translation key) and which field
const failure = (status: number, values: Values, error: string, invalid?: keyof Values) =>
  fail(status, { ...values, error, invalid })

export const actions = {
  default: async ({ request, getClientAddress }) => {
    const data = await request.formData()
    const field = (key: string) => {
      const value = data.get(key)
      return typeof value === 'string' ? value.trim() : ''
    }

    const values: Values = {
      // forms send line breaks as \r\n, but the browser's maxlength counts them as one character
      message: field('message').replace(/\r\n?/g, '\n'),
    }
    // the proxy (Traefik in Dokploy) has to set X-Real-IP, otherwise this is the proxy's address
    const ip = request.headers.get('X-Real-IP') || getClientAddress()

    // people never see the trap field, so only bots fill it in; they get the thank-you page too
    const trap = field('name')
    if (trap) {
      sendLogMessage({
        username: 'abmarsch.ch Honeypot',
        content:
          `Honeypot field filled: ${trap}\nIP address: ${ip}\n\nMessage:\n${values.message}`.slice(
            0,
            2000,
          ),
      }).catch((err) => console.error('Failed to log honeypot trigger', err))
      redirect(303, '/thx')
    }

    if (!values.message) {
      return failure(400, values, 'contact.error-empty', 'message')
    }

    if (values.message.length > maxMessageLength) {
      return failure(400, values, 'contact.error-too-long', 'message')
    }

    const count = countSubmission(ip)
    if (count > FORM_RATE_LIMIT_CAPACITY) {
      console.info('Contact form rate limited', { ip, count })
      if (count === FORM_RATE_LIMIT_CAPACITY + 1) {
        sendLogMessage({
          username: 'abmarsch.ch Rate Limit',
          content: `${ip} sent more than ${FORM_RATE_LIMIT_CAPACITY} messages within ${FORM_RATE_LIMIT_DURATION} seconds.`,
        }).catch((err) => console.error('Failed to log rate limit', err))
      }
      return failure(429, values, 'contact.error-rate-limit')
    }

    try {
      await sendMessage({
        username: 'abmarsch.ch Contact Form',
        embeds: [{ title: 'New message', description: values.message }],
      })
    } catch (err) {
      console.error('Failed to send contact message', err)
      return failure(500, values, 'contact.error-send')
    }

    // only that it happened: the message goes to Discord and nowhere else
    console.info('Contact form sent')
    redirect(303, '/thx')
  },
} satisfies Actions
