(function(){
if(window.__etaTick>=14)return;window.__etaTick=14;
function etaSafe(fn){try{return fn();}catch(e){return null;}}
function etaVersion(){
  try{
    if(window.chrome&&chrome.runtime&&chrome.runtime.getManifest)
      return 'إضافة '+chrome.runtime.getManifest().version;
  }catch(e){}
  return 'تعليم v12';
}
/* لو نسخة قديمة من السكربت سايبة شريط/طبقة في الصفحة، نشيلها
   عشان ما يحصلش تكرار ولا بوكسات وهمية من نسختين */
etaSafe(function(){
  ['eta-tick-bar','eta-tick-layer','eta-panel'].forEach(function(id){
    var el=document.getElementById(id);if(el)el.remove();});
});
/* مربعات تعليم فواتير المنظومة v8 — تعليم متجمع من كل الصفحات بالترتيب، لوحة ترحيل واحدة منبثقة احترافية 3D، تنزيل الكل مرة واحدة، ومنع صفحة الطباعة أثناء الترحيل — البوكسات طبقة عائمة فوق الصفحة:
   ما بنلمسش أي كلمة أو عنصر في صفحة المنظومة، فالصيغة والأسماء
   تفضل زي ما هي بالظبط. وكمان بنمنع ترجمة المتصفح التلقائية عن
   الصفحة لأنها هي اللي كانت بتلخبط الكلمات والأيقونات. */
try{
  var de=document.documentElement;
  de.setAttribute('translate','no');
  if(de.classList)de.classList.add('notranslate');
  var head=document.head||de;
  if(head&&!document.querySelector('meta[name="google"][content="notranslate"]')){
    var m=document.createElement('meta');
    m.setAttribute('name','google');m.setAttribute('content','notranslate');
    head.appendChild(m);
  }
}catch(e){}

/* توسيع خانات الأسماء عشان اسم الشركة يبان كامل — CSS بس، ما بنغيرش
   أي كلمة. وعلى الكمبيوتر الإضافة بتجيب أحدث CSS لحظة فتح/رفرش
   الصفحة، فأي تعديل عرض جديد يسمع بمجرد رفرش من غير تنزيل. */
var ETA_WIDE_CSS="table,mat-table,.mat-table{width:max-content!important;min-width:100%!important}\nth,td,mat-header-cell,mat-cell,.mat-header-cell,.mat-cell,[role=\"columnheader\"],[role=\"cell\"]{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word!important}\ntd,mat-cell,.mat-cell,[role=\"cell\"]{min-width:150px!important;max-width:360px!important}\ntd *,mat-cell *,.mat-cell *{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important}\n[class*=\"issuer\"],[class*=\"receiver\"],[class*=\"seller\"],[class*=\"buyer\"],[class*=\"party\"],[class*=\"name\"]{min-width:280px!important;max-width:440px!important}";
function etaWide(css){
  try{
    var st=document.getElementById('eta-wide-style');
    if(!st){st=document.createElement('style');st.id='eta-wide-style';
      (document.head||document.documentElement).appendChild(st);}
    if(css&&st.textContent!==css)st.textContent=css;
  }catch(e){}
}
etaWide(ETA_WIDE_CSS);
try{
  if(window.chrome&&chrome.runtime&&chrome.runtime.sendMessage){
    chrome.runtime.sendMessage({type:'eta-config'},function(r){
      try{if(r&&r.css)etaWide(r.css);}catch(e){}
      setTimeout(placeAll,300);
    });
  }
}catch(e){}
var UUID=/[0-9A-Z]{26}/;
function rowOf(el){
  var r=el.closest&&el.closest('tr,mat-row,[role="row"],li');
  if(r)return r;
  var n=el;
  for(var i=0;i<8&&n&&n.parentElement;i++){
    n=n.parentElement;
    if(n.querySelectorAll&&n.querySelectorAll('button,[role="button"]').length&&
       (n.textContent||'').length<600)return n;
  }
  return el.parentElement||el;
}
function rows(){
  var out=[],seen=[];
  function push(r){if(r&&seen.indexOf(r)<0){seen.push(r);out.push(r);}}
  document.querySelectorAll('a,span,div,td').forEach(function(e){
    if(e.closest&&e.closest('#eta-tick-bar,#eta-panel,#eta-tick-layer'))return;
    var t=(e.textContent||'').trim();
    if(t.length>=26&&t.length<=40&&UUID.test(t))push(rowOf(e));
  });
  if(!out.length){
    document.querySelectorAll('tr,mat-row,[role="row"],li').forEach(function(r){
      if(UUID.test(r.textContent||''))push(r);
    });
  }
  return out;
}
/* طبقة البوكسات العائمة — بره عناصر الصفحة تمامًا */
var layer=null,entries=[];
function ensureLayer(){
  if(layer&&layer.isConnected)return layer;
  var host=document.body||document.documentElement;
  if(!host)return null;
  layer=document.createElement('div');layer.id='eta-tick-layer';
  layer.className='notranslate';layer.setAttribute('translate','no');
  layer.style.cssText='position:fixed;inset:0;z-index:2147483646;pointer-events:none;direction:rtl';
  host.appendChild(layer);
  /* لو الطبقة اتمسحت واتعملت من جديد، البوكسات القديمة ترجع لها */
  etaSafe(function(){entries.forEach(function(en){
    if(en.label&&!en.label.isConnected)layer.appendChild(en.label);});});
  return layer;
}
function place(entry){
  try{
  var r=entry.row;
  if(!r.isConnected){entry.label.remove();return false;}
  var rect=r.getBoundingClientRect();
  if(!rect.width||rect.bottom<0||rect.top>window.innerHeight){
    entry.label.style.display='none';return true;
  }
  entry.label.style.display='inline-flex';
  var x=rect.left>=46?rect.left-42:rect.left+4;
  entry.label.style.left=x+'px';
  entry.label.style.top=(rect.top+Math.max(0,(rect.height-36)/2))+'px';
  return true;
  }catch(e){return true;}
}
function placeAll(){etaSafe(function(){entries=entries.filter(place);});}
function bar(){
  var b=document.getElementById('eta-tick-bar');
  if(b&&b.isConnected&&b.querySelector('#eta-tick-go'))return b;
  if(b)etaSafe(function(){b.remove();});
  var host=document.body||document.documentElement;
  if(!host)return null;
  b=document.createElement('div');b.id='eta-tick-bar';
  b.className='notranslate';b.setAttribute('translate','no');
  b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:2147483647;background:#052e22;color:#fff;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:center;font-family:sans-serif;direction:rtl;box-shadow:0 -4px 18px rgba(0,0,0,.4)';
  b.innerHTML='<span id="eta-tick-ver" style="background:#065f46;border:1px solid #34d399;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:bold;white-space:nowrap">✔️ '+etaVersion()+'</span>'
    +'<span id="eta-tick-count" style="font-weight:bold">✔️ مربعات التعليم شغالة — افتح «الوثائق الأخيرة» وعلّم على الفواتير</span>'
    +'<button id="eta-tick-all" style="background:#065f46;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-size:15px;cursor:pointer">علّم الكل في كل الصفحات</button>'
    +'<button id="eta-tick-clear" style="background:#7f1d1d;color:#fff;border:0;border-radius:10px;padding:10px 14px;font-size:15px;cursor:pointer">مسح التعليم</button>'
    +'<button id="eta-tick-go" style="background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:0;border-radius:10px;padding:10px 18px;font-size:16px;font-weight:bold;cursor:pointer;box-shadow:0 8px 18px -8px rgba(0,0,0,.8)">🗂️ لوحة الترحيل ✔️</button>';
  host.appendChild(b);
  b.querySelector('#eta-tick-all').onclick=function(){markAllPages(b);};
  b.querySelector('#eta-tick-clear').onclick=function(){
    selected={};saveSelected();
    entries.forEach(function(en){en.box.checked=false;});
    count();
  };
  b.querySelector('#eta-tick-go').onclick=openPanel;
  return b;
}

/* تعليم كل الفواتير في كل الصفحات دفعة واحدة (أمر تامر 22 ديسمبر
   22:31): نقلّب الصفحات تلقائيًا ونعلّم كل صف، والتعليم محفوظ
   بالمعرّفات، والمرفوع بعدها هو المعلّم عليه فقط من لوحة الترحيل. */
var etaMarkAllStop=false;
function etaNextBtn(){
  var cands=document.querySelectorAll(
    'button[aria-label*="Next" i],button[aria-label*="التالي"],'+
    '.mat-mdc-paginator-navigation-next,.mat-paginator-navigation-next');
  for(var i=0;i<cands.length;i++){
    var b=cands[i];
    if(!b.disabled&&b.getAttribute('aria-disabled')!=='true'&&
       b.offsetParent!==null)return b;
  }
  return null;
}
function etaPageUuids(){
  var out={};
  entries.forEach(function(en){var m=metaOf(en);if(m.uuid)out[m.uuid]=1;});
  return out;
}
function etaWaitPageChange(prev,ms){
  return new Promise(function(resolve){
    var t0=Date.now();
    (function poll(){
      addBoxes();
      var cur=etaPageUuids();
      var changed=Object.keys(cur).some(function(k){return !prev[k];});
      if(changed&&Object.keys(cur).length){resolve(true);return;}
      if(Date.now()-t0>ms){resolve(false);return;}
      setTimeout(poll,350);
    })();
  });
}
async function markAllPages(barEl){
  if(window.__etaMarkAll)return;
  window.__etaMarkAll=true;etaMarkAllStop=false;
  var btn=barEl.querySelector('#eta-tick-all');
  var label=btn?btn.textContent:'';
  if(btn)btn.textContent='⏹ وقّف التعليم';
  if(btn)btn.onclick=function(){etaMarkAllStop=true;};
  var pages=0;
  try{
    while(!etaMarkAllStop&&pages<500){
      addBoxes();
      entries.forEach(function(en){
        var m=metaOf(en);
        if(m.uuid&&!selected[m.uuid]){en.box.checked=true;onTick(en);}
        else if(m.uuid)en.box.checked=true;
      });
      count();pages++;
      var prev=etaPageUuids();
      var next=etaNextBtn();
      if(!next)break;
      next.click();
      var changed=await etaWaitPageChange(prev,8000);
      if(!changed)break;
    }
  }catch(e){}
  window.__etaMarkAll=false;
  if(btn){btn.textContent=label;btn.onclick=function(){markAllPages(barEl);};}
  count();
  var el=document.getElementById('eta-tick-count');
  if(el)el.textContent='✔️ اتعلّم على '+selList().length+
    ' فاتورة من كل الصفحات ('+pages+' صفحة) — المرفوع هو المعلّم عليه بس، افتح «لوحة الترحيل»';
}

function selList(){
  return Object.keys(selected).map(function(k){return selected[k];})
    .sort(function(a,b){return a.order-b.order;});
}
function count(){
  etaSafe(function(){
  var n=selList().length;
  var total=entries.length;
  var el=document.getElementById('eta-tick-count');
  var t=n?('معلّم على '+n+' فاتورة متجمعة من كل الصفحات بالترتيب ✔️ افتح «لوحة الترحيل»')
    :(total?('علّم على الفواتير اللي عايز ترحّلها ('+total+' في الصفحة) — التعليم بيتحفظ وانت بتنقل بين الصفحات')
           :'✔️ مربعات التعليم شغالة — افتح «الوثائق الأخيرة» وعلّم على الفواتير');
  if(el&&el.textContent!==t)el.textContent=t;
  var go=document.getElementById('eta-tick-go');
  if(go)go.textContent='🗂️ لوحة الترحيل ('+n+') ✔️';
  });
}
function addBoxes(){
  /* الشريط الأخضر يترسم الأول ومن غير اعتماد على أي خطوة تانية،
     فحتى لو خطوة وقعت يفضل ظاهر ويبان إن الإضافة شغالة ورقمها */
  etaSafe(bar);
  etaSafe(function(){
    if(document.head&&!document.querySelector('meta[name="google"][content="notranslate"]')){
      var m=document.createElement('meta');
      m.setAttribute('name','google');m.setAttribute('content','notranslate');
      document.head.appendChild(m);
    }
    document.documentElement.setAttribute('translate','no');
  });
  etaSafe(function(){etaWide();});
  etaSafe(function(){ensureLayer();});
  etaSafe(function(){
  rows().forEach(function(r){
   etaSafe(function(){
    for(var i=0;i<entries.length;i++)if(entries[i].row===r){
      var mR=metaOf(entries[i]);
      entries[i].box.checked=!!(mR.uuid&&selected[mR.uuid]);
      return;
    }
    var label=document.createElement('label');
    label.className='eta-tick-label notranslate';
    label.setAttribute('translate','no');
    label.style.cssText='position:fixed;display:inline-flex;align-items:center;gap:4px;background:#052e22;border:2px solid #10b981;border-radius:10px;padding:2px 5px;cursor:pointer;pointer-events:auto;z-index:2147483646;box-shadow:0 2px 8px rgba(0,0,0,.35)';
    var c=document.createElement('input');
    c.type='checkbox';c.className='eta-tick-box';
    c.style.cssText='width:27px;height:27px;accent-color:#10b981;cursor:pointer;margin:0;flex:none';
    var en0={row:r,label:label,box:c};
    c.addEventListener('change',function(){onTick(en0);count();});
    label.addEventListener('click',function(e){e.stopPropagation();});
    label.appendChild(c);
    layer.appendChild(label);
    entries.push(en0);
    var m0=metaOf(en0);
    if(m0.uuid&&selected[m0.uuid]){c.checked=true;
      selected[m0.uuid].meta=m0;saveSelected();}
   });
  });
  });
  etaSafe(placeAll);
  etaSafe(count);
}

/* بيانات كل فاتورة من صفها في المنظومة — للمعاينة قبل الترحيل */
function escH(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

/* تطبيع عربي: تشكيل/همزات/أرقام عربية وفواصلها، عشان عناوين
   المنظومة الحقيقية «المُصدر (من)» و«المتلقي (إلى)» و«الاجمالي»
   والأرقام «١٢٦٬٥٤٠٫٠٠» تتقرأ صح */
function etaDigits(v){
  return String(v==null?'':v)
    .replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d);})
    .replace(/[۰-۹]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d);});
}
function etaNorm(v){
  return etaDigits(v).replace(/[ً-ٰٟـ]/g,'')
    .replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
    .replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .toLowerCase().replace(/\s+/g,' ').trim();
}
function etaParseNum(v){
  if(typeof v==='number')return isFinite(v)?v:NaN;
  var t=etaDigits(v).replace(/٫/g,'.').replace(/٬/g,'')
    .replace(/[،\s]/g,'').replace(/ج\.?م\.?|egp/gi,'');
  if(t.indexOf(',')>=0&&t.indexOf('.')>=0)t=t.replace(/,/g,'');
  else if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t))t=t.replace(/,/g,'');
  else t=t.replace(',','.');
  var m=t.match(/-?\d+(\.\d+)?/);
  var n=m?parseFloat(m[0]):NaN;
  return isFinite(n)?n:NaN;
}
/* استخراج منظم من خانات (عنوان: قيمة): البائع وتسجيله ٩ أرقام،
   رقم الوثيقة، تاريخ الإصدار، الصافي، القيمة المضافة، الخصم
   تحت حساب الضريبة أو صفر، والإجمالي — بالترتيب ده */
