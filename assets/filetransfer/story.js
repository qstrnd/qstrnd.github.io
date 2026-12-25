// The app's "How It Works" story, drawn with HTML. The timeline is the one the
// app uses (StoryPose.swift): same times, same positions, in a 390 × 440 scene.
{
  const root = document.getElementById('story');
  const text = JSON.parse(document.getElementById('story-text').textContent);
  const chapters = [[0, 4.6, 4.55], [4.6, 10.4, 7.7], [10.4, 18.4, 18.2], [18.4, 29.9, 29.8]]; // start, end, still
  const browser = 18.4;

  // Timing curves
  const clamp = x => Math.min(Math.max(x, 0), 1);
  const linear = (t, s, d) => clamp((t - s) / d);
  const out = (t, s, d = 0.5) => 1 - (1 - linear(t, s, d)) ** 3;
  const ease = x => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const inOut = (t, s, d) => ease(linear(t, s, d));
  const spring = (t, s, d = 0.7) => {
    const x = linear(t, s, d);
    return x <= 0 || x >= 1 ? x : 1 - Math.exp(-6.5 * x) * Math.cos(8.5 * x);
  };
  const press = (t, tap) => Math.sin(Math.PI * linear(t, tap - 0.12, 0.34));

  // Pictures
  const svg = (body, size = 16) => `<svg class="um" viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const icon = {
    paste: s => svg('<path d="M6 4V2.5h7.5v8.500H12"/><rect x="2.500" y="5" width="8" height="8.500" rx="1.500" fill="currentColor"/>', s),
    file: s => svg('<path d="M4 1.800h4.800L12.500 5.500V14.200H4z" fill="currentColor"/>', s),
    photo: s => svg('<rect x="1.500" y="2.800" width="13" height="10.400" rx="2"/><path d="M2 11.500 6 7.500l3 3 2-1.800 3 2.800"/><circle cx="10.600" cy="5.900" r=".6" fill="currentColor"/>', s),
    text: s => svg('<path d="M3.500 2.500h9a2 2 0 0 1 2 2v4.500a2 2 0 0 1-2 2H7.500l-3.300 3V11h-.7a2 2 0 0 1-2-2V4.500a2 2 0 0 1 2-2z" fill="currentColor"/>', s),
    code: s => svg('<rect x="2" y="2" width="4.500" height="4.500"/><rect x="9.500" y="2" width="4.500" height="4.500"/><rect x="2" y="9.500" width="4.500" height="4.500"/><path d="M10 10h.1M13.500 13.500h.1M13.500 10h.1M10 13.500h.1"/>', s),
    more: s => svg('<path d="M3 8h.1M8 8h.1M13 8h.1" stroke-width="2.600"/>', s),
    globe: s => svg('<circle cx="8" cy="8" r="6.300"/><ellipse cx="8" cy="8" rx="2.700" ry="6.300"/><path d="M2 8h12"/>', s),
    down: s => svg('<path d="M8 2v8M4.500 7 8 10.500 11.500 7M3.500 14h9"/>', s),
    up: s => svg('<path d="M8 14V2.500M3.500 7 8 2.500 12.500 7"/>', s),
  };
  const photo = (w, h) => `<svg class="photo" viewBox="0 0 120 80" preserveAspectRatio="none" width="${w}" height="${h}"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#302e78"/><stop offset="1" stop-color="#6b54a8"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h120v80H0z"/><circle cx="87" cy="21" r="10" fill="#f2f0ff"/><path fill="#244261" d="M0 52C40 36 80 66 120 48V80H0z"/><path fill="#122138" d="M0 68C40 54 80 76 120 62V80H0z"/></svg>`;
  const file = `<div class="file glass"><span style="color:#0a84ff">${icon.file(18)}</span><i><b style="width:46px"></b><b style="width:28px"></b></i></div>`;
  const message = '<div class="message"><span class="um">👋😊</span></div>';
  const qr = size => {
    // A pattern that looks like a code and leads nowhere.
    let cells = '', seed = 7;
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const corner = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!corner && (seed >>> 16) & 1) cells += `M${x} ${y}h1.050v1.050h-1.050z`;
    }
    const eye = (x, y) => `<path fill="#000" fill-rule="evenodd" d="M${x} ${y}h7v7h-7zm1 1v5h5v-5z"/><path fill="#000" d="M${x + 2} ${y + 2}h3v3h-3z"/>`;
    return `<svg class="qr um" viewBox="-1.500 -1.500 24 24" width="${size}" height="${size}"><rect x="-1.500" y="-1.500" width="24" height="24" rx="1.800" fill="#fff"/><path fill="#000" d="${cells}"/>${eye(0, 0)}${eye(14, 0)}${eye(0, 14)}</svg>`;
  };
  const phonePicture = (size, body, screen, island) => {
    const h = size * 0.56, w = h * 0.54;
    return `<div class="tiny" style="width:${w}px;height:${h}px;border-radius:${w * 0.24}px;background:${body}"><i style="inset:${w * 0.08}px;border-radius:${w * 0.17}px;background:linear-gradient(${screen})"></i><b style="width:${w * (island ? 0.32 : 0.12)}px;height:${w * 0.12}px;top:${w * 0.17}px"></b></div>`;
  };
  const picture = (device, size) => ({
    me: `<span class="um" style="font-size:${size * 0.5}px;line-height:1">🦊</span>`,
    iphone: phonePicture(size, '#1b1c20', '#0a84ff,#7cbcff', true),
    android: phonePicture(size, '#8e8e93', '#ff9500,#ffc77d', false),
    mac: `<div class="stack"><i style="width:${size * 0.5}px;height:${size * 0.33}px;background:linear-gradient(#30b0c7,#92d5e1)"></i><b style="width:${size * 0.64}px;height:3px;border-radius:0 0 3px 3px"></b></div>`,
    pc: `<div class="stack"><i style="width:${size * 0.56}px;height:${size * 0.36}px;background:linear-gradient(#5856d6,#a9a8ea)"></i><b style="width:5px;height:4px"></b><b style="width:14px;height:2px;border-radius:2px"></b></div>`,
  })[device];

  // The scene. `at` puts something's centre on a point.
  const at = (x, y, body, name = '') => `<div class="at" data-n="${name}" style="left:${x}px;top:${y}px">${body}</div>`;
  const label = device => `<span class="name um">${text[device]}</span>`;
  const badge = (body, size, name = '') => `<div class="badge glass" data-n="${name}" style="width:${size}px;height:${size}px">${body}</div>`;
  const shares = [['paste', '#5e5ce6'], ['file', '#0a84ff'], ['photo', '#ff2d55'], ['text', '#34c759']];
  const shareX = [26.75, 66.25, 105.75, 145.25];
  const phone = (id, owner, devices, inside, front) => `<div class="phone" data-n="${id}"><div class="screen">
    ${[0, 1, 2].map(i => at(86, 88, '<i class="ring"></i>', `${id}ring${i}`)).join('')}
    ${at(86, 88, `<div class="me glass">${picture(owner, 62)}</div>`)}
    ${at(86, 131, `<span class="soft">${label(owner)}</span>`)}
    ${at(112, 111, badge(icon.code(12), 23, `${id}code`))}
    ${at(150, 39, `<span class="ink">${badge(icon.more(12), 22)}</span>`)}
    ${devices.map(d => at(0, 0, `<div class="bubble glass"><i class="on" data-n="${id}${d}on"></i><div data-n="${id}${d}pic">${picture(d, 54)}</div><i class="wait" data-n="${id}${d}wait"></i>${d === 'android' || d === 'pc' ? `<div class="web">${badge(icon.globe(11), 18)}</div>` : ''}<div class="under">${label(d)}</div></div>`, id + d)).join('')}
    <div class="curtain" data-n="${id}curtain"><i class="grip"></i>
      <div data-n="${id}shares">${shares.map(([name, color], i) => at(shareX[i], 42, `<div class="share" style="color:${color}">${icon[name](16)}</div>`, `${id}share${i}`)).join('')}</div>
      <i class="rule"></i>${inside}</div>
    ${front}</div><i class="island"></i></div>`;
  const received = (name, body) => `<div class="received" data-n="${name}"><div class="from glass"><span class="um">🦊</span></div>${body}</div>`;

  root.innerHTML = `<div class="stage"><div class="scene" data-n="scene">
    ${[0, 1, 2, 3].map(i => at(0, 0, '<i class="wave"></i>', `wave${i}`)).join('')}
    ${phone('other', 'iphone', ['me', 'mac'],
      received('gotPhoto', photo(100, 66)) + received('gotFile', file) + received('gotText', message),
      `<i class="dim" data-n="dim"></i>${at(86, 174, `<div class="request glass">${picture('me', 58)}<strong class="um">${text.request}</strong><div><span class="no"><span class="um">${text.decline}</span></span><span class="yes" data-n="accept"><span class="um">${text.accept}</span></span></div></div>`, 'request')}`)}
    <div class="phone android" data-n="android"><div class="screen">
      <div class="camera">${at(86, 146, qr(88), 'cameraCode')}
        ${at(86, 146, '<svg viewBox="-3 -3 114 114" width="114" height="114" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"><path d="M24 0H11Q0 0 0 11V24M84 0h13q11 0 11 11V24M108 84v13q0 11-11 11H84M24 108H11q-11 0-11-11V84"/></svg>', 'viewfinder')}
        ${at(86, 241, `<div class="open"><span>${icon.globe(12)}</span><span class="um">FileTransfer</span></div>`, 'openPage')}
        ${at(86, 318, '<i class="shutter"></i>')}</div>
      <div class="page" data-n="page">
        ${at(86, 37, `<div class="address">${icon.globe(11)}<span class="um">FileTransfer</span></div>`)}
        ${at(86, 74, `<div class="who"><div class="glass">${picture('me', 30)}</div><b></b><i></i></div>`)}
        ${at(86, 202, '<i class="sheet"></i>')}
        ${at(86, 196, `<span class="empty">${icon.photo(34)}</span>`, 'pageEmpty')}
        ${at(86, 176, `<div class="gotit">${photo(134, 92)}<div class="wide">${icon.down(15)}</div></div>`, 'pagePhoto')}
        ${at(86, 333, `<div class="wide" style="width:152px;height:30px">${icon.up(15)}</div>`)}</div>
    </div><i class="island"></i></div>
    ${phone('mine', 'me', ['iphone', 'mac', 'android', 'pc'], '',
      `<div class="code" data-n="codeSheet"><i class="grip"></i>${qr(124)}<b style="width:96px"></b><b style="width:62px"></b></div>`)}
    ${at(102, 418, '<span class="os um">iPhone</span>', 'label1')}${at(288, 418, '<span class="os um">Android</span>', 'label2')}
    ${at(0, 0, photo(88, 58), 'flyPhoto')}${at(0, 0, file, 'flyFile')}${at(0, 0, message, 'flyText')}${at(0, 0, photo(88, 58), 'flyBrowser')}
    ${at(0, 0, '<i class="finger"></i>', 'tap')}
  </div></div>`;

  const n = {};
  root.querySelectorAll('[data-n]').forEach(el => { if (el.dataset.n) n[el.dataset.n] = el; });
  const pose = (name, { x = 0, y = 0, scale = 1, turn = 0, opacity = 1 }) => {
    const style = n[name].style;
    style.opacity = opacity;
    style.visibility = opacity < 0.002 ? 'hidden' : '';
    style.transform = `translate(${x}px,${y}px) rotate(${turn}deg) scale(${scale})`;
  };

  const sent = { photo: 11.3, file: 13.4, text: 15.5, browser: 25 };
  const mineX = 16, otherX = 202, phoneY = 30;
  const share = i => [mineX + shareX[i], phoneY + 262 + 42];
  const taps = [[5.5, [mineX + 46, phoneY + 185]], [7.85, [otherX + 118, phoneY + 206]], [sent.photo, share(2)], [sent.file, share(1)],
    [sent.text, share(3)], [20, [mineX + 112, phoneY + 111]], [22.75, [otherX + 60, phoneY + 241]], [sent.browser, share(2)]];

  /** Draws the story at `t` seconds; `clock` drives motion that never ends, null holds it still. */
  function draw(t, clock) {
    const mineIn = spring(t, 0.05, 1.1), otherIn = spring(t, 0.2, 1.1), otherOut = inOut(t, browser + 0.1, 0.8);
    const androidIn = spring(t, browser + 0.7, 1.1);
    const raised = inOut(t, browser + 2.5, 0.8) * (1 - inOut(t, browser + 4.5, 0.7));
    const tilt = 3 * (1 - inOut(t, 1.6, 1));
    const float = clock === null ? 0 : Math.sin(clock * 0.9) * 1.6, float2 = clock === null ? 0 : Math.sin(clock * 0.9 + 1.7) * 1.6;
    pose('mine', { x: mineX - (1 - mineIn) * 250, y: phoneY + float, opacity: clamp(mineIn * 2), turn: -(14 * (1 - mineIn) + tilt) });
    pose('other', { x: otherX + (1 - otherIn) * 250 + otherOut * 260, y: phoneY + float2, opacity: clamp(otherIn * 2) * (1 - otherOut), turn: 14 * (1 - otherIn) + tilt + otherOut * 12 });
    pose('android', { x: otherX + (1 - androidIn) * 260 - raised * 26, y: phoneY + float2 - raised * 8, scale: 1 + raised * 0.03, opacity: clamp(androidIn * 2), turn: (1 - androidIn) * 14 - raised * 5 });
    n.label1.style.opacity = n.label2.style.opacity = out(t, browser + 1.2);

    const camera = 1 + 0.04 * (inOut(t, 6.2, 0.8) - inOut(t, 8.6, 0.9)) + 0.05 * (inOut(t, browser + 2.6, 0.8) - inOut(t, browser + 4.7, 0.9));
    n.scene.style.transformOrigin = `${t > browser ? 195 : otherX + 86}px 215.6px`;
    n.scene.style.transform = `scale(${camera})`;

    const searching = clock === null ? 0 : clamp(linear(t, 1, 0.3) - linear(t, 2.8, 0.6));
    for (let i = 0; i < 4; i++) {
      const at = Math.max(0, (t - 1) / 1.6 + (i >> 1) * 0.5) % 1;
      pose(`wave${i}`, { x: (i % 2 ? otherX : mineX) + 86, y: phoneY + 88, scale: 0.8 + 1.9 * at, opacity: searching * (1 - at) * 0.55 });
    }
    for (const [id, shift] of [['mine', 0], ['other', 0.6]]) for (let i = 0; i < 3; i++) {
      const at = clock === null ? 0.25 + i * 0.3 : (((clock + shift - i * 0.65) % 2) + 2) % 2 / 2, eased = 1 - (1 - at) ** 3;
      pose(`${id}ring${i}`, { scale: 1 + 1.7 * eased, opacity: 1 - eased });
    }

    const asking = out(t, 5.6, 0.3) - out(t, 8.05, 0.3), connected = out(t, 8.1, 0.4);
    const nearbyOut = inOut(t, browser + 0.3, 0.5), joined = out(t, browser + 5.2, 0.3);
    const bubble = (name, x, shown, ask = 0, on = 0) => {
      pose(name, { x, y: 185, scale: 0.2 + 0.8 * shown, opacity: clamp(shown * 1.6) });
      n[name + 'on'].style.opacity = on;
      n[name + 'pic'].style.opacity = 1 - 0.5 * ask;
      n[name + 'wait'].style.opacity = ask;
      n[name + 'wait'].style.transform = `rotate(${(clock ?? 0) * 360}deg)`;
    };
    bubble('mineiphone', 46, spring(t, 2.5) * (1 - nearbyOut), asking, connected);
    bubble('minemac', 126, spring(t, 2.95) * (1 - nearbyOut));
    bubble('mineandroid', 86 - 40 * inOut(t, 27, 0.6), spring(t, browser + 5.2), 0, 1);
    bubble('minepc', 126, spring(t, 27.3), 0, 1);
    bubble('otherme', 46, spring(t, 2.75), 0, connected);
    bubble('othermac', 126, spring(t, 3.15));

    const requestIn = spring(t, 6.7, 0.6) * (1 - out(t, 8.05, 0.25)), requestSeen = clamp(requestIn * 1.4);
    pose('request', { scale: 0.86 + 0.14 * requestIn, opacity: requestSeen });
    n.dim.style.opacity = 0.34 * requestSeen;
    n.accept.style.transform = `scale(${1 - 0.1 * press(t, 7.85)})`;

    n.mineshares.style.opacity = 0.36 + 0.64 * Math.max(connected * (1 - nearbyOut), joined);
    n.othershares.style.opacity = 0.36 + 0.64 * connected;
    [0, press(t, sent.file), press(t, sent.photo) + press(t, sent.browser), press(t, sent.text)]
      .forEach((down, i) => { n[`mineshare${i}`].style.transform = `scale(${1 - 0.16 * down})`; });
    n.minecurtain.style.transform = 'translateY(262px)';
    n.othercurtain.style.transform = `translateY(${262 - 190 * spring(t, 10.55, 0.9)}px)`;

    // Newest on top: each arrival pushes the earlier ones down.
    const arrive = (name, shown, y) => pose(name, { y, scale: 0.8 + 0.2 * shown, opacity: clamp(shown * 1.5) });
    const fileIn = spring(t, sent.file + 1.15, 0.6), textIn = spring(t, sent.text + 1.15, 0.6);
    arrive('gotPhoto', spring(t, sent.photo + 1.15, 0.6), 48 * fileIn + 46 * textIn);
    arrive('gotFile', fileIn, 46 * textIn);
    arrive('gotText', textIn, 0);

    const fly = (name, start, from, to) => {
      const x = linear(t, start + 0.18, 1.05), along = ease(x), arc = Math.sin(Math.PI * x);
      if (x <= 0 || x >= 1) return pose(name, { opacity: 0 });
      pose(name, { x: from[0] + (to[0] - from[0]) * along, y: from[1] + (to[1] - from[1]) * along - arc * 64, scale: 0.35 + 0.8 * Math.sin(Math.PI * Math.min(1, x * 0.86 + 0.08)), opacity: clamp(x * 7) * clamp((1 - x) * 8), turn: arc * 9 });
    };
    const there = [otherX + 96, phoneY + 182];
    fly('flyPhoto', sent.photo, share(2), there);
    fly('flyFile', sent.file, share(1), there);
    fly('flyText', sent.text, share(3), there);
    fly('flyBrowser', sent.browser, share(2), [otherX + 88, phoneY + 150]);

    const sheet = spring(t, browser + 1.8, 0.9) * (1 - inOut(t, browser + 4.6, 0.6));
    pose('codeSheet', { y: 372 - 330 * sheet, opacity: sheet < 0.002 ? 0 : 1 });
    n.minecode.style.transform = `scale(${1 - 0.18 * press(t, 20) + 0.12 * press(t, browser + 5.4)})`;
    n.minecode.classList.toggle('active', joined > 0.5);
    const seen = out(t, browser + 2.7, 0.7), found = spring(t, browser + 3.3, 0.5), open = spring(t, browser + 3.55, 0.5);
    pose('cameraCode', { x: (1 - seen) * -34, y: (1 - seen) * 26, scale: 0.5 + 0.5 * seen, opacity: seen, turn: (1 - seen) * -14 });
    pose('viewfinder', { scale: 1.18 - 0.22 * found });
    n.viewfinder.style.color = found > 0.4 ? '#ffcc00' : '#fff';
    pose('openPage', { y: (1 - open) * 10, scale: 0.7 + 0.3 * open - 0.08 * press(t, 22.75), opacity: clamp(open * 1.5) });
    const pageIn = out(t, browser + 4.5, 0.6);
    pose('page', { y: (1 - pageIn) * 60, scale: 0.92 + 0.08 * pageIn, opacity: pageIn });
    n.pageEmpty.style.opacity = 1 - linear(t, 25.7, 0.3);
    arrive('pagePhoto', spring(t, 26.15, 0.6), 0);

    const tap = taps.find(([time]) => t > time - 0.75 && t < time + 0.5);
    if (!tap) return pose('tap', { opacity: 0 });
    const near = inOut(t, tap[0] - 0.75, 0.6);
    pose('tap', { x: tap[1][0] + (1 - near) * 26, y: tap[1][1] + (1 - near) * 44, scale: 1.15 - 0.38 * press(t, tap[0] + 0.02), opacity: Math.min(linear(t, tap[0] - 0.75, 0.25), 1 - linear(t, tap[0] + 0.15, 0.3)) });
  }

  // Playback: each chapter plays, rests on its last frame and leads to the next.
  const rest = 2.2, fade = 0.3;
  const steps = [...document.querySelectorAll('#chapters button')], captions = [...document.querySelectorAll('#captions > div')];
  const toggle = document.getElementById('story-toggle');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let chapter = 0, elapsed = 0, clock = 0, last = null, playing = !calm.matches, visible = true, frame = 0;

  const fit = () => root.style.setProperty('--fit', root.clientWidth / 390);
  new ResizeObserver(fit).observe(root);
  fit();

  function show(index) {
    chapter = index;
    elapsed = 0;
    steps.forEach((step, i) => {
      step.setAttribute('aria-current', i === index ? 'step' : 'false');
      step.style.setProperty('--done', i < index ? 1 : 0);
    });
    captions.forEach((caption, i) => caption.classList.toggle('now', i === index));
    root.setAttribute('aria-label', captions[index].dataset.picture);
    render();
  }
  function render() {
    const [start, end, still] = chapters[chapter], length = end - start;
    if (calm.matches && !playing) {
      draw(still, null);
      n.scene.style.opacity = 1;
      return steps[chapter].style.setProperty('--done', 1);
    }
    draw(start + Math.min(elapsed, length), clock);
    n.scene.style.opacity = Math.min(1, (length + rest - elapsed) / fade, chapter === 0 ? 1 : 0.02 + elapsed / fade);
    steps[chapter].style.setProperty('--done', clamp(elapsed / (length + rest)));
  }
  function tick(now) {
    frame = 0;
    if (!playing || !visible) { last = null; return; }
    const step = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    elapsed += step;
    clock += step;
    const [start, end] = chapters[chapter];
    if (elapsed >= end - start + rest) show((chapter + 1) % chapters.length); else render();
    run();
  }
  function run() { if (!frame && playing && visible) frame = requestAnimationFrame(tick); }
  function setPlaying(value) {
    playing = value;
    toggle.setAttribute('aria-label', value ? toggle.dataset.pause : toggle.dataset.play);
    toggle.classList.toggle('paused', !value);
    render();
    run();
  }
  steps.forEach((step, i) => step.addEventListener('click', () => { show(i); run(); }));
  toggle.addEventListener('click', () => setPlaying(!playing));
  calm.addEventListener('change', () => setPlaying(!calm.matches));
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(root);
  // For checks: hold the story at one moment.
  window.storyAt = (index, t) => { setPlaying(false); show(index); elapsed = t; draw(chapters[index][0] + t, 0); n.scene.style.opacity = 1; };
  show(0);
  setPlaying(playing);
}
