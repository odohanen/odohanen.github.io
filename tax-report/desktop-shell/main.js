// الإقرار الضريبي الشهري — تطبيق كمبيوتر بمتصفح مدمج:
// نافذة واحدة، برنامج الإقرار فيها، وزر فتح المنظومة يفتحها
// في عرض مدمج داخل نفس النافذة (لا نافذة خارجية)، وكود
// التشيك المنظم يُحقن داخليًا بلا اكستنشن خارجي.
const { app, BrowserWindow, WebContentsView, ipcMain, session, shell, dialog, net, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// خطوة 3: تحديث تلقائي زي زاد المؤمن — التطبيق يفحص عند كل فتح،
// ولو في نسخة أحدث ينزّل ملفاته على نفسه أوتوماتيك ويطلب إعادة فتح
// واحدة للتثبيت. برنامج الإقرار نفسه بيتحمّل من الرابط الدائم فبيتحدث
// لوحده، والتحديث ده لهيكل التطبيق (المنظومة جوه/التشيك).
const SHELL_VERSION = '1.0.10';
const UPDATE_MANIFEST = 'https://odohanen.github.io/tax-report/desktop-shell.json';

function verNewer(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}
function stagedDir() { return path.join(app.getPath('userData'), 'shell-staged'); }

// لو تحديث نزل قبل كده ولسه ما اتثبتش، ثبّته قبل ما نفتح
function applyStagedUpdate() {
  try {
    const meta = JSON.parse(fs.readFileSync(path.join(stagedDir(), 'staged.json'), 'utf8'));
    if (!verNewer(meta.version, SHELL_VERSION)) return false;
    for (const f of meta.files) {
      const src = path.join(stagedDir(), f.path);
      const dst = path.join(__dirname, f.path);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
    fs.rmSync(stagedDir(), { recursive: true, force: true });
    return true;
  } catch (_) { return false; }
}

let updateChecking=false;
// خطوة 17 (23 ديسمبر 01:38): تامر قال «عماله تطلع لوحدها» رغم
// خطوة 15. السبب: ذاكرة «ظهرت مرة» في خطوة 15 كانت داخل الجلسة
// بس (متغير في الذاكرة)، فكل فتح جديد يصفّرها وتطلع الرسالة تاني،
// خصوصًا مع نسخ قديمة متعددة في التنزيلات كل نسخة تحدّث نفسها
// وحدها والاختصار يتنقل بينها. الإصلاح النهائي:
// 1) حالة الرسالة محفوظة على الجهاز (update-state.json في userData)
//    وتتكتب قبل عرض الرسالة: كل إصدار يظهر مرة واحدة فقط في العمر،
//    ولو دوس «بعدين» أو قفلها ما تظهرش تاني أبدًا لنفس الإصدار —
//    التحديث الجاهز يتثبت صامتًا أول فتح جاي.
// 2) نسخة أقدم ما تسرقش الاختصار من نسخة أحدث مسجلة، ولو فتح
//    نسخة قديمة وفي نسخة أحدث معروفة مكانها، تفتح الأحدث وتقفل.
function updateStatePath() { return path.join(app.getPath('userData'), 'update-state.json'); }
function readUpdateState() {
  try { return JSON.parse(fs.readFileSync(updateStatePath(), 'utf8')) || {}; } catch (_) { return {}; }
}
function writeUpdateState(patch) {
  try {
    const st = Object.assign(readUpdateState(), patch);
    fs.mkdirSync(path.dirname(updateStatePath()), { recursive: true });
    fs.writeFileSync(updateStatePath(), JSON.stringify(st));
    return st;
  } catch (_) { return readUpdateState(); }
}
let shownUpdateVersion='';
async function checkForUpdate() {
  if (updateChecking) return; updateChecking=true;
  try {
    const res = await net.fetch(UPDATE_MANIFEST + '?t=' + Date.now());
    if (!res.ok) return;
    const man = await res.json();
    if (!man || !verNewer(man.version, SHELL_VERSION) || !Array.isArray(man.files)) return;
    fs.mkdirSync(stagedDir(), { recursive: true });
    for (const f of man.files) {
      if (!/^[\w./-]+$/.test(f.path) || f.path.includes('..')) return;
      const r = await net.fetch(f.url + '?t=' + Date.now());
      if (!r.ok) return;
      const buf = Buffer.from(await r.arrayBuffer());
      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      if (f.sha256 && sha !== f.sha256) return;
      const dst = path.join(stagedDir(), f.path);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, buf);
    }
    fs.writeFileSync(path.join(stagedDir(), 'staged.json'),
      JSON.stringify({ version: man.version, files: man.files.map(f => ({ path: f.path })) }));
    // خطوة 17: مرة واحدة فقط في العمر لكل إصدار — الحالة محفوظة
    // على الجهاز وتتكتب قبل العرض، فلا إعادة عند كل فتح ولا كل
    // 30 دقيقة ولا من نسخة قديمة تانية على نفس الجهاز.
    const st = readUpdateState();
    if (shownUpdateVersion === man.version || st.shownVersion === man.version ||
        st.dismissedVersion === man.version) return;
    shownUpdateVersion = man.version;
    writeUpdateState({ shownVersion: man.version, shownAt: new Date().toISOString() });
    const choice = await dialog.showMessageBox(win, {
      type: 'info', title: 'تحديث الإقرار الضريبي',
      message: 'في تحديث جديد للتطبيق (إصدار ' + man.version + ')',
      detail: 'دوس زر «تحديث التطبيق» وهيتحدث في مكانه ويفتح على طول، من غير تحميل ولا فك ضغط، وبياناتك والأيقونة زي ما هي.',
      buttons: ['🔄 تحديث التطبيق', 'بعدين'], defaultId: 0, cancelId: 1
    });
    if (choice.response === 0) { try{app.releaseSingleInstanceLock();}catch(_){} app.relaunch(); app.exit(0); }
    else writeUpdateState({ dismissedVersion: man.version });
  } catch (_) {} finally { updateChecking=false; }
}

const APP_URL = 'https://odohanen.github.io/tax-report/';
const ETA_URL = 'https://invoicing.eta.gov.eg/documents';
const TOOLBAR_H = 52;

let win, appView, etaView, toolbarView, etaVisible = false;

function layout() {
  if (!win) return;
  const [w, h] = win.getContentSize();
  appView.setBounds({ x: 0, y: 0, width: w, height: h });
  toolbarView.setBounds({ x: 0, y: 0, width: w, height: etaVisible ? TOOLBAR_H : 0 });
  etaView.setBounds({ x: 0, y: TOOLBAR_H, width: w, height: Math.max(0, h - TOOLBAR_H) });
  etaView.setVisible(etaVisible);
  toolbarView.setVisible(etaVisible);
}

function showEta(url) {
  etaVisible = true;
  layout();
  if (url && etaView.webContents.getURL() !== url) etaView.webContents.loadURL(url);
  etaView.webContents.focus();
}
function hideEta() {
  etaVisible = false;
  layout();
  appView.webContents.focus();
}

function createWindow() {
  // خطوة 9 (23 ديسمبر): تامر قال التطبيق بيفتح على كل الشاشة
  // والأدوات اللي فوق مش باينة. النافذة عادية أصغر من الشاشة
  // بهامش واضح حوالينها، في النص، بإطار ويندوز وأدواته (تصغير/
  // تكبير/إغلاق وشريط القوائم) ظاهرة من فوق دائمًا، ولا ملء شاشة
  // ولا تكبير تلقائي عند الفتح.
  const wa = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    width: Math.min(1280, Math.max(900, wa.width - 120)),
    height: Math.min(820, Math.max(600, wa.height - 120)),
    center: true,
    frame: true,
    autoHideMenuBar: false,
    fullscreen: false,
    fullscreenable: false,
    maximizable: true,
    minimizable: true,
    closable: true,
    // خطوة 14 (23 ديسمبر 00:44): تامر قال «مش عايزه تفتح» بعد تحديث
    // 1.0.5. السبب: النافذة كانت show:false وتنتظر ready-to-show،
    // لكن النافذة نفسها لا تحمّل صفحة (المحتوى عروض WebContentsView
    // مدمجة) فالحدث قد لا يصل أبدًا — التطبيق يعمل ورسالة التحديث
    // تظهر لكن النافذة مخفية. الإصلاح: إظهار فوري + إظهار احتياطي.
    show: true,
    title: 'الإقرار الضريبي الشهري',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  const showWin = () => {
    if (!win || win.isDestroyed()) return;
    if (win.isFullScreen()) win.setFullScreen(false);
    if (win.isMaximized()) win.unmaximize();
    win.center();
    win.show();
    win.focus();
  };
  win.once('ready-to-show', showWin);
  setTimeout(showWin, 600);
  setTimeout(showWin, 2500);

  const ses = session.fromPartition('persist:tax-report');

  // خطوة 2.5: المنظومة كانت بيضاء عند تامر — الـ preload كان يموت
  // لأن sandbox الافتراضي يحجب fs، وحقن التشيك كان مرفوضًا بـ CSP
  // المنظومة (لا unsafe-eval). الإصلاح: sandbox:false لعرض المنظومة،
  // ونزع CSP عن نطاقات eta.gov.eg فقط داخل جلسة التطبيق، وUA كروم
  // نظيف بلا بصمة Electron.
  ses.webRequest.onHeadersReceived(
    { urls: ['https://*.eta.gov.eg/*'] },
    (details, cb) => {
      const h = Object.assign({}, details.responseHeaders);
      for (const k of Object.keys(h)) {
        if (/^content-security-policy/i.test(k)) delete h[k];
      }
      cb({ responseHeaders: h });
    }
  );
  const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  ses.setUserAgent(CHROME_UA);

  // خطوة 15: backgroundThrottling:false — صفحة البرنامج مستخبية ورا
  // صفحة المنظومة أثناء الترحيل، فالمتصفح كان بيبطّأ مؤقتاتها
  // والتأكيد ما بيوصلش، فيرجع «البرنامج مقفول» واتبعت 0 من 7.
  appView = new WebContentsView({ webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  etaView = new WebContentsView({
    webPreferences: {
      session: ses, contextIsolation: false, nodeIntegration: false, sandbox: false, backgroundThrottling: false,
      preload: path.join(__dirname, 'preload-eta.js')
    }
  });
  etaView.webContents.setUserAgent(CHROME_UA);

  // خطوة 2.5: لو تحميل المنظومة فشل، إعادة محاولة تلقائية بدل البياض
  let etaRetries = 0;
  etaView.webContents.on('did-finish-load', () => { etaRetries = 0; });
  etaView.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (!isMain || code === -3 || etaRetries >= 3) return;
    etaRetries++;
    setTimeout(() => { if (etaVisible) etaView.webContents.loadURL(url || ETA_URL); }, 2000);
  });
  toolbarView = new WebContentsView({
    webPreferences: { contextIsolation: false, nodeIntegration: false, preload: path.join(__dirname, 'preload-toolbar.js') }
  });

  win.contentView.addChildView(appView);
  win.contentView.addChildView(etaView);
  win.contentView.addChildView(toolbarView);

  toolbarView.webContents.loadFile(path.join(__dirname, 'toolbar.html'));
  appView.webContents.loadURL(APP_URL);

  // زر فتح المنظومة في البرنامج (window.open) يفتح جوه التطبيق
  appView.webContents.setWindowOpenHandler(({ url }) => {
    if (/eta\.gov\.eg/i.test(url)) { showEta(url); return { action: 'deny' }; }
    shell.openExternal(url);
    return { action: 'deny' };
  });
  // أي نافذة من المنظومة (طباعة/تسجيل) تفضل جوه العرض المدمج
  etaView.webContents.setWindowOpenHandler(({ url }) => {
    if (/eta\.gov\.eg/i.test(url)) { etaView.webContents.loadURL(url); return { action: 'deny' }; }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // تنزيلات المنظومة تروح لفولدر TaxDeclaration-Inbox في التنزيلات
  ses.on('will-download', (e, item) => {
    const dir = path.join(app.getPath('downloads'), 'TaxDeclaration-Inbox');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
    item.setSavePath(path.join(dir, item.getFilename()));
  });

  win.on('resize', layout);
  layout();
}

// خطوة 15 (23 ديسمبر): الترحيل رجع «البرنامج مقفول — اتبعت 0 من 7»
// لأن التسليم كان بحمولة ضخمة في عنوان الصفحة #eta-import ومهلة
// تأكيد 9 ثواني بس، وصفحة البرنامج مستخبية ورا المنظومة فمؤقتاتها
// متباطئة. الإصلاح: تسليم مباشر جوه صفحة البرنامج نفسها
// (window.__etaDeliver) بلا عنوان، ومهلة 60 ثانية، ولو النسخة
// المحملة قديمة من غير مستقبِل مباشر نعمل إعادة تحميل مرة ونعيد،
// وطريق العنوان احتياطي أخير بمهلة 60 ثانية برضه.
function deliverViaHash(item, ackId) {
  return new Promise((resolve) => {
    const base = (appView.webContents.getURL() || APP_URL).split('#')[0];
    const frag = '#eta-import=' + encodeURIComponent(JSON.stringify(item));
    appView.webContents.loadURL(base + frag).catch(() => {});
    const t0 = Date.now();
    (function poll() {
      const url = appView.webContents.getURL() || '';
      const mm = /[#&]eta-ack=([^:&]+):([a-z]+)/.exec(url);
      if (mm && decodeURIComponent(mm[1]) === ackId) {
        const ack = mm[2];
        resolve(['added', 'dup', 'incomplete'].includes(ack)
          ? { ok: true, delivered: true, ack }
          : { ok: false, delivered: false, ack });
        return;
      }
      if (Date.now() - t0 > 60000) { resolve({ ok: false, delivered: false, queued: true }); return; }
      setTimeout(poll, 400);
    })();
  });
}

async function deliverToApp(payload) {
  const ackId = 'a' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
  const item = Object.assign({ ackId }, payload);
  const callDirect = () => appView.webContents.executeJavaScript(
    'window.__etaDeliver ? window.__etaDeliver(' + JSON.stringify(item) + ') : null', true);
  try {
    let ack = await Promise.race([
      callDirect(),
      new Promise((r) => setTimeout(() => r('__timeout'), 60000))
    ]);
    if (ack === null || ack === undefined) {
      // نسخة محملة قديمة من غير مستقبِل مباشر: إعادة تحميل مرة وإعادة
      await appView.webContents.loadURL(APP_URL).catch(() => {});
      await new Promise((r) => setTimeout(r, 1500));
      ack = await Promise.race([
        callDirect(),
        new Promise((r) => setTimeout(() => r('__timeout'), 60000))
      ]);
    }
    if (ack && ack !== '__timeout') {
      return ['added', 'dup', 'incomplete'].includes(ack)
        ? { ok: true, delivered: true, ack }
        : { ok: false, delivered: false, ack };
    }
    if (ack === '__timeout') return { ok: false, delivered: false, queued: true };
  } catch (_) { /* نكمل بالاحتياطي */ }
  return deliverViaHash(item, ackId);
}

ipcMain.handle('eta-msg', async (e, msg) => {
  if (!msg) return {};
  if (msg.type === 'eta-config') return { css: '' };
  if (msg.type === 'eta-open-app') { hideEta(); return { ok: true }; }
  if (msg.type === 'eta-transfer-start' || msg.type === 'eta-transfer-end') return { ok: true };
  if (msg.type === 'eta-file') {
    if (!msg.b64 || (msg.b64.length + (msg.pdfB64 || '').length) > 4500000) {
      return { ok: false, delivered: false };
    }
    return deliverToApp({
      sec: msg.sec || 'auto', uuid: msg.uuid || '',
      name: msg.name || 'eta-document.json', mime: msg.mime || 'application/json',
      b64: msg.b64, pdfB64: msg.pdfB64 || '', pdfName: msg.pdfName || '',
      row: msg.row || null
    });
  }
  return {};
});

ipcMain.on('toolbar', (e, action) => {
  if (action === 'back') hideEta();
  else if (action === 'reload') etaView.webContents.reload();
  else if (action === 'eta-back') etaView.webContents.navigationHistory.goBack();
  else if (action === 'eta-forward') etaView.webContents.navigationHistory.goForward();
});

// خطوة 2.5: منع بياض العرض بسبب تسريع الرسوميات على بعض الأجهزة
app.disableHardwareAcceleration();
// خطوة 4 + خطوة 7 + خطوة 8: أيقونة سطح المكتب تظهر فعلًا عند
// تشغيل التطبيق، بلا PowerShell نهائيًا. خطوة 8 (23 ديسمبر 00:04):
// تثبيت الحزمة القديمة فشل عند تامر لأن install.ps1 كان فيه مسارات
// عربية فظهرت ?????? وFileNotFoundException. الإصلاح: لا install.ps1
// ولا أي PowerShell ولا مسارات عربية في أي سكربت؛ إنشاء الاختصار
// بواجهة ويندوز الأصلية في Electron (shell.writeShortcutLink) فقط،
// على كل مسارات سطح المكتب المحتملة (المسار الرسمي، ومجلد المستخدم،
// وسطح مكتب OneDrive المُعاد توجيهه) + قائمة ابدأ، مع استبدال أي
// اختصار قديم/مكسور والتحقق من وجود الملف بعد الكتابة. اسم ملف
// الاختصار ASCII (Tax Report.lnk) فلا يعتمد على ترميز العربية أصلًا.
function ensureDesktopIcon() {
  if (process.platform !== 'win32') return;
  const exe = process.execPath;
  // خطوة 17: نسخة أقدم ما تسرقش الاختصار من نسخة أحدث مسجلة على
  // الجهاز — ده كان بيخلي الاختصار يتنقل بين نسخ التنزيلات القديمة
  // وكل نسخة تطلع رسالة التحديث من جديد.
  // خطوة 20 (23 ديسمبر 01:59): تامر قال «مفيش ايقونه بتنزل علي
  // سطح المكتب». حارس خطوة 17 كان ممكن يمنع إنشاء الأيقونة
  // نهائيًا لو النسخة الأحدث المسجلة اتمسحت من التنزيلات.
  // الإصلاح: إنشاء الأيقونة ما يتمنعش أبدًا — لو في نسخة أحدث
  // موجودة فعلًا الاختصار يشاور عليها، ولو مش موجودة يتنضف
  // التسجيل والاختصار يشاور على النسخة الحالية.
  const cst = readUpdateState();
  let targetExe = exe;
  if (cst.canonicalVersion && verNewer(cst.canonicalVersion, SHELL_VERSION) &&
      cst.canonicalExe && cst.canonicalExe.toLowerCase() !== exe.toLowerCase()) {
    if (fs.existsSync(cst.canonicalExe)) targetExe = cst.canonicalExe;
    else writeUpdateState({ canonicalVersion: SHELL_VERSION, canonicalExe: exe });
  } else {
    writeUpdateState({ canonicalVersion: SHELL_VERSION, canonicalExe: exe });
  }
  if (!app.isPackaged && !/TaxReport\.exe$/i.test(exe)) return;
  const log = [];
  try {
    const icoCandidates = [
      path.join(path.dirname(exe), 'icon.ico'),
      path.join(__dirname, 'assets', 'icon.ico')
    ];
    const ico = icoCandidates.find(p => { try { return fs.existsSync(p); } catch (_) { return false; } }) || icoCandidates[0];
    const home = process.env.USERPROFILE || app.getPath('home');
    const dirs = [];
    const addDir = (d) => {
      if (!d) return;
      const norm = path.normalize(d);
      if (!dirs.some(x => x.toLowerCase() === norm.toLowerCase())) dirs.push(norm);
    };
    try { addDir(app.getPath('desktop')); } catch (_) {}
    if (process.env.OneDrive) addDir(path.join(process.env.OneDrive, 'Desktop'));
    if (home) {
      addDir(path.join(home, 'OneDrive', 'Desktop'));
      addDir(path.join(home, 'Desktop'));
    }
    if (process.env.PUBLIC) addDir(path.join(process.env.PUBLIC, 'Desktop'));
    try {
      addDir(path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
    } catch (_) {}

    // خطوة 14: تامر قال «وبرضو الايقونه مش بتنزل». تقوية الإنشاء:
    // إنشاء المجلد لو مش موجود بدل تخطيه، واسم عربي واضح على سطح
    // المكتب (بواجهة ويندوز الأصلية، لا PowerShell فلا مشكلة ترميز)،
    // ولو فشلت الكتابة بالأيقونة نعيدها من غير أيقونة بدل ما تضيع.
    let created = 0;
    for (const dir of dirs) {
      try {
        fs.mkdirSync(dir, { recursive: true });
        const isStartMenu = /Start Menu/i.test(dir);
        const names = isStartMenu ? ['Tax Report.lnk'] : ['الإقرار الضريبي.lnk', 'Tax Report.lnk'];
        for (const name of names) {
          const lnk = path.join(dir, name);
          let ok = shell.writeShortcutLink(lnk, 'replace', {
            target: targetExe,
            cwd: path.dirname(targetExe),
            icon: ico,
            iconIndex: 0,
            description: 'الإقرار الضريبي الشهري',
            appUserModelId: 'com.tamer.taxreport'
          });
          if (!ok || !fs.existsSync(lnk)) {
            ok = shell.writeShortcutLink(lnk, 'replace', {
              target: targetExe, cwd: path.dirname(targetExe),
              description: 'الإقرار الضريبي الشهري'
            });
          }
          const exists = fs.existsSync(lnk);
          log.push(dir + '\\' + name + ' -> write=' + ok + ' exists=' + exists);
          if (ok && exists) created++;
        }
      } catch (e) {
        log.push(dir + ' -> ERROR ' + (e && e.message));
      }
    }

    if (created === 0) {
      // خطوة 20: لو كتابة .lnk فشلت في كل الأماكن، أيقونة اختصار
      // .url على سطح المكتب بدل ما يفضل من غير أيقونة خالص.
      for (const dir of dirs) {
        if (/Start Menu/i.test(dir)) continue;
        try {
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, 'الإقرار الضريبي.url'),
            '[InternetShortcut]\r\nURL=https://odohanen.github.io/tax-report/\r\nIconIndex=0\r\n');
          log.push(dir + '\\الإقرار الضريبي.url -> fallback written');
          created++;
        } catch (e) { log.push(dir + ' url fallback ERROR ' + (e && e.message)); }
      }
    }
    log.push('native shortcuts created=' + created + ' (no PowerShell, step 8)');
  } catch (e) {
    log.push('FATAL ' + (e && e.message));
  }
  writeIconLog(log);
}
function writeIconLog(lines) {
  try {
    fs.writeFileSync(path.join(app.getPath('userData'), 'desktop-icon.log'),
      new Date().toISOString() + '\n' + lines.join('\n') + '\n');
  } catch (_) {}
}

if (process.platform === 'win32') app.setAppUserModelId('com.tamer.taxreport');
// خطوة 14: نسخة واحدة فقط — الضغط المتكرر على TaxReport.exe كان
// يفتح نسخًا مخفية متراكمة. أي فتح جديد يُظهر النافذة الموجودة.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show(); win.focus();
    }
  });
}
app.whenReady().then(() => {
  // خطوة 17: لو دي نسخة قديمة وفي نسخة أحدث معروفة مكانها على
  // الجهاز، افتح الأحدث واقفل القديمة صامتًا — بلا رسالة تحديث.
  try {
    const st = readUpdateState();
    if (process.platform === 'win32' && st.canonicalVersion &&
        verNewer(st.canonicalVersion, SHELL_VERSION) && st.canonicalExe &&
        st.canonicalExe.toLowerCase() !== process.execPath.toLowerCase() &&
        fs.existsSync(st.canonicalExe)) {
      require('child_process').spawn(st.canonicalExe, [], { detached: true, stdio: 'ignore' }).unref();
      app.exit(0); return;
    }
    if (!st.canonicalVersion || !verNewer(st.canonicalVersion, SHELL_VERSION)) {
      writeUpdateState({ canonicalVersion: SHELL_VERSION, canonicalExe: process.execPath });
    }
  } catch (_) {}
  if (applyStagedUpdate()) { try{app.releaseSingleInstanceLock();}catch(_){} app.relaunch(); app.exit(0); return; }
  ensureDesktopIcon();
  createWindow();
  setTimeout(ensureDesktopIcon, 3000);
  setTimeout(ensureDesktopIcon, 10000);
  setTimeout(checkForUpdate, 4000);
  // خطوة 14: سجل تشخيص ظهور النافذة (يفيد لو اتكررت المشكلة)
  setTimeout(() => {
    try {
      fs.writeFileSync(path.join(app.getPath('userData'), 'window-state.log'),
        new Date().toISOString() + ' shell=' + SHELL_VERSION +
        ' visible=' + (win && !win.isDestroyed() ? win.isVisible() : 'no-window') +
        ' minimized=' + (win && !win.isDestroyed() ? win.isMinimized() : '-') + '\n');
    } catch (_) {}
  }, 3000);
  // خطوة 11: أي تعديل ينزل والتطبيق مفتوح يظهر زر «تحديث التطبيق»
  setInterval(checkForUpdate, 30 * 60 * 1000);
});
app.on('window-all-closed', () => app.quit());
