import Image from "next/image"
import { CameraIcon, MicIcon, MessageSquareTextIcon } from "lucide-react"
import { RulesPageLayout } from "@/components/rules-page-layout"
import { JuezConsulta } from "@/components/juez-consulta"

export default function JuezPage() {
  return (
    <RulesPageLayout title="Juez de Reglas AI">
      <section className="mx-auto w-full max-w-3xl rounded-2xl border bg-card p-6 shadow-sm md:p-8">
        <div className="flex items-center gap-4">
          <Image src="/juez-reglas-ai.png" alt="Juez de reglas de golf con un destello de inteligencia artificial" width={72} height={72} className="size-16 shrink-0 rounded-2xl object-cover" />
          <div><p className="text-sm font-medium text-emerald-700">La Liga · Prueba privada</p><h1 className="text-2xl font-semibold">Juez de Reglas AI</h1></div>
        </div>
        <p className="mt-5 leading-7 text-muted-foreground">Describe tu situación por escrito o dicta tu pregunta. El juez consultará fuentes oficiales para ayudarte a identificar el procedimiento.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border p-4"><MessageSquareTextIcon className="mb-2 text-emerald-700" /><h2 className="font-semibold">Preguntas escritas</h2></div>
          <div className="rounded-xl border p-4"><MicIcon className="mb-2 text-emerald-700" /><h2 className="font-semibold">Dictado por voz</h2></div>
          <div className="rounded-xl border p-4"><CameraIcon className="mb-2 text-emerald-700" /><h2 className="font-semibold">Fotografías</h2><p className="mt-1 text-sm text-muted-foreground">Próximamente</p></div>
        </div>
        <JuezConsulta />
        <p className="mt-6 text-sm leading-6 text-muted-foreground">El juez será una ayuda de consulta; en una competición, la decisión corresponde al Comité o al árbitro.</p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-emerald-800"><a href="https://www.usga.org/rules/rules-and-clarifications/rules-and-clarifications.html" target="_blank" rel="noreferrer" className="underline">Reglas e interpretaciones USGA</a><a href="https://www.usga.org/rules-hub/clarifications-of-the-rules-of-golf.html" target="_blank" rel="noreferrer" className="underline">Aclaraciones adicionales</a></div>
      </section>
    </RulesPageLayout>
  )
}
