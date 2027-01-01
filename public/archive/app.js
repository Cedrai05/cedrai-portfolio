const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const pages = new Set(['home','about','work','journal','calendar','now','contact']);
const pagePaths = {home:'/',about:'/about',work:'/projects',journal:'/blog',calendar:'/schedule',now:'/now',contact:'/contact'};
const pathPages = {...Object.fromEntries(Object.entries(pagePaths).map(([page,path]) => [path,page])), '/work':'work', '/calendar':'calendar'};
const pageFromLocation = () => pathPages[location.pathname] || (location.pathname === '/' && pages.has(location.hash.slice(1)) ? location.hash.slice(1) : 'home');
const panelSpells = {
  home: ['Finite', '지도의 발자국을 따라 돌아갑니다'], about: ['Revelio', '숨겨진 소개를 드러냅니다'],
  work: ['Accio', '활동의 흔적을 불러옵니다'], journal: ['Aparecium', '보이지 않던 잉크가 나타납니다'],
  calendar: ['Tempus', '시간의 페이지를 넘깁니다'], now: ['Lumos', '지금의 이야기를 비춥니다'],
  contact: ['Alohomora', '편지를 보낼 길을 엽니다']
};
let content = { posts: [], topicGroups: {}, events: [], todos: [], nowPosts: [], projects: [], now: null };
let activeFilter = new URLSearchParams(location.search).get('saved') === '1' ? 'saved' : '';
let activeTopic = 'all';
let visiblePosts = 6;
let contentLoaded = false;
let calendarDate = new Date();
const dateFormat = new Intl.DateTimeFormat('en-US', { year:'numeric', month:'long', day:'numeric' });
const categoryLabels = { 'CTF/Wargame':'CTF / WARGAME', '블로그/기술문서':'TECH NOTES', '논문/컨퍼런스':'PAPERS / CONFERENCES' };
const filterSlugs = { all:'all', 'CTF/Wargame':'ctf', tech:'tech', '논문/컨퍼런스':'papers', '개발':'dev', 'Bug Bounty':'bug-bounty', '공모전/자격증':'other', saved:'saved', scrap:'scrap' };
const categoryCatalog = [
  { filter:'all', title:'전체 기록', label:'COMPLETE ARCHIVE' },
  { filter:'CTF/Wargame', title:'CTF / Wargame', label:'CAPTURE THE FLAG' },
  { filter:'tech', title:'기술 문서', label:'TECH NOTES' },
  { filter:'논문/컨퍼런스', title:'논문 / 컨퍼런스', label:'PAPERS & TALKS' },
  { filter:'개발', title:'개발', label:'DEVELOPMENT' },
  { filter:'Bug Bounty', title:'Bug Bounty', label:'VULNERABILITY NOTES' },
  { filter:'공모전/자격증', title:'공모전 / 자격증', label:'CHALLENGES & CERTS' }
];
const displayTitle = post => post.title;
const displayCategory = category => categoryLabels[category] || category;
const mapLoader = $('#map-loader');
let finishMapReturn = null;
const homeTitle = $('.home-incantation');
const homeTitleFirst = homeTitle.querySelector('span');
const homeTitleSecond = homeTitle.querySelector('em');
const homeSpells = [...new Set(window.homeIncantations || ['Homenum Revelio'])];
const homeTitleTimers = new Set();
let homeSpellBag = [];
let currentHomeSpell = homeSpells[0];

