import React, { useEffect, useState } from 'react';
import { api } from '../services/api.js';

const STAGES = [
  ['NEW','Nuevo'],['CONTACTED','Contactado'],['QUALIFIED','Calificado'],
  ['PROPOSAL','Propuesta'],['NEGOTIATION','Negociación'],['WON','Ganado'],['LOST','Perdido'],
] as const;

export const CrmSalesView: React.FC = () => {
  const [leads,setLeads]=useState<any[]>([]);
  const [pipeline,setPipeline]=useState<any[]>([]);
  const [reminders,setReminders]=useState<any>({activities:[],followUps:[]});
  const [campaigns,setCampaigns]=useState<any[]>([]);
  const [drafts,setDrafts]=useState<any[]>([]);
  const [error,setError]=useState('');
  const [form,setForm]=useState({name:'',company:'',email:'',phone:'',source:'MANUAL',estimatedValue:'',nextFollowUpAt:'',notes:''});
  const [camp,setCamp]=useState({name:'',audienceStage:'',template:'Hola {nombre}, te escribo de ByteTaller. ¿Quieres que revisemos tu caso sin compromiso?'});

  const load=async()=>{
    try{
      const [l,p,r,c,d]=await Promise.all([api.getCrmLeads(),api.getCrmPipeline(),api.getCrmReminders(30),api.getCrmCampaigns(),api.getCrmDrafts()]);
      setLeads(l);setPipeline(p);setReminders(r);setCampaigns(c);setDrafts(d);
    }catch(e:any){setError(e.message);}
  };
  useEffect(()=>{load();},[]);

  const createLead=async(e:React.FormEvent)=>{e.preventDefault();
    try{await api.createCrmLead({...form,estimatedValue:Number(form.estimatedValue)||0,nextFollowUpAt:form.nextFollowUpAt||null});
      setForm({name:'',company:'',email:'',phone:'',source:'MANUAL',estimatedValue:'',nextFollowUpAt:'',notes:''});load();}
    catch(err:any){setError(err.message);}};
  const move=async(id:string,stage:string)=>{try{await api.updateCrmLead(id,{stage});load();}catch(e:any){setError(e.message);}};
  const convert=async(id:string)=>{try{await api.convertCrmLead(id);load();}catch(e:any){setError(e.message);}};
  const remind=async(lead:any)=>{const due=prompt('Fecha/hora recordatorio (YYYY-MM-DDTHH:mm)',new Date(Date.now()+86400000).toISOString().slice(0,16));if(!due)return;
    try{await api.addCrmActivity(lead.id,{type:'CALL',subject:'Seguimiento a '+lead.name,dueAt:new Date(due).toISOString()});load();}catch(e:any){setError(e.message);}};
  const createCampaign=async(e:React.FormEvent)=>{e.preventDefault();
    try{const c=await api.createCrmCampaign({...camp,audienceStage:camp.audienceStage||null});
      const d=await api.generateCrmDrafts(c.id);setDrafts(d);load();}
    catch(err:any){setError(err.message);}};
  const draftStatus=async(id:string,status:string)=>{try{await api.updateCrmDraftStatus(id,status);load();}catch(e:any){setError(e.message);}};

  const input="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 w-full";
  return (
    <div className="p-4 space-y-4 text-slate-100">
      <div>
        <h2 className="text-lg font-bold">CRM Ventas</h2>
        <p className="text-xs text-slate-400">Leads, pipeline, recordatorios y campañas de WhatsApp en <b>borrador manual</b>: el sistema nunca envía solo; una persona revisa cada mensaje y lo envía.</p>
        {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
        {pipeline.map((s:any)=>(<div key={s.stage} className="bg-slate-900 border border-slate-800 rounded-xl p-2">
          <p className="text-[10px] text-slate-400">{STAGES.find(x=>x[0]===s.stage)?.[1]||s.stage}</p>
          <p className="font-bold">{s.count}</p><p className="text-[10px] text-slate-400">${Number(s.weightedValue).toFixed(0)} ponderado</p></div>))}
      </div>

      <form onSubmit={createLead} className="bg-slate-900 border border-slate-800 rounded-xl p-3 grid md:grid-cols-4 gap-2">
        <input required className={input} placeholder="Nombre del lead *" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <input className={input} placeholder="Empresa" value={form.company} onChange={e=>setForm({...form,company:e.target.value})}/>
        <input className={input} placeholder="Correo" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
        <input className={input} placeholder="Teléfono / WhatsApp" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/>
        <input className={input} placeholder="Valor estimado $" type="number" value={form.estimatedValue} onChange={e=>setForm({...form,estimatedValue:e.target.value})}/>
        <input className={input} type="datetime-local" value={form.nextFollowUpAt} onChange={e=>setForm({...form,nextFollowUpAt:e.target.value})}/>
        <input className={input} placeholder="Notas" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/>
        <button className="py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold">Agregar lead</button>
      </form>

      <div className="grid md:grid-cols-3 gap-3 items-start">
        <div className="md:col-span-2 space-y-3">
          {STAGES.map(([stage,label])=>(
            <div key={stage} className="bg-slate-900/60 border border-slate-800 rounded-xl p-3">
              <h3 className="text-xs font-bold text-slate-300 mb-2">{label} ({leads.filter(l=>l.stage===stage).length})</h3>
              <div className="space-y-2">
              {leads.filter(l=>l.stage===stage).map((l:any)=>(
                <div key={l.id} className="flex flex-wrap items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs">
                  <div className="flex-1 min-w-[160px]"><b>{l.name}</b>{l.company?` · ${l.company}`:''}
                    <div className="text-slate-400">{l.phone||l.email||''} {l.estimatedValue?`· $${l.estimatedValue}`:''} {l.nextFollowUpAt?`· seguimiento ${new Date(l.nextFollowUpAt).toLocaleString()}`:''}</div></div>
                  <select value={l.stage} onChange={e=>move(l.id,e.target.value)} className="bg-slate-900 border border-slate-700 rounded px-1 py-1">
                    {STAGES.map(([v,t])=><option key={v} value={v}>{t}</option>)}
                  </select>
                  <button onClick={()=>remind(l)} className="px-2 py-1 rounded bg-slate-800">Recordatorio</button>
                  {l.stage!=='WON' && <button onClick={()=>convert(l.id)} className="px-2 py-1 rounded bg-emerald-700">Convertir a cliente</button>}
                </div>))}
              {leads.filter(l=>l.stage===stage).length===0 && <p className="text-[11px] text-slate-500">Sin leads en esta etapa.</p>}
              </div>
            </div>))}
        </div>

        <div className="space-y-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <h3 className="text-xs font-bold mb-2">Recordatorios próximos</h3>
            {reminders.activities.map((a:any)=>(<div key={a.id} className="text-xs flex justify-between gap-2 py-1 border-b border-slate-800">
              <span>{a.subject}<span className="text-slate-400"> · {a.dueAt?new Date(a.dueAt).toLocaleString():''}</span></span>
              <button className="text-emerald-400" onClick={async()=>{await api.completeCrmActivity(a.id);load();}}>Hecho</button></div>))}
            {reminders.followUps.map((f:any)=>(<p key={f.id} className="text-xs py-1">Seguimiento: {f.name} · {new Date(f.dueAt).toLocaleString()}</p>))}
            {reminders.activities.length===0 && reminders.followUps.length===0 && <p className="text-[11px] text-slate-500">Sin recordatorios en 30 días.</p>}
          </div>

          <form onSubmit={createCampaign} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
            <h3 className="text-xs font-bold">Campaña WhatsApp (borrador manual)</h3>
            <input required className={input} placeholder="Nombre de campaña" value={camp.name} onChange={e=>setCamp({...camp,name:e.target.value})}/>
            <select className={input} value={camp.audienceStage} onChange={e=>setCamp({...camp,audienceStage:e.target.value})}>
              <option value="">Todas las etapas activas</option>
              {STAGES.filter(([v])=>!['WON','LOST'].includes(v)).map(([v,t])=><option key={v} value={v}>{t}</option>)}
            </select>
            <textarea className={input} rows={3} value={camp.template} onChange={e=>setCamp({...camp,template:e.target.value})}/>
            <p className="text-[10px] text-slate-500">Variables: {'{nombre}'} y {'{empresa}'}. Genera borradores; no envía nada.</p>
            <button className="w-full py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold">Generar borradores</button>
            {campaigns.length>0 && <p className="text-[10px] text-slate-500">Campañas: {campaigns.map((c:any)=>c.name).join(' · ')}</p>}
          </form>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
            <h3 className="text-xs font-bold">Borradores para revisar y enviar a mano</h3>
            {drafts.slice(0,20).map((d:any)=>(<div key={d.id} className="text-xs bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1">
              <b>{d.leadName}</b> <span className="text-slate-400">{d.status}</span>
              <p className="text-slate-300">{d.body}</p>
              <div className="flex gap-2">
                {d.waLink && <a href={d.waLink} target="_blank" rel="noreferrer" className="text-emerald-400 underline">Abrir WhatsApp (envío manual)</a>}
                <button onClick={()=>{navigator.clipboard?.writeText(d.body);draftStatus(d.id,'COPIED');}} className="text-cyan-300">Copiar</button>
                <button onClick={()=>draftStatus(d.id,'SENT_MANUALLY')} className="text-slate-300">Marcar enviado</button>
              </div></div>))}
            {drafts.length===0 && <p className="text-[11px] text-slate-500">Aún no hay borradores.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
