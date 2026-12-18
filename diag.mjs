// Diagnostic only: one short Claude songwriter-style call and one fal writer call; prints shapes, never keys.
const ak=process.env.ANTHROPIC_API_KEY.trim(), fk=(process.env.Fal_Key||process.env.FAL_KEY||"").trim();
const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":ak,"anthropic-version":"2023-06-01"},body:JSON.stringify({model:"claude-sonnet-5-5",max_tokens:2500,system:"You are a songwriter. Answer with <title>, <lyrics> and <music_prompt> tags.",messages:[{role:"user",content:"Write a 3-minute hopeful pop song about starting again."}]})});
const j=await r.json();console.log("claude",r.status,j.stop_reason,JSON.stringify(j.usage),(j.content||[]).map(c=>c.type+":"+(c.text||c.thinking||"").length).join(","));
const h={Authorization:"Key "+fk,"Content-Type":"application/json"};
const s=await fetch("https://queue.fal.run/openrouter/router",{method:"POST",headers:h,body:JSON.stringify({prompt:"Write 4 short lines about the sea",system_prompt:"Lyrics only.",model:"google/gemini-2.5-flash",temperature:0.9,max_tokens:300})});
const q=await s.json();console.log("fal submit",s.status,JSON.stringify(q).slice(0,300));
for(let i=0;i<40;i++){await new Promise(x=>setTimeout(x,1500));const st=await fetch(q.status_url,{headers:h});const sj=await st.json();if(sj.status==="COMPLETED"){break;}}
const a=await fetch(`https://queue.fal.run/openrouter/router/requests/${q.request_id}`,{headers:h});console.log("fal app-path result",a.status,(await a.text()).slice(0,300));
const b=await fetch(q.response_url,{headers:h});console.log("fal response_url",b.status,(await b.text()).slice(0,300));