function queueHomeTitle(callback, delay) {
  const timer = setTimeout(() => { homeTitleTimers.delete(timer); callback(); }, delay);
  homeTitleTimers.add(timer);
}
function splitHomeSpell(name) {
  const words = name.split(' ');
  if (words.length === 1) return [name, ''];
  let split = 1;
  let shortest = Infinity;
  for (let i = 1; i < words.length; i++) {
    const first = words.slice(0, i).join(' ');
    const second = words.slice(i).join(' ');
    const longest = Math.max(first.length, second.length);
    if (longest < shortest) { shortest = longest; split = i; }
  }
  return [words.slice(0, split).join(' '), words.slice(split).join(' ')];
}
function fitHomeSpell() {
  if ($('#home').hidden) return;
  homeTitle.style.removeProperty('font-size');
  const available = homeTitle.clientWidth;
  const longest = Math.max(homeTitleFirst.scrollWidth, homeTitleSecond.scrollWidth);
  if (longest > available) homeTitle.style.fontSize = `${parseFloat(getComputedStyle(homeTitle).fontSize) * Math.max(.25, (available - 4) / longest)}px`;
}
function showHomeSpell(name) {
  currentHomeSpell = name;
  [homeTitleFirst.textContent, homeTitleSecond.textContent] = splitHomeSpell(name);
  homeTitle.setAttribute('aria-label', name);
  fitHomeSpell();
}
function nextHomeSpell() {
  if (!homeSpellBag.length) {
    homeSpellBag = [...homeSpells];
    for (let i = homeSpellBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [homeSpellBag[i], homeSpellBag[j]] = [homeSpellBag[j], homeSpellBag[i]];
    }
    if (homeSpellBag.at(-1) === currentHomeSpell && homeSpellBag.length > 1) {
      [homeSpellBag[0], homeSpellBag[homeSpellBag.length - 1]] = [homeSpellBag.at(-1), homeSpellBag[0]];
    }
  }
  return homeSpellBag.pop();
}
function stopHomeSpell() {
  homeTitleTimers.forEach(clearTimeout);
  homeTitleTimers.clear();
  homeTitle.classList.remove('is-casting', 'is-revealing');
  currentHomeSpell = homeSpells[0];
  homeTitleFirst.textContent = 'Homenum';
  homeTitleSecond.textContent = 'Revelio';
  homeTitle.setAttribute('aria-label', currentHomeSpell);
  homeTitle.style.removeProperty('font-size');
  homeSpellBag = [];
}
function cycleHomeSpell() {
  homeTitle.classList.add('is-casting');
  queueHomeTitle(() => {
    showHomeSpell(nextHomeSpell());
    homeTitle.classList.remove('is-casting');
    homeTitle.classList.add('is-revealing');
    queueHomeTitle(() => {
      homeTitle.classList.remove('is-revealing');
      queueHomeTitle(cycleHomeSpell, 3000);
    }, 850);
  }, 420);
}
function startHomeSpell() {
  stopHomeSpell();
  if (!window.archiveMotionEnabled() || document.hidden || $('#home').hidden) return;
  fitHomeSpell();
  queueHomeTitle(cycleHomeSpell, 2800);
}
document.addEventListener('visibilitychange', () => { if (!$('#home').hidden) startHomeSpell(); });
$('#animation-toggle').addEventListener('click', startHomeSpell);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (!$('#home').hidden) startHomeSpell(); });
window.addEventListener('resize', fitHomeSpell);

$('.journal-shell').insertAdjacentHTML('afterbegin', `<div class="journal-category-intro" id="journal-category-intro"><span>01 — THE ENCHANTED SHELF</span><a href="/blog?saved=1" id="journal-bookmarks">✦ 북마크 <span data-count="saved"></span></a></div><div class="journal-selection-head" id="journal-selection-head" hidden><div class="journal-selection-copy"><button type="button" id="journal-category-back">← RETURN TO SHELF</button><h3 id="journal-selection-name"></h3></div><div class="summoned-volume" aria-hidden="true"><i></i><span>✦</span><i></i></div></div>`);

if (document.documentElement.classList.contains('map-loading')) {
  $('#entrance').inert = true;
  let dismissed = false;
  const dismissMap = () => {
    if (dismissed) return;
    dismissed = true;
    mapLoader.classList.add('is-leaving');
    window.setTimeout(() => {
      mapLoader.hidden = true;
      document.documentElement.classList.remove('map-loading');
      $('#entrance').inert = false;
    }, 640);
  };
  window.setTimeout(dismissMap, 3300);
} else {
  mapLoader.hidden = true;
}

