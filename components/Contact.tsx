import Link from 'next/link'

const LINKS = [
  { label: 'EMAIL', title: '부엉이 보내기', detail: 'fls@cedrai.info', href: 'mailto:fls@cedrai.info' },
  { label: 'GITHUB', title: '작업 둘러보기', detail: 'Cedrai05', href: 'https://github.com/Cedrai05' },
  { label: 'FIELD NOTES', title: '글 읽어보기', detail: '블로그 전체 보기', href: '/blog' },
]

export default function Contact({ fullPage = false }: { fullPage?: boolean }) {
  return (
    <section id="contact" className="contact-chapter" aria-label={fullPage ? '연락처' : '연락하기'}>
      <div className="contact-chapter__cards">
        {LINKS.map((link, index) => (
          <Link key={link.label} href={link.href} target={link.href.startsWith('https:') ? '_blank' : undefined} rel={link.href.startsWith('https:') ? 'noopener noreferrer' : undefined}>
            <span>{String(index + 1).padStart(2, '0')} / {link.label}</span>
            <strong>{link.title}</strong>
            <small>{link.detail}</small>
            <b aria-hidden="true">↗</b>
          </Link>
        ))}
      </div>
    </section>
  )
}
