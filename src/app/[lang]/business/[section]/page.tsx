import {notFound} from 'next/navigation';
import BusinessApp from '@/features/business/BusinessApp';
import {businessSandboxEnabled} from '@/features/business/gate';
import type {Locale} from '@/lib/i18n';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false},referrer:'no-referrer'};
export default async function BusinessPage({params}:{params:Promise<{lang?:string;section:string}>}){
 const {lang='en',section}=await params;
 if(!businessSandboxEnabled()||!['it','en','fr','es'].includes(lang)||!['configure','dashboard','result','invite','verify-email'].includes(section))notFound();
 return <BusinessApp lang={lang as Locale} section={section}/>;
}