function etaStructured(fields){
  var out={sellerName:'',sellerTaxId:'',buyerName:'',buyerTaxId:'',
    documentNumber:'',issueDate:'',netAmount:NaN,vatAmount:NaN,
    whtAmount:NaN,totalAmount:NaN};
  var money=[],parties=[];
  (fields||[]).forEach(function(f){
    var label=etaNorm(f.label||''),val=String(f.value||'').trim();
    if(!val)return;
    var n=etaParseNum(val);
    if(!isNaN(n)&&n>0&&String(Math.round(n)).length!==9)money.push(n);
    var reg9=(etaDigits(val).match(/\b\d{9}\b/)||[''])[0];
    if(reg9&&/[^\d]/.test(etaDigits(val).replace(reg9,'')))parties.push(val);
    if(/خصم تحت حساب الضريبه|ارباح تجاريه|withhold|wht/.test(label))
      out.whtAmount=n;
    else if(/قيمه مضافه|vat/.test(label))out.vatAmount=n;
    else if(/اجمالي المبيعات|صافي|net/.test(label))out.netAmount=n;
    else if(/تسجيل|rin|registration/.test(label)&&
            !/مصدر|متلقي|مستلم/.test(label)){
      if(/بائع|مورد|seller/.test(label))out.sellerTaxId=etaDigits(val).replace(/\D/g,'');
      else if(!out.sellerTaxId)out.sellerTaxId=etaDigits(val).replace(/\D/g,'');
    }
    else if(/بائع|مورد|مصدر|issuer|seller/.test(label)){
      out.sellerName=etaDigits(val).replace(/\b\d{9}\b/g,'')
        .replace(/[-–—:()]/g,' ').replace(/\s+/g,' ').trim();
      if(reg9)out.sellerTaxId=reg9;
    }
    else if(/متلقي|مستلم|مستقبل|مشتري|receiver|buyer/.test(label)){
      out.buyerName=etaDigits(val).replace(/\b\d{9}\b/g,'')
        .replace(/[-–—:()]/g,' ').replace(/\s+/g,' ').trim();
      if(reg9)out.buyerTaxId=reg9;
    }
    else if(/اجمالي|total/.test(label))out.totalAmount=n;
    else if(/تاريخ|date/.test(label))out.issueDate=etaDigits(val);
    else if(/رقم|internal|document/.test(label)&&
            !/فريد|uuid|اصدار|version/.test(label)&&val.length<=24)
      out.documentNumber=etaDigits(val).trim();
  });
  if(!out.sellerName&&parties.length){
    var pp=parties[0];
    out.sellerName=etaDigits(pp).replace(/\b\d{9}\b/g,'')
      .replace(/[-–—:()]/g,' ').replace(/\s+/g,' ').trim();
    if(!out.sellerTaxId)
      out.sellerTaxId=(etaDigits(pp).match(/\b\d{9}\b/)||[''])[0];
  }
  /* إجمالي غير معقول: رقم تسجيل ٩ أرقام أو أكبر بكتير من
     الصافي — يترفض ويتحسب من الصافي+الضريبة لو موجودة */
  if(!isNaN(out.totalAmount)&&
     (String(Math.round(out.totalAmount)).length===9||
      (!isNaN(out.netAmount)&&out.totalAmount>out.netAmount*1.6+100)))
    out.totalAmount=NaN;
  if(isNaN(out.totalAmount)&&!isNaN(out.netAmount)){
    var bigger=money.filter(function(v){
      return v>out.netAmount&&v<=out.netAmount*1.6+100;});
    if(bigger.length)out.totalAmount=Math.max.apply(null,bigger);
    else if(!isNaN(out.vatAmount))
      out.totalAmount=out.netAmount+out.vatAmount+(out.whtAmount||0);
  }
  ['sellerName','buyerName'].forEach(function(k){
    out[k]=String(out[k]||'')
      .replace(/الإسم|الاسم|رقم التسجيل|النوع|شركة|العنوان|كود النشاط الضريبي/g,' ')
      .replace(/\s+/g,' ').trim();
  });
  if(isNaN(out.whtAmount))out.whtAmount=0;
  return out;
}
/* صفحة تفاصيل الفاتورة: قسم «البائع» والملخص المالي تحت
   الأصناف (إجمالي المبيعات/القيمة المضافة/الخصم/اجمالي المبلغ) */
