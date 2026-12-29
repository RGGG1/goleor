// What a real website can do and the demo could not: phone sharing, the back gesture, the home screen, working offline, backups.
const Site = (() => {
  // ---------- the phone's back gesture closes a sheet or steps out of a square before it leaves the site ----------
  let want = 0, pending = false, queued = false, step = () => {};
  const have = () => (history.state && history.state.d) || 0;
  function level() {
    queued = false; if (pending) return;
    const h = have(); if (want > h) for (let i = h + 1; i <= want; i++) history.pushState({ d: i }, ''); else if (want < h) { pending = true; history.go(want - h); }
  }
  function depth(n, back) { want = n; step = back; if (!queued) { queued = true; queueMicrotask(level); } }
  addEventListener('popstate', () => {
    if (pending) { pending = false; level(); return; }
    for (let was = Infinity; want > have() && want < was;) { was = want; step(); } // some steps finish after an animation and settle then
    level();
  });

  // ---------- home screen and offline ----------
  let ask = null; const ios = /iphone|ipad/i.test(navigator.userAgent) || (/mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1), home = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { ask = null; });
  if ('serviceWorker' in navigator && isSecureContext) addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then((r) => r.active.postMessage({ keep: performance.getEntriesByType('resource').map((x) => x.name).filter((u) => u.startsWith(location.origin)) })).catch(() => {});
  });

  // ---------- pictures and files ----------
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  const asFile = (b) => new File([b], 'my-plan.jpg', { type: 'image/jpeg' });
  const canShare = (() => { try { return !!navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [asFile(new Blob(['x']))] }); } catch (e) { return false; } })();
  // On a phone a file goes through the share options (Save to Files and so on), because apps on the home screen cannot download.
  async function keepFile(blob, name) {
    const f = new File([blob], name, { type: blob.type });
    try { if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return true; } } catch (e) { if (e.name === 'AbortError') return false; }
    download(blob, name); return true;
  }
  const address = new URL('./', location.href).href.split(/[?#]/)[0], short = address.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const share = (blob, text) => navigator.share({ files: [asFile(blob)], text });
  // Words alone: the phone's share options, or the clipboard on a computer.
  const tell = async (text) => { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text }); return 'shared'; } await navigator.clipboard.writeText(text); return 'copied'; };

  // ---------- the lower part of the menu ----------
  const SAID = { busy: 'Copying to your Google account…', on: 'A copy is in your Google account', tap: 'Google needs a tap to carry on copying', offline: 'You are offline. Changes will be copied later', later: 'Google is not answering. It will try again', full: 'Your Google storage is full, so new changes are only on this device' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), b = (act, t) => '<button class="lnk" data-act="' + act + '">' + t + '</button>';
  function account() {
    const s = Sync.state;
    return '<div id="acct">' + (s === 'none' ? '<p>Saved on this device only. No account needed.</p>' : s === 'off' ? '<p>Saved on this device only. No account needed.</p>' + b('google', 'Keep a copy with Google') : '<p>' + SAID[s] + (Sync.email ? '<br>' + esc(Sync.email) : '') + '</p>' + (s === 'tap' || s === 'later' ? b('gnow', 'Copy now') + ' &nbsp; ' : '') + b('goff', 'Disconnect Google')) + '</div>';
  }
  const foot = () => '<div class="dend">' + account() + '<div>' + b('backup', 'Save a backup') + ' &nbsp; ' + '<label class="lnk pick">Open a backup<input type="file" id="unpack" accept=".json,application/json"></label></div>' + (!home && (ask || ios) ? b('install', 'Add to home screen') : '') + '<a class="lnk" href="privacy.html">Privacy</a></div>';

  function actions(ui) {
    const sheet = (h, p, row) => '<section class="sheet"><h2>' + h + '</h2><p>' + p + '</p><div class="row">' + row + '</div></section>', no = '<button class="bt" data-act="close">Not now</button>';
    const link = () => Sync.connect().then(() => { ui.close(); ui.say(Sync.state === 'on' ? 'Copied to your Google account' : SAID[Sync.state]); }, (e) => ui.say(e.message === 'popup' ? 'Your browser blocked Google’s window. Allow pop-ups and try again' : e.message === 'offline' ? 'Google could not be reached' : 'Google was not connected'));
    const ready = () => Sync.prepare().then(() => { const x = document.getElementById('gbtn'); if (x) { x.disabled = false; x.textContent = 'Continue with Google'; } }, () => { ui.close(); ui.say('Google could not be reached'); });
    Sync.on((s) => { const e = document.getElementById('acct'); if (e) e.outerHTML = account(); document.getElementById('app').classList.toggle('nudge', s === 'tap'); });
    Sync.onPhoto = ui.photo; Store.onFail(() => ui.say('This device is out of room. Save a backup from the menu'));
    document.getElementById('app').classList.toggle('nudge', Sync.state === 'tap');
    document.addEventListener('change', async (e) => {
      if (e.target.id !== 'unpack' || !e.target.files[0]) return; const f = e.target.files[0]; ui.close();
      try { const n = await Store.openBackup(f); ui.say(n ? (n === 1 ? '1 plan opened' : n + ' plans opened') : 'You already have everything in it'); if (n) ui.list(); } catch (x) { ui.say('That is not a Goleor backup'); }
    });
    return {
      google: () => { ui.show('google', sheet('Keep a copy with Google?', 'Your plans go in a hidden folder in your own Google Drive, so they follow you to your other devices. This site can’t see anything else in your Drive, and nothing is sent to us.', no + '<button class="bt go" id="gbtn" data-act="glink" disabled>One moment…</button>')); ready(); },
      gnow: () => { if (Sync.state === 'later') Sync.run(); else { ui.show('google', sheet('Carry on copying?', 'Google only gives access for about an hour at a time, so now and then it needs a tap.', no + '<button class="bt go" id="gbtn" data-act="glink" disabled>One moment…</button>')); ready(); } }, glink: link,
      goff: () => { Sync.disconnect(); ui.close(); ui.say('Google disconnected. Your plans are still on this device'); },
      backup: async () => { const done = await keepFile(await Store.backup(), 'goleor-backup.json'); ui.close(); if (done) ui.say('Backup saved'); },
      install: () => { if (ask) { const p = ask; ask = null; ui.close(); p.prompt(); } else ui.show('install', sheet('Add to your home screen', 'Tap your browser’s Share button, then “Add to Home Screen”.' + (Store.pristine ? '' : ' The app starts empty, so save a backup here first and open it there.'), '<button class="bt go" data-act="close">Got it</button>')); },
    };
  }
  return { depth, download, keepFile, address, short, canShare, share, tell, foot, actions };
})();
