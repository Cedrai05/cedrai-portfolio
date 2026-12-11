'use client'

import { useState } from 'react'
import { NOW_POSTS, type NowPost } from '@/lib/data'
import { useEditable } from '@/lib/use-editable'
import Notice from '@/components/Notice'

export default function Now() {
  const { isAdmin, items, saving, notice, setNotice, commit } = useEditable<NowPost[]>('now', NOW_POSTS)

  const [content, setContent] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const posts = [...items].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )

  const save = async () => {
    const text = content.trim()
    if (!text) { setNotice({ kind: 'err', text: '내용을 입력해주세요.' }); return }

    const now = new Date().toISOString()
    const next = editId
      ? items.map(p => (p.id === editId ? { ...p, content: text, updated_at: now } : p))
      : [...items, { id: `now-${Date.now()}`, content: text, created_at: now, updated_at: now }]

    if (await commit(next)) {
      setContent(''); setEditId(null); setShowForm(false)
    }
  }

  const startEdit = (p: NowPost) => {
    setContent(p.content); setEditId(p.id); setShowForm(true); setNotice(null)
  }

  const deletePost = async (id: string) => {
    if (!confirm('삭제할까요?')) return
    await commit(items.filter(p => p.id !== id))
  }

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg3)', border: '1px solid var(--bd)', color: 'var(--tx)',
    fontFamily: 'SchoolSafetyWizard, serif', fontSize: '16px', padding: '10px 14px', outline: 'none', width: '100%',
  }

  return (
    <section className="now-page-section">
      {isAdmin && <div className="now-page__toolbar"><button onClick={() => { setContent(''); setEditId(null); setShowForm(!showForm); setNotice(null) }} className="btn-primary">{showForm && !editId ? '취소' : '＋ 새 기록'}</button></div>}

      {isAdmin && <Notice notice={notice} />}

      {showForm && isAdmin && (
        <div className="hud-corner" style={{ background: 'var(--bg2)', border: '1px solid var(--bd)', padding: '1.2rem', marginBottom: '1.2rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '12px', color: 'var(--acc)', letterSpacing: '.14em' }}>[ {editId ? 'EDIT' : 'NEW'} ENTRY ]</div>
          <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="요즘 뭐하고 있나요?" rows={6} style={{ ...inputStyle, resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button onClick={() => { setShowForm(false); setEditId(null) }} className="btn-secondary" style={{ fontSize: '12px' }}>CANCEL</button>
            <button onClick={save} disabled={saving} className="btn-primary" style={{ fontSize: '12px' }}>
              {saving ? 'COMMITTING...' : './SAVE'}
            </button>
          </div>
        </div>
      )}

      <div className="now-page__entries">
        {posts.length === 0 && (
          <p className="now-page__empty">아직 기록이 없어요.</p>
        )}
        {posts.map((p, index) => (
          <article key={p.id} className="now-page__entry">
            <div className="now-page__entry-head">
              <time dateTime={p.created_at}>
                {new Date(p.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })}
                {p.updated_at !== p.created_at && <small>수정됨</small>}
              </time>
              <span>{String(index + 1).padStart(2, '0')} / NOW</span>
              {isAdmin && (
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button onClick={() => startEdit(p)} style={{ background: 'none', border: '1px solid var(--bd)', color: 'var(--tx2)', cursor: 'pointer', fontSize: '11px', padding: '2px 8px', fontFamily: 'inherit' }}>EDIT</button>
                  <button onClick={() => deletePost(p.id)} disabled={saving} style={{ background: 'none', border: 'none', color: 'var(--acc4)', cursor: 'pointer', fontSize: '13px' }}>✕</button>
                </div>
              )}
            </div>
            <p>{p.content}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
