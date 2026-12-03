import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/book.css';
import { Conjugate } from './chapters/Conjugate';
import { chapters, href, num } from './chapters/content';
import { Evidence } from './chapters/Evidence';
import { Hierarchy } from './chapters/Hierarchy';
import { Maxent } from './chapters/Maxent';
import { Sampling } from './chapters/Sampling';
import { Validation } from './chapters/Validation';
import { Variational } from './chapters/Variational';
import { Overview } from './ui/Overview';

const scenes = [Maxent, Conjugate, Sampling, Variational, Hierarchy, Evidence, Validation];
const getRoute = () => chapters.findIndex((chapter) => location.hash === `#/${chapter.slug}`) + 1;
const key = 'interactive-labs-theme';
const initialTheme = () => {
  try {
    return localStorage.getItem(key) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};
document.documentElement.dataset.theme = initialTheme();
const online = window.location.protocol !== 'file:';
const embedded = new URLSearchParams(window.location.search).get('embed') === '1';
function ChapterPage({ page }: { page: number }) {
  const chapter = chapters[page - 1];
  const Scene = scenes[page - 1];
  return (
    <article className="chapter">
      <header className="intro">
        <div className="chapter-meta">
          <span className="chapter-pill">第 {num(page)} 章</span>
          <span>前置依赖：{chapter.prereq}</span>
        </div>
        <h1>{chapter.title}</h1>
        <p className="question">{chapter.question}</p>
        <div className="intro-copy">
          {chapter.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </header>
      <Scene />
      <section className="takeaway">
        <h2>带走一句话</h2>
        <p>{chapter.takeaway}</p>
      </section>
      <p className="bridge">{chapter.bridge}</p>
      <footer className="pagination">
        <a rel="prev" href={href(page - 1)}>
          <span>← 上一章</span>
          <strong>{page === 1 ? '专题路线图' : chapters[page - 2].short}</strong>
        </a>
        <a rel="next" href={href(page === 7 ? 0 : page + 1)}>
          <span>{page === 7 ? '返回路线图 →' : '下一章 →'}</span>
          <strong>{page === 7 ? '专题导读' : chapters[page].short}</strong>
        </a>
      </footer>
    </article>
  );
}
function App() {
  const [page, setPage] = useState(getRoute);
  const [theme, setTheme] = useState(initialTheme);
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 1023px)').matches);
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const side = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  const toggleTheme = useCallback(
    () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
    [],
  );
  const closeDrawer = useCallback(() => {
    setDrawer(false);
    menu.current?.focus();
  }, []);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(key, theme);
    } catch {
      /* Storage can be disabled by the browser. */
    }
  }, [theme]);
  useEffect(() => {
    const change = () => {
      setPage(getRoute());
      setDrawer(false);
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    };
    const query = matchMedia('(max-width: 1023px)');
    const resize = () => {
      setMobile(query.matches);
      setDrawer(false);
    };
    window.addEventListener('hashchange', change);
    query.addEventListener('change', resize);
    return () => {
      window.removeEventListener('hashchange', change);
      query.removeEventListener('change', resize);
    };
  }, []);
  useEffect(() => {
    document.title = `${page ? chapters[page - 1].short : '专题导读'} · 概率论、信息论与贝叶斯推断`;
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (!drawer || !mobile) {
      return;
    }
    side.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer, mobile]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) {
        return;
      }
      if (drawer && e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (drawer && e.key === 'Tab') {
        const targets = Array.from(side.current!.querySelectorAll<HTMLElement>('button,a[href]'));
        const first = targets[0];
        const last = targets.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      const element = e.target as HTMLElement;
      if (element.closest?.('input,select,textarea,[contenteditable="true"]')) {
        return;
      }
      if (drawer) {
        return;
      }
      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        toggleTheme();
      }
      if (e.key === 'ArrowLeft' && page > 0) {
        e.preventDefault();
        location.hash = href(page - 1);
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        location.hash = href(page === 7 ? 0 : page + 1);
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [page, toggleTheme, drawer, closeDrawer]);
  const visible = mobile ? drawer : !collapsed;
  return (
    <div className={`book ${visible ? 'with-sidebar' : 'without-sidebar'}`}>
      <header className="top">
        <div className="top-left">
          {online && !embedded && (
            <a className="hub-back" href="../../">
              ← 返回总览
            </a>
          )}
          <button
            type="button"
            ref={menu}
            className="icon-button menu"
            aria-label={visible ? '收起章节目录' : '展开章节目录'}
            aria-controls="contents"
            aria-expanded={visible}
            onClick={() => (mobile ? setDrawer(!drawer) : setCollapsed(!collapsed))}
          >
            <span aria-hidden="true">☰</span>
          </button>
          <a className="top-title" href={href(0)} aria-label="专题 II · 概率论、信息论与贝叶斯推断">
            <span className="book-mark" aria-hidden="true" />
            <span>
              专题 II <b>·</b> 概率与贝叶斯
            </span>
          </a>
        </div>
        <div className="top-right">
          <span className="progress">{page ? `第 ${num(page)} / 07 章` : '总览'}</span>
          <button
            type="button"
            className="icon-button theme"
            onClick={toggleTheme}
            aria-label="切换明暗主题（T）"
            title="切换主题（T）"
          >
            {theme === 'light' ? '☾' : '☀'}
          </button>
        </div>
      </header>
      <div className="layout">
        {mobile && drawer && (
          <button
            type="button"
            className="scrim"
            aria-label="关闭章节目录"
            tabIndex={-1}
            onClick={closeDrawer}
          />
        )}
        <aside
          id="contents"
          ref={side}
          hidden={!visible}
          {...(mobile && drawer ? { role: 'dialog', 'aria-modal': true } : {})}
          aria-label="章节目录"
        >
          <div className="side-heading">
            <span>本册目录</span>
            {mobile ? (
              <button
                type="button"
                className="icon-button"
                aria-label="关闭目录"
                onClick={closeDrawer}
              >
                ×
              </button>
            ) : (
              <span className="side-count">00 — 07</span>
            )}
          </div>
          <nav aria-label="章节">
            <a
              className="nav-overview"
              aria-current={page === 0 ? 'page' : undefined}
              href={href(0)}
              onClick={() => setDrawer(false)}
            >
              <span className="index">00</span>
              <span>专题路线图</span>
            </a>
            {chapters.map((chapter, i) => (
              <a
                key={chapter.slug}
                className="nav-chapter"
                href={href(i + 1)}
                aria-current={page === i + 1 ? 'page' : undefined}
                onClick={() => setDrawer(false)}
              >
                <span className="index">{num(i + 1)}</span>
                <span>
                  <strong>{chapter.short}</strong>
                  <small>{chapter.sub}</small>
                </span>
              </a>
            ))}
          </nav>
          {online && (
            <div className="companions">
              <a className="companion-link" href="../../info-prior/">
                信息论与先验沙盒 ↗
              </a>
              <a className="companion-link" href="../../mcmc/">
                贝叶斯 MCMC 实验室 ↗
              </a>
            </div>
          )}
        </aside>
        <main ref={main} tabIndex={-1} inert={mobile && drawer}>
          <div className="reader">
            {page === 0 ? <Overview /> : <ChapterPage key={page} page={page} />}
          </div>
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
