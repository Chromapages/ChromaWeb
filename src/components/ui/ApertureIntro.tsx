import styles from "./ApertureIntro.module.css";

// Run at parse time after the header, before hydration. No header on private
// routes, no artwork substitution for a custom CMS logo, no late takeover.
const reveal = `(() => {
  const stage = document.getElementById("cp-intro");
  const logo = document.querySelector('header nav a[href="/"] picture img');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!stage || !logo || reduced.matches || document.hidden || location.hash ||
      scrollY || document.activeElement !== document.body ||
      performance.getEntriesByType("paint").length || !Element.prototype.animate) return;

  const key = "chromapages_intro_seen";
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { return; }

  const mark = stage.querySelector("svg");
  const field = stage.firstElementChild;
  const markWidth = mark.getBoundingClientRect().width;
  if (!logo.offsetWidth || !markWidth || getComputedStyle(stage).visibility !== "hidden") return;

  // The symbol occupies x=5..65, y=17..77 in the 486 x 98 wordmark.
  function flight() {
    const box = logo.getBoundingClientRect();
    const viewport = stage.getBoundingClientRect();
    const unit = box.width / 486;
    const dx = box.left + 35 * unit - viewport.width / 2;
    const dy = box.top + 47 * unit - viewport.height / 2;
    const scale = 60 * unit / markWidth;
    const landing = "translate3d(" + dx + "px," + dy + "px,0) scale(" + scale + ")";
    return [
      {transform:"translate3d(0,0,0) scale(1)", easing:"cubic-bezier(.61,0,.22,1)"},
      {transform:landing, offset:.87}, {transform:landing}
    ];
  }
  const events = new AbortController();
  const tracks = [];
  let cutoff;
  let observer;
  function stop() {
    clearTimeout(cutoff);
    observer?.disconnect();
    events.abort();
    tracks.forEach(track => track.cancel());
  }
  function play(node, frames, duration, delay = 0, easing = "linear") {
    const track = node.animate(frames, {duration, delay, easing, fill: "both"});
    tracks.push(track);
    return track;
  }
  const options = {capture:true, passive:true, signal:events.signal};
  for (const type of ["pointerdown","keydown","focusin","wheel","touchstart","scroll","resize","pagehide","visibilitychange"]) {
    window.addEventListener(type, stop, options);
  }
  reduced.addEventListener("change", stop, options);
  // A backgrounded or stalled timeline must never keep the page covered.
  cutoff = setTimeout(stop, 1350);
  try {
    const ease = "cubic-bezier(.35,0,.16,1)";
    const draw = [{strokeDashoffset:1,opacity:0},{opacity:1,offset:.12},{strokeDashoffset:0,opacity:1}];
    play(mark.children[0], draw, 420, 30, ease);
    play(mark.children[1], draw, 450, 200, ease);
    const travel = play(mark, flight(), 420, 780);
    // Adding page content can introduce a scrollbar after the first measurement.
    if (window.ResizeObserver) {
      observer = new ResizeObserver(() => travel.effect.setKeyframes(flight()));
      observer.observe(stage);
    }
    play(field, [{opacity:1},{opacity:0}], 330, 870, ease);
    play(logo, [{opacity:0},{opacity:1}], 100, 1100);
    play(mark, [{opacity:1},{opacity:0}], 60, 1140);
    play(stage, [{visibility:"visible"},{visibility:"visible"}], 1200).onfinish = stop;
  } catch { stop(); }
})();`;

export function ApertureIntro() {
  return (
    <>
      <div id="cp-intro" className={styles.intro} aria-hidden="true">
        <div className={styles.field} />
        <svg viewBox="0 0 60 60" width="0" height="0" fill="none" strokeWidth="10" strokeLinecap="round" focusable="false">
          <path d="M42 5H11Q5 5 5 11V44" stroke="#22248b" pathLength="1" strokeDasharray="1 2" />
          <path d="M55 16V49Q55 55 49 55H16" stroke="#01628e" pathLength="1" strokeDasharray="1 2" />
        </svg>
      </div>
      <script id="cp-intro-start">{reveal}</script>
    </>
  );
}
