'use client'
import { useEffect,useRef,useState,type CSSProperties } from 'react'
import { useAuth } from '@/lib/auth-context'
import { BLOG_CATEGORIES,dateText,prepareBlogContent,type BlogPost } from '@/lib/blog-catalog'
import { FIELD_NOTES_KEY, readFieldNotes, setFieldNoteSaved } from '@/lib/field-notes'
type Article={content:string;assets:string[]}
type ArticleHeading={id:string;text:string;level:number}

const categoryDetails:Record<string,{label:string;slug:string}>={
  '개발':{label:'DEVELOPMENT',slug:'dev'},
  'CTF/Wargame':{label:'CTF / WARGAME',slug:'ctf'},
  'Bug Bounty':{label:'BUG HUNTING',slug:'bug-bounty'},
  '블로그/기술문서':{label:'TECHNICAL NOTES',slug:'tech'},
  '논문/컨퍼런스':{label:'RESEARCH',slug:'papers'},
  '공모전/자격증':{label:'MILESTONES',slug:'other'},
}
const romanNumerals=['I','II','III','IV','V','VI']

function CategoryNavigation({active,onNavigate}:{active:string;onNavigate?:()=>void}) {
  return <nav className="article-category-nav" aria-label="블로그 카테고리">
    <a className="article-category-nav__home" href="/blog#all" onClick={onNavigate}><span aria-hidden="true">✦</span><span><small>FRONTISPIECE</small><strong>모든 기록</strong></span><b aria-hidden="true">↗</b></a>
    <div className="article-category-nav__list">
      {BLOG_CATEGORIES.map((category,index)=>{
        const detail=categoryDetails[category]||{label:category.toUpperCase(),slug:'all'}
        return <a key={category} href={`/blog#${detail.slug}`} aria-current={category===active?'page':undefined} onClick={onNavigate}>
          <span className="article-category-nav__number">CHAPTER {romanNumerals[index]||index+1}</span>
          <span className="article-category-nav__copy"><strong>{category}</strong><small>{detail.label}</small></span>
          <b aria-hidden="true">↗</b>
        </a>
      })}
    </div>
  </nav>
}

function TableOfContents({headings,activeId,onNavigate}:{headings:ArticleHeading[];activeId:string;onNavigate?:()=>void}) {
  const baseLevel=headings.length?Math.min(...headings.map(heading=>heading.level)):1
  return <nav className="article-toc" aria-label="목차">
    {headings.length?<ol>{headings.map((heading,index)=><li key={heading.id} style={{'--toc-depth':Math.max(0,heading.level-baseLevel)} as CSSProperties}>
      <a href={`#${heading.id}`} aria-current={activeId===heading.id?'location':undefined} onClick={onNavigate}><span>{String(index+1).padStart(2,'0')}</span>{heading.text}</a>
    </li>)}</ol>:null}
  </nav>
}

function headingId(text:string,index:number,used:Set<string>) {
  const base=text.normalize('NFKC').toLocaleLowerCase('ko').replace(/[^\p{Letter}\p{Number}]+/gu,'-').replace(/^-|-$/g,'').slice(0,80)||`section-${index+1}`
  let id=`note-${base}`,suffix=2
  while(used.has(id))id=`note-${base}-${suffix++}`
  used.add(id)
  return id
}

