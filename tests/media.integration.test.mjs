import assert from 'node:assert/strict';
import sharp from 'sharp';
import test from 'node:test';
test('uploads, reference protection, and password invalidation', {skip:!process.env.TEST_ADMIN_EMAIL||!process.env.TEST_ADMIN_PASSWORD},async()=>{
const originalEnvEmail=process.env.ADMIN_EMAIL,originalEnvPassword=process.env.ADMIN_PASSWORD;process.env.ADMIN_EMAIL=process.env.TEST_ADMIN_EMAIL;process.env.ADMIN_PASSWORD=process.env.TEST_ADMIN_PASSWORD;
const base=process.env.APP_URL;let cookie='';
async function req(path,body,method='POST',auth=true){return fetch(base+path,{method,headers:{Origin:base,...(auth?{Cookie:cookie}:{}),...(!(body instanceof FormData)&&body?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});}
async function login(){const r=await req('/api/auth/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0];}
await login();
const data=await (await req('/api/admin/data',null,'GET')).json();
const profile={...data.profile,name:'Verification Owner',onboarded:true};assert.equal((await req('/api/admin/profile',profile)).status,200);assert.ok((await (await fetch(base)).text()).includes('Verification Owner'));
const png=await sharp({create:{width:20,height:20,channels:3,background:'#2dd4bf'}}).png().toBuffer();const form=new FormData();form.set('file',new Blob([png],{type:'image/png'}),'test.png');const upload=await req('/api/admin/upload',form);assert.equal(upload.status,200);const {id}=await upload.json();assert.equal((await req('/api/media/'+id,null,'GET',false)).status,404);assert.equal((await req('/api/admin/profile',{...profile,photo:id})).status,200);assert.equal((await req('/api/media/'+id,null,'GET',false)).status,200);assert.equal((await req('/api/admin/media/'+id,null,'DELETE')).status,409);await req('/api/admin/profile',data.profile);assert.equal((await req('/api/admin/media/'+id,null,'DELETE')).status,200);
const fake=new FormData();fake.set('file',new Blob(['not an image'],{type:'image/png'}),'fake.png');assert.equal((await req('/api/admin/upload',fake)).status,400);
const originalPassword=process.env.ADMIN_PASSWORD;const oldCookie=cookie;const nextPass='Temporary-test-passphrase-98765';assert.equal((await req('/api/auth/password',{currentPassword:process.env.ADMIN_PASSWORD,newPassword:nextPass})).status,200);assert.equal((await req('/api/admin/data',null,'GET')).status,401);process.env.ADMIN_PASSWORD=nextPass;await login();assert.notEqual(cookie,oldCookie);assert.equal((await req('/api/auth/password',{currentPassword:nextPass,newPassword:originalPassword})).status,200);console.log('EXTRA TESTS PASSED: profile persistence, image optimization/access/reference protection, invalid upload, password change and session revocation.');

process.env.ADMIN_EMAIL=originalEnvEmail;process.env.ADMIN_PASSWORD=originalEnvPassword;
});
