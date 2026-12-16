// Private worker endpoint for the book club's time-driven Apps Script.
Deno.serve(async request => {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const base = Deno.env.get('SUPABASE_URL') + '/rest/v1/';
  const headers = {apikey:key, Authorization:'Bearer '+key, 'Content-Type':'application/json'};
  const token = request.headers.get('x-bookclub-token') || '';
  const deny = () => new Response(null,{status:403});
  if (request.method !== 'POST' || !/^[a-f0-9]{64}$/.test(token)) return deny();
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
  const hash = Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('');
  const auth = await fetch(base+'bookclub_mail_access?token_hash=eq.'+hash,{headers});
  if (!auth.ok || !(await auth.json()).length) return deny();
  const input = await request.json();
  const table = base+'bookclub_registrations?email_status=eq.pending';
  if (input.action === 'pending') {
    const rows = await fetch(table+'&select=id,email&order=created_at&limit=20',{headers});
    if (rows.ok) return Response.json(await rows.json());
  } else if (/^[0-9a-f-]{36}$/.test(input.id) && ['sent','invalid','duplicate'].includes(input.action)) {
    const update = await fetch(table+'&id=eq.'+input.id,{
      headers, method:'PATCH',
      body:JSON.stringify({email_status:input.action,email_sent_at:input.action==='sent'?new Date():null})
    });
    if (update.ok) return Response.json({ok:true});
  } else return deny();
  return new Response(null,{status:503});
});