function etaDetailMeta(){
  try{
    var body=etaNorm(document.body?document.body.textContent:'');
    if(body.indexOf('اجمالي المبيعات')<0&&
       body.indexOf('قيمه مضافه')<0)return null;
    var fields=[];
    document.querySelectorAll('dt,td,th,span,div,label,p').forEach(function(e){
      if(e.closest&&e.closest('#eta-tick-bar,#eta-panel,#eta-tick-layer'))return;
      var t=(e.textContent||'').replace(/\s+/g,' ').trim();
      if(!t||t.length>60)return;
      var lab=etaNorm(t);
      if(!/^(اجمالي المبيعات|ضريبه القيمه المضافه|الخصم تحت حساب الضريبه|اجمالي المبلغ|البائع|المشتري|رقم الوثيقه|تاريخ الاصدار|رقم التسجيل الضريبي)/.test(lab))return;
      var v='';
      var sib=e.nextElementSibling;
      if(sib)v=(sib.textContent||'').replace(/\s+/g,' ').trim();
      if(!v&&e.parentElement){
        var pt=(e.parentElement.textContent||'').replace(/\s+/g,' ').trim();
        if(pt.length>t.length&&pt.length<220)v=pt.slice(t.length).trim();
      }
      if(v&&v!==t)fields.push({label:t,value:v});
    });
    /* قسم البائع: الاسم ورقم التسجيل جنب عنوان «البائع» */
    var sellerBox='';
    document.querySelectorAll('h1,h2,h3,h4,span,div,td,th').forEach(function(e){
      if(sellerBox||(e.closest&&e.closest('#eta-tick-bar,#eta-panel,#eta-tick-layer')))return;
      var t=(e.textContent||'').replace(/\s+/g,' ').trim();
      if(etaNorm(t)==='البائع'&&e.parentElement){
        var pt=(e.parentElement.textContent||'').replace(/\s+/g,' ').trim();
        if(pt.length>6&&pt.length<400)sellerBox=pt;
      }
    });
    if(sellerBox){
      sellerBox=sellerBox.split(/المشتري/)[0];
      fields.push({label:'البائع',value:sellerBox.replace(/البائع/,'')});
    }
    if(!fields.length)return null;
    var st=etaStructured(fields);
    st.fields=fields;
    return st;
  }catch(e){return null;}
}
function etaWaitDetail(ms){
  /* صفحة قائمة الوثائق مفيهاش ملخص مالي — قراءتها كانت
     بتلخبط البائع بالإجمالي. التفاصيل من صفحة الفاتورة بس. */
  try{
    var path=location.pathname||'';
    if(!/\/print\//.test(path)&&!/\/documents\/[0-9A-Z]{26}/.test(path))
      return Promise.resolve(null);
  }catch(e){}
  /* انتظار تحميل الملخص المالي بالكامل قبل القراءة */
  return new Promise(function(resolve){
    var t0=Date.now();
    (function poll(){
      var d=etaDetailMeta();
      if(d&&(!isNaN(d.vatAmount)||!isNaN(d.totalAmount))){resolve(d);return;}
      if(Date.now()-t0>ms){resolve(d);return;}
      setTimeout(poll,300);
    })();
  });
}

function rowMeta(r){
  var cells=Array.prototype.slice.call(
    r.querySelectorAll('td,mat-cell,.mat-cell,[role="cell"]'));
  var heads=[];
  var table=r.closest?r.closest('table,mat-table,.mat-table,[role="table"],[role="grid"]'):null;
  if(table)heads=Array.prototype.slice.call(table.querySelectorAll(
    'th,mat-header-cell,.mat-header-cell,[role="columnheader"]'))
    .map(function(h){return (h.textContent||'').replace(/\s+/g,' ').trim();});
  var fields=[],uuid='',total='',type='',status='';
  cells.forEach(function(c,i){
    var t=(c.textContent||'').replace(/\s+/g,' ').trim();
    if(!t)return;
    var m=t.match(/[0-9A-Z]{26}/);if(m&&!uuid)uuid=m[0];
    if(/فاتورة|إشعار دائن|اشعار دائن|إيصال|ايصال/.test(t)&&t.length<40&&!type)type=t;
    if(/صحيح|ملغي|مرفوض|قيد/.test(t)&&t.length<30&&!status)status=t;
    fields.push({label:heads[i]||('خانة '+(i+1)),value:t});
  });
  if(!uuid){var m2=(r.textContent||'').match(/[0-9A-Z]{26}/);if(m2)uuid=m2[0];}
  fields.forEach(function(f){
    if(/اجمالي|إجمالي|total/i.test(f.label))total=f.value;});
  var st=etaStructured(fields);
  if(!st.documentNumber){
    var idm=(r.textContent||'').match(/[0-9A-Z]{26}\s+(\S{1,24})/);
    if(idm)st.documentNumber=etaDigits(idm[1]).trim();
  }
  return {uuid:uuid,type:type,status:status,total:total,fields:fields,
    sellerName:st.sellerName,sellerTaxId:st.sellerTaxId,
    buyerName:st.buyerName,buyerTaxId:st.buyerTaxId,
    documentNumber:st.documentNumber,issueDate:st.issueDate,
    netAmount:isNaN(st.netAmount)?null:st.netAmount,
    vatAmount:isNaN(st.vatAmount)?null:st.vatAmount,
    whtAmount:st.whtAmount||0,
    totalAmount:isNaN(st.totalAmount)?null:st.totalAmount};
}
function metaOf(en){
  /* المنظومة بتعيد استخدام نفس صفوف الجدول عند تقليب الصفحات:
     الصف نفسه بيعرض فاتورة تانية. فالبيانات المخزنة ما تتصدقش
     إلا لو معرّف الصف الحالي هو نفسه — وإلا تتقرأ طازة ويتزامن
     مربع التعليم مع المعلّم المحفوظ للفاتورة الظاهرة دلوقتي.
     ده كان غلط «يرحّل صفحة العرض بدل المعلّم عليها». */
  var cur=((en.row&&en.row.textContent)||'').match(/[0-9A-Z]{26}/);
  cur=cur?cur[0]:'';
  if(!en.meta||(cur&&en.meta.uuid!==cur)){
    en.meta=rowMeta(en.row);
    if(en.box)en.box.checked=!!(en.meta.uuid&&typeof selected!=='undefined'&&selected[en.meta.uuid]);
  }
  return en.meta;
}

/* التعليم المتجمع عبر كل الصفحات: كل فاتورة تعلّم عليها تتحفظ
   ببياناتها وترتيب تعليمها، حتى لو نقلت لألف صفحة تانية، وتظهر
   كلها مرتبة في لوحة الترحيل الواحدة وتتحمل مرة واحدة. */
var selected={},selSeq=0;
function saveSelected(){
  try{localStorage.setItem('etaSelectedV6',JSON.stringify(selected));}catch(e){}
  try{if(window.chrome&&chrome.storage&&chrome.storage.local)
    chrome.storage.local.set({etaSelectedV6:selected});}catch(e){}
}
function loadSelected(){
  try{var o=JSON.parse(localStorage.getItem('etaSelectedV6')||'{}');
    if(o&&typeof o==='object')selected=o;}catch(e){}
  try{if(window.chrome&&chrome.storage&&chrome.storage.local)
    chrome.storage.local.get('etaSelectedV6',function(o){
      if(o&&o.etaSelectedV6&&Object.keys(o.etaSelectedV6).length){
        /* دمج بلا فقد: المعلّم في أي صفحة/جلسة يفضل متجمع */
        Object.keys(o.etaSelectedV6).forEach(function(k){
          if(!selected[k])selected[k]=o.etaSelectedV6[k];});
        Object.keys(selected).forEach(function(k){
          if(selected[k].order>selSeq)selSeq=selected[k].order;});
        saveSelected();
        entries.forEach(function(en){var m=metaOf(en);
          if(m.uuid&&selected[m.uuid])en.box.checked=true;});
        count();
      }});}catch(e){}
  Object.keys(selected).forEach(function(k){
    if(selected[k].order>selSeq)selSeq=selected[k].order;});
}
function onTick(en){
  var m=metaOf(en);
  if(!m.uuid)return;
  if(en.box.checked){
    if(!selected[m.uuid])selected[m.uuid]={uuid:m.uuid,meta:m,order:++selSeq};
    else selected[m.uuid].meta=m;
  }else delete selected[m.uuid];
  saveSelected();
}
loadSelected();
var sentMap={};
try{
  if(window.chrome&&chrome.storage&&chrome.storage.local)
    chrome.storage.local.get('etaSent2',function(o){sentMap=(o&&o.etaSent2)||{};});
}catch(e){}
function markSent(uuid,sec){
  if(!uuid)return;sentMap[uuid]=sec||'auto';
  try{if(window.chrome&&chrome.storage&&chrome.storage.local)
    chrome.storage.local.set({etaSent2:sentMap});}catch(e){}
}
function previewCard(en,secLabel){
  var m=en&&en.fields?en:metaOf(en);
  var structRows='';
  if(m.sellerName||m.documentNumber){
    var sf=[['اسم الشركة (البائع)',m.sellerName],
      ['رقم التسجيل الضريبي',m.sellerTaxId],
      ['رقم الفاتورة',m.documentNumber],
      ['الصافي (ج.م)',m.netAmount==null?'':m.netAmount],
      ['ضريبة القيمة المضافة (ج.م)',m.vatAmount==null?'':m.vatAmount],
      ['ضريبة أرباح تجارية وصناعية (ج.م)',m.whtAmount||0],
      ['الإجمالي (ج.م)',m.totalAmount==null?'':m.totalAmount]];
    structRows=sf.filter(function(x){return x[1]!==''&&x[1]!=null;})
      .map(function(x){
        return '<div style="display:flex;justify-content:space-between;gap:12px;'
          +'padding:5px 0;border-bottom:1px dashed rgba(52,211,153,.25)">'
          +'<span style="opacity:.75;flex:none">'+escH(x[0])+'</span>'
          +'<b style="text-align:left;word-break:break-word">'+escH(x[1])+'</b></div>';
      }).join('');
  }
  var rows=structRows+m.fields.map(function(f){
    return '<div style="display:flex;justify-content:space-between;gap:12px;'
      +'padding:5px 0;border-bottom:1px dashed rgba(52,211,153,.25)">'
      +'<span style="opacity:.75;flex:none">'+escH(f.label)+'</span>'
      +'<b style="text-align:left;word-break:break-word">'+escH(f.value)+'</b></div>';
  }).join('');
  var dup=m.uuid&&sentMap[m.uuid];
  return '<div class="eta-prev-card" style="background:linear-gradient(155deg,#0b3527,#06231a);'
    +'border:1px solid #10b981;border-radius:16px;padding:14px 16px;margin:0 0 12px;'
    +'box-shadow:0 14px 28px -12px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.12);'
    +'transform:perspective(700px) rotateX(1.2deg)">'
    +'<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:6px">'
    +'<b style="font-size:16px">🧾 '+escH(m.type||'فاتورة')
    +(m.total?' — '+escH(m.total):'')+'</b>'
    +'<span class="eta-prev-sec" style="background:#10b981;color:#fff;border-radius:8px;'
    +'padding:2px 10px;font-size:13px;font-weight:bold;white-space:nowrap">⬅ هيترحّل: '
    +escH(secLabel||'اختر القسم')+'</span></div>'
    +(dup?'<div style="color:#fbbf24;font-weight:bold;margin-bottom:6px">⚠️ اترحّلت قبل كده لقسم «'
      +escH(sentMap[m.uuid])+'» — هتتخطى عشان ما تتكررش</div>':'')
    +rows+'</div>';
}
function downloadBtn(r){
  var els=r.querySelectorAll('button,a,[role="button"],i,svg,span');
  for(var i=0;i<els.length;i++){
    var e=els[i];
    var href=(e.getAttribute&&e.getAttribute('href'))||'';
    if(/\/print\//i.test(href))continue;
    var t=((e.getAttribute&&(e.getAttribute('aria-label')||e.getAttribute('title')||''))+' '+(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||'')+' '+(e.textContent||'')).toLowerCase();
    if(/print|طباعة/.test(t))continue;
    if(/download|تنزيل|تحميل|get_app|arrow_down|file_download/.test(t)){
      return e.closest? (e.closest('button,a,[role="button"]')||e):e;
    }
  }
  return null;
}
function kebab(r){
  var els=r.querySelectorAll('button,[role="button"]');
  var i,t,al;
  for(i=0;i<els.length;i++){
    if((els[i].getAttribute('aria-haspopup')||'')==='menu')return els[i];
  }
  for(i=0;i<els.length;i++){
    t=(els[i].textContent||'').replace(/\s+/g,' ').trim();
    al=((els[i].getAttribute('aria-label')||'')+' '+(els[i].getAttribute('title')||'')).toLowerCase();
    if(t==='⋮'||t==='…'||t==='more_vert'||t==='more_horiz'||
       /more|المزيد|خيارات|options/.test(al))return els[i];
  }
  /* آخر زرار مش طباعة ولا تنزيل مباشر */
  for(i=els.length-1;i>=0;i--){
    t=((els[i].textContent||'')+' '+(els[i].getAttribute('aria-label')||'')).toLowerCase();
    if(!/print|طباعة|download|تنزيل|تحميل/.test(t))return els[i];
  }
  return els.length?els[els.length-1]:null;
}
/* قائمة «⋮ ← تحميل كـ ← JSON/PDF» خطوة بخطوة — عمرنا ما نضغط
   «طباعة» فصفحة الطباعة ما تفتحش أثناء الترحيل */
function menuItems(){
  var roots=document.querySelectorAll(
    '.cdk-overlay-pane,.mat-menu-panel,.mat-mdc-menu-panel,[role="menu"]');
  var out=[];
  if(roots.length){
    roots.forEach(function(root){
      root.querySelectorAll('button,[role="menuitem"],a').forEach(function(e){
        if(out.indexOf(e)<0)out.push(e);});
    });
    return out;
  }
  return Array.prototype.slice.call(document.querySelectorAll(
    '[role="menuitem"],.mat-menu-item,.mat-mdc-menu-item'))
    .filter(function(e){return !e.closest||!e.closest('#eta-panel,#eta-tick-bar,#eta-tick-layer');});
}
function menuText(e){return (e.textContent||'').replace(/\s+/g,' ').trim();}
function fireHover(e){
  try{['mouseenter','mouseover','mousemove'].forEach(function(t){
    e.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true,view:window}));});
  }catch(err){}
}
/* القائمة الفرعية بتفتح بالوقوف عليها — الضغط المتكرر بيقفلها،
   فبنقف/نضغط مرة واحدة ونستنى JSON/PDF تظهر وبعدين نضغطها */
