'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const words = {
    ko: {
      playSlides:'슬라이드 자동 재생 시작',pauseSlides:'슬라이드 일시정지',
      search:'게임 및 앱 검색',hint:'작품명 또는 장르 검색',clear:'검색어 지우기',notFound:'검색 조건에 맞는 작품이 없습니다.',
      home:'홈', projects:'게임 & 앱', studio:'스튜디오', menu:'메뉴', language:'언어 선택',
      more:'자세히 보기',art:'홍보 이미지',concept:'콘셉트 아트',prevArt:'이전 홍보 이미지',nextArt:'다음 홍보 이미지',prev:'이전 작품',next:'다음 작품',choose:'작품 선택',featured:'추천 작품',
      screens:'개발 중인 게임 화면',prevShot:'이전 화면',nextShot:'다음 화면',
      disclaimer:'작품 소개용 콘셉트 아트입니다. 실제 플레이 화면과 다를 수 있습니다.',
      total:'전체 프로젝트', ready:'준비 중', released:'출시', development:'개발 중', testing:'테스트 중',
      all:'전체', filter:'진행 상태', view:'보기 방식', grid:'카드 보기', list:'목록 보기', icons:'아이콘 보기',
      skip:'프로젝트로 건너뛰기', show:'전체 프로젝트 보기', close:'닫기', updated:'정보 업데이트',
      empty:'아직 출시된 프로젝트가 없습니다.', noMatch:'해당 단계의 프로젝트가 없습니다.',
      error:'프로젝트 정보를 불러올 수 없습니다.', guide:'진행 상태 안내', up:'맨 위로',
      about:'목성의 궤도에서 숫자로 지은 마을까지. AIRHEROX Studio는 손끝으로 탐험하는 게임과 앱을 만듭니다.',
      devInfo:'기능과 콘텐츠를 만들고 있어요.', testInfo:'내부에서 플레이와 동작을 확인하고 있어요.',
      releaseInfo:'공식 공개 링크에서 이용할 수 있어요.', web:'웹사이트', play:'Google Play'
    },
    en: {
      playSlides:'Start slideshow',pauseSlides:'Pause slideshow',
      search:'Search games and apps',hint:'Search by title or genre',clear:'Clear search',notFound:'No projects match your search.',
      home:'Home', projects:'Games & Apps', studio:'Studio', menu:'Menu', language:'Select language',
      more:'View details',art:'Artwork',concept:'Concept art',prevArt:'Previous artwork',nextArt:'Next artwork',prev:'Previous project',next:'Next project',choose:'Choose project',featured:'Featured projects',
      screens:'In-game screenshots',prevShot:'Previous screenshot',nextShot:'Next screenshot',
      disclaimer:'Concept art for the project. Actual gameplay may differ.',
      total:'Projects', ready:'Upcoming', released:'Released', development:'In progress', testing:'Testing',
      all:'All', filter:'Project status', view:'View', grid:'Card view', list:'List view', icons:'Icon view',
      skip:'Skip to projects', show:'View all projects', close:'Close', updated:'Info updated',
      empty:'No projects have been released yet.', noMatch:'No projects at this stage.',
      error:'Could not load projects.', guide:'Project stages', up:'Back to top',
      about:'From the orbit of Jupiter to a village built out of numbers, we make games and apps that put new worlds at your fingertips.',
      devInfo:'Features and content are in development.', testInfo:'Gameplay and features are being tested internally.',
      releaseInfo:'Available through the official public link.', web:'Website', play:'Google Play'
    }
  };
  let lang = 'ko', filter = 'all', apps;
  const t = key => words[lang][key];
  const dialog = $('#project');
  const portable = $('#embedded');
  const assets = portable && JSON.parse($('#assets').textContent);
  const art = file => portable ? assets[file] : file;
  const info = {development:'devInfo', testing:'testInfo', released:'releaseInfo'};
  const menu = $('#menu');
  const text = (selector, value) => { $(selector).textContent = value; };

  const hero = $('.hero'), gallery = $('#gallery');
  const num = n => String(n).padStart(2,'0');
  let active = 0, detailIndex = 0, artworkIndex = 0;
  const wrapIndex = i => (i + apps.length) % apps.length;
  const playButton = $('#feature-play');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const slideDelay = 3000;
  let playing = !motion.matches, timer, inView = true, touching = false;
  function scheduleSlide() {
    clearTimeout(timer);
    if (!playing || !apps || apps.length < 2 || document.hidden || !inView || touching ||
        dialog.open || gallery.open || !$('#mobile-nav').hidden) return;
    timer = setTimeout(() => feature(active + 1), slideDelay);
  }
  function setPlaying(enabled) {
    playing = enabled;
    playButton.dataset.playing = String(enabled);
    playButton.title = t(enabled ? 'pauseSlides' : 'playSlides');
    playButton.setAttribute('aria-label',playButton.title);
    $('.story').setAttribute('aria-live',enabled ? 'off' : 'polite');
    scheduleSlide();
  }
  playButton.onclick = () => setPlaying(!playing);
  motion.addEventListener('change',e=>{ if(e.matches) setPlaying(false); });
  document.addEventListener('visibilitychange',scheduleSlide);
  for (const panel of [gallery,dialog]) panel.addEventListener('close',scheduleSlide);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      inView = entry.isIntersecting;
      scheduleSlide();
    }).observe(hero);
  }
  // A keyboard user can read a focused slide and opt back in with Play.
  document.addEventListener('keydown',e=>{
    if (playing && e.key==='Tab') requestAnimationFrame(()=>{
      if (hero.contains(document.activeElement) && document.activeElement !== playButton) setPlaying(false);
    });
  });
  hero.addEventListener('pointerdown',()=>{ touching = true; clearTimeout(timer); });
  for (const event of ['pointerup','pointercancel']) {
    window.addEventListener(event,()=>{
      if (touching) { touching = false; scheduleSlide(); }
    });
  }
  const search = $('#catalog-search');
  const clearSearch = $('#search-clear');
  const normalize = value => value.normalize('NFC').toLowerCase().replace(/[\s-]+/g,'');
  function matches(item,term) {
    return [item.id,...Object.values(item.name),...Object.values(item.genre),...(item.aliases||[])]
      .some(value=>normalize(value).includes(term));
  }
  let detailGroup;
  const adjacent = step => detailGroup[(detailIndex + step + detailGroup.length) % detailGroup.length];
  function makePicks() {
    const picks = $('#picks');
    picks.replaceChildren(...apps.map((item, i) => {
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.setAttribute('aria-label',item.name[lang]);
      pick.title = item.name[lang];
      const image = new Image();
      image.alt = '';
      image.src = art(item.image);
      pick.append(image);
      pick.addEventListener('click',()=>feature(i));
      return pick;
    }));
    $('.rail').hidden = apps.length < 2;
  }
  function feature(index) {
    if (!apps) return;
    active = wrapIndex(index);
    const item = apps[active], name = item.name[lang];
    hero.dataset.key = item.id;
    hero.dataset.length = name.length > 16 ? 'long' : 'normal';
    const logo = $('#feature-logo');
    logo.hidden = !item.logo;
    if (item.logo) logo.src = art(item.logo);
    else logo.removeAttribute('src');
    hero.classList.toggle('flagship',!item.logo && item.id==='jupiter-hero' && name==='Jupiter Hero');
    const marks = all('svg.imprint');
    marks.forEach(mark=>mark.toggleAttribute('hidden',!!item.logo || mark.dataset.title!==name));
    hero.classList.toggle('lettered',!!item.logo || marks.some(mark=>mark.dataset.title===name));
    const container = $('.landscape');
    if(container.dataset.active !== item.id){
      const image = new Image();
      image.fetchPriority = 'high';
      image.alt = '';
      image.src = art(item.image);
      container.dataset.active = item.id;
      const last = container.lastElementChild;
      $('.story').getAnimations().forEach(a=>a.cancel());
      if (last && !motion.matches) {
        container.replaceChildren(last,image);
        image.addEventListener('animationend',()=>last.remove(),{once:true});
        $('.story').animate([{opacity:.18,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:430,easing:'ease-out'});
      } else {
        container.replaceChildren(image);
      }
    }
    text('#feature-name',name);
    text('#feature-genre',item.genre[lang]);
    text('#feature-status',t(item.status));
    text('#feature-summary',item.summary[lang]);
    artCount($('#feature-art'),item);
    text('#now',num(active+1));
    text('#max',num(apps.length));
    $('.barline i').style.width = ((active+1)/apps.length*100)+'%';
    all('#picks button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===active)));
    const strip=$('#picks'), pick=strip.children[active];
    if (pick && strip.scrollWidth>strip.clientWidth) strip.scrollLeft=pick.offsetLeft-(strip.clientWidth-pick.clientWidth)/2;
    scheduleSlide();
  }
  function posters(item) {
    const cover = {image:item.image, caption:item.promo?.coverTitle || item.name};
    return [cover, ...(item.promo?.more || [])];
  }
  function artCount(button, item) {
    const count = posters(item).length;
    button.querySelector('.art-count').textContent = count;
    button.setAttribute('aria-label',t('art')+' · '+count);
  }
  function thumbnails(target, frames, choose, openDialog) {
    target.replaceChildren(...frames.map((frame,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      if (openDialog) button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-label',frame.caption[lang]);
      button.title = frame.caption[lang];
      const image = new Image();
      image.alt = '';
      image.src = art(frame.image);
      button.append(image);
      button.addEventListener('click',()=>choose(i));
      return button;
    }));
  }
  let frames = [], gameplay = false, artworkNote;
  function stepGallery(n) {
    if (!frames.length) return;
    artworkIndex=(artworkIndex+n+frames.length)%frames.length;
    const frame=frames[artworkIndex], title=frame.caption[lang];
    const image=$('#full-art');
    image.src=art(frame.image);
    image.alt=title;
    $('#art-glow').src=image.src;
    text('#art-label',title);
    text('#art-position',num(artworkIndex+1)+' / '+num(frames.length));
    text('#art-description',gameplay ? frame.description[lang] : artworkNote);
    const mini=all('#filmstrip button');
    mini.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===artworkIndex)));
    if (mini.length && $('#filmstrip').contains(document.activeElement)) {
      mini[artworkIndex].focus({preventScroll:true});
    }
    if (mini.length && gallery.open) {
      const strip=$('#filmstrip'), activeFrame=mini[artworkIndex];
      if (strip.scrollWidth>strip.clientWidth) strip.scrollLeft=activeFrame.offsetLeft-(strip.clientWidth-activeFrame.offsetWidth)/2;
    }
    for (const direction of ['prev','next']) {
      const button = $('#gallery-'+direction);
      button.hidden = frames.length < 2;
      button.setAttribute('aria-label',t(direction+(gameplay?'Shot':'Art')));
    }
  }
  function showArt(item, index=0, isGame=false) {
    gameplay=isGame;
    artworkNote=item.announcement ? t('concept')+' · '+item.announcement[lang] : t('disclaimer');
    frames=isGame ? item.screenshots : posters(item);
    gallery.dataset.key=item.id;
    const picker=$('#art-project');
    picker.hidden=isGame;
    if (!isGame) {
      picker.replaceChildren(...apps.map(a=>new Option(a.name[lang],a.id)));
      picker.value=item.id;
    }
    const strip=$('#filmstrip');
    strip.hidden=isGame || frames.length<2;
    if (strip.hidden) strip.replaceChildren();
    else thumbnails(strip,frames,i=>stepGallery(i-artworkIndex),false);
    artworkIndex=index;
    if (!gallery.open) gallery.showModal();
    scheduleSlide();
    stepGallery(0);
  }
  $('#art-project').onchange=e=>{
    showArt(apps.find(item=>item.id===e.target.value));
  };
  function renderMedia(item) {
    const promos=posters(item), shots=item.screenshots || [];
    $('#promos').hidden=promos.length<2;
    $('#screens').hidden=!shots.length;
    thumbnails($('#promo-list'),item.promo ? promos : [],i=>showArt(item,i),true);
    thumbnails($('#screen-list'),shots,i=>showArt(item,i,true),true);
    artCount($('#cover-open'),item);
  }
  function stepDialog(n){
    if (detailGroup.length > 1) openProject(adjacent(n),detailGroup);
  }
  function control(prefix,step){
    $('#'+prefix+'-prev').addEventListener('click',()=>step(-1));
    $('#'+prefix+'-next').addEventListener('click',()=>step(1));
  }
  control('feature',n=>feature(active+n));
  control('project',stepDialog);
  control('gallery',stepGallery);
  $('#feature-detail').onclick=()=>{if(apps)openProject(apps[active])};
  $('#feature-art').onclick=()=>{if(apps)showArt(apps[active])};
  $('#cover-open').onclick=()=>showArt(detailGroup[detailIndex]);
  function swipe(el, step){
    let at;
    el.addEventListener('touchstart',e=>{
      at=e.touches.length===1 && !e.target.closest('#picks,select,#filmstrip') ? e.touches[0] : null;
    },{passive:true});
    el.addEventListener('touchend',e=>{
      if(!at||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-at.clientX, dy=e.changedTouches[0].clientY-at.clientY;
      at=null;
      if(Math.abs(dx)>48&&Math.abs(dx)>1.6*Math.abs(dy))step(dx<0?1:-1);
    },{passive:true});
    el.addEventListener('touchcancel',()=>{at=null});
  }
  swipe(hero,n=>feature(active+n));
  swipe($('#cover-open'),stepDialog);
  swipe(gallery,stepGallery);
  document.addEventListener('keydown',e=>{
    if(!apps || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('select,input,textarea'))return;
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    const n=e.key==='ArrowLeft'?-1:1;
    if(gallery.open)stepGallery(n);
    else if(dialog.open)stepDialog(n);
    else if(hero.contains(e.target)|| (e.target===document.body && scrollY<hero.clientHeight/2)){
      feature(active+n);
      if(e.target.closest('#picks'))$('#picks').children[active].focus({preventScroll:true});
    }else return;
    e.preventDefault();
  });
  function refreshFeature(){
    if(!apps)return;
    makePicks();
    feature(active);
  }

  function badge(el, status) {
    el.dataset.state = status;
    el.textContent = t(status);
  }
  function openProject(item, group = apps) {
    const cover = $('#cover');
    cover.src = art(item.image);
    detailGroup = group;
    detailIndex = group.indexOf(item);
    text('#project-prev span',adjacent(-1).name[lang]);
    text('#project-next span',adjacent(1).name[lang]);
    $('.switch').hidden = group.length<2;
    dialog.dataset.key = item.id;
    text('#app-name', item.name[lang]);
    text('#app-genre', item.genre[lang]);
    text('#app-detail', item.summary[lang] + ' ' + item.detail[lang]);
    $('#app-news').hidden=!item.announcement;
    text('#app-news',item.announcement?.[lang] || '');
    renderMedia(item);
    badge($('#app-state'), item.status);
    text('time', item.updated.replaceAll('-', '.'));
    $('time').dateTime = item.updated;
    text('#app-note', t(info[item.status]));
    const links = $('#links');
    links.replaceChildren();
    for (const key of ['web','play']) {
      if (!item[key] || (key === 'play' && item.status !== 'released')) continue;
      const url = new URL(item[key]);
      if (url.protocol !== 'https:' || url.username || url.password) continue;
      const anchor = document.createElement('a');
      anchor.href = url.href;
      anchor.rel = 'noopener noreferrer';
      anchor.target = '_blank';
      anchor.textContent = t(key);
      anchor.append($('#card').content.querySelector('.arrow').cloneNode(true));
      anchor.lastElementChild.classList.remove('arrow');
      links.append(anchor);
    }
    if(!dialog.open) dialog.showModal();
    scheduleSlide();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });

  function render() {
    if (!apps) return;
    const released = apps.filter(a => a.status === 'released').length;
    const number = n => String(n).padStart(2,'0');
    text('#total',number(apps.length));
    text('#ready',number(apps.length - released));
    text('#released',number(released));
    const term = normalize(search.value);
    clearSearch.hidden = !search.value;
    const visible = apps.filter(item => (filter === 'all' || item.status === filter) &&
      (!term || matches(item,term)));
    text('#count',String(visible.length));
    text('#announce',t(filter) + ' · ' + t('projects') + ' ' + visible.length);
    $('#empty').hidden = visible.length > 0;
    text('#empty p',t(term ? 'notFound' : filter === 'released' ? 'empty' : 'noMatch'));
    $('#cards').replaceChildren(...visible.map(item => {
      const card = $('#card').content.firstElementChild.cloneNode(true);
      card.dataset.id = item.id;
      card.dataset.key = item.id;
      card.querySelector('img').src = art($('#cards').className === 'grid' ? item.image : item.icon);
      badge(card.querySelector('.badge'),item.status);
      for (const field of ['name','summary','genre']) card.querySelector('.' + field).textContent = item[field][lang];
      card.addEventListener('click', () => openProject(item,visible));
      return card;
    }));
  }
  for (const key of ['filter','view']) {
    const buttons = all('[data-' + key + ']');
    for (const button of buttons) button.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed',String(button === other));
      if (key === 'filter') filter = button.dataset.filter;
      else $('#cards').className = button.dataset.view;
      render();
    });
  }
  search.addEventListener('input',render);
  clearSearch.addEventListener('click',()=>{
    search.value = '';
    render();
    search.focus();
  });
  $('#reset').addEventListener('click', () => {
    search.value = '';
    const reset = $('[data-filter=all]');
    reset.click();
    reset.focus();
  });
  function setLabels() {
    search.placeholder = t('hint');
    setPlaying(playing);
    all('[data-label]').forEach(el => {
      el.setAttribute('aria-label',t(el.dataset.label));
      if (el.dataset.view) el.title = t(el.dataset.label);
    });
  }
  setLabels();
  $('#locale').addEventListener('change', event => {
    lang = event.target.value;
    document.documentElement.lang = lang;
    all('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
    setLabels();
    refreshFeature();
    render();
  });
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded',String(open));
    $('#mobile-nav').hidden = !open;
    scheduleSlide();
  }
  menu.addEventListener('click', () => toggleMenu($('#mobile-nav').hidden));
  document.addEventListener('click', event => {
    if (!$('#mobile-nav').hidden && !menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#mobile-nav').hidden) {
      toggleMenu(false);
      menu.focus();
    }
  });
  function highlight() {
    const atEnd = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    $('header').classList.toggle('scrolled',scrollY>16);
    const here = atEnd || $('#studio').getBoundingClientRect().top < 125 ? '#studio'
      : $('#projects').getBoundingClientRect().top < 125 ? '#projects' : '#home';
    all('nav a').forEach(a => {
      if (a.hash === here) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll',highlight,{passive:true});
  addEventListener('resize',highlight);
  async function load() {
    if (portable) return JSON.parse(portable.textContent);
    const response = await fetch('./apps.json',{cache:'no-store'});
    if (!response.ok) throw Error('catalog');
    return response.json();
  }
  function linkedIndex() {
    const key = location.hash.slice(1);
    if (!key || document.getElementById(key)) return -1;
    return apps.findIndex(item => item.id === key);
  }
  addEventListener('hashchange', () => {
    if (!apps) return;
    const index = linkedIndex();
    if (index !== -1) {
      feature(index);
      scrollTo(0,0);
    }
  });
  load().then(data => {
    apps = data.apps;
    active = Math.max(0,linkedIndex());
    refreshFeature();
    render();
    highlight();
  })
    .catch(() => { $('#error').hidden = false; });
})();
