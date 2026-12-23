/* التقاط ملف الفاتورة لحظة تنزيله من المنظومة (MAIN world).
   بيشتغل بس لما الإضافة تفعّله قبل ضغطة التنزيل، ويلتقط أول ملف
   ينزل (PDF/JSON/XML) ويبعته للإضافة عشان توصّله لبرنامج الإقرار.
   ما بيقراش كلمة سر ولا توكن، وما بيغيّرش أي حاجة في الصفحة. */
(function(){
if(window.__etaHook>=7)return;window.__etaHook=7;
var armed=false,armUuid='',armTimer=null,transferring=false;
var etaAuth='',etaApiBase='https://api.invoicing.eta.gov.eg';
function noteAuth(url,auth){
  try{
    if(auth&&/eta\.gov\.eg/i.test(String(url||''))){
      etaAuth=auth;
      var mm=String(url).match(/^https:\/\/[^/]+/);
      if(mm)etaApiBase=mm[0];
    }
  }catch(e){}
}
function disarm(){armed=false;armUuid='';
  try{document.documentElement.removeAttribute('data-eta-arm');}catch(e){}
  if(armTimer){clearTimeout(armTimer);armTimer=null;}}
/* التفعيل الفوري: الإضافة تحط علامة على الصفحة قبل ضغطة التنزيل
   على طول، فالالتقاط ما يفوّتش أول ملف بسبب تأخير الرسائل */
function syncArm(){
  try{
    var v=document.documentElement.getAttribute('data-eta-arm');
    if(v!==null){armed=true;armUuid=v||armUuid;}
  }catch(e){}
}
window.addEventListener('message',function(ev){
  if(!ev.data||(ev.origin&&ev.origin!==location.origin))return;
  if(ev.data.__etaArm){armed=true;armUuid=ev.data.uuid||'';
    if(armTimer)clearTimeout(armTimer);
    armTimer=setTimeout(disarm,25000);}
  if(ev.data.__etaDisarm)disarm();
  if(ev.data.__etaTransfer!==undefined)transferring=!!ev.data.__etaTransfer;
  if(ev.data.__etaDirect&&ev.data.uuid)directDownload(ev.data.uuid,ev.data.reqId||'',ev.data.kind||'raw');
});
function extOf(mime,name){
  if(name&&/\.[a-z0-9]{2,5}$/i.test(name))return '';
  if(/pdf/i.test(mime||''))return '.pdf';
  if(/json/i.test(mime||''))return '.json';
  if(/xml/i.test(mime||''))return '.xml';
  if(/zip/i.test(mime||''))return '.zip';
  return '.bin';
}
function send(name,mime,buf,reqId){
  syncArm();
  if(!armed&&!reqId)return;
  /* بوابة الاكتمال: أثناء ترحيل القائمة، المنظومة ممكن تبعت
     ملخص الفاتورة الناقص (صافي = إجمالي، من غير اسم ولا ضريبة)
     قبل ملفها الكامل. الملخص بيترفض هنا والالتقاط يفضل مفعّل
     مستني الملف الكامل أو PDF الرسمي — أول ملف ناقص ما يكسبش. */
  if(!reqId){
    var hd=new Uint8Array(buf.slice(0,4));
    var isPdf=hd[0]===0x25&&hd[1]===0x50;
    if(!isPdf&&!etaRawComplete(buf))return;
    disarm();
  }
  try{
    var bytes=new Uint8Array(buf),bin='',CH=0x8000;
    for(var i=0;i<bytes.length;i+=CH)
      bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
    var fname=(name||'').replace(/[\\/:*?"<>|]/g,'_').trim();
    if(!fname||fname==='document')fname=(armUuid||'eta-document')+extOf(mime,fname);
    else if(!/\.[a-z0-9]{2,5}$/i.test(fname))fname+=extOf(mime,fname);
    window.postMessage({__etaCapture:1,ok:true,reqId:reqId||'',name:fname,
      mime:mime||'application/octet-stream',b64:btoa(bin),
      size:bytes.length},'*');
  }catch(e){}
}
function isDoc(mime,url,disp){
  if(disp&&/attachment/i.test(disp))return true;
  if(/pdf|json|xml|zip|octet-stream/i.test(mime||''))return true;
  if(url&&/download|printout|\/pdf(\?|$)|document/i.test(url))return true;
  return false;
}
function nameFromDisp(disp){
  if(!disp)return '';
  var m=disp.match(/filename\*?=(?:UTF-8'')?\"?([^\";]+)/i);
  if(!m)return '';
  try{return decodeURIComponent(m[1]);}catch(e){return m[1];}
}

/* تنزيل مباشر برقم الفاتورة من API المنظومة بتصريح الجلسة اللي
   لاحظناه من طلبات المنظومة نفسها — في الذاكرة بس، ما بيتحفظش
   ولا بيروح لأي مكان غير المنظومة. ده المسار الأساسي للترحيل. */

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
function directDownload(uuid,reqId,kind){
  kind=(kind==='pdf')?'pdf':'raw';
  var bases=[etaApiBase,'https://api.invoicing.eta.gov.eg','https://api-portal.invoicing.eta.gov.eg'];
  var urls=[];
  bases.forEach(function(b){
    urls.push(b+'/api/v1.0/documents/'+uuid+'/'+kind);
    if(kind==='raw'){
      urls.push(b+'/api/v1.0/documents/'+uuid);
      urls.push(b+'/api/v1.0/documents/'+uuid+'/json');
    }});
  var seen={},uniq=[];
  urls.forEach(function(u){if(!seen[u]){seen[u]=1;uniq.push(u);}});
  var done=false,left=uniq.length;
  function fail(){
    if(done)return;done=true;
    try{window.postMessage({__etaCapture:1,ok:false,reqId:reqId},'*');}catch(e){}
  }
  /* خطوة 21: العناوين بالتوازي وبمهلة إلغاء 4 ثواني لكل طلب —
     قبل كده طلب واحد معلّق بلا مهلة كان يوقف الترحيل كله عند
     «بنحمّلها دلوقتي» في كل التحميلات. */
  function attempt(url){
    var headers={'Accept':kind==='pdf'?'application/pdf':'application/json'};
    if(etaAuth)headers['Authorization']=etaAuth;
    var ctl=('AbortController' in window)?new AbortController():null;
    var to=ctl?setTimeout(function(){ctl.abort();},4000):null;
    function miss(){if(to)clearTimeout(to);if(!done&&--left<=0)fail();}
    fetch(url,{credentials:'include',headers:headers,
        signal:ctl?ctl.signal:undefined}).then(function(res){
      if(done){if(to)clearTimeout(to);return;}
      if(!res||!res.ok){miss();return;}
      var mime=(res.headers.get('content-type')||'').split(';')[0];
      if(/text\/html/i.test(mime)){miss();return;}
      return res.arrayBuffer().then(function(buf){
        if(to)clearTimeout(to);
        if(done)return;
        if(!buf||buf.byteLength<200){miss();return;}
        var head=new Uint8Array(buf.slice(0,4));
        var isPdf=head[0]===0x25&&head[1]===0x50;
        var isJson=head[0]===0x7b||head[0]===0x5b;
        if(!isPdf&&!isJson&&!/pdf|json|xml|octet/i.test(mime)){miss();return;}
        if(kind==='pdf'&&!isPdf){miss();return;}
        if(kind==='raw'&&isPdf){miss();return;}
        if(kind==='raw'&&!etaRawComplete(buf)){miss();return;}
        done=true;
        send(uuid+(isPdf?'.pdf':'.json'),
             isPdf?'application/pdf':(mime||'application/json'),buf,reqId);
      });
    }).catch(function(){miss();});
  }
  if(!left)fail();
  uniq.forEach(attempt);
  setTimeout(fail,5000);
}
/* fetch */
if(window.fetch){
  var origFetch=window.fetch;
  window.fetch=function(){
    var args=arguments;
    try{
      var u0=(args[0]&&args[0].url)||String(args[0]||'');
      var hd=(args[1]&&args[1].headers)||(args[0]&&args[0].headers);
      var au='';
      if(hd){au=(typeof hd.get==='function')?(hd.get('Authorization')||'')
              :(hd.Authorization||hd.authorization||'');}
      noteAuth(u0,au);
    }catch(e){}
    return origFetch.apply(this,args).then(function(res){
      try{
        syncArm();
        if(armed&&res&&res.ok){
          var mime=res.headers.get('content-type')||'';
          var disp=res.headers.get('content-disposition')||'';
          var url=(args[0]&&args[0].url)||String(args[0]||'');
          if(isDoc(mime,url,disp)){
            res.clone().arrayBuffer().then(function(buf){
              if(buf&&buf.byteLength>50)
                send(nameFromDisp(disp),mime.split(';')[0],buf);
            }).catch(function(){});
          }
        }
      }catch(e){}
      return res;
    });
  };
}
/* XHR */
if(window.XMLHttpRequest){
  var oOpen=XMLHttpRequest.prototype.open;
  var oSend=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open=function(m,u){
    this.__etaUrl=u;return oOpen.apply(this,arguments);};
  var oSet=XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader=function(k,v){
    try{if(/^authorization$/i.test(k))noteAuth(this.__etaUrl||'',v);}catch(e){}
    return oSet.apply(this,arguments);};
  XMLHttpRequest.prototype.send=function(){
    var xhr=this;
    xhr.addEventListener('load',function(){
      try{
        syncArm();
        if(!armed||xhr.status<200||xhr.status>=300)return;
        var mime=xhr.getResponseHeader('content-type')||'';
        var disp=xhr.getResponseHeader('content-disposition')||'';
        if(!isDoc(mime,xhr.__etaUrl||'',disp))return;
        var r=xhr.response;
        if(r instanceof ArrayBuffer&&r.byteLength>50)
          send(nameFromDisp(disp),mime.split(';')[0],r);
        else if(window.Blob&&r instanceof Blob&&r.size>50)
          r.arrayBuffer().then(function(buf){
            send(nameFromDisp(disp),r.type||mime.split(';')[0],buf);});
        else if(typeof r==='string'&&r.length>50&&/json|xml/i.test(mime))
          send(nameFromDisp(disp),mime.split(';')[0],
            new TextEncoder().encode(r).buffer);
      }catch(e){}
    });
    return oSend.apply(this,arguments);
  };
}
/* روابط تنزيل blob/data — نلتقط الملف ونمنع نسخة مكررة في التنزيلات */
document.addEventListener('click',function(ev){
  syncArm();
  if(!armed)return;
  var a=ev.target&&ev.target.closest?ev.target.closest('a[download],a[href^="blob:"],a[href^="data:"]'):null;
  if(!a)return;
  var href=a.getAttribute('href')||'';
  if(!/^(blob:|data:)/i.test(href))return;
  ev.preventDefault();ev.stopPropagation();
  var name=a.getAttribute('download')||'';
  fetch(href).then(function(r){return r.blob();}).then(function(b){
    return b.arrayBuffer().then(function(buf){
      send(name,b.type||'application/octet-stream',buf);});
  }).catch(function(){});
},true);

/* منع صفحة الطباعة أثناء الترحيل: أي window.open أو رابط
   /print/documents/ وانت بترحّل بيتمنع، فما تخرجش من صفحة
   الترحيل ولا تتوه في صفحة الطباعة */
(function(){
  function guardOn(){
    syncArm();
    try{return transferring||armed||
      document.documentElement.getAttribute('data-eta-transfer')==='1';}
    catch(e){return transferring||armed;}
  }
  var oo=window.open;
  window.open=function(u){
    if(guardOn()&&u&&/\/print\//i.test(String(u)))return null;
    return oo.apply(window,arguments);
  };
  document.addEventListener('click',function(ev){
    if(!guardOn())return;
    var a=ev.target&&ev.target.closest?ev.target.closest('a[href]'):null;
    if(a&&/\/print\//i.test(a.getAttribute('href')||'')){
      ev.preventDefault();ev.stopPropagation();
    }
  },true);
})();

})();
