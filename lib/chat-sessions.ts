import { createClient } from "@/lib/supabase/client"
import type { Conversation } from "@/components/chat/latent-sidebar"

function deriveTitle(messages: Conversation["messages"]): string {
  const firstUser = messages.find((m) => m.role === "user")
  if (!firstUser?.content) return "New conversation"
  return firstUser.content.slice(0, 40) + (firstUser.content.length > 40 ? "..." : "")
}

function derivePreview(messages: Conversation["messages"]): string {
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")
  if (!lastAssistant?.content) return ""
  return lastAssistant.content.slice(0, 80) + (lastAssistant.content.length > 80 ? "..." : "")
}

export async function loadChatSessions(userId: string): Promise<Conversation[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("agent_conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })

  if (error) {
    console.error("Failed to load chat sessions:", error)
    return []
  }

  return (data ?? []).map((row) => {
    const messages = (row.messages ?? []) as Conversation["messages"]
    return {
      id: row.session_id,
      title: deriveTitle(messages),
      preview: derivePreview(messages),
      date: formatDate(row.updated_at),
      messages,
      session_id: row.session_id,
    }
  })
}

export async function upsertChatSession(
  userId: string,
  sessionId: string,
  _title: string,
  _preview: string,
  messages: Conversation["messages"]
) {
  const supabase = createClient()

  const { error } = await supabase.from("agent_conversations").upsert(
    {
      session_id: sessionId,
      user_id: userId,
      messages: messages as unknown as Record<string, unknown>[],
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "session_id",
    }
  )

  if (error) {
    console.error("Failed to save chat session:", error)
    throw error
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}
