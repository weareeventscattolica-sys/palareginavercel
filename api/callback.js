export default async function handler(req,res){
 const code=req.query.code;
 const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({client_id:process.env.GITHUB_CLIENT_ID,client_secret:process.env.GITHUB_CLIENT_SECRET,code})});
 const j=await r.json();
 const msg=j.access_token?`authorization:github:success:${JSON.stringify({token:j.access_token,provider:'github'})}`:`authorization:github:error:${JSON.stringify(j)}`;
 res.setHeader('Content-Type','text/html');
 res.end(`<script>
 (function(){
  function receive(e){ window.opener.postMessage(${JSON.stringify(msg)}, e.origin); }
  window.addEventListener('message', receive, false);
  window.opener.postMessage('authorizing:github','*');
 })();
 </script>`);
}
