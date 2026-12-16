"use client"

import * as React from "react"
import { CameraIcon, MicIcon, SendIcon } from "lucide-react"
import { JUEZ_PROMPT_DEFAULT, JUEZ_PROMPT_KEY } from "@/lib/juez-prompt"

type Citation = { url: string; title: string; start: number; end: number }
type Part = { text: string; citations: Citation[] }
type Recognition = { lang: string; interimResults: boolean; continuous: boolean; onstart: (() => void) | null; onend: (() => void) | null; onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((event: { error: string }) => void) | null; start: () => void; stop: () => void; abort: () => void }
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
  const [question, setQuestion] = React.useState("")
  const [parts, setParts] = React.useState<Part[]>([])
  const [error, setError] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [token, setToken] = React.useState("")
  const [listening, setListening] = React.useState(false)
  const [starting, setStarting] = React.useState(false)
  const [interim, setInterim] = React.useState("")
  const popup = React.useRef<Window | null>(null)
  const recognitionRef = React.useRef<Recognition | null>(null)

  React.useEffect(() => () => { recognitionRef.current?.abort() }, [])

  React.useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.origin !== "https://nueva.applaliga.com" || event.source !== popup.current || event.data?.type !== "liga-juez-auth" || typeof event.data.token !== "string") return
      setToken(event.data.token); setError("")
    }
    window.addEventListener("message", receive)
    return () => window.removeEventListener("message", receive)
  }, [])

  function connect() {
    popup.current = window.open("https://nueva.applaliga.com/juez-acceso", "liga-juez-acceso", "popup,width=480,height=720")
    if (!popup.current) setError("Permite abrir la ventana de acceso para iniciar sesión en La Liga.")
  }

  function dictate() {
    if (recognitionRef.current) { recognitionRef.current.stop(); return }
    const speech = window as SpeechWindow
    const Speech = speech.SpeechRecognition || speech.webkitSpeechRecognition
    if (!Speech) { setError("Este navegador no permite dictado aquí. Puedes usar el micrófono del teclado del teléfono."); return }
    const recognition = new Speech()
    recognition.lang = "es-MX"
    recognition.interimResults = true
    recognition.continuous = true
    const base = question.trimEnd()
    const join = (text: string) => [base, text.trim()].filter(Boolean).join(" ")
    let latestText = base
    recognition.onstart = () => { setStarting(false); setListening(true) }
    recognition.onresult = (event) => {
      let finalText = "", interimText = ""
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) finalText += result[0].transcript
        else interimText += result[0].transcript
      }
      latestText = join(`${finalText} ${interimText}`).slice(0, 3000)
      setQuestion(join(finalText).slice(0, 3000))
      setInterim(interimText.trim())
    }
    recognition.onerror = (event) => {
      if (event.error !== "aborted" && event.error !== "no-speech") setError("No se pudo activar el micrófono. Revisa los permisos o usa el dictado del teclado.")
      else if (event.error === "no-speech") setError("No escuché ninguna pregunta. Pulsa el micrófono para intentarlo de nuevo.")
    }
    recognition.onend = () => { recognitionRef.current = null; setQuestion(latestText); setStarting(false); setListening(false); setInterim("") }
    setError("")
    recognitionRef.current = recognition
    setStarting(true)
    try { recognition.start() } catch { recognitionRef.current = null; setStarting(false); setError("No se pudo iniciar el dictado. Inténtalo de nuevo.") }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setParts([]); setLoading(true)
    try {
      if (!token) throw new Error("Conecta tu cuenta de La Liga antes de consultar.")
      let style = JUEZ_PROMPT_DEFAULT
      try { style = window.localStorage.getItem(JUEZ_PROMPT_KEY) || JUEZ_PROMPT_DEFAULT } catch { /* Use the default if storage is unavailable. */ }
      let deviceId = window.localStorage.getItem("la-liga-juez-dispositivo")
      if (!deviceId) { deviceId = crypto.randomUUID(); window.localStorage.setItem("la-liga-juez-dispositivo", deviceId) }
      const response = await fetch("/api/juez", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question, style, token, deviceId }) })
      const result = await response.json() as { error?: string; parts?: Part[] }
      if (response.status === 401) setToken("")
      if (!response.ok || !result.parts) throw new Error(result.error || "No se pudo completar la consulta.")
      setParts(result.parts)
    } catch (err) { setError(err instanceof Error ? err.message : "No se pudo completar la consulta.") }
    finally { setLoading(false) }
  }

  return (
    <div className="mt-6">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-emerald-50 p-4"><span className="flex-1 text-sm text-emerald-900">{token ? "Cuenta de La Liga conectada" : "Conecta tu cuenta de La Liga para consultar al juez."}</span><button type="button" onClick={connect} className="min-h-11 rounded-lg border border-emerald-700 px-4 text-sm font-semibold text-emerald-800">{token ? "Cambiar cuenta" : "Conectar cuenta"}</button></div>
        <label className="block text-sm font-medium">Escribe tu pregunta
          <textarea value={[question, interim].filter(Boolean).join(" ").slice(0, 3000)} onChange={(e) => setQuestion(e.target.value)} readOnly={listening || starting} required maxLength={3000} rows={4} placeholder={listening ? "Te escucho... empieza a hablar" : "Describe la situación y dónde está la bola..."} className="mt-1 block w-full rounded-lg border bg-background p-3" />
          <span aria-live="polite" className="mt-1 block min-h-5 text-sm text-emerald-800">{starting ? "Preparando el micrófono..." : listening ? "● Te escucho. Habla con normalidad; pulsa Detener al terminar." : ""}</span>
        </label>
        <button type="button" onClick={dictate} className="flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 text-left font-medium text-emerald-800 hover:bg-emerald-50"><MicIcon className="size-5" /> {listening || starting ? "Detener dictado" : "Dicta tu pregunta"}</button>
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-4 text-muted-foreground"><CameraIcon className="size-5 shrink-0" /><div><p className="font-medium text-foreground">Fotografía</p><p className="text-sm">Disponible próximamente</p></div></div>
        <button disabled={loading || listening || starting} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"><SendIcon className="size-4" />{loading ? "Consultando..." : "Consultar al juez"}</button>
      </form>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      {parts.length > 0 && <div aria-live="polite" className="mt-6 space-y-4 rounded-xl bg-emerald-50 p-5"><h2 className="font-semibold text-emerald-900">Respuesta del juez</h2>{parts.map((part, i) => <AnswerPart key={i} part={part} />)}</div>}
    </div>
  )
}
