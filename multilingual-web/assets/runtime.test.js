const {test}=require('node:test');
const assert=require('node:assert/strict');
const i=require('./runtime.js'), catalogs=require('./catalogs.js');

test('regional locale aliases, unsupported and empty languages',()=>{
 assert.equal(i.normalizeLocale('zh_TW'),'zh-Hant');
 assert.equal(i.normalizeLocale('zh-Hant-HK'),'zh-Hant');
 assert.equal(i.normalizeLocale('zh-Hans-CN'),'zh-Hans');
 assert.equal(i.normalizeLocale('en-US'),'en');
 assert.equal(i.normalizeLocale('ja-JP'),null);
 assert.equal(i.detectLocale(['ja-JP','zh-MO','en-US']),'zh-Hant');
 assert.equal(i.detectLocale(['fr-FR']),'en');
 assert.equal(i.detectLocale([], 'zh-Hans'),'zh-Hans');
});
test('weighted negotiation ignores unsupported, zero and malformed qualities',()=>{
 assert.deepEqual(i.parseAcceptLanguage('en;q=0.2,zh-TW;q=0.8,fr;q=0.9,zh-CN;q=0,*;q=1,en-GB;q=2'),['fr','zh-TW','en']);
 assert.equal(i.requestLocale({'Accept-Language':'fr;q=1,zh-TW;q=0.8,en;q=0.4'}),'zh-Hant');
 assert.equal(i.requestLocale({'Cookie':'test=1; ui_locale=zh-Hans','Accept-Language':'en'}),'zh-Hans');
});
test('explicit choice, cookie and persisted preference take precedence',()=>{
 assert.equal(i.resolveLocale({explicit:'en',cookie:'zh-Hans',stored:'zh-Hant',languages:['zh-TW']}),'en');
 assert.equal(i.resolveLocale({cookie:'bad',stored:'zh-Hant',languages:['en']}),'zh-Hant');
 assert.equal(i.readCookie('ui_locale=%zz','ui_locale'),null);
});
test('catalog coverage checks key and placeholder parity',()=>{
 assert.deepEqual(i.validateCatalogs(catalogs),[]);
 const broken=structuredClone(catalogs);
 delete broken.en['nav.settings']; broken['zh-Hant']['profile.greeting']='你好';
 assert.ok(i.validateCatalogs(broken).some(v=>v.includes('placeholder mismatch')));
 assert.ok(i.validateCatalogs(broken).some(v=>v.includes('extra nav.settings')));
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
