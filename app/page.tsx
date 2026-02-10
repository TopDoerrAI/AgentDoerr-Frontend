import { AuthGate } from "@/components/auth/auth-gate"
import { NeuralCore } from "@/components/chat/neural-core"

export default function Home() {
  return (
    <AuthGate>
      <NeuralCore />
    </AuthGate>
  )
}
