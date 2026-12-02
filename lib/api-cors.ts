const PAGES_ORIGIN = 'https://ttzero25.github.io';
export async function withApiCors(request: Request, next: () => Promise<Response> | Response): Promise<Response> {
  if (!new URL(request.url).pathname.startsWith('/api/')) return next();
  const allowed = request.headers.get('Origin') === PAGES_ORIGIN;
  if(request.method==='OPTIONS') {
    if(!allowed)return new Response(null,{status:403});
    return new Response(null,{status:204,headers:{
      'Access-Control-Allow-Origin':PAGES_ORIGIN,
      'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin',
    }});
  }
  const response = await next();
  const headers = new Headers(response.headers);
  headers.append('Vary','Origin');
  if(allowed)headers.set('Access-Control-Allow-Origin',PAGES_ORIGIN);
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
