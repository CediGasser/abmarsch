import { DISCORD_WEBHOOK_URL, DISCORD_WEBHOOK_LOGS_URL } from '$app/env/private'
import { dev } from '$app/env'

// https://discord.com/developers/docs/resources/webhook#execute-webhook
type DiscordWebhookData = {
  username: string
  content?: string
  embeds?: {
    color?: number
    title?: string
    description?: string
    fields?: {
      name: string
      value: string
      inline?: boolean
    }[]
  }[]
}

type WebhookType = 'contact' | 'logs'

const getWebhookUrl = (type: WebhookType): string => {
  switch (type) {
    case 'contact':
      return DISCORD_WEBHOOK_URL
    case 'logs':
      return DISCORD_WEBHOOK_LOGS_URL || DISCORD_WEBHOOK_URL
  }
}

const createWebhookSender = (type: WebhookType) => {
  return async (data: DiscordWebhookData): Promise<void> => {
    const webhookUrl = getWebhookUrl(type)

    if (!webhookUrl) {
      // in production a missing webhook is a failure, so nobody is told their message was sent
      if (!dev) throw new Error(`Discord ${type} webhook is not configured`)
      console.log(`Discord ${type} webhook not configured, would have sent:`)
      console.dir(data, { depth: null })
      return
    }

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // never let a visitor's @everyone or @here ping anyone
      body: JSON.stringify({ ...data, allowed_mentions: { parse: [] } }),
    })

    if (!res.ok) {
      throw new Error(`Failed to send message to Discord: (${res.status}) ${res.statusText}`)
    }
  }
}

export const sendMessage = createWebhookSender('contact')
export const sendLogMessage = createWebhookSender('logs')