function clickMenuDownload(done){
  var tries=0,triggered=0;
  (function poll(){
    var items=menuItems(),json=null,pdf=null,as=null;
    items.forEach(function(e){
      var t=menuText(e);
      if(/طباعة|print|رفض|reject|رابط خارجي/i.test(t))return;
      if(/json/i.test(t)&&t.length<=24&&!json)json=e;
      else if(/pdf/i.test(t)&&t.length<=24&&!pdf)pdf=e;
      else if(/تحميل ك|تنزيل ك|download as/i.test(t)&&t.length<40&&!as)as=e;
    });
    if(json){json.click();done(true,'json');return;}
    if(pdf){pdf.click();done(true,'pdf');return;}
    if(as&&triggered<2&&(tries===0||tries===6)){
      triggered++;fireHover(as);
      setTimeout(function(){fireHover(as);try{as.click();}catch(e){}},250);
    }
    if(++tries>15){done(false,as?'submenu':'menu');return;}
    setTimeout(poll,400);
  })();
}
var SECTIONS=[['einvoice','🧾 الفاتورة الإلكترونية (مبيعات)'],['purchases','🛒 فواتير المشتريات'],['ereceipt','🎫 الإيصال الإلكتروني'],['returns','↩️ مرتجع مبيعات'],['purchreturns','↩️ مرتجعات المشتريات'],['auto','✔️ كل واحدة لقسمها تلقائيًا']];
function entryFor(uuid){
  for(var i=0;i<entries.length;i++){
    if(!entries[i].row.isConnected)continue;
    if(rowMeta(entries[i].row).uuid===uuid)return entries[i];
  }
  return null;
}
/* تنزيل مباشر برقم الفاتورة — ده اللي بيخلي فواتير من صفحات
   مختلفة تتحمل كلها مرة واحدة من غير ما ترجع لكل صفحة */
