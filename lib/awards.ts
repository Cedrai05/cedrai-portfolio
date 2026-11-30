export type Award = {
  slug: string
  title: string
  displayTitle?: string
  result: string
  description: string
  format: string
  organizer?: string
  team?: string
  officialUrl: string
  certificateUrl?: string
}

// Earlier awards come first. Add the certificate URL and further details here when available.
export const AWARDS: Award[] = [
  {
    slug: 'chungbuk-security-hackathon-2026',
    title: '2026 충북 정보보호 해커톤',
    result: '대상',
    description: '충북 지역 대학생과 기업·공공기관 재직자가 팀으로 참여하는 정보보호 해커톤입니다. 온·오프라인을 결합한 실전형 공격·방어 방식으로 진행됐습니다.',
    format: '실전형 공격·방어',
    officialUrl: 'https://cb-hackathon.cloud-air.kr/',
  },
  {
    slug: 'n0v4ctf-2026',
    title: 'N0v4CTF 2026',
    displayTitle: 'Nova CTF 2026',
    result: '1위',
    description: 'NovaRun이 주최한 24시간 온라인 Jeopardy 방식 CTF입니다. 팀이 웹 해킹, 포너블, 리버싱, 암호, 디지털 포렌식 등 여러 분야의 문제를 풀어 점수를 겨룹니다.',
    format: '온라인 Jeopardy CTF',
    organizer: 'NovaRun',
    team: 'CaffeineAddiction',
    officialUrl: 'https://ctftime.org/event/3512/',
    certificateUrl: '/awards/n0v4ctf-2026-cedrai.pdf',
  },
]

export function getAward(slug: string): Award | undefined {
  return AWARDS.find((award) => award.slug === slug)
}