export default function BlogArticle({post,initialContent,returnSaved=false}:{post:BlogPost;initialContent:string|null;returnSaved?:boolean}) {
  const {ready,isAdmin,isMember}=useAuth()
  const allowed=!post.protected||isAdmin||isMember
  const [article,setArticle]=useState<Article|null>(initialContent?{content:initialContent,assets:[]}:null)
  const [status,setStatus]=useState('')
  const [deleting,setDeleting]=useState(false)
  const [deleteError,setDeleteError]=useState('')
  const [retry,setRetry]=useState(0)
  const [saved,setSaved]=useState(false)
  const [resumeAt,setResumeAt]=useState(0)
  const [headings,setHeadings]=useState<ArticleHeading[]>([])
  const [activeHeading,setActiveHeading]=useState('')
  const [navigationPanel,setNavigationPanel]=useState<'categories'|'contents'|null>(null)
  const body=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!navigationPanel)return
    const previous=document.body.style.overflow
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setNavigationPanel(null)}
    document.body.style.overflow='hidden'
    addEventListener('keydown',close)
    return()=>{document.body.style.overflow=previous;removeEventListener('keydown',close)}
  },[navigationPanel])
  useEffect(()=>{
    if(post.protected||!article||!allowed)return
    const notes=readFieldNotes()
    setSaved(notes.saved.includes(post.slug))
    setResumeAt(Math.max(0,Math.min(100,Number(notes.progress[post.slug])||0)))
    notes.last=post.slug
    try { localStorage.setItem(FIELD_NOTES_KEY,JSON.stringify(notes)) } catch { /* Reading history is optional. */ }
    let frame=0
    const update=()=>{
      frame=0
      const element=body.current
      if(!element)return
      const start=element.offsetTop-innerHeight*.55
      const end=element.offsetTop+element.offsetHeight-innerHeight*.45
      const progress=Math.round(Math.max(0,Math.min(100,(scrollY-start)/Math.max(1,end-start)*100)))
      const current=readFieldNotes()
      if(progress>0&&current.progress[post.slug]!==progress){
        current.progress[post.slug]=progress
        try { localStorage.setItem(FIELD_NOTES_KEY,JSON.stringify(current)) } catch { /* Reading history is optional. */ }
      }
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
    addEventListener('scroll',schedule,{passive:true})
    addEventListener('resize',schedule)
    schedule()
    return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',schedule);cancelAnimationFrame(frame)}
  },[post.slug,post.protected,article,allowed])
  const toggleSaved=()=>{
    const next=!readFieldNotes().saved.includes(post.slug)
    if(setFieldNoteSaved(post.slug,next))setSaved(next)
  }
  const returnHref=returnSaved?'/blog?saved=1':'/blog'
  const deletePost=async()=>{
    if(!isAdmin||deleting||!window.confirm(`“${post.title}” 글을 삭제하시겠습니까?\n삭제하면 블로그에서 더 이상 볼 수 없습니다.`))return
    setDeleting(true);setDeleteError('')
    try {
      const response=await fetch(`/api/native-blog/posts/${encodeURIComponent(post.slug)}`,{method:'DELETE'})
      const data=await response.json()
      if(!response.ok)throw new Error(data.error||'글을 삭제하지 못했습니다.')
      setFieldNoteSaved(post.slug,false)
      window.location.assign(returnHref)
    } catch(error) {
      setDeleteError(error instanceof Error?error.message:'글을 삭제하지 못했습니다.')
      setDeleting(false)
    }
  }
  useEffect(()=>{
    if(!allowed){setArticle(null);setStatus('');return}
    if(!ready||initialContent)return
    const controller=new AbortController()
    setStatus('본문을 불러오는 중…')
    fetch(`/api/native-blog/posts/${encodeURIComponent(post.slug)}`,{cache:'no-store',signal:controller.signal}).then(async response=>{
      const data=await response.json()
      if(!response.ok)throw new Error(data.error||'본문을 불러오지 못했습니다.')
      if(typeof data.content!=='string'||!Array.isArray(data.assets))throw new Error('본문을 불러오지 못했습니다.')
      setArticle({content:prepareBlogContent(data.content),assets:data.assets});setStatus('')
    }).catch(error=>{if(!controller.signal.aborted)setStatus(error.message)})
    return()=>controller.abort()
  },[allowed,ready,post.slug,initialContent,retry])
  useEffect(()=>{
    if(!article||!allowed||!body.current)return
    const controller=new AbortController(),urls=new Set<string>()
    const nodes=[...body.current.querySelectorAll<HTMLElement>('[data-native-src],[data-native-href]')]
    const names=[...new Set(nodes.map(node=>node.dataset.nativeSrc||node.dataset.nativeHref!))]
    let cursor=0,failed=0
    async function worker(){
      while(cursor<names.length&&!controller.signal.aborted){
        const name=names[cursor++]
        try{
          if(!article!.assets.includes(name))throw new Error('Unknown asset')
          const response=await fetch(`/api/native-blog/assets?${new URLSearchParams({slug:post.slug,name})}`,{cache:'no-store',signal:controller.signal,referrerPolicy:'no-referrer'})
          if(!response.ok)throw new Error('Asset unavailable')
          const blob=await response.blob();if(controller.signal.aborted)return
          const url=URL.createObjectURL(blob);urls.add(url)
          for(const node of nodes){if(node.dataset.nativeSrc===name)node.setAttribute('src',url);if(node.dataset.nativeHref===name)node.setAttribute('href',url)}
        }catch{if(!controller.signal.aborted)failed++}
      }
    }
    Promise.all(Array.from({length:Math.min(6,names.length)},worker)).then(()=>{if(failed&&!controller.signal.aborted)setStatus('일부 첨부파일을 불러오지 못했습니다. 다시 열기를 눌러 주세요.')})
    return()=>{controller.abort();for(const url of urls)URL.revokeObjectURL(url)}
  },[article,allowed,post.slug])
  const visible=allowed?article:null
  useEffect(()=>{
    const element=body.current
    if(!visible||!element){setHeadings([]);setActiveHeading('');return}
    const used=new Set<string>()
    const next=[...element.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')].flatMap((node,index)=>{
      const text=node.textContent?.replace(/\s+/g,' ').trim()
      if(!text)return []
      const id=headingId(text,index,used)
      node.id=id
      return [{id,text,level:Number(node.tagName.slice(1))}]
    })
    setHeadings(next)
    setActiveHeading(next[0]?.id||'')
  },[visible])
  useEffect(()=>{
    if(!headings.length)return
    const nodes=headings.map(heading=>document.getElementById(heading.id)).filter((node):node is HTMLElement=>Boolean(node))
    let frame=0
    const update=()=>{
      frame=0
      let current=nodes[0]?.id||''
      const threshold=Math.min(190,innerHeight*.28)
      for(const node of nodes){if(node.getBoundingClientRect().top<=threshold)current=node.id;else break}
      if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)current=nodes.at(-1)?.id||current
      setActiveHeading(value=>value===current?value:current)
    }
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
    addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule()
    return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',schedule);cancelAnimationFrame(frame)}
  },[headings])
  return <article id="article-view" className="article-view article-view--archive">
    <header className="article-view__heading"><a className="article-back" href={returnHref}>← FIELD NOTES</a><div className="article-category">FIELD NOTES / {post.category.toUpperCase()}</div><h1>{post.title}</h1>
    <div className="article-meta"><span>{dateText(post.date)}</span><span>{post.protected?'MEMBERS ONLY':post.readTime}</span>{isAdmin&&post.slug.startsWith('blog-')&&<a className="article-edit-link" href={`/blog/write?edit=${encodeURIComponent(post.slug)}`}>✎ 글 수정 ↗</a>}{isAdmin&&<button type="button" className="article-delete-button" onClick={deletePost} disabled={deleting}>{deleting?'삭제 중…':'글 삭제'}</button>}</div></header>
    {isAdmin&&deleteError&&<p className="article-summary" role="alert">{deleteError}</p>}
    {visible?<>
      <div className="article-reading-toolbar">
        <div className="article-mobile-tools" aria-label="글 탐색 도구">
          <button type="button" onClick={()=>setNavigationPanel('categories')}><span aria-hidden="true">✦</span><span><small>FIELD GUIDE</small><strong>Notes</strong></span><b>펼치기 ↗</b></button>
          <button type="button" onClick={()=>setNavigationPanel('contents')}><span aria-hidden="true">☷</span><span><small>ON THIS PAGE</small><strong>Contents</strong></span><b>{headings.length}개 장 ↗</b></button>
        </div>
        {!post.protected&&<div className="archive-reading-actions"><button type="button" onClick={toggleSaved} aria-pressed={saved}>{saved?'✦ 내 서재에 보관됨':'✧ 내 서재에 담기'}</button>{saved&&<a className="saved-shelf-link" href="/blog?saved=1">내 서재 보기 ↗</a>}{resumeAt>=5&&resumeAt<95&&<button type="button" onClick={()=>{const element=body.current;if(!element)return;const start=element.offsetTop-innerHeight*.55;const end=element.offsetTop+element.offsetHeight-innerHeight*.45;scrollTo({top:start+(end-start)*resumeAt/100,behavior:'smooth'});setResumeAt(0)}}>RESUME AT {resumeAt}% ↗</button>}</div>}
      </div>
      <div className="article-reading-shell">
        <aside className="article-category-rail article-reading-side" aria-label="기록 분류">
          <div className="article-category-book"><span className="article-category-book__ribbon">FIELD GUIDE</span><div className="article-book-heading"><small>CÉDRAI&apos;S FIELD NOTES</small><strong>Notes</strong></div><CategoryNavigation active={post.category}/><div className="article-category-book__colophon">EX LIBRIS · CÉDRAI</div></div>
        </aside>
        <div className="article-reading-main">
        <div ref={body} className="article-body" dangerouslySetInnerHTML={{__html:visible.content}}/>
        {allowed&&status&&<p className="article-summary" role="status">{status}{!status.includes('불러오는 중')&&<button type="button" className="blog-retry" onClick={()=>{setArticle(null);setRetry(value=>value+1)}}>다시 열기</button>}</p>}
        <div className="article-footer"><a href={returnHref}>← ALL ENTRIES</a></div>
        </div>
        <aside className="article-toc-rail article-reading-side" aria-label="글 목차">
          <div className="article-toc-index"><div className="article-toc-heading"><small>ON THIS PAGE</small><strong>Contents</strong><span>{String(headings.length).padStart(2,'0')} SECTIONS</span></div><TableOfContents headings={headings} activeId={activeHeading}/><div className="article-toc-rail__footer"><span aria-hidden="true">✧</span> FOLLOW THE INK</div></div>
        </aside>
      </div>
      {navigationPanel&&<div className="article-reading-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setNavigationPanel(null)}}>
        <section className="article-reading-modal" role="dialog" aria-modal="true" aria-labelledby="article-reading-modal-title">
          <button className="article-reading-modal__close" type="button" onClick={()=>setNavigationPanel(null)} aria-label="닫기" autoFocus>×</button>
          <span className="article-reading-modal__rune" aria-hidden="true">✦</span>
          <header><small>{navigationPanel==='categories'?'THE FIELD GUIDE':'ON THIS PAGE'}</small><h2 id="article-reading-modal-title">{navigationPanel==='categories'?'Notes':'Contents'}</h2></header>
          {navigationPanel==='categories'?<CategoryNavigation active={post.category} onNavigate={()=>setNavigationPanel(null)}/>:<TableOfContents headings={headings} activeId={activeHeading} onNavigate={()=>setNavigationPanel(null)}/>}
          <footer>FIELD NOTES · CÉDRAI <span aria-hidden="true">☾　✧　☽</span></footer>
        </section>
      </div>}
    </>:<>
      {post.protected&&!ready?<p className="article-summary">로그인 확인 중…</p>:!allowed?<div className="protected-form"><h2>로그인이 필요한 비밀글입니다.</h2><p>로그인한 사용자만 읽을 수 있습니다.</p><button type="button" onClick={()=>window.dispatchEvent(new Event('cedrai:open-login'))}>로그인</button></div>:null}
      {allowed&&status&&<p className="article-summary" role="status">{status}{!status.includes('불러오는 중')&&<button type="button" className="blog-retry" onClick={()=>{setArticle(null);setRetry(value=>value+1)}}>다시 열기</button>}</p>}
      <div className="article-footer"><a href={returnHref}>← ALL ENTRIES</a></div>
    </>}
  </article>
}