function bufToB64(buf){
  var bytes=new Uint8Array(buf),bin='',CH=0x8000;
  for(var i=0;i<bytes.length;i+=CH)
    bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
  return btoa(bin);
}
/* تصريح المنظومة نفسه: بنلاحظه من طلبات المنظومة وهي شغالة
   (في الذاكرة بس، ما بيتحفظش ولا بيتبعت لأي مكان غير المنظومة)
   عشان التنزيل المباشر يروح لعنوان API الصحيح بتصريح جلستك */
var etaAuth='',etaApiBase='https://api.invoicing.eta.gov.eg';
(function observeAuth(){
  try{
    if(window.__etaAuthObs)return;window.__etaAuthObs=1;
    if(window.XMLHttpRequest){
      var oOpen=XMLHttpRequest.prototype.open;
      var oSet=XMLHttpRequest.prototype.setRequestHeader;
      XMLHttpRequest.prototype.open=function(m,u){
        this.__etaObsUrl=u;return oOpen.apply(this,arguments);};
      XMLHttpRequest.prototype.setRequestHeader=function(k,v){
        try{
          if(/^authorization$/i.test(k)&&v&&/eta\.gov\.eg/i.test(String(this.__etaObsUrl||''))){
            etaAuth=v;
            var mm=String(this.__etaObsUrl).match(/^https:\/\/[^/]+/);
            if(mm)etaApiBase=mm[0];
          }
        }catch(e){}
        return oSet.apply(this,arguments);};
    }
    if(window.fetch){
      var oFetch=window.fetch;
      window.fetch=function(input,init){
        try{
          var url=(input&&input.url)||String(input||'');
          var hdrs=(init&&init.headers)||(input&&input.headers);
          var auth='';
          if(hdrs){
            if(typeof hdrs.get==='function')auth=hdrs.get('Authorization')||'';
            else auth=hdrs.Authorization||hdrs.authorization||'';
          }
          if(auth&&/eta\.gov\.eg/i.test(url)){
            etaAuth=auth;
            var mm=url.match(/^https:\/\/[^/]+/);
            if(mm)etaApiBase=mm[0];
          }
        }catch(e){}
        return oFetch.apply(this,arguments);};
    }
  }catch(e){}
})();

function etaRawComplete(buf){
  /* الرد المباشر من المنظومة لازم يكون المستند الكامل: اسم
     المصدر + الصافي + الإجمالي أكبر من الصافي أو جدول ضرائب.
     الرد الملخص الناقص (صافي = إجمالي ومن غير اسم) بيترفض هنا
     فالترحيل يرجع لتنزيل المنظومة نفسه بدل تسليم نسخة ناقصة
     بضريبة صفر للبرنامج. */
  try{
    var text=new TextDecoder('utf-8').decode(buf).trim();
    if(text.charAt(0)==='<')
      return /<issuer[\s>]/i.test(text)&&/<totalAmount>/i.test(text)&&
             (/<taxTotals>/i.test(text)||/<taxableItems>/i.test(text));
    var o=JSON.parse(text), meta=o, doc=o, guard=0;
    while(doc&&typeof doc==='object'&&guard++<5){
      var inner=doc.document!=null?doc.document:
        (doc.rawDocument!=null?doc.rawDocument:
        (doc.documentContent!=null?doc.documentContent:null));
      if(inner==null)break;
      meta=doc;
      if(typeof inner==='string'){
        var t=inner.trim();
        if(t.charAt(0)==='{'){doc=JSON.parse(t);continue;}
        return /<issuer[\s>]/i.test(t)&&/<totalAmount>/i.test(t);
      }
      doc=inner;
    }
    if(!doc||typeof doc!=='object')return false;
    var issuerName=meta.issuerName||meta.sellerName||
      (doc.issuer&&doc.issuer.name)||(doc.seller&&(doc.seller.name||doc.seller.companyTradeName))||'';
    var net=parseFloat(doc.netAmount!=null?doc.netAmount:meta.netAmount);
    var total=parseFloat(doc.totalAmount!=null?doc.totalAmount:
      (doc.total!=null?doc.total:(meta.total!=null?meta.total:meta.totalAmount)));
    var tt=doc.taxTotals||doc.TaxTotals||meta.taxTotals||[];
    if(!issuerName||!isFinite(net)||!isFinite(total))return false;
    return total>net||(Array.isArray(tt)&&tt.length>0);
  }catch(e){return false;}
}
function validDocBuf(buf,mime,uuid,kind){
  if(!buf||buf.byteLength<200)return null;
  var head=new Uint8Array(buf.slice(0,4));
  var isPdf=head[0]===0x25&&head[1]===0x50;
  var isJson=head[0]===0x7b||head[0]===0x5b;
  if(!isPdf&&!isJson&&!/pdf|json|xml|octet/i.test(mime||''))return null;
  if(kind==='raw'&&!isPdf&&!etaRawComplete(buf))return null;
  return {name:uuid+(isPdf?'.pdf':'.json'),
          mime:isPdf?'application/pdf':(mime||'application/json'),
          b64:bufToB64(buf)};
}
function fetchDocUrl(url,uuid,auth,kind){
  /* خطوة 21: مهلة 4 ثواني تشمل قراءة جسم الرد نفسه — قبل كده
     المؤقت كان بيتلغي أول ما الهيدرز توصل، فلو الجسم علّق
     الترحيل يفضل واقف عند «بنحمّلها دلوقتي» بلا نهاية. */
  var ctl=('AbortController' in window)?new AbortController():null;
  var to=ctl?setTimeout(function(){ctl.abort();},4000):null;
  var headers={'Accept':kind==='pdf'?'application/pdf':'application/json'};
  if(auth)headers['Authorization']=auth;
  return fetch(url,{credentials:'include',headers:headers,
      signal:ctl?ctl.signal:undefined})
    .then(function(res){
      if(!res.ok){if(to)clearTimeout(to);return null;}
      var mime=(res.headers.get('content-type')||'').split(';')[0];
      if(/text\/html/i.test(mime)){if(to)clearTimeout(to);return null;}
      return res.arrayBuffer().then(function(buf){
        if(to)clearTimeout(to);
        return validDocBuf(buf,mime,uuid,kind);});
    }).catch(function(){if(to)clearTimeout(to);return null;});
}
function etaDeadline(promise,ms,fallback){
  /* خطوة 21: أي مرحلة لها سقف زمني — ما فيش انتظار مفتوح */
  return Promise.race([promise,
    new Promise(function(r){setTimeout(function(){r(fallback);},ms);})]);
}
/* على الكمبيوتر الإضافة في عالم معزول، فبنطلب من hook اللي في
   عالم الصفحة ينزّل بتصريح المنظومة اللي لاحظه من طلباتها */
