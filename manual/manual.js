(() => {
  const body = document.body;
  const progress = document.getElementById('read-progress');
  const backTop = document.getElementById('back-top');
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const searchMeta = document.getElementById('search-meta');
  const searchEmpty = document.getElementById('search-empty');
  const navLinks = [...document.querySelectorAll('.manual-nav a[href^="#"]')];
  const navChapters = [...document.querySelectorAll('.nav-chapter')];
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  const normalize = (value) => value.toLowerCase().replace(/\s+/g, ' ').trim();
  const escapeHtml = (value) => String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
  const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const headings = [...document.querySelectorAll('#manual-content h2, #manual-content h3')]
    .map((heading) => {
      const section = heading.closest('section[id]');
      if (!section) return null;
      const number = heading.querySelector('.chapter-no, .section-no')?.textContent.trim() || '';
      const name = heading.querySelector('.chapter-name, .section-name')?.textContent.trim() || heading.textContent.trim();
      return {
        id: section.id,
        level: heading.tagName === 'H2' ? 2 : 3,
        number,
        name,
        section,
        chapter: section.matches('.chapter') ? section : section.closest('.chapter'),
      };
    })
    .filter(Boolean);

  const chapterHeadings = headings.filter((heading) => heading.level === 2);

  let activeId = '';
  const setActive = (id) => {
    if (id === activeId) return;
    activeId = id;
    const activeHeading = headings.find((heading) => heading.id === id);
    const activeChapterId = activeHeading?.chapter?.id || '';

    navLinks.forEach((link) => {
      const target = link.getAttribute('href')?.slice(1);
      const isChapterLink = link.classList.contains('nav-link');
      const active = isChapterLink ? target === activeChapterId : target === id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    navChapters.forEach((chapter) => {
      chapter.classList.toggle('is-open', chapter.dataset.chapter === activeChapterId);
    });

    const activeNav = document.querySelector(`.manual-nav a[href="#${CSS.escape(id)}"]`);
    if (activeNav) {
      const box = activeNav.getBoundingClientRect();
      const viewport = activeNav.closest('.manual-nav-scroll')?.getBoundingClientRect();
      if (viewport && (box.top < viewport.top + 4 || box.bottom > viewport.bottom - 4
        || box.left < viewport.left + 4 || box.right > viewport.right - 4)) {
        activeNav.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
    }

  };

  const updateScroll = () => {
    const root = document.documentElement;
    const max = root.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.width = `${ratio * 100}%`;
    backTop.classList.toggle('is-visible', window.scrollY > 800);

    let current = headings[0];
    for (const heading of headings) {
      if (heading.section.getBoundingClientRect().top <= 100) current = heading;
      else break;
    }
    if (current) setActive(current.id);
  };

  let scrollFrame = 0;
  const onScroll = () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      updateScroll();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateScroll();

  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  document.querySelectorAll('[data-print]').forEach((button) => button.addEventListener('click', () => window.print()));

  let lightboxReturnFocus = null;
  const closeLightbox = () => {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    body.classList.remove('lightbox-open');
    if (lightboxReturnFocus instanceof HTMLElement) lightboxReturnFocus.focus();
    lightboxReturnFocus = null;
  };
  const openLightbox = (img) => {
    lightboxReturnFocus = document.activeElement;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || '';
    lightbox.hidden = false;
    body.classList.add('lightbox-open');
    lightboxClose.focus();
  };
  document.querySelectorAll('.hero-frame img, .shot-frame img, .component-thumb img').forEach((img) => {
    img.addEventListener('click', () => openLightbox(img));
  });
  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target === lightboxImg) closeLightbox();
  });

  const searchData = [];
  for (const heading of headings) {
    const title = `${heading.number ? `${heading.number} ` : ''}${heading.name}`;
    const clone = heading.section.cloneNode(true);
    clone.querySelectorAll('h2, h3, .heading-anchor').forEach((element) => element.remove());
    const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
    searchData.push({
      id: heading.id,
      title,
      chapter: heading.chapter?.querySelector('.chapter-name')?.textContent.trim() || '',
      level: heading.level,
      text,
      searchText: text.toLowerCase(),
    });
  }

  chapterHeadings.forEach((chapter, index) => {
    const pager = document.createElement('nav');
    pager.className = 'chapter-pager';
    pager.setAttribute('aria-label', '章节翻页');
    const prev = chapterHeadings[index - 1];
    const next = chapterHeadings[index + 1];
    if (prev) {
      const link = document.createElement('a');
      link.className = 'pager-prev';
      link.href = `#${prev.id}`;
      link.innerHTML = `<small>← 上一章</small><b>${escapeHtml(`${prev.number.padStart(2, '0')} ${prev.name}`)}</b>`;
      pager.appendChild(link);
    }
    if (next) {
      const link = document.createElement('a');
      link.className = 'pager-next';
      link.href = `#${next.id}`;
      link.innerHTML = `<small>下一章 →</small><b>${escapeHtml(`${next.number.padStart(2, '0')} ${next.name}`)}</b>`;
      pager.appendChild(link);
    }
    if (pager.childElementCount === 1) pager.classList.add('is-single');
    if (pager.childElementCount) chapter.section.appendChild(pager);
  });

  const tokensFor = (query) => normalize(query).split(' ').filter(Boolean);
  const snippetFor = (text, tokens) => {
    const lower = text.toLowerCase();
    const index = tokens.reduce((best, token) => {
      const found = lower.indexOf(token);
      return found >= 0 && (best < 0 || found < best) ? found : best;
    }, -1);
    if (index < 0) return text.slice(0, 90) + (text.length > 90 ? '…' : '');
    const start = Math.max(0, index - 34);
    const end = Math.min(text.length, index + 96);
    return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
  };
  const highlight = (text, tokens) => {
    if (!tokens.length) return escapeHtml(text);
    const pattern = tokens.map(escapeRegExp).sort((a, b) => b.length - a.length).join('|');
    return escapeHtml(text).replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>');
  };

  let searchHits = [];
  let searchIndex = 0;
  let searchTimer = 0;
  let searchReturnFocus = null;
  const closeSearch = () => {
    searchModal.hidden = true;
    body.classList.remove('search-open');
    searchInput.value = '';
    searchResults.replaceChildren();
    searchEmpty.hidden = true;
    searchMeta.textContent = '输入关键词，搜索整本手册';
    if (searchReturnFocus instanceof HTMLElement) searchReturnFocus.focus();
    searchReturnFocus = null;
  };
  const updateSearchActive = (nextIndex) => {
    if (!searchHits.length) return;
    searchIndex = (nextIndex + searchHits.length) % searchHits.length;
    searchResults.querySelectorAll('.search-result').forEach((item, index) => {
      item.classList.toggle('is-active', index === searchIndex);
    });
    searchResults.querySelectorAll('.search-result')[searchIndex]?.scrollIntoView({ block: 'nearest' });
  };
  const runSearch = (query) => {
    const tokens = tokensFor(query);
    searchResults.replaceChildren();
    searchEmpty.hidden = true;
    if (!tokens.length) {
      searchHits = [];
      searchIndex = 0;
      searchMeta.textContent = '输入关键词，搜索整本手册';
      return;
    }
    const ranked = searchData.map((entry, order) => {
      let score = 0;
      const title = normalize(entry.title);
      for (const token of tokens) {
        if (!entry.searchText.includes(token)) return null;
        if (title.includes(token)) score += 100;
        if (title.startsWith(token)) score += 40;
        const matches = entry.searchText.split(token).length - 1;
        score += Math.min(matches, 8) * 3;
      }
      if (entry.level === 2) score += 4;
      return { ...entry, score, order };
    }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order);

    searchHits = ranked.slice(0, 12);
    searchIndex = 0;
    searchMeta.textContent = ranked.length
      ? `找到 ${ranked.length} 条结果 · 搜索整本手册`
      : '没有找到相关内容';
    searchEmpty.hidden = Boolean(ranked.length);

    if (!ranked.length) return;
    const fragment = document.createDocumentFragment();
    searchHits.forEach((entry, index) => {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.className = `search-result${index === 0 ? ' is-active' : ''}`;
      link.href = `#${entry.id}`;
      link.innerHTML = `<b>${highlight(entry.title, tokens)}</b><small>${escapeHtml(entry.chapter)} · ${highlight(snippetFor(entry.text, tokens), tokens)}</small>`;
      li.appendChild(link);
      fragment.appendChild(li);
    });
    searchResults.appendChild(fragment);
  };

  const openSearch = () => {
    if (!searchModal.hidden) return;
    searchReturnFocus = document.activeElement;
    searchModal.hidden = false;
    body.classList.add('search-open');
    searchInput.focus();
    searchInput.select();
    runSearch(searchInput.value);
  };

  document.querySelectorAll('[data-search-open]').forEach((button) => button.addEventListener('click', openSearch));
  document.querySelectorAll('[data-search-close]').forEach((button) => button.addEventListener('click', closeSearch));
  searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => runSearch(searchInput.value), 70);
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      updateSearchActive(searchIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      updateSearchActive(searchIndex - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      searchResults.querySelectorAll('.search-result')[searchIndex]?.click();
    }
  });
  searchResults.addEventListener('click', (event) => {
    if (event.target.closest('.search-result')) closeSearch();
  });
  searchResults.addEventListener('mousemove', (event) => {
    const result = event.target.closest('.search-result');
    if (!result) return;
    const index = [...searchResults.querySelectorAll('.search-result')].indexOf(result);
    if (index >= 0 && index !== searchIndex) updateSearchActive(index);
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      }
      return;
    }
    const target = event.target;
    const typing = target instanceof HTMLElement && (
      target.matches('input, textarea, select') || target.isContentEditable
    );
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === '/' && !typing && searchModal.hidden) {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key !== 'Escape') return;
    if (!searchModal.hidden) closeSearch();
  });

  searchModal.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...searchModal.querySelectorAll('button, input, a[href]')]
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('hashchange', () => {
    if (location.hash) setActive(decodeURIComponent(location.hash.slice(1)));
  });
  if (location.hash) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (headings.some((heading) => heading.id === id)) setActive(id);
  }
})();
