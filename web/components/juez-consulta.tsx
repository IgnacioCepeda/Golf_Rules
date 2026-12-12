"use client"

import * as React from "react"
import { MicIcon, SendIcon } from "lucide-react"
import { JUEZ_PROMPT_DEFAULT, JUEZ_PROMPT_KEY } from "@/lib/juez-prompt"

type Citation = { url: string; title: string; start: number; end: number }
type Part = { text: string; citations: Citation[] }
type Recognition = { lang: string; onresult: ((event: { results: { transcript: string }[][] }) => void) | null; onerror: (() => void) | null; start: () => void }
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }

function AnswerPart({ part }: { part: Part }) {
  const citations = part.citations.filter((citation) => /^https:\/\/(?:[^/]+\.)?(usga|randa)\.org(?:[/:?#]|$)/i.test(citation.url))
  const sources = Array.from(new Map(citations.map((citation) => [citation.url, citation])).values())
  let text = part.text
  // Remove annotated references before cleaning any Markdown wrappers they contain.
  for (const citation of [...citations].sort((a, b) => b.start - a.start)) {
    if (citation.start >= 0 && citation.end <= text.length && citation.start < citation.end) text = text.slice(0, citation.start) + text.slice(citation.end)
  }
  text = text.replace(/\(\s*\[?https?:\/\/[^\s)\]]+\]?\s*\)/g, "").replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1").replace(/\*\*/g, "").replace(/\[\s*\]\(\s*\)/g, "").trim()
  return <div><p className="whitespace-pre-wrap leading-7">{text} {sources.map((source, index) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="ml-1 text-sm font-semibold text-emerald-800 underline" aria-label={`Fuente ${index + 1}: ${source.title}`}>[{index + 1}]</a>)}</p><details className="mt-4 text-sm"><summary className="cursor-pointer font-semibold text-emerald-800">Ver fuentes oficiales</summary><ul className="mt-2 space-y-2">{sources.map((source, index) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer" className="text-emerald-800 underline">{index + 1}. {source.title}</a></li>)}</ul></details></div>
}

export function JuezConsulta() {
  const [password, setPassword] = React.useState("")
  const [question, setQuestion] = React.useState("")
  const [parts, setParts] = React.useState<Part[]>([])
  const [error, setError] = React.useState("")
  const [loading, setLoading] = React.useState(false)

  function dictate() {
    const speech = window as SpeechWindow
    const Speech = speech.SpeechRecognition || speech.webkitSpeechRecognition
    if (!Speech) { setError("Este navegador no permite dictado aquí. Puedes usar el micrófono del teclado del teléfono."); return }
    const recognition = new Speech()
    recognition.lang = "es-MX"
    recognition.onresult = (event) => setQuestion((previous) => `${previous}${previous ? " " : ""}${event.results[0][0].transcript}`)
    recognition.onerror = () => setError("No se pudo activar el micrófono. Revisa los permisos o usa el dictado del teclado.")
    setError("")
    recognition.start()
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setParts([]); setLoading(true)
    try {
      let style = JUEZ_PROMPT_DEFAULT
      try { style = window.localStorage.getItem(JUEZ_PROMPT_KEY) || JUEZ_PROMPT_DEFAULT } catch { /* Use the default if storage is unavailable. */ }
      const response = await fetch("/api/juez", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, question, style }) })
      const result = await response.json() as { error?: string; parts?: Part[] }
      if (!response.ok || !result.parts) throw new Error(result.error || "No se pudo completar la consulta.")
      setParts(result.parts)
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo completar la consulta.") }
    finally { setLoading(false) }
  }

  return <div className="mt-6"><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium">Contraseña de prueba<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="mt-1 block w-full rounded-lg border bg-background p-3" /></label><label className="block text-sm font-medium">Tu pregunta<textarea value={question} onChange={(e) => setQuestion(e.target.value)} required maxLength={3000} rows={4} placeholder="Describe la situación y dónde está la bola..." className="mt-1 block w-full rounded-lg border bg-background p-3" /></label><div className="flex flex-wrap gap-3"><button type="button" onClick={dictate} className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-emerald-800"><MicIcon className="size-4" /> Dictar pregunta</button><button disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-800 px-4 text-white disabled:opacity-60"><SendIcon className="size-4" />{loading ? "Consultando..." : "Consultar al juez"}</button></div></form>{error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}{parts.length > 0 && <div aria-live="polite" className="mt-6 space-y-4 rounded-xl bg-emerald-50 p-5"><h2 className="font-semibold text-emerald-900">Respuesta del juez</h2>{parts.map((part, i) => <AnswerPart key={i} part={part} />)}</div>}</div>
}