function hookDirect(uuid,kind){
  return new Promise(function(resolve){
    var reqId='d'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
    var done=false;
    function onMsg(ev){
      if(!ev.data||!ev.data.__etaCapture||ev.data.reqId!==reqId)return;
      if(ev.origin&&ev.origin!==location.origin)return;
      if(done)return;done=true;
      window.removeEventListener('message',onMsg);
      resolve(ev.data.ok?ev.data:null);
    }
    window.addEventListener('message',onMsg);
    try{window.postMessage({__etaDirect:1,uuid:uuid,reqId:reqId,kind:kind||'raw'},'*');}catch(e){}
    setTimeout(function(){
      if(done)return;done=true;
      window.removeEventListener('message',onMsg);resolve(null);
    },4000);
  });
}

function capUuidOk(cap,uuid){
  /* المستند الملتقط لازم يكون بتاع المعرّف المعلّم نفسه:
     لو جواه معرّف مختلف يترفض، مش يترحّل بداله */
  try{
    if(cap&&cap.name){var nm=String(cap.name).match(/[0-9A-Z]{26}/);
      if(nm&&nm[0]!==uuid)return false;}
    var bin=atob((cap&&cap.b64)||''),bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    if(bytes[0]===0x25&&bytes[1]===0x50)return true; /* PDF: الاسم اتفحص */
    var text=new TextDecoder('utf-8').decode(bytes);
    var m=text.match(/"(?:uuid|longId|documentUUID|documentUuid)"\s*:\s*"([0-9A-Z]{26})"/)
         ||text.match(/<uuid>\s*([0-9A-Z]{26})\s*<\/uuid>/i);
    if(m&&m[1]!==uuid)return false;
    return true;
  }catch(e){return true;}
}
function fetchKind(uuid,kind){
  return hookDirect(uuid,kind).then(function(cap){
    if(cap&&cap.b64&&capUuidOk(cap,uuid))return cap;
    /* خطوة 21: hook جرّب كل عناوين API بالتوازي خلاص — إعادة
       تجربتها هنا كانت بتضاعف زمن التحميل على الفاضي. هنا
       عنوان نفس النطاق بس كمحاولة أخيرة سريعة. */
    var urls=['/api/v1.0/documents/'+uuid+'/'+kind];
    if(kind==='raw')urls.push('/api/v1.0/documents/'+uuid);
    /* خطوة 21: العناوين تتجرب بالتوازي وأول رد صالح يكسب —
       قبل كده كانت ورا بعض وكل عنوان معلّق ياكل مهلته كاملة،
       فالفاتورة الواحدة ممكن تاخد دقايق وتبان إنها ما بتحملش. */
    var seen={},uniq=[];
    urls.forEach(function(u){if(!seen[u]){seen[u]=1;uniq.push(u);}});
    return new Promise(function(resolve){
      var left=uniq.length,done=false;
      if(!left){resolve(null);return;}
      uniq.forEach(function(url){
        fetchDocUrl(url,uuid,etaAuth,kind).then(function(cap2){
          if(done)return;
          if(cap2){done=true;resolve(cap2);return;}
          if(--left<=0){done=true;resolve(null);}
        }).catch(function(){
          if(done)return;
          if(--left<=0){done=true;resolve(null);}
        });
      });
      setTimeout(function(){if(!done){done=true;resolve(null);}},5000);
    });
  });
}
function directFetch(uuid){
  if(!uuid)return Promise.resolve(null);
  /* خطوة 21: JSON وPDF يتحملوا بالتوازي، وPDF اختياري بسقف
     3 ثواني — ما يعطّلش تسليم الفاتورة لو علّق. */
  var rawP=fetchKind(uuid,'raw');
  var pdfP=etaDeadline(fetchKind(uuid,'pdf'),3000,null);
  return rawP.then(function(cap){
    if(cap&&cap.b64&&!/pdf/i.test(cap.mime||'')){
      try{
        var bin=atob(cap.b64),bytes=new Uint8Array(bin.length);
        for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
        if(!etaRawComplete(bytes.buffer))cap=null;
      }catch(e){cap=null;}
    }
    return pdfP.then(function(pdf){
      var pdfOk=pdf&&/pdf/i.test(pdf.mime||'');
      if(!cap)return pdfOk?pdf:null;
      if(pdfOk&&!/pdf/i.test(cap.mime||'')){
        cap.pdfB64=pdf.b64;cap.pdfName=pdf.name||(uuid+'.pdf');
      }
      return cap;
    });
  });
}
function attachPortalPdf(item,cap){
  if(!cap||cap.pdfB64||/pdf/i.test(cap.mime||''))
    return Promise.resolve(cap);
  return etaDeadline(fetchKind(item.uuid,'pdf'),3000,null).then(function(pdf){
    if(pdf&&/pdf/i.test(pdf.mime||'')){
      cap.pdfB64=pdf.b64;cap.pdfName=pdf.name||(item.uuid+'.pdf');}
    return cap;
  }).catch(function(){return cap;});
}
function capKind(cap){
  /* تصنيف الملتقط: مستند كامل / PDF رسمي / ناقص يترفض */
  try{
    var bin=atob(cap.b64||''),bytes=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    if(bytes[0]===0x25&&bytes[1]===0x50)return 'pdf';
    return etaRawComplete(bytes.buffer)?'doc':null;
  }catch(e){return null;}
}
function waitCapture(uuid,ms){
  /* ما نقبلش أول ملف وخلاص: الملخص الناقص يترفض ونفضل
     مستنيين الملف الكامل، وPDF الرسمي يتحفظ احتياط لحد ما
     JSON الكامل يوصل أو الوقت يخلص */
  return new Promise(function(resolve){
    var done=false,fallback=null;
    function finish(v){
      if(done)return;done=true;
      window.removeEventListener('message',onMsg);resolve(v);
    }
    function onMsg(ev){
      if(!ev.data||!ev.data.__etaCapture||ev.data.reqId||(ev.origin&&ev.origin!==location.origin))return;
      if(!capUuidOk(ev.data,uuid))return;
      var kind=capKind(ev.data);
      if(kind==='doc'){
        var cap=ev.data;
        if(fallback&&!cap.pdfB64){cap.pdfB64=fallback.b64;
          cap.pdfName=fallback.name||(uuid+'.pdf');}
        finish(cap);
      }else if(kind==='pdf'&&!fallback)fallback=ev.data;
      /* ناقص: تجاهل وكمّل انتظار */
    }
    window.addEventListener('message',onMsg);
    setTimeout(function(){finish(fallback);},ms);
  });
}
function deliverToProgram(cap,meta,sec){
  return new Promise(function(resolve){
    if(window.EtaDownload){
      try{EtaDownload.save(cap.name,cap.mime,cap.b64);
        resolve({ok:true,where:'app'});return;}catch(e){}
      resolve({ok:true,where:'app'});return;
    }
    if(!(window.chrome&&chrome.runtime&&chrome.runtime.sendMessage)){
      resolve({ok:false,where:'none'});return;}
    var settled=false;
    function settle(v){if(!settled){settled=true;resolve(v);}}
    /* خطوة 21: لو تأكيد البرنامج ما وصلش، اللوحة تخلص برسالة
       واضحة بدل ما تفضل معلقة عند «بنحمّلها دلوقتي» */
    setTimeout(function(){settle({ok:false,where:'queued'});},70000);
    try{
      chrome.runtime.sendMessage({type:'eta-file',name:cap.name,mime:cap.mime,
        b64:cap.b64,pdfB64:cap.pdfB64||'',pdfName:cap.pdfName||'',
        uuid:meta.uuid||'',sec:sec||'auto',row:meta||null},function(r){
        if(chrome.runtime.lastError||!r)settle({ok:false,where:'none'});
        else if(r.delivered)settle({ok:true,where:'program',ack:r.ack||''});
        else settle({ok:false,where:r.queued?'queued':'none',ack:r.ack||''});
      });
    }catch(e){settle({ok:false,where:'none'});}
  });
}
/* ===== لوحة الترحيل الواحدة المنبثقة — كل حاجة في مكان واحد ===== */
var panelSec='auto';
function panelShell(title,sub,body,foot){
  var o=document.getElementById('eta-panel');if(o)o.remove();
  o=document.createElement('div');o.id='eta-panel';
  o.className='notranslate';o.setAttribute('translate','no');
  o.style.cssText='position:fixed;inset:0;z-index:2147483647;background:rgba(3,20,14,.94);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:sans-serif;padding:16px';
  o.innerHTML='<div style="background:linear-gradient(160deg,#123527,#0a1f16);color:#fff;border:1px solid #10b981;border-radius:22px;padding:24px;max-width:720px;width:100%;max-height:94vh;display:flex;flex-direction:column;box-shadow:0 34px 70px -22px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.14);transform:perspective(900px) rotateX(.6deg)">'
    +'<h3 style="margin:0 0 6px;font-size:22px">'+title+'</h3>'
    +'<p style="opacity:.88;margin:0 0 14px;line-height:1.7">'+sub+'</p>'
    +'<div id="eta-panel-body" style="overflow:auto;padding-left:4px">'+body+'</div>'
    +'<div id="eta-panel-foot" style="padding-top:14px">'+foot+'</div></div>';
  document.body.appendChild(o);
  return o;
}
function numberedCard(item,idx,secLabel,extra){
  return '<div style="position:relative">'
    +'<div style="position:absolute;top:-8px;right:-6px;z-index:2;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;box-shadow:0 8px 16px -6px rgba(0,0,0,.8)">'+(idx+1)+'</div>'
    +previewCard(item.meta,secLabel)+(extra||'')+'</div>';
}
function openPanel(){
  var list=selList();
  if(!list.length){alert('علّم على فاتورة واحدة على الأقل الأول ✔️');return;}
  var cards=list.map(function(item,i){
    return numberedCard(item,i,'',
      '<button data-remove="'+escH(item.uuid)+'" style="position:absolute;top:8px;left:10px;background:#7f1d1d;color:#fff;border:0;border-radius:8px;padding:4px 10px;cursor:pointer">✕ شيلها</button>');
  }).join('');
  var secBtns=SECTIONS.map(function(x){
    var on=panelSec===x[0];
    return '<button data-sec="'+x[0]+'" style="display:block;width:100%;margin:7px 0;background:'
      +(on?'linear-gradient(135deg,#059669,#10b981)':'#123527')
      +';color:#fff;border:2px solid '+(on?'#34d399':'#1f4d3a')
      +';border-radius:12px;padding:13px;font-size:16px;font-weight:bold;cursor:pointer;text-align:right;box-shadow:0 10px 20px -12px rgba(0,0,0,.8)">'
      +(on?'✔️ ':'')+x[1]+'</button>';
  }).join('');
  var o=panelShell('🗂️ لوحة الترحيل — '+list.length+' فاتورة متجمعة بالترتيب',
    'دي كل الفواتير اللي علّمت عليها من كل الصفحات، مرتبة بترتيب تعليمك وبياناتها زي المنظومة بالظبط. اختار القسم واضغط «رحّل الكل مرة واحدة».',
    cards
    +'<label style="display:flex;gap:8px;align-items:center;margin:8px 0;cursor:pointer">'
    +'<input type="checkbox" id="eta-resend-dup" style="width:20px;height:20px;accent-color:#10b981">'
    +'إعادة إرسال اللي اترحّلت قبل كده (البرنامج بيمنع التكرار برضه)</label>'
    +'<div style="font-weight:bold;margin:10px 0 4px">عايز ترحّلهم فين؟</div>'+secBtns,
    '<button id="eta-panel-go" style="display:block;width:100%;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:0;border-radius:14px;padding:16px;font-size:18px;font-weight:bold;cursor:pointer;box-shadow:0 16px 30px -14px rgba(0,0,0,.85)">🚀 رحّل الكل مرة واحدة ('+list.length+')</button>'
    +'<button id="eta-panel-close" style="display:block;width:100%;margin-top:8px;background:transparent;color:#fff;border:1px solid #10b981;border-radius:12px;padding:12px;font-size:16px;cursor:pointer">إلغاء — أكمّل تعليم</button>');
  o.querySelectorAll('[data-remove]').forEach(function(b){
    b.onclick=function(){
      delete selected[b.getAttribute('data-remove')];saveSelected();
      entries.forEach(function(en){
        if(metaOf(en).uuid===b.getAttribute('data-remove'))en.box.checked=false;});
      count();openPanel();
    };
  });
  o.querySelectorAll('[data-sec]').forEach(function(b){
    b.onclick=function(){panelSec=b.getAttribute('data-sec');openPanel();};
  });
  o.querySelector('#eta-panel-close').onclick=function(){o.remove();};
  o.querySelector('#eta-panel-go').onclick=function(){
    var resend=!!(o.querySelector('#eta-resend-dup')||{}).checked;
    var label=SECTIONS.filter(function(x){return x[0]===panelSec;})[0][1];
    try{if(window.EtaDownload&&EtaDownload.setTarget)EtaDownload.setTarget(panelSec);}catch(e){}
    transfer(panelSec,label,resend);
  };
}
function guardTransfer(on){
  try{
    if(on)document.documentElement.setAttribute('data-eta-transfer','1');
    else document.documentElement.removeAttribute('data-eta-transfer');
    window.postMessage({__etaTransfer:on?1:0},'*');
  }catch(e){}
  try{if(window.chrome&&chrome.runtime&&chrome.runtime.sendMessage)
    chrome.runtime.sendMessage({type:on?'eta-transfer-start':'eta-transfer-end'});}catch(e){}
  try{if(window.EtaDownload&&EtaDownload.setTransferring)
    EtaDownload.setTransferring(on?1:0);}catch(e){}
}
function goToProgram(){
  if(window.EtaDownload&&EtaDownload.closePortal){
    try{EtaDownload.closePortal();return;}catch(e){}
  }
  try{if(window.chrome&&chrome.runtime&&chrome.runtime.sendMessage)
    chrome.runtime.sendMessage({type:'eta-open-app'},function(){});}catch(e){}
}
function showResults(results,secLabel){
  var ok=results.filter(function(r){return r.ok;}).length;
  var cards=results.map(function(r,i){
    return numberedCard(r.item,i,secLabel,
      '<div style="margin:-6px 0 14px;font-weight:bold;color:'
      +(r.ok?'#34d399':(r.dup?'#fbbf24':'#f87171'))+'">'+escH(r.msg)+'</div>');
  }).join('');
  var o=panelShell('✅ نتيجة الترحيل — اتبعت '+ok+' من '+results.length+' للبرنامج',
    'دي صفحة تنفيذ الترحيل: نتيجة كل فاتورة لوحدها بالترتيب. دلوقتي هنخرج من صفحة الترحيل ونروح للبرنامج، وهتلاقي كل فاتورة متسجلة في قسمها ومعاينتها في «معاينة الفواتير المرحّلة» جوه صندوق الوارد.',
    cards,
    '<button id="eta-results-app" style="display:block;width:100%;background:linear-gradient(135deg,#059669,#10b981);color:#fff;border:0;border-radius:14px;padding:16px;font-size:18px;font-weight:bold;cursor:pointer">🏠 روح للبرنامج — شوف اللي اترحّل</button>'
    +'<button id="eta-results-close" style="display:block;width:100%;margin-top:8px;background:transparent;color:#fff;border:1px solid #10b981;border-radius:12px;padding:12px;font-size:16px;cursor:pointer">تمام — أفضل هنا</button>');
  o.querySelector('#eta-results-app').onclick=function(){o.remove();goToProgram();};
  o.querySelector('#eta-results-close').onclick=function(){o.remove();};
  setTimeout(function(){
    if(document.getElementById('eta-panel')===o){o.remove();goToProgram();}
  },9000);
}
function transfer(sec,secLabel,resend){
  var list=selList();
  if(!list.length){alert('علّم على فاتورة واحدة على الأقل الأول ✔️');return;}
  guardTransfer(true);
  var results=[],i=0;
  var o=panelShell('🚀 جاري ترحيل '+list.length+' فاتورة مرة واحدة…',
    'بنحمّل كل فاتورة بالترتيب ونبعتها للبرنامج. ما تقفلش الصفحة.',
    '<div style="background:#06231a;border:1px solid #1f4d3a;border-radius:12px;height:22px;overflow:hidden;margin-bottom:14px"><div id="eta-prog" style="height:100%;width:0%;background:linear-gradient(90deg,#059669,#34d399);transition:width .4s"></div></div>'
    +'<div id="eta-prog-txt" style="font-weight:bold;margin-bottom:12px">بنبدأ…</div>'
    +list.map(function(item,idx){return numberedCard(item,idx,secLabel,
      '<div id="eta-st-'+escH(item.uuid)+'" style="margin:-6px 0 14px;font-weight:bold;opacity:.8">⏳ في الانتظار</div>');}).join(''),
    '');
  function setStatus(item,txt,color){
    var el=document.getElementById('eta-st-'+item.uuid);
    if(el){el.textContent=txt;el.style.color=color||'#fff';el.style.opacity=1;}
    var done=results.length;
    var bar=document.getElementById('eta-prog');
    if(bar)bar.style.width=Math.round(done/list.length*100)+'%';
    var pt=document.getElementById('eta-prog-txt');
    if(pt)pt.textContent='خلصنا '+done+' من '+list.length;
  }
  function cleanupAfterItem(){
    /* تنظيف الحالة بعد كل ترحيل: فك الالتقاط المفعّل عشان
       فاتورة ما تلقطش ملف اللي بعدها ولا تفضل حالة معلقة */
    try{document.documentElement.removeAttribute('data-eta-arm');
      window.postMessage({__etaDisarm:1},'*');}catch(e){}
  }
  function finish(){
    cleanupAfterItem();
    guardTransfer(false);
    /* اللي اترحّل بنجاح يتشال من التعليم، واللي فشل يفضل متعلم
       عشان يجرّبه تاني من غير ما يعيد التعليم */
    results.forEach(function(r){if(r.ok)delete selected[r.item.uuid];});
    saveSelected();
    entries.forEach(function(en){
      var m=metaOf(en);en.box.checked=!!(m.uuid&&selected[m.uuid]);});
    count();
    showResults(results,secLabel);
  }
  function deliver(item,cap){
    return deliverToProgram(cap,item.meta,sec).then(function(d){
      if(d.ok&&(d.ack==='added'||d.ack==='dup'||!window.chrome)){
        markSent(item.uuid,secLabel);
        /* اتسجلت: تتشال من التعليم فورًا وتتنضف حالتها */
        delete selected[item.uuid];saveSelected();
        entries.forEach(function(en){
          if(metaOf(en).uuid===item.uuid)en.box.checked=false;});
        count();
        results.push({item:item,ok:true,
          msg:(d.ack==='dup'
            ?'✅ متسجلة أصلًا في جدول «'+secLabel+'» في البرنامج — ما اتكررتش'
            :'✅ البرنامج أكّد الحفظ واتسجلت في جدول «'+secLabel+'»')
            +(cap.pdfB64?' ومعاها PDF المنظومة الرسمي':'')});
        setStatus(item,'✅ اتسجلت في البرنامج','#34d399');
      }else if(d.ok){
        results.push({item:item,ok:false,
          msg:'⚠️ وصلت البرنامج وفضلت في صندوق الوارد (ناقصة أو شهرها مقفل) — كمّلها من هناك، ولسه متعلمة هنا'});
        setStatus(item,'⚠️ في صندوق الوارد','#fbbf24');
      }else{
        results.push({item:item,ok:false,
          msg:d.where==='queued'
            ?'⚠️ البرنامج مقفول — الفاتورة اتحفظت وهتتسجل لوحدها أول ما يفتح، ولسه متعلمة هنا'
            :'❌ ما جاش تأكيد حفظ من البرنامج — ما اتعتبرتش مترحّلة، جرّب تاني'});
        setStatus(item,'❌ مفيش تأكيد حفظ','#f87171');
      }
    });
  }
  function next(){
    cleanupAfterItem();
    if(i>=list.length){finish();return;}
    var item=list[i++],meta=item.meta;
    /* بيانات الصف الظاهرة تتقرأ طازة لحظة الترحيل — احتياط
       موثّق لاستكمال الاسم ورقم التسجيل والإجمالي في البرنامج */
    var enFresh=entryFor(item.uuid);
    if(enFresh){var mf=rowMeta(enFresh.row);
      if(mf.uuid===item.uuid){item.meta=mf;meta=item.meta;}}
    setStatus(item,'⬇️ بنحمّلها دلوقتي…','#fbbf24');
    /* لو واقفين على صفحة تفاصيل الفاتورة، نستنى الملخص المالي
       يتحمّل وناخد البائع والصافي والقيمة المضافة والخصم
       والإجمالي منها ونبعتهم مع الترحيل */
    etaWaitDetail(2500).then(function(detail){
      if(detail){
        item.meta.detail=detail;
        ['sellerName','sellerTaxId','buyerName','buyerTaxId',
         'documentNumber','issueDate'].forEach(function(k){
          if(detail[k])item.meta[k]=detail[k];});
        ['netAmount','vatAmount','whtAmount','totalAmount'].forEach(function(k){
          if(detail[k]!=null&&!isNaN(detail[k]))item.meta[k]=detail[k];});
        meta=item.meta;
      }
      transferOne(item,meta);
    });
    return;
  }
  function transferOne(item,meta){
    /* خطوة 21: حارس زمني لكل فاتورة — لو أي مرحلة علّقت أكتر
       من دقيقتين، تتسجل نتيجة واضحة ونكمل للي بعدها بدل ما
       اللوحة تقف عند 0 من الكل في كل التحميلات. */
    var itemDone=false;
    var watchdog=setTimeout(function(){
      if(itemDone)return;itemDone=true;
      results.push({item:item,ok:false,
        msg:'⚠️ التحميل أخد وقت طويل وما كملش — لسه متعلمة هنا، جرّب الترحيل تاني'});
      setStatus(item,'⚠️ ما كملش تحميلها','#fbbf24');
      setTimeout(next,300);
    },120000);
    function itemNext(){
      if(itemDone)return;itemDone=true;clearTimeout(watchdog);
      setTimeout(next,250);
    }
    if(item.uuid&&sentMap[item.uuid]&&!resend){
      results.push({item:item,ok:false,dup:true,
        msg:'⚠️ مكررة — اترحّلت قبل كده، اتخطت عشان ما تتكررش في الحسابات'});
      setStatus(item,'⚠️ مكررة — اتخطت','#fbbf24');
      itemNext();return;
    }
    etaDeadline(directFetch(item.uuid),12000,null).catch(function(){return null;}).then(function(cap){
      if(cap)return attachPortalPdf(item,cap).then(function(c2){setStatus(item,'📤 بنبعتها للبرنامج…','#fbbf24');return deliver(item,c2);}).then(function(){itemNext();});
      var en=entryFor(item.uuid);
      if(!en){
        results.push({item:item,ok:false,
          msg:'⚠️ ما قدرناش نحمّلها مباشرة وهي مش في الصفحة دي — روح لصفحتها وعلّم عليها ورحّل، هتفضل متعلمة هنا'});
        setStatus(item,'⚠️ محتاجة صفحتها','#fbbf24');
        itemNext();return;
      }
      var capP=waitCapture(item.uuid,12000);
      try{document.documentElement.setAttribute('data-eta-arm',item.uuid||'');
        window.postMessage({__etaArm:1,uuid:item.uuid||''},'*');}catch(e){}
      var k=kebab(en.row),clicked=false;
      var menuStage='';
      if(k){k.click();clicked=true;clickMenuDownload(function(ok,st){menuStage=st||'';});}
      if(!clicked){
        var btn=downloadBtn(en.row);
        if(btn){btn.click();clicked=true;}
      }
      if(!clicked){
        try{document.documentElement.removeAttribute('data-eta-arm');
          window.postMessage({__etaDisarm:1},'*');}catch(e){}
        results.push({item:item,ok:false,
          msg:'❌ ما لقيناش زرار تنزيل للفاتورة دي — نزّلها بإيدك واسحبها للبرنامج'});
        setStatus(item,'❌ مفيش زرار تنزيل','#f87171');
        itemNext();return;
      }
      capP.then(function(cap2){
        if(!cap2){
          results.push({item:item,ok:false,
            msg:'⚠️ ما اتلقطش ملفها'+(menuStage==='menu'?' (قائمة الفاتورة ما فتحتش)':menuStage==='submenu'?' (قائمة «تحميل كـ» ما كملتش)':'')+' — لو نزلت في «التنزيلات» اسحبها لبرنامج الإقرار، أو جرّب الترحيل تاني'});
          setStatus(item,'⚠️ ما اتلقطتش','#fbbf24');
          itemNext();return;
        }
        attachPortalPdf(item,cap2).then(function(c3){setStatus(item,'📤 بنبعتها للبرنامج…','#fbbf24');return deliver(item,c3);}).then(function(){itemNext();});
      });
    });
  }
  next();
}
/* إعادة محاولة تلقائية: الشريط والبوكسات يرجعوا لوحدهم لو
   الصفحة لسه بتحمّل أو المنظومة بدّلت محتواها */
function etaStart(){
  etaSafe(addBoxes);
  [150,400,800,1500,3000,6000,12000].forEach(function(ms){
    setTimeout(function(){etaSafe(addBoxes);},ms);});
}
etaStart();
etaSafe(function(){
  new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){
      var t=ms[i].target;
      if(t&&t.closest&&t.closest('#eta-tick-bar,#eta-panel,#eta-tick-layer'))continue;
      etaSafe(addBoxes);break;
    }
  }).observe(document.documentElement,{childList:true,subtree:true});
});
etaSafe(function(){
  document.addEventListener('DOMContentLoaded',etaStart);
  window.addEventListener('load',etaStart);
  window.addEventListener('scroll',placeAll,true);
  window.addEventListener('resize',placeAll);
});
setInterval(function(){etaSafe(addBoxes);},1500);
})();
