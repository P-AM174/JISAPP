"use client";
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, Lock, Palette, SquarePlus, X } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useT } from '@/lib/i18n/client';
import { AddToHomeSteps, detectPlatform, isNewIosSafari, type Platform } from '@/components/add-to-home-guide';
import { engagement } from '@/lib/analytics/engagement';
import { tagHomeLaunchUrl } from '@/lib/analytics/home-install';
import { DEFAULT_ICON } from '@/lib/apps/icon-catalog';
import { IconArt } from '@/lib/apps/icon-art';
import { IconPicker } from './icon-picker';

type Step = 'steps' | 'edit';

/**
 * 「ホーム画面に追加」のシート。アプリのページの上に下から出す。
 * 「追加する」を押した人がすぐ追加できるよう、開いたらまず追加の手順を出す（iPhone は Safari のページメニュー → 共有 → ホーム画面に追加 → 追加）。
 * Android で追加の画面を出せるときはボタン1つで出す。
 * 手順の下に、ホーム画面に並ぶアイコンを小さく出し、持ち主には「アイコンを変える」を控えめに置く（変えたら手順に戻る）。
 * アプリのページで案内するので、正しいページ（このアプリ）がホーム画面に追加される
 */
export function HomeAddSheet({appId,title,owner,guestCreator=false,onInstall,onClose,startAt='steps'}:{appId:string;title:string;owner:boolean;
 /** ゲストでこのアプリを公開した人（ログインすると変えられることを案内する） */
 guestCreator?:boolean;
 /** Android などで、ブラウザの「ホーム画面に追加」の画面を出せるとき */
 onInstall?:()=>Promise<void>;onClose:()=>void;startAt?:Step}) {
 const t=useT();const [step,setStep]=useState<Step>(startAt),[appearance,setAppearance]=useState(DEFAULT_ICON),[loaded,setLoaded]=useState(false),[platform,setPlatform]=useState<Platform>('desktop'),[newSafari,setNewSafari]=useState(true);
 useEffect(()=>{setPlatform(detectPlatform());setNewSafari(isNewIosSafari());let alive=true;fetch(`/api/apps/${appId}/appearance`).then(r=>r.ok?r.json():null).then(v=>{if(alive&&v)setAppearance(v);}).catch(()=>{}).finally(()=>{if(alive)setLoaded(true);});return()=>{alive=false};},[appId]);
 useEffect(()=>{engagement('home_sheet_step',appId,{step});},[appId,step]);
 // 追加される起動 URL に、案内を見たブラウザの ID を載せる（ホーム画面から初めて開いたときに、案内を見た人と結び付けるため）
 useEffect(()=>{tagHomeLaunchUrl(appId);},[appId]);
 function login(){const u=new URL(window.location.href);u.searchParams.set('home','1');void signIn('google',{callbackUrl:u.pathname+u.search});}
 const heading=step==='edit'?t('アイコンを変える','Change the icon'):t('ホーム画面に追加','Add to home screen');
 const ios=platform==='ios'||platform==='ios_inapp';
 return <div role="dialog" aria-modal="true" aria-label={heading} className="fixed inset-0 z-[700] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose}>
  <div className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" onClick={e=>e.stopPropagation()}>
   <div className="flex shrink-0 items-center gap-2 border-b border-slate-100 px-4 py-3">
    {step==='edit'?<button type="button" onClick={()=>setStep('steps')} aria-label={t('戻る','Back')} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><ArrowLeft className="h-4 w-4"/></button>:<span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-600"><SquarePlus className="h-4 w-4"/></span>}
    <p className="min-w-0 flex-1 text-base font-black text-slate-900">{heading}</p>
    <button type="button" onClick={onClose} aria-label={t('閉じる','Close')} className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200"><X className="h-4 w-4"/></button>
   </div>
   <div className="min-h-0 flex-1 overflow-y-auto p-5">
    {step==='edit'&&<IconPicker appId={appId} title={title} embedded onSaved={v=>{setAppearance(v);setStep('steps');}}/>}
    {step==='steps'&&<div className="space-y-4">
     {onInstall&&<button type="button" onClick={()=>void onInstall()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-black text-white shadow-sm hover:bg-emerald-700"><SquarePlus className="h-5 w-5"/>{t('ホーム画面に追加','Add to home screen')}</button>}
     {onInstall&&<p className="text-center text-[11px] text-slate-500">{t('うまくいかないときは、下の手順で追加できます','If that doesn’t work, follow these steps')}</p>}
     <AddToHomeSteps/>
     {/* ホーム画面に並ぶアイコン（持ち主は変えられる） */}
     <div className={`flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100 ${loaded?'':'opacity-0'}`}>
      <span className="shrink-0 rounded-[12px] shadow-sm ring-1 ring-black/5"><IconArt icon={appearance.icon} color={appearance.color} size={40}/></span>
      <span className="min-w-0 flex-1 text-xs leading-snug text-slate-600">{t('ホーム画面には、このアイコンで並びます','It will appear on your home screen with this icon')}</span>
      {owner?<button type="button" onClick={()=>setStep('edit')} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"><Palette className="h-3.5 w-3.5"/>{t('アイコンを変える','Change icon')}</button>
      :guestCreator&&<button type="button" onClick={login} className="flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-white"><Lock className="h-3 w-3"/>{t('ログインで変更','Sign in to edit')}</button>}
     </div>
     <p className="text-[11px] leading-relaxed text-slate-500">{t('端末内だけの保存データは、ホーム画面から開いたときに引き継がれない場合があります。大切な記録はログインして同期してください。','Data saved only on this device may not carry over when opened from the home screen. Sign in to sync important records.')}</p>
     <button type="button" onClick={onClose} className="w-full rounded-xl py-2.5 text-sm font-bold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50">{t('閉じる','Close')}</button>
    </div>}
   </div>
   {step==='steps'&&ios&&<div className="flex shrink-0 items-center justify-center gap-1.5 bg-sky-500 py-2 text-xs font-black text-white"><ArrowDown className="h-4 w-4 animate-bounce"/>{platform==='ios_inapp'?t('まず右上（または右下）のメニューから「Safariで開く」','First choose “Open in Safari” from the menu at the top (or bottom) right'):newSafari?t('URL 欄の左の横線のマークから始めます','Start with the lines icon left of the URL bar'):t('共有ボタンは、画面のいちばん下（または上）にあります','The Share button is at the very bottom (or top) of the screen')}<ArrowDown className="h-4 w-4 animate-bounce"/></div>}
  </div>
 </div>;
}
