import {notFound} from 'next/navigation';
import BusinessApp from '@/features/business/BusinessApp';
import {businessSandboxEnabled} from '@/features/business/gate';
export const dynamic='force-dynamic';
export const metadata={title:'Scuole e formazione — CertifyQuiz',robots:{index:false,follow:false}};
export default function EducationPage(){if(!businessSandboxEnabled())notFound();return <BusinessApp lang="it" defaultType="education"/>;}
