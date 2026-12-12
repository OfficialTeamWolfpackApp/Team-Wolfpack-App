import json,re,pathlib
admins=json.loads(re.search('const admins=new Set[(](.*?)\\);',pathlib.Path('admin-partnership-ledger.html').read_text())[1])
allow='auth != null && ('+' || '.join("auth.uid === '%s'"%uid for uid in admins)+')'
def v(x):return {'.validate':x}
seq="newData.child('seq').val()"
event={'.write':allow+' && !data.exists() && newData.exists()',**v("newData.hasChildren(['seq','by','at','kind','payload']) && $key === 'r' + "+seq+" && ("+seq+" === 1 || data.parent().child('r' + ("+seq+" - 1)).exists())"),'seq':v("newData.isNumber() && newData.val() >= 1 && newData.val() % 1 === 0"),'by':v("newData.val() === auth.uid"),'at':v('newData.val() === now'),'kind':v("newData.val() === 'agreement' || newData.val() === 'transaction' || (newData.val() === 'import' && $key === 'r1')"),'payload':v("newData.isString() && newData.val().length > 0 && (newData.val().length <= 4096 || ($key === 'r1' && newData.val().length <= 5000000))"),'$other':v(False)}
fragment={'privateLedger2027':{'.read':allow,'$key':event}}
pathlib.Path('ledger.fragment.json').write_text(json.dumps(fragment,indent=2)+'\n')
