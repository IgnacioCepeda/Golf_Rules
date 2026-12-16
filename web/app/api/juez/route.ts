import { JUEZ_PROMPT_BASE, JUEZ_PROMPT_DEFAULT } from "@/lib/juez-prompt"

export const maxDuration = 60

type Annotation = { type: string; url?: string; title?: string; start_index?: number; end_index?: number }
type Output = { type: string; content?: { type: string; text?: string; annotations?: Annotation[] }[] }

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY
  if (!key) return Response.json({ error: "El juez todavía no está configurado en el servidor." }, { status: 503 })
  if (Number(request.headers.get("content-length") || 0) > 12000) return Response.json({ error: "La consulta es demasiado larga." }, { status: 413 })
  let input: { question?: unknown; style?: unknown; token?: unknown; deviceId?: unknown }
  try { input = await request.json() } catch { return Response.json({ error: "Consulta inválida." }, { status: 400 }) }
  if (typeof input.question !== "string" || !input.question.trim() || input.question.length > 3000) return Response.json({ error: "Escribe una pregunta de hasta 3000 caracteres." }, { status: 400 })
  if (input.style !== undefined && (typeof input.style !== "string" || input.style.length > 3000)) return Response.json({ error: "Las instrucciones son demasiado largas." }, { status: 400 })
  if (typeof input.token !== "string" || input.token.length > 5000 || typeof input.deviceId !== "string" || !/^[a-f0-9-]{36}$/i.test(input.deviceId)) return Response.json({ error: "Inicia sesión con tu cuenta de La Liga." }, { status: 401 })
  const style = typeof input.style === "string" && input.style.trim() ? input.style.trim() : JUEZ_PROMPT_DEFAULT

  try {
    const access = await fetch("https://nueva.applaliga.com/api/juez/cuota", { method: "POST", headers: { Authorization: `Bearer ${input.token}`, "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: input.deviceId }), cache: "no-store", signal: AbortSignal.timeout(10000) })
    if (!access.ok) {
      const result = await access.json().catch(() => ({})) as { error?: string }
      return Response.json({ error: result.error || "No fue posible verificar tu acceso." }, { status: [401, 403, 429].includes(access.status) ? access.status : 503 })
    }
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.JUEZ_OPENAI_MODEL || "gpt-5.4",
        tools: [{ type: "web_search", filters: { allowed_domains: ["usga.org", "randa.org"] } }],
        tool_choice: "required",
        instructions: JUEZ_PROMPT_BASE,
        input: `Preferencias de estilo: ${style}\n\nPregunta del jugador: ${input.question.trim()}`,
        max_output_tokens: 4000,
        store: false,
      }),
      signal: AbortSignal.timeout(55000),
    })
    if (!response.ok) return Response.json({ error: "No fue posible consultar el servicio de inteligencia artificial. Revisa la configuración o inténtalo de nuevo." }, { status: 502 })
    const data = await response.json() as { status?: string; output?: Output[] }
    const content = data.output?.flatMap((item) => item.type === "message" ? item.content || [] : []).filter((item) => item.type === "output_text" && item.text) || []
    const parts = content.map((item) => ({ text: item.text!, citations: (item.annotations || []).filter((a) => a.type === "url_citation" && a.url && a.start_index !== undefined && a.end_index !== undefined).map((a) => ({ url: a.url!, title: a.title || "Fuente oficial", start: a.start_index!, end: a.end_index! })) }))
    if (data.status !== "completed" || !parts.length) return Response.json({ error: "La consulta no terminó correctamente. Inténtalo de nuevo." }, { status: 502 })
    if (!parts.some((part) => part.citations.length)) return Response.json({ error: "No encontré una fuente oficial verificable para responder. Reformula la pregunta o consulta al Comité." }, { status: 502 })
    return Response.json({ parts }, { headers: { "Cache-Control": "no-store" } })
  } catch { return Response.json({ error: "No fue posible completar la consulta. Inténtalo de nuevo." }, { status: 502 }) }
}
