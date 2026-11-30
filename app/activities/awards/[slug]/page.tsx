import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Footer from '@/components/Footer'
import { AWARDS, getAward } from '@/lib/awards'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return AWARDS.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const award = getAward(slug)
  return award ? { title: `${award.displayTitle ?? award.title} · ${award.result} | Cédrai`, description: award.description } : {}
}

export default async function AwardPage({ params }: Props) {
  const { slug } = await params
  const award = getAward(slug)
  if (!award) notFound()

  return (
    <main className="page-main">
      <section className="study-page award-page">
        <div className="award-page__result">{award.result}</div>
        <h2>대회 소개</h2>
        <p className="award-page__description">{award.description}</p>
        <dl className="award-page__facts">
          <div><dt>방식</dt><dd>{award.format}</dd></div>
          {award.organizer && <div><dt>주최</dt><dd>{award.organizer}</dd></div>}
          {award.team && <div><dt>팀</dt><dd>{award.team}</dd></div>}
        </dl>
        <div className="award-page__links">
          <a href={award.officialUrl} target="_blank" rel="noopener noreferrer">대회 안내 ↗</a>
          {award.certificateUrl && <a href={award.certificateUrl} target="_blank" rel="noopener noreferrer">수상 증서 PDF ↗</a>}
        </div>
      </section>
      <Footer />
    </main>
  )
}
