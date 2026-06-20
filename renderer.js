(function () {
  'use strict';

  // ── Constants ──
  var BASE_SPEED = 30;
  var PREFS_KEY = 'open_teleprompter_prefs';
  var ONBOARDING_KEY = 'open_teleprompter_onboarded';
  var SAVE_DELAY = 1500;
  var MAX_SCRIPT_SAVE = 500000;

  // ── Preferences ──
  function loadPrefs() {
    try {
      var saved = localStorage.getItem(PREFS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
  }

  var saveTimer = null;

  function savePrefs() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      writePrefs();
    }, SAVE_DELAY);
  }

  function savePrefsNow() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = null;
    writePrefs();
  }

  function writePrefs() {
    try {
      var script = scriptText.innerHTML;
      if (script.length > MAX_SCRIPT_SAVE) script = script.substring(0, MAX_SCRIPT_SAVE);
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        scrollSpeed: scrollSpeed,
        fontSize: fontSize,
        lineHeight: lineHeight,
        bgOpacity: bgOpacity,
        lastScript: script,
        lastScrollPos: scrollPos,
      }));
    } catch (e) { /* quota exceeded */ }
  }

  var prefs = loadPrefs();

  // ── State ──
  var scrollSpeed = prefs.scrollSpeed || 1.0;
  var isPaused = true;
  var scrollPos = 0;
  var fontSize = prefs.fontSize || 28;
  var lineHeight = prefs.lineHeight || 1.6;
  var bgOpacity = prefs.bgOpacity != null ? prefs.bgOpacity : 0.75;
  var isClickThrough = false;
  var isMirrored = false;
  var isEditing = false;
  var controlsVisible = true;
  var lastTime = 0;

  // ── Elements ──
  var viewport = document.getElementById('viewport');
  var content = document.getElementById('text-content');
  var scriptText = document.getElementById('script-text');
  var focusLine = document.getElementById('focus-line');
  var speedEl = document.getElementById('speed-display');
  var fontEl = document.getElementById('font-display');
  var lhEl = document.getElementById('lh-display');
  var opEl = document.getElementById('op-display');
  var btnPlayPause = document.getElementById('btn-playpause');
  var hudCT = document.getElementById('hud-ct');
  var hudEdit = document.getElementById('hud-edit');
  var titlebar = document.getElementById('titlebar');
  var btnEdit = document.getElementById('btn-edit');
  var dropOverlay = document.getElementById('drop-overlay');
  var scrollbarTrack = document.getElementById('scrollbar-track');
  var scrollbarThumb = document.getElementById('scrollbar-thumb');

  // ── Scroll bounds cache ──
  var cachedMaxScroll = 0;

  function updateScrollBounds() {
    cachedMaxScroll = Math.max(0, content.offsetHeight - viewport.clientHeight);
  }

  // ── Scroll engine ──
  function tick(ts) {
    if (!lastTime) lastTime = ts;
    var dt = (ts - lastTime) / 1000;
    lastTime = ts;

    // Cap dt to prevent huge jumps after minimize/sleep
    if (dt > 0.1) dt = 0.1;

    if (!isPaused && !isEditing) {
      scrollPos += scrollSpeed * BASE_SPEED * dt;
      if (scrollPos < 0) scrollPos = 0;
      else if (scrollPos > cachedMaxScroll) scrollPos = cachedMaxScroll;
      content.style.transform = 'translate3d(0,-' + scrollPos + 'px,0)';
    }

    updateScrollbar();
    requestAnimationFrame(tick);
  }

  // Reset timer when window regains focus to prevent stale dt
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) lastTime = 0;
  });

  function clampScroll() {
    updateScrollBounds();
    if (scrollPos < 0) scrollPos = 0;
    else if (scrollPos > cachedMaxScroll) scrollPos = cachedMaxScroll;
  }

  function jump(px) {
    scrollPos += px;
    clampScroll();
    content.style.transform = 'translate3d(0,-' + scrollPos + 'px,0)';
    savePrefs();
  }

  // ── Scrollbar ──
  var scrollbarHideTimer = null;
  var scrollbarDragging = false;

  function updateScrollbar() {
    if (cachedMaxScroll <= 0) {
      scrollbarTrack.classList.remove('visible');
      return;
    }
    var trackH = scrollbarTrack.clientHeight;
    var ratio = viewport.clientHeight / content.offsetHeight;
    var thumbH = Math.max(24, trackH * ratio);
    var thumbY = (scrollPos / cachedMaxScroll) * (trackH - thumbH);

    scrollbarThumb.style.height = thumbH + 'px';
    scrollbarThumb.style.top = thumbY + 'px';

    if (!scrollbarDragging) {
      scrollbarTrack.classList.add('visible');
      clearTimeout(scrollbarHideTimer);
      scrollbarHideTimer = setTimeout(function () {
        if (!scrollbarDragging) scrollbarTrack.classList.remove('visible');
      }, 1200);
    }
  }

  // Click on track to jump
  scrollbarTrack.addEventListener('mousedown', function (e) {
    e.preventDefault();
    e.stopPropagation();
    var rect = scrollbarTrack.getBoundingClientRect();
    var clickRatio = (e.clientY - rect.top) / rect.height;
    scrollPos = clickRatio * cachedMaxScroll;
    clampScroll();
    content.style.transform = 'translate3d(0,-' + scrollPos + 'px,0)';
    startDrag(e);
  });

  // Drag the thumb
  function startDrag(e) {
    scrollbarDragging = true;
    scrollbarTrack.classList.add('active');
    var startY = e.clientY;
    var startScroll = scrollPos;
    var trackH = scrollbarTrack.clientHeight;
    var ratio = viewport.clientHeight / content.offsetHeight;
    var thumbH = Math.max(24, trackH * ratio);
    var scrollRange = trackH - thumbH;

    function onMove(ev) {
      var dy = ev.clientY - startY;
      scrollPos = startScroll + (dy / scrollRange) * cachedMaxScroll;
      clampScroll();
      content.style.transform = 'translate3d(0,-' + scrollPos + 'px,0)';
    }

    function onUp() {
      scrollbarDragging = false;
      scrollbarTrack.classList.remove('active');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      savePrefs();
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  // ── UI update ──
  function render() {
    btnPlayPause.textContent = isEditing ? 'Edit' : isPaused ? 'Play' : 'Pause';
    speedEl.textContent = scrollSpeed.toFixed(1) + 'x';
    fontEl.textContent = fontSize + 'px';
    lhEl.textContent = lineHeight.toFixed(1);
    opEl.textContent = Math.round(bgOpacity * 100) + '%';
    scriptText.style.fontSize = fontSize + 'px';
    scriptText.style.lineHeight = String(lineHeight);
    viewport.style.background = 'rgba(15,15,15,' + bgOpacity + ')';
    viewport.style.setProperty('--fade-opacity', Math.min(1, bgOpacity + 0.05));
    titlebar.style.background = 'rgba(15,15,15,' + Math.min(1, bgOpacity + 0.13) + ')';
    scriptText.style.transform = isMirrored ? 'scaleX(-1)' : '';
    focusLine.style.opacity = isEditing ? '0' : '1';
    btnEdit.classList.toggle('active', isEditing);
  }

  // ── Edit mode ──
  function setEditing(on) {
    isEditing = on;
    scriptText.contentEditable = on ? 'true' : 'false';
    scriptText.classList.toggle('editing', on);
    viewport.classList.toggle('editing-mode', on);
    hudEdit.style.display = on ? '' : 'none';
    if (on) {
      isPaused = true;
      window.api.setClickThrough(false);
      scriptText.focus();
    } else {
      scriptText.blur();
      if (isClickThrough) window.api.setClickThrough(true);
      savePrefsNow();
    }
    render();
  }

  // ── File loading ──
  function escapeHTML(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
  }

  function loadScript(text) {
    scriptText.innerHTML = escapeHTML(text);
    scrollPos = 0;
    isPaused = true;
    if (isEditing) setEditing(false);
    content.style.transform = 'translate3d(0,0,0)';
    updateScrollBounds();
    render();
    savePrefsNow();
  }

  async function openFile() {
    var text = await window.api.openFile();
    if (text) loadScript(text);
  }

  document.getElementById('btn-import').addEventListener('click', openFile);

  // ── Drag & drop ──
  var dragCounter = 0;

  document.addEventListener('dragenter', function (e) {
    e.preventDefault();
    dragCounter++;
    if (dragCounter === 1) dropOverlay.classList.add('visible');
  });

  document.addEventListener('dragleave', function () {
    dragCounter--;
    if (dragCounter <= 0) {
      dragCounter = 0;
      dropOverlay.classList.remove('visible');
    }
  });

  document.addEventListener('dragover', function (e) {
    e.preventDefault();
  });

  document.addEventListener('drop', async function (e) {
    e.preventDefault();
    dragCounter = 0;
    dropOverlay.classList.remove('visible');

    var file = e.dataTransfer.files[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.pdf')) {
      var text = await window.api.parsePdf(file.path);
      if (text) loadScript(text);
    } else {
      var reader = new FileReader();
      reader.onload = function () { loadScript(reader.result); };
      reader.readAsText(file);
    }
  });

  // ── Mousewheel scroll ──
  document.addEventListener('wheel', function (e) {
    if (isEditing && e.target.closest('#script-text')) return;
    e.preventDefault();
    jump(e.deltaY);
  }, { passive: false });

  // ── Viewport drag to move window ──
  var winDragging = false;
  var dragStartX, dragStartY, winStartX, winStartY;

  viewport.addEventListener('mousedown', async function (e) {
    if (isEditing) return;
    if (e.target.closest('#scrollbar-track')) return;
    if (e.button !== 0) return;

    var pos = await window.api.getWindowPos();
    winStartX = pos[0];
    winStartY = pos[1];
    dragStartX = e.screenX;
    dragStartY = e.screenY;
    winDragging = true;
  });

  document.addEventListener('mousemove', function (e) {
    if (!winDragging) return;
    window.api.moveWindow(
      winStartX + e.screenX - dragStartX,
      winStartY + e.screenY - dragStartY
    );
  });

  document.addEventListener('mouseup', function () {
    winDragging = false;
  });

  // ── Keyboard ──
  document.addEventListener('keydown', function (e) {
    if (isEditing) {
      if (e.code === 'Escape') {
        e.preventDefault();
        setEditing(false);
      }
      return;
    }

    if (e.metaKey || e.ctrlKey) {
      if (e.code === 'KeyO') {
        e.preventDefault();
        openFile();
      }
      return;
    }

    // Number keys 0-9 toggle pause
    if ((e.code >= 'Digit0' && e.code <= 'Digit9') ||
        (e.code >= 'Numpad0' && e.code <= 'Numpad9')) {
      e.preventDefault();
      isPaused = !isPaused;
      render();
      return;
    }

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        isPaused = !isPaused;
        break;
      case 'ArrowUp':
      case 'KeyW':
        e.preventDefault();
        scrollSpeed = Math.min(5, +(scrollSpeed + 0.1).toFixed(1));
        break;
      case 'ArrowDown':
      case 'KeyS':
        e.preventDefault();
        scrollSpeed = Math.max(0.1, +(scrollSpeed - 0.1).toFixed(1));
        break;
      case 'ArrowLeft':
      case 'KeyA':
        e.preventDefault();
        jump(-150);
        return;
      case 'ArrowRight':
      case 'KeyD':
        e.preventDefault();
        jump(150);
        return;
      case 'Equal':
      case 'NumpadAdd':
        e.preventDefault();
        fontSize = Math.min(72, fontSize + 2);
        break;
      case 'Minus':
      case 'NumpadSubtract':
        e.preventDefault();
        fontSize = Math.max(14, fontSize - 2);
        break;
      case 'BracketRight':
        e.preventDefault();
        lineHeight = Math.min(3, +(lineHeight + 0.1).toFixed(1));
        break;
      case 'BracketLeft':
        e.preventDefault();
        lineHeight = Math.max(1, +(lineHeight - 0.1).toFixed(1));
        break;
      case 'KeyO':
        e.preventDefault();
        bgOpacity = bgOpacity <= 0.3 ? 0.9 : +(bgOpacity - 0.15).toFixed(2);
        break;
      case 'KeyM':
        e.preventDefault();
        isMirrored = !isMirrored;
        break;
      case 'KeyE':
        e.preventDefault();
        setEditing(true);
        return;
      case 'KeyH':
        e.preventDefault();
        controlsVisible = !controlsVisible;
        titlebar.classList.toggle('hidden', !controlsVisible);
        return;
      case 'KeyR':
        e.preventDefault();
        scrollPos = 0;
        content.style.transform = 'translate3d(0,0,0)';
        break;
      default:
        return;
    }
    render();
    savePrefs();
  });

  // ── Play/Pause button ──
  btnPlayPause.addEventListener('click', function () {
    isPaused = !isPaused;
    render();
  });

  // ── Stepper buttons ──
  document.getElementById('speed-up').addEventListener('click', function () {
    scrollSpeed = Math.min(5, +(scrollSpeed + 0.1).toFixed(1));
    render(); savePrefs();
  });
  document.getElementById('speed-down').addEventListener('click', function () {
    scrollSpeed = Math.max(0.1, +(scrollSpeed - 0.1).toFixed(1));
    render(); savePrefs();
  });
  document.getElementById('font-up').addEventListener('click', function () {
    fontSize = Math.min(72, fontSize + 2);
    render(); savePrefs();
  });
  document.getElementById('font-down').addEventListener('click', function () {
    fontSize = Math.max(14, fontSize - 2);
    render(); savePrefs();
  });
  document.getElementById('lh-up').addEventListener('click', function () {
    lineHeight = Math.min(3, +(lineHeight + 0.1).toFixed(1));
    render(); savePrefs();
  });
  document.getElementById('lh-down').addEventListener('click', function () {
    lineHeight = Math.max(1, +(lineHeight - 0.1).toFixed(1));
    render(); savePrefs();
  });
  document.getElementById('op-up').addEventListener('click', function () {
    bgOpacity = Math.min(0.95, +(bgOpacity + 0.05).toFixed(2));
    render(); savePrefs();
  });
  document.getElementById('op-down').addEventListener('click', function () {
    bgOpacity = Math.max(0.1, +(bgOpacity - 0.05).toFixed(2));
    render(); savePrefs();
  });

  // ── Back / Restart ──
  document.getElementById('btn-back').addEventListener('click', function () {
    jump(-150);
  });

  document.getElementById('btn-restart').addEventListener('click', function () {
    scrollPos = 0;
    isPaused = true;
    content.style.transform = 'translate3d(0,0,0)';
    render(); savePrefs();
  });

  // ── Click-through ──
  // Default: fully interactive (scroll, edit, etc.)
  // Cmd+Shift+T: smart click-through (viewport passes clicks, titlebar/scrollbar stay interactive)

  titlebar.addEventListener('mouseenter', function () {
    if (isClickThrough && !isEditing) window.api.setClickThrough(false);
  });
  titlebar.addEventListener('mouseleave', function () {
    if (isClickThrough && !isEditing) window.api.setClickThrough(true);
  });
  scrollbarTrack.addEventListener('mouseenter', function () {
    if (isClickThrough && !isEditing) window.api.setClickThrough(false);
  });
  scrollbarTrack.addEventListener('mouseleave', function () {
    if (isClickThrough && !isEditing) window.api.setClickThrough(true);
  });

  function toggleClickThrough() {
    isClickThrough = !isClickThrough;
    window.api.setClickThrough(isClickThrough);
    hudCT.style.display = isClickThrough ? '' : 'none';
  }

  window.api.onToggleClickThrough(toggleClickThrough);

  // ── Global pause ──
  window.api.onTogglePause(function () {
    isPaused = !isPaused;
    render();
  });

  // ── Mirror button ──
  document.getElementById('btn-mirror').addEventListener('click', function () {
    isMirrored = !isMirrored;
    render();
  });

  // ── Edit button ──
  btnEdit.addEventListener('click', function () {
    setEditing(!isEditing);
  });

  // ── Traffic lights ──
  document.getElementById('tl-close').addEventListener('click', function () {
    savePrefsNow();
    window.api.windowClose();
  });
  document.getElementById('tl-minimize').addEventListener('click', function () {
    window.api.windowMinimize();
  });
  document.getElementById('tl-maximize').addEventListener('click', function () {
    window.api.windowMaximize();
  });

  // ── Focus on click ──
  document.addEventListener('mousedown', function () {
    window.focus();
  });

  // ── CLI load ──
  window.api.onLoadText(loadScript);

  // ── Auto-update scroll bounds on content resize ──
  new ResizeObserver(updateScrollBounds).observe(content);

  // ── Save on window close ──
  window.addEventListener('beforeunload', savePrefsNow);

  // ── Onboarding ──
  function initOnboarding() {
    if (localStorage.getItem(ONBOARDING_KEY)) return;

    var overlay = document.getElementById('onboarding');
    void overlay.offsetHeight;
    overlay.classList.add('visible');

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      overlay.classList.remove('visible');
      localStorage.setItem(ONBOARDING_KEY, '1');
      setTimeout(function () { overlay.remove(); }, 600);
    }

    setTimeout(dismiss, 5000);
    overlay.addEventListener('click', dismiss);
  }

  // ── Default script ──
  var DEFAULT_SCRIPT = 'Welcome to Open Teleprompter.\n\nThis is your script. Replace it with your own by dropping a .txt, .md, or .pdf file anywhere on this window, or by clicking Import in the toolbar.\n\nPress Space to start and stop scrolling. Use the Up and Down arrow keys to change the scroll speed while you read.\n\nThe window floats on top of everything else, so you can place it right next to your camera and read while you look straight ahead. Drag anywhere on the text to reposition it.\n\nPress Command Shift T (Control Shift T on Windows and Linux) to turn on click-through mode. The teleprompter stays visible but your clicks pass through it to whatever is behind, which is ideal for video calls and screen recordings.\n\nClick Edit, or press E, to type or paste a script directly. Use the toolbar steppers to tune font size, line height, and background opacity until it feels right.\n\nThat is everything. Load your words and start talking.';

  // ── Init ──
  if (prefs.lastScript) {
    scriptText.innerHTML = prefs.lastScript;
    scrollPos = prefs.lastScrollPos || 0;
  } else {
    scriptText.innerHTML = DEFAULT_SCRIPT;
  }

  render();
  updateScrollBounds();
  content.style.transform = 'translate3d(0,-' + scrollPos + 'px,0)';
  requestAnimationFrame(tick);
  initOnboarding();
})();
