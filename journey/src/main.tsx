import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/outfit';
import { Film } from './film';
import { cameraProgress, Gallery } from './gallery';
import { Sound } from './sound';
import { asset, chapterAt, chapters, clamp, DIVE, ease, END, FINALE, getChapter, getCredit, RESET, RETURN } from './story';
import './style.css';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const span = () => document.documentElement.scrollHeight - innerHeight;
const readPreference = () => {
  try { return localStorage.getItem('kohima-sound') === 'on'; } catch { return false; }
};
const savePreference = (value: boolean) => {
  try { localStorage.setItem('kohima-sound', value ? 'on' : 'off'); } catch { /* Optional preference. */ }
};

function SoundButton({ active, toggle }: { active: boolean; toggle: () => void }) {
  return <button type="button" className="sound code" onClick={toggle} aria-pressed={active}
    aria-label={active ? 'Mute sound' : 'Enable sound'}>
    <span className="wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
    <span>Sound <b>[{active ? 'on' : 'off'}]</b></span>
  </button>;
}

function Notes({ index, close }: { index: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const entry = index < 0;
  const chapter = chapterAt(index);
  const photo = entry ? 'city' : chapter.photo;
  const credit = getCredit(photo);
  useEffect(() => {
    const modal = ref.current;
    modal?.showModal();
    return () => { modal?.close(); };
  }, []);
  return <dialog ref={ref} className="notes" aria-labelledby="notes-title" onCancel={event => {
    event.preventDefault();
    close();
  }}>
    <div className="notes-inner">
      <header className="notes-bar">
        <span className="code">Kohima · Field notes</span>
        <button type="button" className="plain code" autoFocus onClick={close}>Close <span>[Esc]</span></button>
      </header>
      <div className="notes-grid">
        <figure>
          <img src={asset(`stills/${photo}.webp`)} alt={credit.alt} />
          <figcaption className="code">Photograph by <a href={credit.source} target="_blank" rel="noreferrer">{credit.author}</a> · <a href={credit.license} target="_blank" rel="noreferrer">License</a></figcaption>
        </figure>
        <article>
          <p className="eyebrow code">{entry ? 'Nagaland, India' : `${chapter.numeral}/III · ${chapter.theme}`}</p>
          <h2 id="notes-title">{entry ? 'Kohima' : chapter.title}</h2>
          <p className="notes-location">{entry ? 'Sunrise over Kohima' : chapter.place}</p>
          {entry ? <>
            <p>At sunrise, Kohima’s rooftops emerge while the hills beyond are still in shadow. This view opens and closes the journey.</p>
            <p>Beyond the city, Dzükou Valley, Khonoma and Kisama offer different ways to spend time in the landscape and meet the people who live here.</p>
          </> : chapter.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <a className="code reference" href="https://kohima.nic.in/places-of-interest/" rel="noreferrer" target="_blank">Kohima district reference</a>
          <details>
            <summary className="code">Additional image and sound credits</summary>
            <ul>
              {(['city', 'valley', 'valley-trail', 'khonoma', 'weaving', 'city-close', 'rengma', 'cemetery', 'city-street', 'dusk-city', 'kisama'] as const).map(id => {
                const item = getCredit(id);
                return <li key={id}><a href={item.source} rel="noreferrer" target="_blank">{item.author} · {item.title}</a>  (<a href={item.license} rel="noreferrer" target="_blank">license</a>. {id === 'dusk-city' ? 'Resized, cropped and colour-graded.' : 'Resized and reframed.'})</li>;
              })}
              <li>Kohima identity and sonic logo · Krish Gupta.</li>
              <li>Ambient beds · synthesized for this experience.</li>
            </ul>
          </details>
        </article>
      </div>
    </div>
  </dialog>;
}

function App() {
  const [entered, setEntered] = useState(false);
  const [loading, setLoading] = useState(0);
  const [sound, setSound] = useState(false);
  const [notes, setNotes] = useState<number | null>(null);
  const [reduced, setReduced] = useState(motion.matches);
  const [fallback, setFallback] = useState(false);
  const [time, setTime] = useState(0);
  const sceneCanvas = useRef<HTMLCanvasElement>(null);
  const filmCanvas = useRef<HTMLCanvasElement>(null);
  const fieldNotesButton = useRef<HTMLButtonElement>(null);
  const opening = useRef<HTMLElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  const soundEngine = useRef<Sound | null>(null);
  const film = useRef<Film | null>(null);
  const gallery = useRef<Gallery | null>(null);
  const playhead = useRef(0);
  const loadingTarget = useRef(0);
  const noteOpen = notes !== null;

  const index = getChapter(time);
  const chapter = chapterAt(index);
  const inFilm = time >= DIVE && time < RETURN;
  const finale = time >= FINALE && time < 57.4;
  const intro = time < 6.15 || time >= 58.05;
  const flight = cameraProgress(time);
  const rhythm = clamp((time - chapter.start) / (chapter.end - chapter.start));
  const lineIndex = Math.min(3, Math.floor(rhythm * 4));
  const line = chapter.lines[lineIndex];
  const artworkIndex = time >= DIVE ? index : -1;
  const artwork = artworkIndex < 0 ? 'city' : chapter.thumbnail;
  const responsiveFallback = fallback || reduced;

  useEffect(() => {
    history.scrollRestoration = 'manual';
    scrollTo(0, 0);
    const handler = () => setReduced(motion.matches);
    motion.addEventListener('change', handler);
    return () => motion.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!filmCanvas.current) return;
    const format = new URLSearchParams(location.search).get('film');
    const hd = format === '1080' || (format !== '720' && innerWidth >= 1280 && navigator.hardwareConcurrency >= 4);
    const media = new Film(filmCanvas.current, hd);
    film.current = media;
    let live = true;
    void media.prime(progress => {
      if (live) loadingTarget.current = progress * 100;
    });
    const start = performance.now();
    let raf = 0;
    const loader = (stamp: number) => {
      if (!live) return;
      const value = Math.floor(Math.min(100, ((stamp - start) / 1030) * 100, loadingTarget.current));
      setLoading(value);
      if (value < 100) raf = requestAnimationFrame(loader);
    };
    raf = requestAnimationFrame(loader);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      media.dispose();
    };
  }, []);

  useEffect(() => {
    const canvas = sceneCanvas.current;
    const media = film.current;
    if (!canvas || !media || reduced) return;
    try {
      const room = new Gallery(canvas, media.canvas, reduced, () => setFallback(true));
      gallery.current = room;
      media.onFrame = room.markFrame;
      setFallback(false);
      addEventListener('resize', room.size);
      return () => {
        removeEventListener('resize', room.size);
        media.onFrame = () => {};
        gallery.current = null;
        room.dispose();
      };
    } catch {
      setFallback(true);
    }
  }, [reduced]);

  useEffect(() => {
    if (!entered) return;
    const body = document.body;
    body.classList.add('entered');
    opening.current?.focus({ preventScroll: true });
    return () => body.classList.remove('entered');
  }, [entered]);

  useEffect(() => {
    if (!entered || noteOpen) return;
    let raf = 0;
    let previous = performance.now();
    const render = (stamp: number) => {
      const duration = Math.min(48, stamp - previous);
      previous = stamp;
      const maximum = span();
      const destination = maximum > 0 ? clamp(scrollY / maximum) * END : 0;
      let current = playhead.current;
      const lag = reduced ? 1 : 1 - Math.exp(-duration / 67);
      current = Math.abs(current - destination) < 0.028 ? destination : current + (destination - current) * lag;
      if (current >= END - 0.028 && destination >= END - 0.028) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        current = 0;
      }
      playhead.current = current;
      const room = gallery.current;
      if (room) room.time = current;
      film.current?.update(current, reduced);
      soundEngine.current?.update(current);
      const tick = Math.round(current * 240) / 240;
      setTime(previousTime => previousTime === tick ? previousTime : tick);
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [entered, noteOpen, reduced]);

  useEffect(() => {
    if (!entered || reduced || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const dot = pointer.current;
    if (!dot) return;
    const onPointer = (event: PointerEvent) => {
      dot.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
      dot.dataset.visible = 'true';
      dot.dataset.target = String(event.target instanceof Element && Boolean(event.target.closest('button,a,summary')));
    };
    const hide = () => { dot.dataset.visible = 'false'; };
    window.addEventListener('pointermove', onPointer);
    document.documentElement.addEventListener('pointerleave', hide);
    return () => {
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', hide);
    };
  }, [entered, reduced]);

  async function changeSound(next: boolean) {
    soundEngine.current ??= new Sound();
    const active = await soundEngine.current.toggle(next);
    setSound(active);
    savePreference(active);
  }

  function enter() {
    if (!sound && readPreference()) void changeSound(true);
    setEntered(true);
  }

  function seek(next: number) {
    playhead.current = next;
    if (gallery.current) gallery.current.time = next;
    film.current?.update(next, reduced);
    window.scrollTo({ top: Math.round((next / END) * span()), behavior: 'instant' });
    setTime(next);
  }

  const captionsVisible = inFilm || (time >= 42.6 && time < 43.6);
  const galleryFade = intro ? 1 - ease(3.8, 6.15, time) + ease(58.05, 60.68, time) : 0;
  const captionFade = Math.min(ease(DIVE - 0.15, DIVE + 0.50, time), 1 - ease(42.7, 43.5, time));
  const finaleFade = ease(FINALE - 0.1, FINALE + 0.84, time) * (1 - ease(RESET + 0.46, 57.4, time));

  return <>
    <div className="scroll-track" aria-hidden="true" />
    <main className="stage" id="experience" tabIndex={-1} ref={opening} data-fallback={responsiveFallback}
      data-entered={entered} data-film={inFilm} data-act={finale ? 'finale' : inFilm ? 'chapter' : 'gallery'}>
      <div className="stage-background" aria-hidden="true">
        <canvas className="webgl" ref={sceneCanvas} />
        <div className="fallback-room" style={{ opacity: 1 - flight }}>
          <div className="wall-panel" /><div className="fallback-floor" />
        </div>
        <div className="fallback-art" data-full={reduced ? inFilm : flight > 0.999}
          style={{ '--flight': reduced ? Number(inFilm) : flight } as React.CSSProperties}>
          <canvas ref={filmCanvas} />
        </div>
        <div className="vignette" style={{ opacity: inFilm ? 0.72 : 1 }} />
        <div className="grain" />
      </div>
      {entered && <div className="interface" inert={noteOpen}>
        <header className="topbar">
          <button className="identity plain" type="button" onClick={() => seek(0)} aria-label="Back to the Kohima gallery">
            <img src={asset('kohima-lockup.webp')} alt="" />
          </button>
          {location.protocol === 'file:'
            ? <p className="header-location code">Nagaland, India</p>
            : <a className="header-location guide-link code" href="../">Visitor guide</a>}
          <SoundButton active={sound} toggle={() => { void changeSound(!sound); }} />
        </header>
        {intro && <div className="intro" style={{ opacity: clamp(galleryFade) }}>
          <p className="eyebrow code">Kohima, Nagaland, India</p>
          <h1 className="campaign"><img src={asset('campaign-lettering.svg')} alt="Beyond the Hills" /></h1>
          <p className="intro-deck">Three journeys. One destination.<br />A world beyond the familiar.</p>
        </div>}
        {captionsVisible && <div className="caption" style={{ opacity: captionFade }}>
          <p className="eyebrow code">{chapter.numeral}/III · {chapter.theme}</p>
          <h2>{chapter.title}</h2>
          <p className="line" key={line}>{line}</p>
        </div>}
        {finale && <div className="closing" style={{ opacity: finaleFade }}>
          <p className="eyebrow code">Kohima, Nagaland, India</p>
          <h2>There’s more on<br />the other side.</h2>
          <p>Kohima — Beyond the Hills.</p>
          <button type="button" className="outline code" onClick={() => seek(0)}><span>Watch again</span><span aria-hidden="true">↻</span></button>
        </div>}
        <div className="right-controls">
          <button className="field-notes plain" type="button" ref={fieldNotesButton} onClick={() => setNotes(artworkIndex)}>
            <img src={asset(`stills/${artwork}.webp`)} alt="" />
            <span><small className="code">Field notes</small><strong>{artworkIndex < 0 ? 'Kohima' : chapter.place}</strong></span>
            <i aria-hidden="true">+</i>
          </button>
          {intro && <div className="scroll-prompt code" style={{ opacity: clamp(galleryFade) }}>
            <span aria-hidden="true">↓</span> Scroll to step inside.
          </div>}
        </div>
        <footer className="bottom">
          <nav aria-label="Journey chapters" className="rail">
            {chapters.map((item, i) => {
              const active = i === index && time >= DIVE;
              const progress = clamp((time - item.start) / (item.end - item.start));
              return <button type="button" className="chapter-button plain" key={item.title}
                aria-label={`${item.title}, ${item.theme}, ${item.place}`}
                aria-current={active ? 'step' : undefined} onClick={() => seek(item.start + 0.82)}>
                <span className="chapter-preview">
                  <img src={asset(`stills/${item.thumbnail}.webp`)} alt="" />
                  <span className="rail-numeral code">{item.numeral}</span>
                </span>
                <span className="rail-label">
                  <small className="code">{item.theme}</small>
                  <strong>{item.title}</strong>
                </span>
                <span className="progress-line" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></span>
              </button>;
            })}
          </nav>
          <div className="overall" aria-hidden="true">
            <span className="overall-place code">{inFilm ? chapter.place : time >= RETURN && time < RESET ? 'Kohima · Evening' : 'Kohima · Gallery'}</span>
            <span className="overall-line"><i style={{ width: `${100 * time / END}%` }} /></span>
            <span className="code">{String(Math.round(100 * time / END)).padStart(2, '0')}%</span>
          </div>
        </footer>
      </div>}
      {!entered && <section className="preloader" aria-label="Enter Beyond the Hills">
        <div className="loader-top code">
          {location.protocol === 'file:' ? 'Kohima, Nagaland, India' : <a className="guide-link" href="../" aria-label="Back to the Kohima visitor guide">Kohima, Nagaland, India</a>}
        </div>
        <div className="loader-center">
          <h1 className="campaign"><img src={asset('campaign-lettering.svg')} alt="Beyond the Hills" /></h1>
          <div className="loader-frame" data-ready={loading === 100}>
            {loading < 100 ? <div className="counter code" role="progressbar" aria-label="Preparing the gallery" aria-valuenow={loading}>
              <span>{loading < 34 ? 'Discovering' : loading < 68 ? 'Exploring' : 'Belonging'}</span>
              <span>{String(loading).padStart(3, '0')}</span>
              <i style={{ width: `${loading}%` }} />
            </div> : <button type="button" className="loader-enter code" onClick={enter}><span>Enter</span><span aria-hidden="true">↵</span></button>}
          </div>
        </div>
        <div className="loader-bottom">
          <p className="code">Best on a large screen. Scroll slowly.</p>
          <SoundButton active={sound} toggle={() => { void changeSound(!sound); }} />
        </div>
      </section>}
      {notes !== null && <Notes index={notes} close={() => {
        setNotes(null);
        requestAnimationFrame(() => fieldNotesButton.current?.focus());
      }} />}
      <div className="cursor" ref={pointer} aria-hidden="true"><span /></div>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
