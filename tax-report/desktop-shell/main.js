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
const SHELL_VERSION = '1.0.5';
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

async function checkForUpdate() {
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
    const choice = await dialog.showMessageBox(win, {
      type: 'info', title: 'تحديث الإقرار الضريبي',
      message: 'في تحديث جديد للتطبيق (إصدار ' + man.version + ')',
      detail: 'دوس زر «تحديث التطبيق» وهيتحدث في مكانه ويفتح على طول، من غير تحميل ولا فك ضغط، وبياناتك والأيقونة زي ما هي.',
      buttons: ['🔄 تحديث التطبيق', 'بعدين'], defaultId: 0, cancelId: 1
    });
    if (choice.response === 0) { app.relaunch(); app.exit(0); }
  } catch (_) {}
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
    show: false,
    title: 'الإقرار الضريبي الشهري',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  win.once('ready-to-show', () => {
    if (win.isFullScreen()) win.setFullScreen(false);
    if (win.isMaximized()) win.unmaximize();
    win.center();
    win.show();
  });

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

  appView = new WebContentsView({ webPreferences: { session: ses, contextIsolation: true, nodeIntegration: false } });
  etaView = new WebContentsView({
    webPreferences: {
      session: ses, contextIsolation: false, nodeIntegration: false, sandbox: false,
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

// تسليم فاتورة مرحّلة للبرنامج بنفس آلية الأصل: #eta-import + تأكيد #eta-ack
function deliverToApp(payload) {
  return new Promise((resolve) => {
    const ackId = 'a' + Date.now() + '-' + Math.random().toString(36).slice(2, 9);
    const item = Object.assign({ ackId }, payload);
    const base = (appView.webContents.getURL() || APP_URL).split('#')[0];
    const frag = '#eta-import=' + encodeURIComponent(JSON.stringify(item));
    appView.webContents.loadURL(base + frag).catch(() => {});
    const t0 = Date.now();
    (function poll() {
      const url = appView.webContents.getURL() || '';
      const m = /[#&]eta-ack=([^:&]+):([a-z]+)/.exec(url);
      if (m && decodeURIComponent(m[1]) === ackId) {
        const ack = m[2];
        resolve(['added', 'dup', 'incomplete'].includes(ack)
          ? { ok: true, delivered: true, ack }
          : { ok: false, delivered: false });
        return;
      }
      if (Date.now() - t0 > 9000) { resolve({ ok: false, delivered: false, queued: true }); return; }
      setTimeout(poll, 400);
    })();
  });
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
    try {
      addDir(path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'));
    } catch (_) {}

    let created = 0;
    for (const dir of dirs) {
      try {
        if (!fs.existsSync(dir)) continue;
        const lnk = path.join(dir, 'Tax Report.lnk');
        const ok = shell.writeShortcutLink(lnk, 'replace', {
          target: exe,
          cwd: path.dirname(exe),
          icon: ico,
          iconIndex: 0,
          description: 'الإقرار الضريبي الشهري',
          appUserModelId: 'com.tamer.taxreport'
        });
        const exists = fs.existsSync(lnk);
        log.push(dir + ' -> write=' + ok + ' exists=' + exists);
        if (ok && exists) created++;
      } catch (e) {
        log.push(dir + ' -> ERROR ' + (e && e.message));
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
app.whenReady().then(() => {
  if (applyStagedUpdate()) { app.relaunch(); app.exit(0); return; }
  ensureDesktopIcon();
  createWindow();
  setTimeout(ensureDesktopIcon, 3000);
  setTimeout(checkForUpdate, 4000);
  // خطوة 11: أي تعديل ينزل والتطبيق مفتوح يظهر زر «تحديث التطبيق»
  setInterval(checkForUpdate, 30 * 60 * 1000);
});
app.on('window-all-closed', () => app.quit());
