export default function handler(req,res){
 const id=process.env.GITHUB_CLIENT_ID;
 const host=req.headers['x-forwarded-host']||req.headers.host;
 const redirect=`https://${host}/api/callback`;
 const url=`https://github.com/login/oauth/authorize?client_id=${id}&redirect_uri=${encodeURIComponent(redirect)}&scope=repo,user`;
 res.writeHead(302,{Location:url});res.end();
}
