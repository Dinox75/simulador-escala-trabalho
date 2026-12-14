const base='https://tvvoevkpgjspttnqgijl.supabase.co/functions/v1/beta-flow/';
const $=id=>document.getElementById(id);
const apkEndpoint='https://tvvoevkpgjspttnqgijl.supabase.co/functions/v1/escalou-android-download';
const publishable='sb_publishable_cvcYmy1PrViWucVSjAqwwQ_YZawBEst';
if(new URLSearchParams(location.search).get('destino')==='android'){
 $('beta-heading').textContent='Baixar o Escalou para Android';
 $('android-info').hidden=false;
}
const groups=['email-form','otp-form','profile-form','success'];
let session='', email='', version='', busy=false;
const say=t=>{$('status').textContent=t};
function show(id,focus){groups.forEach(x=>$(x).hidden=x!==id);$('logout').hidden=!session;$('request-access').hidden=!!session;$(focus)?.focus()}
async function api(action,body={}){
 const headers={'content-type':'application/json'};
 if(session)headers.authorization='Bearer '+session;
 const r=await fetch(base+action,{method:'POST',headers,body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error'});
 return r.json();
}
const labels={wait:'Espere um minuto e tente novamente.',invalid_code:'Não foi possível confirmar esse código. Confira os dígitos ou peça um novo.',expired:'A sessão expirou. Confirme o e-mail novamente.',forbidden:'A conta não tem acesso à beta.'};
function error(result){say(labels[result?.status]||'Não foi possível concluir agora. Tente novamente.')}
function on(id,fn){$(id).addEventListener('submit',async event=>{
 event.preventDefault();if(busy)return;busy=true;const btn=$(id).querySelector('button');btn.disabled=true;
 try {await fn()}catch{error()}finally{busy=false;btn.disabled=false}
})}
function displayProfile(profile){
 if(profile.status!=='ok'){if(['expired','forbidden'].includes(profile.status)){session='';show('email-form','email')}error(profile);return;}
 version=profile.version;
 if(profile.accepted){$('welcome').textContent='Tudo pronto, '+profile.name+'.';show('success',null);say('')}
 else {$('name').value=profile.name;$('accept').checked=false;show('profile-form','name');say('')}
}
on('email-form',async()=>{email=$('email').value.trim();const r=await api('code',{email});if(r.status!=='requested'){error(r);return}show('otp-form','otp');say('Se este e-mail estiver aprovado, o código chega em instantes. Confira também o spam.')});
on('otp-form',async()=>{const r=await api('verify',{email,code:$('otp').value});if(r.status!=='verified'||!r.session){error(r);return}session=r.session;$('otp').value='';displayProfile(await api('profile'))});
on('profile-form',async()=>{displayProfile(await api('save',{name:$('name').value,accepted:$('accept').checked?version:''}))});
$('back').onclick=()=>{if(busy)return;$('otp').value='';show('email-form','email');say('')};
$('logout').onclick=async()=>{if(busy)return;busy=true;try{await api('logout')}catch{}finally{session='';busy=false;$('email').value=$('otp').value='';show('email-form','email');say('Você saiu da conta neste navegador.')}};

$('download-apk').onclick=async()=>{
 if(!session||busy||$('success').hidden)return;
 const button=$('download-apk');button.disabled=true;busy=true;
 try{
  say('Preparando o download…');
  const r=await fetch(apkEndpoint,{method:'POST',headers:{apikey:publishable,authorization:'Bearer '+session},credentials:'omit',cache:'no-store',redirect:'error'});
  if(r.status===401||r.status===403){
   session='';show('email-form','email');say('A sessão expirou ou o e-mail não está liberado. Confirme sua conta ou abra o formulário abaixo.');return;
  }
  if(!r.ok||!r.headers.get('content-type')?.startsWith('application/vnd.android.package-archive'))throw new Error();
  const file=await r.blob();if(file.size===0||file.size>12000000)throw new Error();
  const url=URL.createObjectURL(file);
  const filename=/filename="(Escalou-Android-Beta-[0-9]+\.[0-9]+\.[0-9]+\.apk)"/u.exec(r.headers.get('content-disposition')||'')?.[1];
  const link=document.createElement('a');link.href=url;link.download=filename||'Escalou-Android-Beta.apk';document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);say('Download iniciado. Abra o arquivo no Android para instalar.');
 }catch{say('Não foi possível baixar agora. Tente novamente ou use o calendário no navegador.')}
 finally{button.disabled=false;busy=false;}
};
