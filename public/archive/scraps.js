(() => {
  const list = document.getElementById('scrap-list');
  const search = document.getElementById('scrap-search');
  const more = document.getElementById('scrap-more');
  const add = document.getElementById('scrap-add');
  const editor = document.getElementById('scrap-editor');
  const form = editor.querySelector('form');
  const error = form.querySelector('[role="alert"]');
  const remove = document.getElementById('scrap-delete');
  const endpoint = '/api/content/scraps';
  const pageSize = 7;
  let items = [];
  let sha = '';
  let visible = pageSize;
  let editing = null;
  let loaded = false;
  let saving = false;

  function article(item) {
    const source = new URL(item.url).hostname.replace(/^www\./, '');
    const link = `href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"`;
    return `<article class="press-article">
      <div class="press-story">
        <div class="press-meta"><span>${escapeHtml(source)}</span><time datetime="${item.date}">${item.date.replaceAll('-', '. ')}</time></div>
        <h4><a ${link}>${escapeHtml(item.title)}</a></h4>
        ${item.summary ? `<p>${escapeHtml(item.summary)}</p>` : ''}
        <a class="press-source" ${link}>원문 읽기 ↗</a>
        <button type="button" data-edit-scrap="${items.indexOf(item)}">수정</button>
      </div>
      ${item.reflection ? `<aside><strong>✦ &nbsp; 읽고 든 생각</strong><p>${escapeHtml(item.reflection)}</p></aside>` : ''}
    </article>`;
  }

  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const matches = items.filter(item => Object.values(item).join(' ').toLocaleLowerCase().includes(query));
    document.getElementById('scrap-total').textContent = items.length;
    document.getElementById('scrap-count').textContent = `${query ? '검색 결과' : '전체'} ${matches.length}건`;
    search.hidden = !items.length;
    more.hidden = matches.length <= visible;
    list.innerHTML = matches.length
      ? matches.slice(0, visible).map(article).join('')
      : `<div class="press-empty"><span>✦</span><h4>${query ? '일치하는 기사가 없습니다.' : '첫 호를 준비하고 있습니다.'}</h4>
          <p>${query ? '다른 검색어로 찾아보세요.' : '눈길을 끈 기사와 읽고 난 뒤의 생각을 이곳에 모읍니다.'}</p></div>`;
  }

  async function load() {
    if (loaded) return;
    loaded = true;
    add.disabled = true;
    list.textContent = '스크랩을 불러오는 중입니다.';
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      if (!response.ok) throw Error();
      ({ items, sha } = await response.json());
      render();
      add.disabled = false;
    } catch {
      loaded = false;
      list.innerHTML = '<p>스크랩을 불러오지 못했습니다. <button type="button" data-retry>다시 시도</button></p>';
    }
  }

  function openEditor(item) {
    if (add.hidden || saving || !loaded) return;
    editing = item;
    form.reset();
    error.textContent = '';
    remove.hidden = !item;
    document.getElementById('scrap-editor-heading').textContent = item ? '스크랩 수정' : '스크랩 추가';
    if (item) {
      for (const [field, value] of Object.entries(item)) form.elements.namedItem(field).value = value;
    } else {
      form.elements.namedItem('date').value = localDay(new Date());
    }
    editor.showModal();
  }

  async function save(next) {
    if (add.hidden || saving) return;
    saving = true;
    error.textContent = '저장 중…';
    const controls = form.querySelectorAll('button, input, textarea');
    controls.forEach(control => { control.disabled = true; });
    try {
      const response = await fetch(endpoint, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: next, sha }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || '저장하지 못했습니다.');
      items = result.items;
      sha = result.sha;
      search.value = '';
      render();
      editor.close();
      add.focus({ preventScroll: true });
    } catch (cause) {
      error.textContent = cause.message;
    } finally {
      saving = false;
      controls.forEach(control => { control.disabled = false; });
    }
  }

  search.addEventListener('input', () => { visible = pageSize; render(); });
  more.addEventListener('click', () => { visible += pageSize; render(); });
  list.addEventListener('click', event => {
    if (event.target.matches('[data-retry]')) load();
    if (event.target.matches('[data-edit-scrap]')) openEditor(items[event.target.dataset.editScrap]);
  });
  add.addEventListener('click', () => openEditor(null));
  editor.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
  document.getElementById('scrap-cancel').addEventListener('click', () => editor.close());
  remove.addEventListener('click', () => {
    if (editing && confirm('이 스크랩을 삭제할까요?')) save(items.filter(item => item !== editing));
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const draft = Object.fromEntries(new FormData(form));
    save(editing ? items.map(item => item === editing ? draft : item) : [draft, ...items]);
  });
  window.scrapPress = { load };
})();
