// يعمل قبل سكربتات صفحة المنظومة: يوفر واجهة chrome.runtime
// التي يتوقعها كود التشيك، ويحقن hook ثم content — بلا اكستنشن.
const { ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

window.chrome = window.chrome || {};
window.chrome.runtime = {
  lastError: null,
  getManifest: () => ({ version: '3.2-desktop' }),
  sendMessage: (msg, cb) => {
    ipcRenderer.invoke('eta-msg', msg).then((r) => {
      window.chrome.runtime.lastError = null;
      if (cb) cb(r);
    }).catch(() => {
      window.chrome.runtime.lastError = { message: 'ipc' };
      if (cb) cb(undefined);
    });
  }
};

function inject(file) {
  try {
    const code = fs.readFileSync(path.join(__dirname, 'assets', file), 'utf8');
    (0, eval)(code);
  } catch (e) { console.error('inject', file, e); }
}

// hook عند document_start لالتقاط ردود المنظومة كما الأصل
inject('hook.js');

function injectContent() { inject('content.js'); }
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectContent);
} else {
  injectContent();
}
