export const config = { path: "/*", excludedPath: ["/assets/*"] };
export default async function securityHeaders(request,context){
 const response=await context.next();
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
 // Only the application's compiled entry module receives the nonce.
 const html=(await response.text()).replace(/<script\b([^>]*)>/gi,(tag,attrs)=>
  /\bsrc=["']\/assets\/index-[\w-]+\.js["']/.test(attrs)&&/\btype=["']module["']/.test(attrs)?'<script nonce="'+nonce+'"'+attrs+'>':tag);
 const headers=new Headers(response.headers);
 headers.delete('content-length');headers.delete('etag');
 headers.set('Content-Security-Policy',"default-src 'self'; script-src 'nonce-"+nonce+"' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://talhe-inteligencia-api.treinador-jhonysmariani-941.workers.dev; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
 headers.set('Cache-Control','no-store');headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');
 headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 return new Response(html,{status:response.status,headers});
}
