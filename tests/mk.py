# build the test page from the current app
s=open('/home/claude/drape/app.js').read();h=open('/tmp/head.html').read()
s2=(h+'<script>\n'+s+'\n</script>\n</body>\n</html>\n').replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','/drape/three.min.js')
mock='''<script>window.__clip=async(src,labels)=>{const pref=['a photo of clothing or shoes',window.__kind||'a t-shirt','a short-sleeved top','a regular fit','a regular length top','a crew neck top','a hooded jacket','straight leg pants','mid-rise pants','solid colour','plain','clothing without side stripes','a garment with a small logo on the chest','knit jersey'];const pick=pref.find(p=>labels.includes(p))||labels[0];return[{label:pick,score:.9},...labels.filter(l=>l!==pick).map(l=>({label:l,score:.01}))]};</script>'''
s2=s2.replace('<head>','<head>'+mock,1).replace("async function getCLIP(pg){if(LR.clip)return LR.clip;","async function getCLIP(pg){if(window.__clip)return window.__clip;if(LR.clip)return LR.clip;",1)
i=s2.rindex('if(init3d())build();');s2=s2[:i]+"window.__t={get W(){return W},get C(){return C},get P(){return P},refresh,renderProduct,get V(){return V}};\n"+s2[i:]
open('/tmp/xt/drape/reg.html','w').write(s2)
