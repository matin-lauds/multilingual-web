/* Example complete catalog. Replace with the application's own copy. */
(function(root,factory){
 const x=factory();
 if(typeof module!=='undefined'&&module.exports)module.exports=x;
 else root.MultilingualCatalogs=x;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 return {
 'en': {'nav.settings':'Settings','nav.language':'Language','profile.greeting':'Hello, {{name}}','notice.subject':'Account settings updated','notice.preheader':'Review your recent activity','notice.body':'Hello, {{name}}.\nYour account settings were updated.'},
 'zh-Hans': {'nav.settings':'设置','nav.language':'语言','profile.greeting':'您好，{{name}}','notice.subject':'账户设置已更新','notice.preheader':'查看最近活动','notice.body':'您好，{{name}}。\n您的账户设置已更新。'},
 'zh-Hant': {'nav.settings':'設定','nav.language':'語言','profile.greeting':'您好，{{name}}','notice.subject':'帳戶設定已更新','notice.preheader':'查看近期活動','notice.body':'您好，{{name}}。\n您的帳戶設定已更新。'}
 };
});