function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function categoryForFilter(filter) { return filter === 'tech' ? '블로그/기술문서' : filter; }
function postsForFilter(filter) {
  if (filter === 'all') return content.posts;
  if (filter === 'saved') return content.posts.filter(post => window.fieldNotes.isSaved(post.slug));
  const category = categoryForFilter(filter);
  return content.posts.filter(post => post.category === category);
}
function topicsForFilter(filter) {
  const posts = postsForFilter(filter);
  const configured = content.topicGroups[categoryForFilter(filter)] || [];
  const fromPosts = [...new Set(posts.map(post => post.topic).filter(Boolean))];
  return [...configured.filter(topic => fromPosts.includes(topic)), ...fromPosts.filter(topic => !configured.includes(topic))];
}
function scrollToPanelStart() {
  const paper = $('#journal:not([hidden]) .journal-shell.is-scrap');
  if (paper) paper.scrollIntoView({block:'start', behavior:'instant'});
  else window.scrollTo({top:0, behavior:'instant'});
}
function alignScrapAfterLoad() {
  // The resume card and the articles load independently. Don't pull readers back up.
  const paper = $('#journal:not([hidden]) .journal-shell.is-scrap');
  if (paper && paper.getBoundingClientRect().top > 0) scrollToPanelStart();
}
function showPanel(name, push = true) {
  const page = pages.has(name) ? name : 'home';
  if (push) {
    // A chapter link opens its root. Only explicit URLs and history restore a book.
    history.pushState({page}, '', pagePaths[page]);
    if (page === 'journal') {
      $('#post-search').value = '';
      syncJournalFiltersFromLocation();
    }
  }
  $('#entrance').hidden = true;
  $('#app-shell').hidden = false;
  $$('.panel').forEach(panel => { panel.hidden = panel.dataset.page !== page; panel.classList.remove('panel-enter'); });
  const active = $(`.panel[data-page="${page}"]`);
  if (page === 'home') startHomeSpell();
  else stopHomeSpell();
  if (page === 'journal') window.scrapPress.load().then(alignScrapAfterLoad);
  active.querySelector('.chapter-title')?.setAttribute('data-incantation', panelSpells[page][0]);
  if (window.archiveMotionEnabled()) { void active.offsetWidth; active.classList.add('panel-enter'); }
  $$('[data-panel]').forEach(button => {
    const selected = button.dataset.panel === page;
    button.classList.toggle('selected', selected);
    if (button.closest('nav')) button.setAttribute('aria-current', selected ? 'page' : 'false');
  });
  window.closeSpellbook?.();
  scrollToPanelStart();
}
function walkHome(push = true) {
  if (finishMapReturn) return;
  if (!window.archiveMotionEnabled()) { showPanel('home', push); return; }

  const route = mapLoader.querySelector('.map-loader__return-route');
  const trail = mapLoader.querySelector('.map-loader__return-steps');
  const marker = mapLoader.querySelector('.map-loader__return-marker');
  const length = route.getTotalLength();
  const stepCount = 12;
  const duration = 2200;
  let frameId = 0;
  let stepsPlaced = 0;
  let started;
  let finished = false;

  trail.replaceChildren();
  const start = route.getPointAtLength(0);
  marker.setAttribute('cx', start.x);
  marker.setAttribute('cy', start.y);
  mapLoader.querySelector('.map-loader__inscription strong').textContent = 'Finite';
  mapLoader.setAttribute('aria-label', 'Finite — returning to the map');
  mapLoader.classList.remove('is-leaving');
  mapLoader.classList.add('is-returning');
  mapLoader.hidden = false;
  document.documentElement.classList.add('map-returning');
  $('#app-shell').inert = true;

  function leaveMap() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frameId);
    finishMapReturn = null;
    showPanel('home', push);
    mapLoader.classList.add('is-leaving');
    const finish = () => {
      mapLoader.hidden = true;
      mapLoader.classList.remove('is-leaving', 'is-returning');
      document.documentElement.classList.remove('map-returning');
      $('#app-shell').inert = false;
      $('.archive-mark').focus({preventScroll:true});
    };
    window.setTimeout(finish, 620);
  }
  finishMapReturn = leaveMap;

  function animate(time) {
    if (finished) return;
    started ??= time;
    const progress = Math.min((time - started) / duration, 1);
    const position = route.getPointAtLength(length * progress);
    marker.setAttribute('cx', position.x);
    marker.setAttribute('cy', position.y);
    while (stepsPlaced < stepCount && progress >= (stepsPlaced + 1) / (stepCount + 1) + .035) {
      const distance = length * (stepsPlaced + 1) / (stepCount + 1);
      const point = route.getPointAtLength(distance);
      const next = route.getPointAtLength(Math.min(length, distance + 2));
      const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI + 90;
      const footprint = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      footprint.setAttribute('href', '#map-step');
      footprint.setAttribute('x', point.x);
      footprint.setAttribute('y', point.y);
      footprint.setAttribute('transform', `rotate(${angle} ${point.x} ${point.y})`);
      trail.append(footprint);
      stepsPlaced++;
    }
    if (progress < 1) frameId = requestAnimationFrame(animate);
    else window.setTimeout(leaveMap, 180);
  }
  frameId = requestAnimationFrame(animate);
}
function openPanel(name) {
  const page = pages.has(name) ? name : 'home';
  if ($(`.panel[data-page="${page}"]`)?.hidden === false) {
    window.closeSpellbook?.();
    return;
  }
  if (page === 'home') { walkHome(); return; }
  const [spell, caption] = panelSpells[page];
  window.magicCurtain(spell, caption, () => showPanel(page), false, page);
}
function enter() {
  if (window.archiveMotionEnabled()) $('#entrance').classList.add('opening');
  try { sessionStorage.setItem('cedrai-entered','1'); } catch {}
  window.magicCurtain('Alohomora', '', () => showPanel('home'), false, 'entrance');
}
$('#enter-button').addEventListener('click', enter);
$$('[data-panel]').forEach(button => button.addEventListener('click', () => openPanel(button.dataset.panel)));
$('#spell-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#spell-input');
  const cast = window.normalizeArchiveSpell(input.value);
  if (['expectopatronum', '엑스펙토패트로눔', '익스펙토패트로눔'].includes(cast)) {
    input.value = '';
    window.castPatronus?.();
    return;
  }
  const destinations = {
    finite:'home', 피니테:'home', 피니트:'home',
    hominumrevelio:'about', homenumrevelio:'about', 호메눔리벨리오:'about', revelio:'about', 레벨리오:'about', 리벨리오:'about',
    accio:'work', 아씨오:'work', 아키오:'work',
    aparecium:'journal', 아파레시움:'journal',
    tempus:'calendar', 템푸스:'calendar',
    lumos:'now', 루모스:'now',
    alohomora:'contact', 알로호모라:'contact'
  };
  const page = destinations[cast];
  if (!page) {
    const spell = window.findArchiveSpell(cast);
    if (spell) {
      input.value = '';
      window.showArchiveSpellEffect(spell);
    } else {
      $('#spell-feedback').textContent = '찾을 수 없는 주문입니다. 다른 주문을 외워 보세요.';
      input.focus();
    }
    return;
  }
  $('#spell-feedback').textContent = `${panelSpells[page][0]} ✦`;
  input.value = '';
  openPanel(page);
});
window.addEventListener('popstate', () => {
  const page = pageFromLocation();
  if (page === 'journal') {
    syncJournalFiltersFromLocation();
    if (!$('.panel[data-page="journal"]').hidden) return;
  }
  if (page === 'home') { walkHome(false); return; }
  const [spell, caption] = panelSpells[page];
  window.magicCurtain(spell, caption, () => showPanel(page, false), false, page);
});
window.addEventListener('hashchange', () => {
  if (location.pathname !== '/blog') return;
  syncJournalFiltersFromLocation();
  if (activeFilter === 'scrap') scrollToPanelStart();
});
const initialPage = pageFromLocation();
if (location.pathname === '/' && location.hash && pages.has(location.hash.slice(1))) {
  history.replaceState({page:initialPage}, '', pagePaths[initialPage]);
}
let wasEntered = false;
try { wasEntered = sessionStorage.getItem('cedrai-entered') === '1'; } catch {}
syncJournalFiltersFromLocation();
if (location.pathname !== '/' || location.hash || wasEntered) {
  showPanel(initialPage, false);
  requestAnimationFrame(scrollToPanelStart);
  window.addEventListener('load', () => window.setTimeout(scrollToPanelStart, 0), {once:true});
  if (activeFilter === 'scrap') document.fonts.ready.then(alignScrapAfterLoad);
}

