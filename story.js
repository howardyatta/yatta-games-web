// Scroll-driven animation. Everything is a pure function of scroll position, so it
// runs backwards as well as forwards and never gets out of step.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;

  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const story = $('.story'), stage = $('.stage'), phone = $('.phone');
  const headline = $('.headline'), prompt = $('.prompt');
  const lockup = $('.lockup'), lockupAll = $('.lockup-all'), games = $('.lockup-games'), cross = $('.lockup-cross');
  const slot = $('.icon-slot'), icon = $('.app-icon'), facePhone = $('.face-phone'), faceIcon = $('.face-icon');
  const steps = all('.step'), bits = all('.confetti i'), confetti = $('.confetti');
  const scene = $('.scene'), cards = all('.card'), contact = $('.contact');

  const HEADER = 64;
  const GAMES_AT = 0.8; // where the Games link lands: Boba Trucks fully revealed

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const mix = (a, b, t) => a + (b - a) * t;
  // eased 0..1 as p travels from a to b
  const seg = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

  let m = {};

  function pageTop(el) {
    let y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }

  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const upright = Math.min(h * 0.64, (w * 0.72) / 0.485, 640);
    const headH = headline.offsetHeight;
    const gap = Math.min(40, h * 0.05);
    const room = h - HEADER - headH - gap * 2 - 16;
    const sideways = Math.max(160, Math.min(w - 40, 860, room / 0.485));
    const len = Math.max(upright, sideways);
    phone.style.setProperty('--len', len + 'px');

    const short = sideways * 0.485;
    const top = HEADER + Math.max(8, (h - HEADER - headH - gap - short) / 2);
    headline.style.top = top + 'px';
    const phoneY = top + headH + gap + short / 2;

    // where the icon sits inside the sideways phone, relative to its final slot
    let sx = 0, sy = 0;
    for (let el = slot; el !== stage; el = el.offsetParent) { sx += el.offsetLeft; sy += el.offsetTop; }
    const size = slot.offsetWidth;

    m = {
      w, h, len, upright, sideways, phoneY,
      dist: story.offsetHeight - h, storyTop: pageTop(story),
      iconDx: w / 2 - (sx + size / 2),
      iconDy: phoneY + short * 0.1 - (sy + size / 2),
      iconScale: (short * 0.56) / size,
      sceneTop: pageTop(scene), sceneH: scene.offsetHeight,
      cardTops: cards.map(pageTop), contactTop: pageTop(contact),
    };
    $('.story-anchor').style.top = (m.dist * GAMES_AT + 80) + 'px'; // 80 = scroll-padding-top
    draw();
  }

  function draw() {
    const y = window.scrollY;
    const p = clamp((y - m.storyTop) / m.dist);

    // 1. upright phone, then 2. it turns to landscape
    const turn = seg(p, 0.05, 0.26);
    const leave = seg(p, 0.46, 0.6);
    const scale = mix(m.upright, m.sideways, turn) / m.len * mix(1, 0.7, leave);
    const py = mix(HEADER + (m.h - HEADER) * 0.45, m.phoneY, turn) + leave * m.h * 0.5;
    phone.style.transform =
      `translate(-50%, -50%) translateY(${py - m.h / 2}px) rotate(${-90 * turn}deg) scale(${scale})`;
    phone.style.opacity = 1 - seg(p, 0.5, 0.6);

    prompt.style.opacity = 1 - seg(p, 0.01, 0.06);
    // the logo stays upright while the phone turns around it
    lockup.style.setProperty('--k', 1 - turn);

    // "YATTA+ GAMES" -> "YATTA GAMES+": the cross hops onto each letter of GAMES,
    // settles at the end, then the glow behind the phone starts to pulse
    const H0 = 0.27, H1 = 0.42, hop = seg(p, H0, H1);
    lockupAll.style.transform = `translateX(${mix(20, 0, hop)}px)`;
    const gx = mix(585, 555, hop);
    games.style.transform = `translateX(${gx}px)`;
    // landing spots as cross offsets: where it starts, on top of G A M E S, its final place
    const spots = [[0, 0], ...[30, 132, 242, 348, 450].map((c) => [gx + c - 521.5, -40]), [570, 0]];
    const t = clamp((p - H0) / (H1 - H0)) * (spots.length - 1);
    const i = Math.min(spots.length - 2, Math.floor(t)), f = seg(t - i, 0, 1);
    const [ax, ay] = spots[i], [bx, by] = spots[i + 1];
    cross.style.transform =
      `translate(${mix(ax, bx, f)}px, ${mix(ay, by, f) - Math.sin(f * Math.PI) * 34}px) rotate(${(i + f) * 90}deg)`;
    phone.classList.toggle('glow', p > H1 && p < 0.6);

    const headIn = seg(p, 0.2, 0.3), headOut = seg(p, 0.45, 0.53);
    headline.style.opacity = headIn * (1 - headOut);
    headline.style.transform = `translateY(${(1 - headIn) * 40 - headOut * 80}px) scale(${mix(0.9, 1, headIn)})`;

    // 3. the icon pops up on the phone as a circle, then flies out and squares off
    const pop = seg(p, 0.25, 0.32), fly = seg(p, 0.46, 0.62);
    const arc = Math.sin(fly * Math.PI);
    icon.style.opacity = pop;
    icon.style.transform =
      `translate(${m.iconDx * (1 - fly)}px, ${m.iconDy * (1 - fly) - arc * m.h * 0.06}px)` +
      ` rotate(${arc * -14}deg) scale(${mix(m.iconScale * mix(0.4, 1, pop), 1, fly)})`;
    icon.style.borderRadius = mix(50, 23, fly) + '%';
    // clean cut between expressions, hidden by a little bounce
    const swap = p >= 0.585 ? 1 : 0;
    const bounce = 1 + Math.sin(seg(p, 0.56, 0.61) * Math.PI) * 0.08;
    facePhone.style.opacity = 1 - swap;
    faceIcon.style.opacity = swap;
    facePhone.style.scale = faceIcon.style.scale = bounce;

    // 4. name, line, status, then the hint of more to come
    const at = [0.6, 0.65, 0.69, 0.83];
    steps.forEach((el, i) => {
      const t = seg(p, at[i], at[i] + 0.07);
      el.style.opacity = t;
      el.style.transform = `translateY(${(1 - t) * 44}px) scale(${mix(0.92, 1, t)})`;
    });

    confetti.style.opacity = seg(p, 0.06, 0.2);
    bits.forEach((el, i) => {
      const dir = i % 2 ? 1 : -1;
      el.style.transform = `translateY(${dir * (0.5 - p) * m.h * (0.12 + i * 0.03)}px) rotate(${dir * p * 260}deg)`;
      el.style.borderRadius = mix(50, 24, (Math.sin(p * 9 + i) + 1) / 2) + '%';
    });

    // rest of the page
    const rise = (top, range) => seg(y + m.h, top, top + range);
    const s = rise(m.sceneTop, Math.min(m.sceneH, m.h * 0.6));
    scene.style.transform = `scale(${mix(0.72, 1, s)})`;
    scene.style.borderRadius = mix(140, 28, s) + 'px';
    cards.forEach((el, i) => {
      const t = rise(m.cardTops[i] + (i % 4) * 40, m.h * 0.35);
      el.style.opacity = t;
      el.style.translate = `0 ${(1 - t) * 90}px`;
      el.style.rotate = `${(1 - t) * (i % 2 ? 9 : -9)}deg`;
      el.style.borderRadius = mix(110, 28, t) + 'px';
    });
    const c = rise(m.contactTop, m.h * 0.3);
    contact.style.transform = `scale(${mix(0.85, 1, c)})`;
    contact.style.borderRadius = mix(120, 36, c) + 'px';
  }

  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }, { passive: true });
  addEventListener('resize', measure);
  addEventListener('load', () => {
    measure();
    // the Games anchor only has its real position now, so honour a direct #games link
    if (location.hash === '#games') $('#games').scrollIntoView({ behavior: 'instant' });
  });
  measure();
})();
