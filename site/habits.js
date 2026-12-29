// Cards that start fresh every day, week, month or year, their streaks, and reminders for the phone's own calendar.
// A date like 2027-01-04 names a period by its first day. Weeks start on Monday.
const Habits = (() => {
  const EVERY = { day: ['Daily', 'day', 'today'], week: ['Weekly', 'week', 'this week'], month: ['Monthly', 'month', 'this month'], year: ['Yearly', 'year', 'this year'] };
  const two = (n) => String(n).padStart(2, '0'), iso = (d) => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), date = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const start = (e, d) => iso(new Date(d.getFullYear(), e === 'year' ? 0 : d.getMonth(), e === 'day' ? d.getDate() : e === 'week' ? d.getDate() - ((d.getDay() + 6) % 7) : 1));
  const before = (e, key) => { const d = date(key); d.setDate(d.getDate() - 1); return start(e, d); };

  const done = (n) => (n.log && n.log[n.rep]) || [];
  function credit(n, key) { if (!n.log) n.log = {}; const l = n.log[n.rep] || (n.log[n.rep] = []); if (!l.includes(key)) { l.push(key); l.sort(); } }

  // Everything on the card is unticked, except cards further in that keep their own rhythm.
  function wipe(n, top) { if (!n || (n.rep && !top)) return; n.d = null; (n.kids || []).forEach((k) => wipe(k)); }
  // Starts a new period where one is due. It depends only on the date, so two devices arrive at the same thing by themselves
  // and it does not count as an edit. That keeps it from ever making an "(other copy)".
  function roll(n, now, full) {
    if (!n) return false; let changed = false;
    if (n.rep) {
      const key = start(n.rep, now), ahead = new Date(now); ahead.setDate(ahead.getDate() + 1);
      if (!n.on || n.on > start(n.rep, ahead)) { n.on = key; changed = true; } // the clock was wrong
      else if (key > n.on) { if (full(n)) credit(n, n.on); wipe(n, true); n.on = key; changed = true; } // a day behind is only a time zone
    }
    (n.kids || []).forEach((k) => { if (roll(k, now, full)) changed = true; }); return changed;
  }
  function set(n, rep, now, full) { n.rep = rep || null; n.on = rep ? start(rep, now) : null; if (rep && full(n)) credit(n, n.on); }

  // Call before a tick with every node on the way to it. The answer, called after, says which cards that finished.
  function watch(chain, full) {
    const was = chain.map(full);
    return () => chain.filter((n, i) => { if (!n.rep || full(n) === was[i]) return false; if (was[i]) { const l = done(n); if (l[l.length - 1] === n.on) l.pop(); return false; } credit(n, n.on); return true; });
  }
  function streak(n) {
    if (!n.rep || !n.on) return { now: 0, best: 0 };
    const l = done(n), has = new Set(l); let k = has.has(n.on) ? n.on : before(n.rep, n.on), now = 0, best = 0, run = 0, last = null;
    while (has.has(k)) { now++; k = before(n.rep, k); }
    for (const x of l) { run = last && before(n.rep, x) === last ? run + 1 : 1; last = x; best = Math.max(best, run); }
    return { now, best };
  }
  // the last few periods, oldest first: was the card finished in each?
  function recent(n, many) { const l = new Set(done(n)), out = []; let k = n.on; for (let i = 0; i < many; i++) { out.unshift(l.has(k)); k = before(n.rep, k); } return out; }
  const total = (n) => Object.values(n.log || {}).reduce((t, l) => t + l.length, 0);
  // When a reminder next goes off, or null. Like a calendar, "the 31st" skips the months that have none.
  function next(r, now) {
    const first = date(r.d), [h, m] = r.t.split(':').map(Number); first.setHours(h, m); if (first >= now) return first; if (!r.e) return null;
    const step = r.e === 'week' ? 7 : 1, days = r.e === 'day' || r.e === 'week'; let i = days ? Math.max(0, Math.floor((now - first) / 864e5 / step) - 1) : Math.max(0, r.e === 'year' ? now.getFullYear() - first.getFullYear() : (now.getFullYear() - first.getFullYear()) * 12 + now.getMonth() - first.getMonth());
    for (let q = 0; q < 60; q++, i++) { const d = days ? new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * step, h, m) : new Date(first.getFullYear() + (r.e === 'year' ? i : 0), first.getMonth() + (r.e === 'month' ? i : 0), first.getDate(), h, m); if (d >= now && (days || d.getDate() === first.getDate())) return d; }
    return null;
  }
  const span = (n, e) => n + ' ' + EVERY[e][1] + (n === 1 ? '' : 's');

  // ---------- reminders ----------
  const RULE = { day: 'FREQ=DAILY', week: 'FREQ=WEEKLY', month: 'FREQ=MONTHLY', year: 'FREQ=YEARLY' };
  const stamp = (d) => iso(d).replace(/-/g, '') + 'T' + two(d.getHours()) + two(d.getMinutes()) + '00';
  const clean = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function fold(line) { const enc = new TextEncoder(); let out = '', size = 0; for (const c of line) { const b = enc.encode(c).length; if (size + b > 74) { out += '\r\n '; size = 1; } out += c; size += b; } return out; }
  // The time has no zone on it on purpose: seven in the morning stays seven in the morning wherever the phone is.
  function calendar({ title, note, at, every, link }) {
    const end = new Date(at.getTime() + 9e5), body = [note, link].filter(Boolean).join('\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Goleor//Goleor//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9) + '@goleor', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + stamp(at), 'DTEND:' + stamp(end), ...(every ? ['RRULE:' + RULE[every]] : []), 'SUMMARY:' + clean(title), 'DESCRIPTION:' + clean(body), 'URL:' + link, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
  }
  function google({ title, note, at, every, link }) {
    const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: stamp(at) + '/' + stamp(new Date(at.getTime() + 9e5)), details: [note, link].filter(Boolean).join('\n') }); if (every) q.set('recur', 'RRULE:' + RULE[every]);
    return 'https://calendar.google.com/calendar/render?' + q;
  }
  return { EVERY, iso, date, start, before, roll, set, watch, streak, recent, total, next, span, calendar, google };
})();
