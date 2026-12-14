const panel = document.getElementById("guideEntry");
const days = [...panel.querySelectorAll("[data-entry-day]")];
const preview = panel.querySelector(".entry-example");
const hero = panel.querySelector(".entry-hero");
const result = panel.querySelector(".entry-example-result");
const headings = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const animator = window.gsap;
const plugin = window.ScrollTrigger;
function motionEnabled() { return Boolean(animator && !reduced.matches); }
function select(button) {
  const index = Number(button.dataset.entryDay);
  days.forEach(day => day.setAttribute("aria-pressed", String(day === button)));
  const off = button.hasAttribute("data-off");
  result.toggleAttribute("data-off", off);
  hero.dataset.entryScene = off ? "off" : "work";
  result.querySelector("#entryStatus").textContent = index >= 5 ? "Folga" : "Trabalho";
  result.querySelector("#entryDate").textContent = headings[index] + ", dia " + (19 + index);
  if (!motionEnabled()) return;
  animator.killTweensOf(days);
  animator.set(days, { clearProps: "transform" });
  animator.to(button, {
    keyframes: [
      { y: -7, scale: 1.04, duration: .17, ease: "power2.out" },
      { y: 1, scale: .98, duration: .12, ease: "power1.inOut" },
      { y: 0, scale: 1, duration: .16, ease: "power2.out" }
    ], overwrite: true, clearProps: "transform"
  });
  animator.fromTo(result, { y: 4, opacity: .72 }, { y: 0, opacity: 1, duration: .22, overwrite: true, clearProps: "transform,opacity" });
}
days.forEach(button => button.addEventListener("click", () => select(button)));
panel.querySelector("#entryExplore").addEventListener("click", () => {
  preview.scrollIntoView({ block: "nearest", behavior: reduced.matches ? "instant" : "smooth" });
  preview.querySelector("h3").focus({preventScroll:true});
  select(days[5]);
});
const path = panel.querySelector(".entry-path");
const clip = path.querySelector(".entry-date-clip");
const desktop = matchMedia("(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)");
let storyContext;
if (animator && plugin) animator.registerPlugin(plugin);
function syncStory() {
  if (panel.closest("[hidden]") || !desktop.matches || !animator || !plugin) {
    storyContext?.revert();
    storyContext = undefined;
    path.classList.remove("is-story");
    return;
  }
  if (storyContext) return;
  path.classList.add("is-story");
  const stage = path.querySelector(".entry-stage");
  const chapters = path.querySelector(".entry-step-grid");
  const photos = [...stage.querySelectorAll(".entry-stage-photo")];
  const counter = stage.querySelector(".entry-stage-caption span");
  counter.textContent = "01 / 03";
  storyContext = animator.context(() => {
    plugin.create({
      trigger: chapters, pin: stage, pinSpacing: false, start: "top top+=100",
      end: () => "+=" + Math.max(1, chapters.offsetHeight - stage.offsetHeight),
      invalidateOnRefresh: true
    });
    const setChapter = (index) => {
      counter.textContent = "0" + (index + 1) + " / 03";
      animator.to(photos, { opacity: (i) => i === index ? 1 : 0, duration: .42, overwrite: true });
    };
    [...chapters.children].forEach((step, index) => {
      plugin.create({ trigger: step, start: "top 63%", end: "bottom 63%", onEnter: () => setChapter(index), onEnterBack: () => setChapter(index) });
    });
  }, path);
}
let scheduled;
function scheduleStory() {
  cancelAnimationFrame(scheduled);
  scheduled = requestAnimationFrame(syncStory);
}
new MutationObserver(scheduleStory).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
new MutationObserver(scheduleStory).observe(document.getElementById("simulador"), { attributes: true, attributeFilter: ["hidden"] });
desktop.addEventListener("change", scheduleStory);
scheduleStory();
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || reduced.matches) return;
    clip.classList.add("is-playing");
    observer.disconnect();
  }, { threshold: .55 });
  observer.observe(clip);
}
panel.querySelector("#guideConfigure").addEventListener("click", () => {
  requestAnimationFrame(() => {
    const title = document.querySelector("#guideModels h2");
    if (!title || title.closest("[hidden]")) return;
    title.tabIndex = -1;
    title.focus();
  });
});
if (animator) {
  let shown = false;
  const revealSaved = () => {
    const manage = document.querySelector("#scalesScreen");
    if (!manage || manage.hidden) { shown = false; return; }
    if (shown || !motionEnabled()) return;
    shown = true;
    animator.from(manage.querySelectorAll(".desk-active, .desk-collection, .desk-create-guide"), { y: 12, opacity: .72, duration: .38, stagger: .064, clearProps: "transform,opacity" });
  };
  requestAnimationFrame(revealSaved);
  addEventListener("hashchange", () => requestAnimationFrame(revealSaved));
}
