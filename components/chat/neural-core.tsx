"use client"

import { useState, useCallback, useEffect } from "react"
import { ConversationStream, Message } from "./conversation-stream"
import { CommandDock } from "./command-dock"
import { LatentSidebar, Conversation } from "./latent-sidebar"
import { Layers, LogOut, Moon, Sun } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { useAuth } from "@/components/auth/auth-provider"
import { loadChatSessions, upsertChatSession } from "@/lib/chat-sessions"

const CHAT_API_URL = process.env.NEXT_PUBLIC_CHAT_API_URL ?? "http://localhost:8000/api/chat"

export function NeuralCore() {
  const { theme, toggleTheme } = useTheme()
  const { user, signOut } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState("")
  const [isThinking, setIsThinking] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (user?.id) {
      loadChatSessions(user.id).then(setConversations)
    }
  }, [user?.id])
  
  const generateTimestamp = () => {
    const now = new Date()
    return now.toLocaleTimeString("en-US", { 
      hour: "2-digit", 
      minute: "2-digit",
      hour12: false 
    })
  }
  
  const handleSelectConversation = useCallback((conversation: Conversation) => {
    setActiveConversation(conversation)
    setMessages(conversation.messages)
  }, [])
  
  const handleNewConversation = useCallback(() => {
    setActiveConversation(null)
    setMessages([])
    setSidebarOpen(false)
  }, [])
  
  const handleSubmit = useCallback(async () => {
    if (!inputValue.trim() || isThinking) return
    
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: inputValue.trim(),
      timestamp: generateTimestamp()
    }
    
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInputValue("")
    setIsThinking(true)
    
    try {
      const body: { message: string; session_id?: string; user_id?: string } = {
        message: userMessage.content,
      }
      if (user?.id) body.user_id = user.id
      if (activeConversation?.session_id) {
        body.session_id = activeConversation.session_id
      }
      
      const res = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      
      if (!res.ok) {
        throw new Error(`API error: ${res.status}`)
      }
      
      const data = await res.json() as { reply: string; session_id: string }
      
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply ?? "",
        timestamp: generateTimestamp()
      }
      
      const updatedMessages = [...newMessages, assistantMessage]
      setMessages(updatedMessages)
      
      const sessionId = data.session_id
      
      if (activeConversation) {
        const title = activeConversation.title
        const preview = userMessage.content.slice(0, 80) + (userMessage.content.length > 80 ? "..." : "")
        const updated = { ...activeConversation, messages: updatedMessages, preview, session_id: sessionId }
        setConversations(prev => prev.map(conv => 
          conv.id === activeConversation.id ? updated : conv
        ))
        setActiveConversation(updated)
        if (user?.id) {
          upsertChatSession(user.id, sessionId, title, preview, updatedMessages).catch(() => {})
        }
      } else {
        const title = userMessage.content.slice(0, 40) + (userMessage.content.length > 40 ? "..." : "")
        const preview = assistantMessage.content.slice(0, 80) + "..."
        const newConversation: Conversation = {
          id: sessionId,
          title,
          preview,
          date: "Today",
          messages: updatedMessages,
          session_id: sessionId
        }
        setConversations(prev => [newConversation, ...prev])
        setActiveConversation(newConversation)
        if (user?.id) {
          upsertChatSession(user.id, sessionId, title, preview, updatedMessages).catch(() => {})
        }
      }
    } catch (err) {
      const errorMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: `Sorry, something went wrong. Please ensure the backend is running at ${CHAT_API_URL}.\n\nError: ${err instanceof Error ? err.message : String(err)}`,
        timestamp: generateTimestamp()
      }
      setMessages([...newMessages, errorMessage])
    } finally {
      setIsThinking(false)
    }
  }, [inputValue, isThinking, messages, activeConversation, user?.id])
  
  return (
    <div className="h-screen flex flex-col bg-background relative overflow-hidden">
      {/* Noise overlay */}
      <div className="noise-overlay" aria-hidden="true" />
      
      {/* Header */}
      <header className="flex items-center justify-between px-6 md:px-16 lg:px-24 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tracking-[0.2em] text-foreground uppercase">
            Doerr_Agent
          </span>
          <span className="font-mono text-[9px] text-muted-foreground/50">
            //
          </span>
          <span className="font-mono text-[9px] text-muted-foreground/50 uppercase truncate max-w-[200px]">
            {activeConversation ? activeConversation.title : "New Conversation"}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="flex items-center justify-center w-8 h-8 text-muted-foreground hover:text-foreground transition-colors magnetic-hover"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          
          {/* History button */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors magnetic-hover"
            aria-label="Open history sidebar"
          >
            <Layers className="w-4 h-4" />
            <span className="font-mono text-[10px] tracking-wider uppercase hidden sm:inline">
              History
            </span>
            {conversations.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-violet-500/20 text-violet-400 font-mono text-[9px]">
                {conversations.length}
              </span>
            )}
          </button>

          {/* Sign out */}
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 px-3 py-1.5 text-muted-foreground hover:text-foreground transition-colors magnetic-hover"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
            <span className="font-mono text-[10px] tracking-wider uppercase hidden sm:inline">
              Sign out
            </span>
          </button>
        </div>
      </header>
      
      {/* Main content */}
      <ConversationStream 
        messages={messages} 
        isThinking={isThinking} 
      />
      
      {/* Command dock */}
      <CommandDock
        value={inputValue}
        onChange={setInputValue}
        onSubmit={handleSubmit}
        isThinking={isThinking}
        disabled={isThinking}
      />
      
      {/* History sidebar */}
      <LatentSidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversation?.id ?? null}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
      />
    </div>
  )
}
