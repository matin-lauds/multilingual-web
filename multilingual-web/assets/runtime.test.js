const {test}=require('node:test');
const assert=require('node:assert/strict');
const i=require('./runtime.js'), catalogs=require('./catalogs.js');

test('regional locale aliases, unsupported and empty languages',()=>{
 assert.equal(i.normalizeLocale('zh_TW'),'zh-Hant');
 assert.equal(i.normalizeLocale('zh-Hant-HK'),'zh-Hant');
 assert.equal(i.normalizeLocale('zh-Hans-CN'),'zh-Hans');
 assert.equal(i.normalizeLocale('en-US'),'en');
 assert.equal(i.normalizeLocale('zh-Hant-'),null);
 assert.equal(i.normalizeLocale('zh-TW-!'),null);
 assert.equal(i.normalizeLocale('en-x'),null);
 assert.equal(i.normalizeLocale('tc'),'zh-Hant');
 assert.equal(i.normalizeLocale('ja-JP'),null);
 assert.equal(i.detectLocale(['ja-JP','zh-MO','en-US']),'zh-Hant');
 assert.equal(i.detectLocale(['fr-FR']),'en');
 assert.equal(i.detectLocale([], 'zh-Hans'),'zh-Hans');
});
test('weighted negotiation ignores unsupported, zero and malformed qualities',()=>{
 assert.deepEqual(i.parseAcceptLanguage('en;q=0.2,zh-TW;q=0.8,fr;q=0.9,zh-CN;q=0,*;q=1,en-GB;q=2'),['fr','zh-TW','en']);
 assert.equal(i.requestLocale({'Accept-Language':'fr;q=1,zh-TW;q=0.8,en;q=0.4'}),'zh-Hant');
 assert.equal(i.requestLocale({'Cookie':'test=1; ui_locale=zh-Hans','Accept-Language':'en'}),'zh-Hans');
 assert.deepEqual(i.parseAcceptLanguage('en;q=1=2,fr;q=1;q=0,zh-Hans;q,zh-Hant;q=0.2'),['zh-Hant']);
});
test('explicit choice, cookie and persisted preference take precedence',()=>{
 assert.equal(i.resolveLocale({explicit:'en',cookie:'zh-Hans',stored:'zh-Hant',languages:['zh-TW']}),'en');
 assert.equal(i.resolveLocale({cookie:'bad',stored:'zh-Hant',languages:['en']}),'zh-Hant');
 assert.equal(i.readCookie('ui_locale=%zz','ui_locale'),null);
});
test('catalog coverage checks key and placeholder parity',()=>{
 assert.deepEqual(i.validateCatalogs(catalogs),[]);
 assert.ok(i.validateCatalogs({en:{}}).length);
 assert.ok(i.validateCatalogs(null).length);
 const broken=structuredClone(catalogs);
 delete broken.en['nav.settings']; broken['zh-Hant']['profile.greeting']='你好';
 assert.ok(i.validateCatalogs(broken).some(v=>v.includes('placeholder mismatch')));
 assert.ok(i.validateCatalogs(broken).some(v=>v.includes('extra nav.settings')));
});
test('email fallback selects one complete event, including its lang and subject',()=>{
 const partial=structuredClone(catalogs), missing=[];
 delete partial['zh-Hant']['notice.preheader'];
 const t=i.translator(partial,'zh-Hans',(key,lang)=>missing.push([key,lang]));
 const mail=i.emailMessage(t,'notice','zh-Hant',{name:'Lin'});
 assert.equal(mail.locale,'zh-Hans');
 assert.equal(mail.subject,partial['zh-Hans']['notice.subject']);
 assert.equal(mail.text,t('notice.body','zh-Hans',{name:'Lin'}));
 assert.ok(mail.html.includes('lang="zh-Hans"'));
 assert.deepEqual(missing,[['notice.preheader','zh-Hant']]);
 assert.equal(i.emailMessage(t,'notice','de',{name:'Lin'}).locale,'zh-Hans');
 partial['zh-Hans']['notice.subject']='  ';
 assert.throws(()=>i.emailMessage(t,'notice','zh-Hant',{name:'Lin'}),/Unknown message/);
});
test('email subject strips line breaks after interpolation',()=>{
 const custom=structuredClone(catalogs);
 custom.en['notice.subject']='Hello {{name}}';
 const mail=i.emailMessage(i.translator(custom),'notice','en',{name:'A\r\nB'});
 assert.equal(mail.subject,'Hello A B');
});
test('browser controller preserves textarea content, callback URL and in-memory choice',()=>{
 const attrs=new Map([['data-i18n','ignored-control-text'],['data-i18n-placeholder','nav.language']]);
 const field={nodeType:1,tagName:'TEXTAREA',children:[],textContent:'Draft',value:'Edited',
   closest:selector=>selector.includes('textarea')?field:null,
   getAttribute:key=>attrs.get(key),setAttribute:(key,v)=>attrs.set(key,v)};
 const href='https://example.test/callback?state=s&lang=zh-TW#saved';
 const document={documentElement:{dataset:{}},querySelectorAll:()=>[field],
   get cookie(){throw Error('Blocked')},set cookie(v){throw Error('Blocked')}};
 const win=Object.assign(new EventTarget(),{document,CustomEvent:class extends Event {},location:new URL(href),
   navigator:{languages:['en']}});
 Object.defineProperty(win,'localStorage',{get(){throw Error('Blocked')}});
 const ui=i.browserController({catalogs,win});
 assert.equal(ui.locale,'zh-Hant');
 assert.equal(attrs.get('placeholder'),catalogs['zh-Hant']['nav.language']);
 ui.setLocale('zh-CN');
 win.dispatchEvent(new Event('languagechange'));
 assert.equal(document.documentElement.lang,'zh-Hans');
 assert.equal(attrs.get('placeholder'),catalogs['zh-Hans']['nav.language']);
 assert.equal(field.textContent,'Draft');
 assert.equal(field.value,'Edited');
 assert.equal(win.location.href,href);
 ui.disconnect();
});
test('interpolation preserves literals, missing key fallback is observable',()=>{
 const partial=structuredClone(catalogs);delete partial['zh-Hant']['nav.settings'];
 const missing=[];const t=i.translator(partial,'en',(k,l)=>missing.push([k,l]));
 assert.equal(t('nav.settings','zh-Hant'),'Settings');
 assert.deepEqual(missing,[['nav.settings','zh-Hant']]);
 assert.equal(t('profile.greeting','en',{name:'$& {{name}}'}),'Hello, $& {{name}}');
 assert.throws(()=>t('profile.greeting','en',{}),/Missing interpolation/);
 assert.throws(()=>t('missing','en'),/Unknown message/);
});
test('localized email has same locale, preserves text, safely escapes HTML',()=>{
 const t=i.translator(catalogs), name='<img src=x onerror=alert(1)>';
 for(const locale of i.LOCALES){
   const m=i.emailMessage(t,'notice',locale,{name});
   assert.equal(m.locale,locale);
   assert.equal(m.subject,catalogs[locale]['notice.subject']);
   assert.ok(m.html.includes('lang="'+locale+'"'));
   assert.ok(m.html.includes('&lt;img'));
   assert.ok(!m.html.includes('<img'));
   assert.ok(m.text.includes(name));
 }
});
