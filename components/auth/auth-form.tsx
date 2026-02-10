"use client"

import { useState } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"

type AuthFormMode = "login" | "register"

interface AuthFormProps {
  mode: AuthFormMode
}

export function AuthForm({ mode }: AuthFormProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const supabase = createClient()

  const isRegister = mode === "register"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    if (isRegister && password !== confirmPassword) {
      setMessage({ type: "error", text: "Passwords do not match" })
      return
    }

    if (password.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters" })
      return
    }

    setLoading(true)
    try {
      if (isRegister) {
        const { error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        setMessage({ type: "success", text: "Check your email to confirm your account." })
        setEmail("")
        setPassword("")
        setConfirmPassword("")
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        window.location.href = "/"
      }
    } catch (err) {
      setMessage({ type: "error", text: err instanceof Error ? err.message : "Something went wrong" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      <div className="noise-overlay" aria-hidden="true" />

      <header className="flex items-center justify-between px-6 md:px-16 lg:px-24 py-4 border-b border-border">
        <Link href="/" className="font-mono text-[11px] tracking-[0.2em] text-foreground uppercase hover:text-primary transition-colors">
          Neural_Core
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px] obsidian-glass focus-glow p-8 md:p-10 space-y-6 animate-drift-up">
          <div className="space-y-2">
            <h1 className="font-mono text-[14px] tracking-[0.2em] text-foreground uppercase">
              {isRegister ? "Create account" : "Sign in"}
            </h1>
            <p className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
              {isRegister ? "Join the Neural Core" : "Access the Neural Core"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="font-mono text-[10px] tracking-[0.15em] text-muted-foreground uppercase block">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="user@neural.core"
                className={cn(
                  "w-full px-4 py-3 bg-transparent border border-input",
                  "font-mono text-sm text-foreground placeholder:text-muted-foreground/50",
                  "focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20",
                  "transition-colors"
                )}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="font-mono text-[10px] tracking-[0.15em] text-muted-foreground uppercase block">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder="••••••••"
                className={cn(
                  "w-full px-4 py-3 bg-transparent border border-input",
                  "font-mono text-sm text-foreground placeholder:text-muted-foreground/50",
                  "focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20",
                  "transition-colors"
                )}
              />
            </div>

            {isRegister && (
              <div className="space-y-2">
                <label htmlFor="confirmPassword" className="font-mono text-[10px] tracking-[0.15em] text-muted-foreground uppercase block">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={cn(
                    "w-full px-4 py-3 bg-transparent border border-input",
                    "font-mono text-sm text-foreground placeholder:text-muted-foreground/50",
                    "focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20",
                    "transition-colors"
                  )}
                />
              </div>
            )}

            {message && (
              <div
                className={cn(
                  "font-mono text-[10px] px-4 py-2",
                  message.type === "error" ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-primary/10 text-primary border border-primary/20"
                )}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-3 px-4",
                "font-mono text-[11px] tracking-[0.15em] uppercase",
                "bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white",
                "hover:opacity-90 transition-opacity magnetic-hover disabled:opacity-50 disabled:cursor-not-allowed"
              )}
            >
              {loading ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  <span className="w-2 h-2 rounded-full bg-white/80 animate-pulse" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 rounded-full bg-white/60 animate-pulse" style={{ animationDelay: "300ms" }} />
                </>
              ) : (
                isRegister ? "Create account" : "Sign in"
              )}
            </button>
          </form>

          <p className="font-mono text-[10px] tracking-wider text-muted-foreground text-center">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="text-primary hover:underline uppercase"
            >
              {isRegister ? "Sign in" : "Register"}
            </Link>
          </p>
        </div>
      </main>

      <footer className="px-6 md:px-16 lg:px-24 py-4 border-t border-border">
        <span className="font-mono text-[10px] tracking-wider text-muted-foreground/60">
          Neural Core v2.0.1
        </span>
      </footer>
    </div>
  )
}
