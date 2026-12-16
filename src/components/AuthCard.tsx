import type { ReactNode } from 'react'

export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <p className="auth-logo">Crew Call</p>
      <div className="card auth-card">
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  )
}
