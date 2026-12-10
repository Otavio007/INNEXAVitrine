import {createClient} from 'npm:@supabase/supabase-js@2';
// Invoke using a scheduled request with a distinct random secret. Never expose it to the app.
Deno.serve(async request=>{
 if(request.method!=='POST'||request.headers.get('authorization')!==`Bearer ${Deno.env.get('ENTITLEMENTS_CRON_SECRET')}`||!Deno.env.get('ENTITLEMENTS_CRON_SECRET'))return new Response('Unauthorized',{status:401});
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
 const {data,error}=await db.rpc('reconcile_entitlements');
 if(error)return Response.json({error:'Reconciliation failed'},{status:500});
 return Response.json({processed:data});
});
