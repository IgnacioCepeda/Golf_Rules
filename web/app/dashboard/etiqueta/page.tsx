import { RulesPageLayout } from "@/components/rules-page-layout"

const consejos = [
  { title: "Juega con integridad", text: "Conoce y aplica las Reglas, registra tus resultados con honestidad y asume las penalizaciones que correspondan." },
  { title: "Cuida la seguridad", text: "Antes de hacer un golpe o swing de práctica, asegúrate de que nadie esté en peligro. Si tu bola puede alcanzar a alguien, avisa inmediatamente gritando «¡Fore!»." },
  { title: "Respeta a los demás", text: "Permanece quieto y evita ruidos o movimientos que distraigan a otro jugador mientras se prepara o ejecuta su golpe." },
  { title: "Mantén un buen ritmo", text: "Prepárate para jugar mientras otros lo hacen, siempre con seguridad. En juego por golpes, el grupo puede practicar el ready golf de forma segura y responsable." },
  { title: "Cuida el campo", text: "Repara las marcas de impacto en el green, atiende los divots según las indicaciones del campo y alisa la arena del bunker después de jugar." },
  { title: "Respeta el green", text: "Evita pisar la línea de putt de otros jugadores y maneja la bandera y el equipo con cuidado para no dañar la superficie o el borde del hoyo." },
  { title: "Sigue las indicaciones del campo", text: "Respeta las instrucciones sobre carritos, zonas restringidas, ritmo de juego y cualquier código de conducta establecido por el Comité." },
]

export default function EtiquetaPage() {
  return (
    <RulesPageLayout title="Reglas de etiqueta">
      <section className="rounded-2xl border bg-card p-5 shadow-sm md:p-7">
        <p className="text-sm font-medium tracking-[0.18em] text-emerald-700 uppercase">El espíritu del juego</p>
        <h1 className="mt-2 text-2xl font-semibold">Reglas de etiqueta</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Estas recomendaciones, basadas en los principios de la USGA, ayudan a disfrutar el juego, respetar a los demás y cuidar el campo.</p>
        <div className="mt-6 divide-y rounded-xl border">
          {consejos.map((consejo) => <div key={consejo.title} className="p-4"><h2 className="font-semibold">{consejo.title}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{consejo.text}</p></div>)}
        </div>
        <p className="mt-5 text-sm leading-6 text-muted-foreground">La conducta grave y los códigos de conducta del Comité pueden tener consecuencias específicas según la Regla 1.2.</p>
        <a className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline" href="https://www.usga.org/content/usga/home-page/custom-search-pages/rules/2019-golf-rules-and-interpretations/fr-rule-1.html" target="_blank" rel="noreferrer">Consultar la Regla 1.2 en la USGA</a>
        <a className="ml-4 mt-4 inline-block text-sm font-semibold text-emerald-800 underline" href="https://www.usga.org/content/usga/home-page/custom-search-pages/rules/2019-golf-rules-and-interpretations/fr-rule-5.html" target="_blank" rel="noreferrer">Consultar el ritmo de juego en la Regla 5</a>
      </section>
    </RulesPageLayout>
  )
}
