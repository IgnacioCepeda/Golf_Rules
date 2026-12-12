"use client"

import * as React from "react"
import { JUEZ_PROMPT_BASE, JUEZ_PROMPT_DEFAULT, JUEZ_PROMPT_KEY } from "@/lib/juez-prompt"

export function JuezPromptEditor() {
  const [draft, setDraft] = React.useState<string | null>(null)
  const [message, setMessage] = React.useState("")
  const saved = React.useSyncExternalStore(
    (notify) => { window.addEventListener("storage", notify); window.addEventListener("juez-prompt-change", notify); return () => { window.removeEventListener("storage", notify); window.removeEventListener("juez-prompt-change", notify) } },
    () => { try { return window.localStorage.getItem(JUEZ_PROMPT_KEY) || JUEZ_PROMPT_DEFAULT } catch { return JUEZ_PROMPT_DEFAULT } },
    () => JUEZ_PROMPT_DEFAULT,
  )
  const prompt = draft ?? saved

  function save() {
    if (!prompt.trim()) { setMessage("Escribe las instrucciones antes de guardar."); return }
    try { window.localStorage.setItem(JUEZ_PROMPT_KEY, prompt.trim()); window.dispatchEvent(new Event("juez-prompt-change")); setDraft(null); setMessage("Instrucciones guardadas en este dispositivo.") } catch { setMessage("No se pudieron guardar las instrucciones en este dispositivo.") }
  }

  function reset() {
    try { window.localStorage.removeItem(JUEZ_PROMPT_KEY); window.dispatchEvent(new Event("juez-prompt-change")); setDraft(null); setMessage("Se restauraron las instrucciones originales.") } catch { setMessage("No se pudieron restaurar las instrucciones.") }
  }

  return <section className="mt-8 border-t border-white/10 pt-6"><h2 className="text-lg font-semibold">Instrucciones del Juez de Reglas AI</h2><p className="mt-2 text-sm leading-6 text-neutral-300">Edita cómo quieres que el juez explique sus respuestas. Se guarda solo en este navegador o instalación de la App. La consulta de fuentes oficiales y las reglas de seguridad permanecen activas.</p><label htmlFor="juez-prompt" className="mt-4 block text-sm font-medium">Estilo y forma de responder</label><textarea id="juez-prompt" value={prompt} onChange={(event) => { setDraft(event.target.value); setMessage("") }} maxLength={3000} rows={8} className="mt-2 w-full rounded-lg border border-white/20 bg-neutral-900 p-3 text-sm leading-6 text-white" /><div className="mt-3 flex flex-wrap gap-3"><button type="button" onClick={save} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600">Guardar instrucciones</button><button type="button" onClick={reset} className="rounded-lg border border-white/30 px-4 py-2 text-sm hover:bg-white/10">Restaurar original</button></div><p role="status" className="mt-3 text-sm text-emerald-300">{message}</p><details className="mt-4 text-sm text-neutral-300"><summary className="cursor-pointer font-medium text-emerald-300">Ver instrucciones básicas del juez</summary><p className="mt-2 leading-6">{JUEZ_PROMPT_BASE}</p></details></section>
}
