import json,re,pathlib
admins=json.loads(re.search('const admins=new Set[(](.*?)\\);',pathlib.Path('admin-sponsorship-enquiries.html').read_text())[1])
allow='auth != null && ('+' || '.join("auth.uid === '%s'"%uid for uid in admins)+')'
def v(x):return {'.validate':x}
seq="newData.child('seq').val()"
event={'.write':allow+" && root.child('partnerInbox2027').child($app).exists() && !data.exists() && newData.exists()",**v("newData.hasChildren(['seq','by','at','status']) && $key === 'r' + "+seq+" && ("+seq+" === 1 || data.parent().child('r' + ("+seq+" - 1)).exists())"),'seq':v("newData.isNumber() && newData.val() >= 1 && newData.val() % 1 === 0"),'by':v("newData.val() === auth.uid"),'at':v('newData.val() === now'),'status':v("newData.val() === 'Under review' || newData.val() === 'Approved' || newData.val() === 'Declined'"),'$other':v(False)}
fragment={'partnerReviews2027':{'.read':allow,'$app':{'$key':event}}}
pathlib.Path('reviews.fragment.json').write_text(json.dumps(fragment,indent=2)+'\n')
