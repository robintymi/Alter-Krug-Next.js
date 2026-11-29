import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { buildFaqJsonLd } from "@/lib/structured-data";
import { RelatedLinks } from "@/components/RelatedLinks";

export const metadata: Metadata = {
  title: "Häufige Fragen",
  description:
    "Antworten auf häufige Fragen zum Hotel & Restaurant Alter Krug Kallinchen am Motzener See — Check-in, Hunde, Parken, Dinner-Events und mehr.",
};

interface FaqItem {
  question: string;
  /** Klartext für die strukturierten Daten (Google) */
  answerText: string;
  /** Darstellung auf der Seite — meist identisch mit answerText, kann aber Links enthalten */
  answer: React.ReactNode;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Ab wann kann ich einchecken, bis wann muss ich auschecken?",
    answerText: "Check-in ist ab 14 Uhr möglich, Check-out bis 11 Uhr.",
    answer: "Check-in ist ab 14 Uhr möglich, Check-out bis 11 Uhr.",
  },
  {
    question: "Ist das Frühstück im Zimmerpreis enthalten?",
    answerText: "Ja, die auf unserer Website angegebenen Preise verstehen sich inklusive Frühstück.",
    answer: "Ja, die auf unserer Website angegebenen Preise verstehen sich inklusive Frühstück.",
  },
  {
    question: "Sind Hunde bei Ihnen erlaubt?",
    answerText: "Ja, herzlich willkommen! Für Hunde berechnen wir 15 € pro Nacht.",
    answer: "Ja, herzlich willkommen! Für Hunde berechnen wir 15 € pro Nacht.",
  },
  {
    question: "Gibt es kostenlose Parkplätze am Haus?",
    answerText: "Ja, direkt am Haus stehen kostenlose Parkplätze zur Verfügung.",
    answer: "Ja, direkt am Haus stehen kostenlose Parkplätze zur Verfügung.",
  },
  {
    question: "Wie lange dauert ein Dinner-Abend (z. B. Krimi-Dinner, Jazz-Dinner)?",
    answerText: "Rechnen Sie mit etwa 4 Stunden für einen vollständigen, entspannten Abend.",
    answer: "Rechnen Sie mit etwa 4 Stunden für einen vollständigen, entspannten Abend.",
  },
  {
    question: "Sind Getränke im Ticketpreis der Dinner-Events enthalten?",
    answerText: "Das Menü ist im Ticketpreis enthalten. Getränke werden vor Ort separat nach Verzehr berechnet.",
    answer: "Das Menü ist im Ticketpreis enthalten. Getränke werden vor Ort separat nach Verzehr berechnet.",
  },
  {
    question: "Was kann man rund um den Motzener See unternehmen?",
    answerText:
      "Direkt am Strandbad Kallinchen gibt es Fahrrad- und Bootsverleih (Ruder- und Tretboote, SUP, ein Elektroboot), eine Wasserrutsche, eine Strandgaststätte und Minigolf — ideal für einen Ausflug während Ihres Aufenthalts.",
    answer:
      "Direkt am Strandbad Kallinchen gibt es Fahrrad- und Bootsverleih (Ruder- und Tretboote, SUP, ein Elektroboot), eine Wasserrutsche, eine Strandgaststätte und Minigolf — ideal für einen Ausflug während Ihres Aufenthalts.",
  },
  {
    question: "Wie komme ich ohne eigenes Auto zu Ihnen?",
    answerText:
      "Die nächsten Bahnhöfe sind Zossen und Bestensee (RE5/RE7 ab Berlin). Gerne holen wir Sie von dort ab — Details und Preise finden Sie auf unserer Anfahrtsseite.",
    answer: (
      <>
        Die nächsten Bahnhöfe sind Zossen und Bestensee (RE5/RE7 ab Berlin). Gerne holen wir
        Sie von dort ab — Details und Preise finden Sie auf unserer{" "}
        <Link href="/anfahrt/" prefetch={false} className="text-primary underline underline-offset-2 hover:text-primary/80">
          Anfahrtsseite
        </Link>
        .
      </>
    ),
  },
];

export default function FaqPage() {
  const faqForJsonLd = FAQ_ITEMS.map((item) => ({
    question: item.question,
    answer: item.answerText,
  }));

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(faqForJsonLd)) }}
      />

      <section className="section-space pb-8 text-center">
        <div className="site-container">
          <p className="section-label">Gut zu wissen</p>
          <h1 className="section-title mt-3">Häufige Fragen</h1>
          <p className="section-lead mx-auto">
            Antworten rund um Ihren Aufenthalt im Hotel & Restaurant Alter Krug am Motzener See.
          </p>
        </div>
      </section>

      <section className="pb-16 md:pb-20">
        <div className="site-container max-w-3xl space-y-3">
          {FAQ_ITEMS.map((item, idx) => (
            <details key={idx} className="group panel overflow-hidden p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold text-foreground md:p-6">
                {item.question}
                <ChevronDown className="h-5 w-5 shrink-0 text-primary transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground md:px-6 md:pb-6 md:text-base">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </section>

      <RelatedLinks
        title="Mehr vom Alten Krug entdecken"
        links={[
          { href: "/hotel/", label: "Bei uns übernachten" },
          { href: "/events/", label: "Veranstaltungen" },
          { href: "/kontakt/", label: "Weitere Fragen? Kontaktieren Sie uns" },
        ]}
      />
    </main>
  );
}
