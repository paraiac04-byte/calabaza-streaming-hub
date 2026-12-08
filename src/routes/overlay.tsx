import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';
import { Overlay } from '@/components/stream/overlay';
import { pageHead, normalizeSettings } from '@/lib/stream/model';
import { useSettings } from '@/lib/stream/use-settings';
export const Route=createFileRoute('/overlay')({head:()=>pageHead('Overlay de yosoyelcalabaza','Chat y comunidad en una vista limpia para OBS.'),validateSearch:(search:Record<string,unknown>)=>({id:typeof search['id']==='string'?search['id']:undefined,demo:typeof search['demo']==='string'?search['demo']:search['demo']&&typeof search['demo']==='object'?JSON.stringify(search['demo']):undefined}),component:OverlayPage});
function OverlayPage(){const {id,demo}=Route.useSearch();const {settings,setSettings,loading,error}=useSettings(id);useEffect(()=>{document.documentElement.style.background='transparent';document.body.style.background='transparent';if(!id&&demo){try{setSettings(normalizeSettings(JSON.parse(demo)));}catch{ /* Use explicitly marked defaults if malformed. */ }}return ()=>{document.documentElement.style.background='';document.body.style.background='';};},[id,demo,setSettings]);return <main className="overlay-page">{id&&loading?<p className="empty-chat">Cargando overlay…</p>:error?<p className="empty-chat">{error}</p>:<Overlay settings={settings} {...(id ? {overlayId:id} : {})}/>}</main>;}