function renderPosts() {
  const shell = $('.journal-shell');
  const selected = Boolean(activeFilter);
  shell.classList.toggle('has-selection', selected);
  $('#journal-category-intro').hidden = selected;
  $('#journal-selection-head').hidden = !selected;
  const isScrap = activeFilter === 'scrap';
  shell.classList.toggle('is-scrap', isScrap);
  $('#scrap-press').hidden = !isScrap;
  $('.journal-tools').hidden = isScrap;
  $('.journal-caption').hidden = !selected || isScrap;
  $('#post-list').hidden = !selected || isScrap;
  if (!selected || isScrap) {
    if (isScrap) $('#journal-selection-name').textContent = '스크랩';
    $('#journal-topics').hidden = true;
    $('#journal-shelf-note').hidden = true;
    $('#post-list').replaceChildren();
    $('#more-posts').hidden = true;
    return;
  }

  const category = categoryCatalog.find(item => item.filter === activeFilter);
  $('#journal-selection-name').textContent = activeFilter === 'saved' ? '북마크' : category?.title || activeFilter;
  const search = $('#post-search').value.trim().toLocaleLowerCase();
  const available = postsForFilter(activeFilter);
  renderTopics(available);
  $('#journal-shelf-note').hidden = activeFilter !== 'saved';
  const list = available.filter(post => (activeTopic === 'all' || post.topic === activeTopic) && (`${post.title} ${post.category} ${post.topic || ''} ${post.summary || ''}`).toLocaleLowerCase().includes(search));
  $('#post-list').innerHTML = list.length ? list.slice(0, visiblePosts).map((post,index) => {
    const saved = window.fieldNotes.isSaved(post.slug);
    const progress = window.fieldNotes.getProgress(post.slug);
    return `<div class="post-item" style="--ink-order:${index % 8}"><a class="post-row" style="--ink-order:${index % 8}" href="/blog?post=${encodeURIComponent(post.number || post.slug.replace(/^tistory-/, ""))}${activeFilter === 'saved' ? '&saved=1' : ''}" aria-label="Read ${escapeHtml(displayTitle(post))}"><span class="post-index">${String(index+1).padStart(2,'0')}</span><span class="post-text"><small>${escapeHtml(displayCategory(post.category))}${post.topic ? ` / ${escapeHtml(post.topic)}` : ''} · ${escapeHtml(post.date)}${post.protected ? ' · ✦ SEALED' : ''}</small><strong lang="${/[가-힣]/.test(displayTitle(post)) ? 'ko' : 'en'}">${escapeHtml(displayTitle(post))}</strong>${progress > 0 ? `<span class="post-progress">${progress >= 95 ? 'READ' : `${progress}% READ`}</span>` : ''}</span><span class="post-arrow">↗</span></a><button class="post-save" type="button" data-save-post="${escapeHtml(post.slug)}" aria-pressed="${saved}" aria-label="${saved ? '북마크 해제' : '북마크 추가'}: ${escapeHtml(displayTitle(post))}" title="${saved ? '북마크 해제' : '북마크 추가'}">${saved ? '✦' : '✧'}</button></div>`;
  }).join('') : `<div class="empty-posts">${activeFilter === 'saved' && !search && activeTopic === 'all' ? '아직 북마크한 글이 없습니다. 글 옆의 별을 눌러 보세요.' : '조건에 맞는 기록이 없습니다.'}</div>`;
  $('#post-count').textContent = activeFilter === 'saved' ? `BOOKMARKS · ${list.length} ${list.length === 1 ? 'NOTE' : 'NOTES'}` : `${list.length} archive notes`;
  $('#more-posts').hidden = list.length <= visiblePosts;
}
function renderTopics(available) {
  const category = categoryForFilter(activeFilter);
  const configured = content.topicGroups[category];
  const counts = new Map();
  available.forEach(post => { if (post.topic) counts.set(post.topic, (counts.get(post.topic) || 0) + 1); });
  const ordered = configured || [...new Set(Object.values(content.topicGroups).flat())];
  const topics = configured || [...ordered.filter(topic => counts.has(topic)), ...[...counts.keys()].filter(topic => !ordered.includes(topic))];
  const wrapper = $('#journal-topics');
  wrapper.hidden = topics.length === 0;
  $('#journal-topic-options').innerHTML = ['all', ...topics].map(topic => `<button type="button" class="journal-topic${activeTopic === topic ? ' active' : ''}" data-topic="${escapeHtml(topic)}" aria-pressed="${activeTopic === topic}">${topic === 'all' ? 'ALL TOPICS' : escapeHtml(topic)} <span>${topic === 'all' ? available.length : counts.get(topic) || 0}</span></button>`).join('');
}
function renderJournalDesk() {
  const counts = {
    all: content.posts.length,
    'CTF/Wargame': content.posts.filter(post => post.category === 'CTF/Wargame').length,
    tech: content.posts.filter(post => post.category === '블로그/기술문서').length,
    '논문/컨퍼런스': content.posts.filter(post => post.category === '논문/컨퍼런스').length,
    '개발': content.posts.filter(post => post.category === '개발').length,
    'Bug Bounty': content.posts.filter(post => post.category === 'Bug Bounty').length,
    '공모전/자격증': content.posts.filter(post => post.category === '공모전/자격증').length,
    saved: content.posts.filter(post => window.fieldNotes.isSaved(post.slug)).length
  };
  $('[data-count="saved"]').textContent = counts.saved;
  categoryCatalog.forEach((category,index) => {
    const button = $(`.filter[data-filter="${category.filter}"]`);
    if (!button) return;
    const topics = topicsForFilter(category.filter).slice(0, 4);
    button.innerHTML = `<span class="category-card__index">${String(index + 1).padStart(2,'0')}</span><span class="category-card__body"><small>${escapeHtml(category.label)}</small><strong lang="${/[가-힣]/.test(category.title) ? 'ko' : 'en'}">${escapeHtml(category.title)}</strong><em>${topics.map(topic => `<span>${escapeHtml(topic)}</span>`).join(' ')}</em></span><span class="category-card__count"><b data-count="${escapeHtml(category.filter)}">${counts[category.filter]}</b><small>NOTES</small></span><span class="category-card__arrow" aria-hidden="true">↗</span>`;
  });
  const last = content.posts.find(post => post.slug === window.fieldNotes.getLast());
  const progress = last && window.fieldNotes.getProgress(last.slug);
  $('#journal-resume').hidden = !last || !progress || progress >= 95;
  if (last && progress && progress < 95) {
    $('#journal-resume-title').textContent = last.title;
    $('#journal-resume-link').href = `/blog?post=${encodeURIComponent(last.number || last.slug.replace(/^tistory-/, ''))}`;
    $('#journal-resume-link').textContent = `CONTINUE AT ${progress}% ↗`;
  }
}
function journalHash() {
  if (!activeFilter || (activeTopic === 'all' && activeFilter === 'saved')) return '';
  return `#${filterSlugs[activeFilter]}${activeTopic === 'all' ? '' : `/${encodeURIComponent(activeTopic)}`}`;
}
function journalUrl() {
  const url = new URL('/blog', location.origin);
  if (activeFilter === 'saved') url.searchParams.set('saved', '1');
  url.hash = journalHash();
  return `${url.pathname}${url.search}${url.hash}`;
}
function syncJournalFiltersFromLocation() {
  const saved = new URLSearchParams(location.search).get('saved') === '1';
  const match = /^#([^/#]+)(?:\/([^/#]+))?$/.exec(location.hash);
  const filter = match && Object.keys(filterSlugs).find(key => filterSlugs[key] === match[1]);
  activeFilter = filter || (saved ? 'saved' : '');
  activeTopic = 'all';
  if (filter && match[2]) {
    try { activeTopic = decodeURIComponent(match[2]); } catch { activeTopic = 'all'; }
  }
  visiblePosts = 6;
  $$('.filter').forEach(button => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  if (contentLoaded || activeFilter === 'scrap' || $('.journal-shell').classList.contains('is-scrap')) renderPosts();
}
function pushJournalFilters() {
  if (location.pathname !== '/blog') return;
  const url = journalUrl();
  if (`${location.pathname}${location.search}${location.hash}` !== url) history.pushState({page:'journal'}, '', url);
}
$('#post-search').addEventListener('input', () => { visiblePosts=6; renderPosts(); });
$$('.filter').forEach(button => button.addEventListener('click', () => {
  const shell = $('.journal-shell');
  const opening = $('#book-opening');
  if (shell.classList.contains('is-summoning')) return;
  $$('.filter').forEach(item => { item.classList.remove('active'); item.setAttribute('aria-pressed','false'); });
  button.classList.add('active','summoning'); button.setAttribute('aria-pressed','true');
  const resetOpening = () => {
    opening.hidden = true;
    opening.classList.remove('is-opening','is-revealing');
    opening.style.removeProperty('--book');
    opening.style.removeProperty('--book-dark');
    opening.style.removeProperty('--book-gold');
  };
  const revealVolume = () => {
    shell.classList.remove('is-summoning');
    shell.removeAttribute('aria-busy');
    button.classList.remove('summoning');
    activeFilter=button.dataset.filter; activeTopic='all'; visiblePosts=6; renderPosts();
    pushJournalFilters();
    if (activeFilter === 'scrap') {
      $('#journal-category-back').focus({preventScroll:true});
      scrollToPanelStart();
    }
    if (window.archiveMotionEnabled()) {
      opening.classList.remove('is-opening');
      opening.classList.add('is-revealing');
      $('#post-list').classList.remove('list-enter');
      void $('#post-list').offsetWidth;
      $('#post-list').classList.add('list-enter');
      window.setTimeout(resetOpening, 260);
    }
  };
  if (!window.archiveMotionEnabled()) revealVolume();
  else {
    const bookStyle = getComputedStyle(button);
    ['--book','--book-dark','--book-gold'].forEach(property => opening.style.setProperty(property, bookStyle.getPropertyValue(property)));
    $('#book-opening-label').textContent = button.querySelector('.category-card__body small')?.textContent || 'THE HIDDEN ARCHIVE';
    $('#book-opening-title').textContent = button.querySelector('.category-card__body strong')?.textContent || 'FIELD NOTES';
    opening.hidden = false;
    opening.classList.remove('is-revealing');
    void opening.offsetWidth;
    opening.classList.add('is-opening');
    shell.classList.add('is-summoning');
    shell.setAttribute('aria-busy','true');
    window.setTimeout(revealVolume, 1320);
  }
}));
$('#journal-category-back').addEventListener('click', () => {
  const previous = activeFilter === 'saved' ? $('#journal-bookmarks') : $('.filter.active');
  activeFilter=''; activeTopic='all'; visiblePosts=6; $('#post-search').value='';
  $$('.filter').forEach(item => { item.classList.remove('active'); item.setAttribute('aria-pressed','false'); });
  renderPosts();
  pushJournalFilters();
  (previous || $('.filter')).focus({preventScroll:true});
});
$('#journal-topic-options').addEventListener('click', event => {
  const button = event.target.closest('[data-topic]');
  if (!button) return;
  activeTopic=button.dataset.topic; visiblePosts=6; renderPosts();
  pushJournalFilters();
});
$('#more-posts').addEventListener('click', () => { visiblePosts+=6; renderPosts(); });
$('#post-list').addEventListener('click', event => {
  const save = event.target.closest('[data-save-post]');
  if (save) {
    const slug = save.dataset.savePost;
    const index = [...$('#post-list').querySelectorAll('[data-save-post]')].indexOf(save);
    window.fieldNotes.toggleSaved(slug);
    renderJournalDesk();
    renderPosts();
    const buttons = [...$('#post-list').querySelectorAll('[data-save-post]')];
    (buttons.find(button => button.dataset.savePost === slug) || buttons[Math.min(index, buttons.length - 1)] || $('#journal-category-back')).focus({preventScroll:true});
    return;
  }
  const link=event.target.closest('a.post-row');
  if(!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || !window.archiveMotionEnabled()) return;
  event.preventDefault();
  window.location.href = link.href;
});
function localDay(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
function renderCalendar() {
  const year=calendarDate.getFullYear(), month=calendarDate.getMonth();
  $('#calendar-title').textContent = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric'}).format(calendarDate);
  const offset=(new Date(year,month,1).getDay()+6)%7;
  const count=new Date(year,month+1,0).getDate();
  const eventDates=new Set([...content.events,...content.todos].map(event=>event.date));
  const today=localDay(new Date());
  let html='';
  for(let i=0;i<offset;i++) html+='<div class="calendar-day empty" aria-hidden="true"></div>';
  for(let day=1;day<=count;day++) {
    const iso=localDay(new Date(year,month,day));
    html+=`<button class="calendar-day${iso===today?' today':''}" type="button" data-date="${iso}" aria-label="${iso}${eventDates.has(iso)?' has an entry':''}"><span>${day}</span>${eventDates.has(iso)?'<i></i>':''}</button>`;
  }
  $('#calendar-grid').innerHTML=html;
  $('#calendar-detail').textContent='날짜를 누르면 그날의 기록이 나타납니다.';
  renderCalendarLedger();
}
$('#prev-month').addEventListener('click',()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()-1,1);renderCalendar()});
$('#next-month').addEventListener('click',()=>{calendarDate=new Date(calendarDate.getFullYear(),calendarDate.getMonth()+1,1);renderCalendar()});
$('#calendar-grid').addEventListener('click',event=>{
  const day=event.target.closest('[data-date]'); if(!day)return;
  $$('.calendar-day.selected').forEach(el=>el.classList.remove('selected'));
  day.classList.add('selected');
  const records=content.events.filter(item=>item.date===day.dataset.date);
  const todos=content.todos.filter(item=>item.date===day.dataset.date);
  $('#calendar-detail').innerHTML=`<strong>${dateFormat.format(new Date(`${day.dataset.date}T12:00:00`))}</strong>${records.length||todos.length?[...records.map(item=>escapeHtml(item.title)+(item.description?` — ${escapeHtml(item.description)}`:'')),...todos.map(item=>`${item.done?'✓':'◇'} ${escapeHtml(item.content)}`)].join('<br>'):'이 날짜에는 기록이 없습니다.'}`;
});
function renderCalendarLedger() {
  const monthKey=`${calendarDate.getFullYear()}-${String(calendarDate.getMonth()+1).padStart(2,'0')}-`;
  const rows=[...content.events.map(item=>({date:item.date,title:item.title,description:item.description,kind:'EVENT'})),...content.todos.map(item=>({date:item.date,title:item.content,description:item.done?'완료':'진행 중',kind:'TO DO'}))].filter(item=>item.date.startsWith(monthKey)).sort((a,b)=>b.date.localeCompare(a.date));
  $('#calendar-ledger-list').innerHTML=rows.length?rows.map(item=>`<div class="calendar-ledger__row"><span>${escapeHtml(item.date)} · ${item.kind}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.description)}</small></div>`).join(''):'선택한 달에는 기록이 없습니다.';
}
function renderNowHistory() {
  const rows=[...(content.nowPosts||[])].sort((a,b)=>b.created_at.localeCompare(a.created_at));
  $('#now-history').innerHTML=rows.length?rows.map((item,index)=>`<article class="now-history__entry"><div class="now-history__heading"><span>${escapeHtml(dateFormat.format(new Date(item.created_at)))}</span><small>${String(index+1).padStart(2,'0')} / NOW</small></div><p>${escapeHtml(item.content)}</p></article>`).join(''):'아직 기록이 없습니다.';
}
function renderProjects() {
  const projects=content.projects||[];
  const target=$('#project-records');
  target.hidden=!projects.length;
  target.innerHTML=projects.length?`<h3>THE PROJECT ARCHIVE</h3><div class="work-list">${projects.map((project,index)=>`<a href="${/^https?:\/\//.test(project.link)?escapeHtml(project.link):'/projects'}" ${/^https?:\/\//.test(project.link)?'target="_blank" rel="noopener noreferrer"':''}><span>${String(index+1).padStart(2,'0')} / PROJECT</span><strong>${escapeHtml(project.title)}</strong><small>${escapeHtml(project.description)}</small><b>↗</b></a>`).join('')}</div>`:'';
}
async function loadContent() {
  try {
    const response=await fetch('/api/archive-home', { cache: 'no-store' }); if(!response.ok) throw Error('content');
    content=await response.json();
    contentLoaded = true;
    $('#journal-storage-notice').hidden = !content.storageUnavailable;
    renderJournalDesk(); renderPosts(); renderCalendar(); renderNowHistory(); renderProjects();
    alignScrapAfterLoad();
  } catch {
    $('#post-list').innerHTML='<div class="empty-posts">기록을 불러오지 못했습니다.</div>';
    $('#calendar-detail').textContent='달력을 불러오지 못했습니다.';
  }
}
loadContent();
window.addEventListener('storage', event => {
  if (event.key !== 'cedrai-field-notes-v1') return;
  renderJournalDesk(); renderPosts();
});
