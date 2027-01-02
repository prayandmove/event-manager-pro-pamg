/* Event Manager Pro — service worker : l'application s'installe et s'ouvre même sans réseau.
   Les données en ligne (Supabase) ne passent JAMAIS par le cache : elles vont toujours directement au serveur. */
const VERSION = '8.7';
const PREFIX = 'emp-pamg-';
const CACHE = PREFIX + VERSION;
/* v7.3 : texte des nouveautés (rôle, réunion, mission, date changée), en français, allemand et anglais.
   Un seul fichier pour deux endroits : la liste « Nouveautés » de l'application et la notification du téléphone (sw.js). */
var empNotif = function (k, d, l) {
  d = d || {};
  var p = function (fr, de, en) { return l === 'de' ? de : l === 'en' ? en : fr; };
  var q = function (x) { return p('« ' + x + ' »', '„' + x + '“', '“' + x + '”'); };
  var day = function (s) {
    var x = new Date(String(s || '') + 'T12:00:00'); if (!s || isNaN(x)) return '';
    return x.toLocaleDateString(p('fr-FR', 'de-DE', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'long' });
  };
  var when = day(d.date) + (day(d.date) && d.time ? p(' à ', ' um ', ' at ') + d.time : '');
  var line = [when, d.place].filter(Boolean).join(' · '), n = Number(d.n) || 1, t = '', b = '', v = '';
  if (k === 'role') {
    var rs = (d.roles || []).map(function (r) { return (r.r === 'lead' ? p('chef', 'Leitung', 'leader') : p('membre', 'Mitglied', 'member')) + (r.c ? ' · ' + r.c : ''); });
    if (d.org) rs.unshift(p('co-organisateur', 'Mitorganisator', 'co-organiser'));
    t = p('Vous avez été choisi(e) : ', 'Du wurdest ausgewählt: ', 'You have been chosen: ') + (d.e || '');
    b = [rs.join(', '), day(d.date)].filter(Boolean).join(' — ') + (d.org && !d.ask && !(d.roles || []).length ? '' : d.ok ? '' : p('. Touchez pour répondre.', '. Tippen, um zu antworten.', '. Tap to answer.'));
    if (Number(d.todo)) b = d.todo + (d.todo > 1 ? p(' tâches vous attendent', ' Aufgaben warten auf dich', ' tasks are waiting for you') : p(' tâche vous attend', ' Aufgabe wartet auf dich', ' task is waiting for you')) + ' — ' + b; // v8.3
    v = 'home';
  } else if (k === 'meeting') { t = p('Nouvelle réunion : ', 'Neues Treffen: ', 'New meeting: ') + (d.t || ''); b = line; v = 'meetings'; }
  else if (k === 'meeting_chg') { t = p('Réunion modifiée : ', 'Treffen geändert: ', 'Meeting changed: ') + (d.t || ''); b = line; v = 'meetings'; }
  else if (k === 'meeting_del') { t = p('Réunion annulée : ', 'Treffen abgesagt: ', 'Meeting cancelled: ') + (d.t || ''); b = when; v = 'meetings'; }
  else if (k === 'minutes') { t = p('Compte rendu disponible : ', 'Protokoll verfügbar: ', 'Minutes available: ') + (d.t || ''); v = 'meetings'; }
  else if (k === 'mission') {
    t = n > 1 ? n + p(' nouvelles missions', ' neue Missionen', ' new missions') : p('Nouvelle mission : ', 'Neue Mission: ', 'New mission: ') + (d.t || '');
    b = d.c ? p('Équipe ', 'Team ', 'Team ') + q(d.c) : ''; v = 'myteam';
  } else if (k === 'task') { // v8.2 : vous êtes responsable d'une mission ou d'une tâche
    t = (d.k === 'm' ? p('Vous êtes responsable de la mission : ', 'Du bist verantwortlich für die Mission: ', 'You are in charge of the mission: ') : p('Nouvelle tâche pour vous : ', 'Neue Aufgabe für dich: ', 'New task for you: ')) + (d.t || '');
    b = [d.c ? p('Équipe ', 'Team ', 'Team ') + q(d.c) : '', day(d.date) ? p('avant le ', 'bis ', 'by ') + day(d.date) : ''].filter(Boolean).join(' · ') + (d.by ? p(' · par ', ' · von ', ' · by ') + d.by : '');
    v = 'mytasks';
  } else if (k === 'comment') { // v8.5 : un commentaire dans mon équipe, ou sur ce dont je suis responsable
    t = (d.by || p('Quelqu’un', 'Jemand', 'Someone')) + p(' a commenté ', ' hat kommentiert: ', ' commented on ') + (d.k === 'm' ? p('la mission ', 'Mission ', 'the mission ') : d.k === 's' ? p('la tâche ', 'Aufgabe ', 'the task ') : p('le document ', 'Dokument ', 'the document ')) + q(d.t || '');
    b = [d.x ? q(d.x) : d.f ? '📎 ' + d.f : '', d.c ? p('Équipe ', 'Team ', 'Team ') + q(d.c) : ''].filter(Boolean).join(' · ');
    v = 'myteam';
  } else if (k === 'prog') { // v8.5 : l'organisateur annonce le programme
    t = d.chg ? p('Programme mis à jour', 'Programm aktualisiert', 'Programme updated') : p('Le programme est prêt', 'Das Programm ist fertig', 'The programme is ready');
    b = [day(d.date), d.by ? p('par ', 'von ', 'by ') + d.by : ''].filter(Boolean).join(' · '); v = 'program';
  } else if (k === 'work') { // v7.5 : ce qu'une équipe a ajouté (pour l'organisateur)
    var c = function (x, fr1, fr2, de1, de2, en1, en2) { x = Number(d[x]) || 0; return x ? x + ' ' + (x > 1 ? p(fr2, de2, en2) : p(fr1, de1, en1)) : ''; };
    t = p('Équipe ', 'Team ', 'Team ') + q(d.c || '') + p(' : du nouveau', ': Neues', ': news');
    b = [c('m', 'nouvelle mission', 'nouvelles missions', 'neue Mission', 'neue Missionen', 'new mission', 'new missions'),
      c('s', 'nouvelle tâche', 'nouvelles tâches', 'neue Aufgabe', 'neue Aufgaben', 'new task', 'new tasks'),
      c('f', 'nouveau document', 'nouveaux documents', 'neues Dokument', 'neue Dokumente', 'new document', 'new documents'),
      c('x', 'tâche faite', 'tâches faites', 'Aufgabe erledigt', 'Aufgaben erledigt', 'task done', 'tasks done'),
      c('k', 'message', 'messages', 'Nachricht', 'Nachrichten', 'message', 'messages'),
      Number(d.o) ? p('OK envoyé ✓', 'OK gesendet ✓', 'OK sent ✓') : ''].filter(Boolean).join(', ') + (d.by ? p(' · par ', ' · von ', ' · by ') + d.by : '');
    v = 'team';
  } else if (k === 'budreq' || k === 'bud') { // v7.7 : demande de budget (organisateurs) et réponse (chef de l'équipe)
    var eur = function (x) { x = Number(x) || 0; return x.toLocaleString(p('fr-FR', 'de-DE', 'en-GB'), { style: 'currency', currency: 'EUR', minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
    var a = Number(d.a) || 0, r = Number(d.r) || 0, of = r ? eur(a) + p(' sur ', ' von ', ' of ') + eur(r) : eur(a);
    if (k === 'budreq') t = (d.chg ? p('Demande de budget modifiée : ', 'Budgetanfrage geändert: ', 'Budget request changed: ') : p('Demande de budget : ', 'Budgetanfrage: ', 'Budget request: ')) + eur(r);
    else if (!a) t = p('Budget refusé', 'Budget abgelehnt', 'Budget refused') + (r ? p(' : ', ': ', ': ') + eur(r) + p(' demandés', ' beantragt', ' requested') : '');
    else if (a < r) t = p('Budget accordé en partie : ', 'Budget teilweise bewilligt: ', 'Budget partly granted: ') + of;
    else t = (d.chg ? p('Budget modifié : ', 'Budget geändert: ', 'Budget changed: ') : p('Budget accordé : ', 'Budget bewilligt: ', 'Budget granted: ')) + eur(a);
    b = [d.c ? p('Équipe ', 'Team ', 'Team ') + q(d.c) : '', d.t || p('budget de l\'équipe', 'Teambudget', 'team budget')].filter(Boolean).join(' · ') + (d.by ? p(' · par ', ' · von ', ' · by ') + d.by : '');
    if (k === 'bud' && d.w && a < r) b = q(d.w) + ' · ' + b; // v8.1 : le message de l'organisateur
    v = 'budget';
  } else if (k === 'event') { t = p('Date ou lieu changé : ', 'Datum oder Ort geändert: ', 'Date or place changed: ') + (d.e || ''); b = line; }
  else t = p('Du nouveau dans ', 'Neues bei ', 'News in ') + (d.e || 'Event Manager Pro');
  if (d.e && k !== 'role' && k !== 'event') b = (b ? b + ' — ' : '') + d.e;
  return { t: t, b: b, v: v };
};

const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Supabase (comptes, données, fichiers, direct) et WhatsApp : toujours en direct, jamais en cache
  if (/supabase\.(co|in)$/.test(url.hostname) || url.hostname.endsWith('supabase.co') || /whatsapp|wa\.me/.test(url.hostname)) return;
  if (url.origin === location.origin && !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // Les vidéos d'aide (environ 18 Mo chacune) ne sont jamais gardées dans le téléphone
  if (url.pathname.includes('/videos/')) return;
  if (req.mode === 'navigate') {
    // Le réseau d'abord (nouvelle version tout de suite), le cache si pas de connexion
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Polices, bibliothèque de connexion, icônes : le cache d'abord, mis à jour en arrière-plan
  e.respondWith(caches.match(req).then(cached => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => cached);
    return cached || net;
  }));
});

/* v7.3 : notifications. Le service d'envoi donne le sujet (rôle, réunion, mission…), le texte est écrit ici dans la langue de la personne. */
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { m = {}; }
  const x = empNotif(m.k, m.d, m.l);
  const jobs = [self.registration.showNotification(x.t, {
    body: x.b, icon: './icons/icon-192.png', badge: './icons/icon-192.png', lang: m.l || 'fr',
    tag: [m.k, m.s, m.r].join('.'), renotify: true, data: { s: m.s, k: m.k, r: m.r }
  }), self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage({ t: 'emp-push' })))];
  if (self.navigator.setAppBadge && m.u) jobs.push(self.navigator.setAppBadge(m.u).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(w => w.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ t: 'emp-open', s: d.s, k: d.k, r: d.r }); return c.focus(); }
    return self.clients.openWindow(self.registration.scope + (d.s ? '?notif=' + encodeURIComponent(d.s + '.' + d.k + ((d.k === 'work' || d.k === 'comment') && d.r ? '.' + d.r : '')) : ''));
  }));
});
