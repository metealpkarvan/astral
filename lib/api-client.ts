export class ApiError extends Error {
 constructor(message:string,readonly status:number){super(message)}
}
export async function api<T=unknown>(path:string,method='GET',data?:unknown,signal?:AbortSignal):Promise<T>{
 const controller=new AbortController();
 const cancel=()=>controller.abort(signal?.reason);
 if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
 const timer=setTimeout(()=>controller.abort(),30_000);
 try{
  const response=await fetch(`/api/${path}`,{method,signal:controller.signal,cache:'no-store',credentials:'same-origin',headers:method==='GET'?undefined:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
  let result:T&{error?:string};
  try{result=await response.json();}catch{throw new Error(response.ok?'Sunucudan beklenen yanıt alınamadı. Lütfen yeniden dene.':'Sunucuya şu anda ulaşılamıyor. Bağlantını kontrol edip yeniden dene.');}
  if(!response.ok)throw new ApiError(result?.error||'İşlem tamamlanamadı. Lütfen yeniden dene.',response.status);
  return result;
 }catch(error){
  if(signal?.aborted)throw error;
  if(controller.signal.aborted)throw new Error('Yanıt gecikti. Bağlantını kontrol et; kaydetme işlemi yaptıysan tekrar göndermeden önce kaydını kontrol et.');
  if(error instanceof TypeError)throw new Error('Bağlantı kurulamadı. İnternet bağlantını kontrol edip yeniden dene.');
  throw error;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}
