import {notFound} from 'next/navigation';
import BusinessApp from '@/features/business/BusinessApp';
import {businessSandboxEnabled} from '@/features/business/gate';
import type {Locale} from '@/lib/i18n';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{lang:string}>}){const {lang}=await params;if(!businessSandboxEnabled()||!['it','en','fr','es'].includes(lang))notFound();return <BusinessApp lang={lang as Locale}/>;}
