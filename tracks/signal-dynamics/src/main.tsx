import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/book.css';
import { Coupling } from './chapters/Coupling';
import { chapters, href, num } from './chapters/content';
import { LimitCycle, PhasePlane } from './chapters/Flow';
import { Filters, Fourier } from './chapters/Signal';
import { Aperiodic, TimeFreq } from './chapters/Spectrum';
import { Overview } from './ui/Overview';

const scenes = [Fourier, Filters, TimeFreq, Aperiodic, Coupling, PhasePlane, LimitCycle];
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
    document.title = `${page ? chapters[page - 1].short : '专题导读'} · 信号处理、频谱与神经动力学`;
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
    function keys(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (drawer && event.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (drawer && side.current && event.key === 'Tab') {
        const targets = Array.from(side.current.querySelectorAll<HTMLElement>('button,a[href]'));
        const first = targets[0];
        const last = targets.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
        return;
      }
      const target = event.target as HTMLElement;
      if (target.closest?.('input,select,textarea,[contenteditable="true"]')) {
        return;
      }
      if (event.key.toLowerCase() === 't') {
        event.preventDefault();
        toggleTheme();
      }
      if (drawer) {
        return;
      }
      if (event.key === 'ArrowLeft' && page > 0) {
        event.preventDefault();
        location.hash = href(page - 1);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        location.hash = href(page === 7 ? 0 : page + 1);
      }
    }
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [page, toggleTheme, drawer, closeDrawer]);
  const chapter = chapters[page - 1];
  const Scene = scenes[page - 1];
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
          <a className="top-title" href={href(0)} aria-label="专题 IV · 信号处理、频谱与神经动力学">
            <span className="book-mark" aria-hidden="true" />
            <span>
              专题 IV <b>·</b> 信号与动力学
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
            <a className="companion-link" href="../../neural-signal/">
              神经信号与统计陷阱实验室 ↗
            </a>
          )}
        </aside>
        <main ref={main} tabIndex={-1} inert={mobile && drawer}>
          <div className="reader">
            {page === 0 ? (
              <Overview />
            ) : (
              <article className="chapter" key={page}>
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
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
const root = document.getElementById('root');
if (!root) {
  throw new Error('Missing book root');
}
createRoot(root).render(<App />);
