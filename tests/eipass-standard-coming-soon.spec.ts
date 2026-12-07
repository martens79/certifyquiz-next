import {test,expect,type Page} from '@playwright/test';
import {eipassStandardExpectation} from './helpers/eipass-standard-expectation';

// Browser checks of the hydrated landing (what an SSR smoke cannot see: client-rendered blocks, click events).
// Every external request is blocked; analytics is a stub that records calls, so nothing leaves the browser.
// The expected state (dormant: all "Prossimamente"; partial: only the available modules are links, the others stay
// disabled) is derived from the module registry; see tests/helpers/eipass-standard-expectation.ts.
const EXP=eipassStandardExpectation();
const LANDING='/it/certificazioni/eipass-standard';
const OFFICIAL='https://it.eipass.com/certificazioni-informatiche/eipass-standard-digcomp/';
const MODULES=["I fondamenti dell'ICT",'Navigare e cercare informazioni sul Web','Comunicare e collaborare in Rete','Sicurezza informatica','Creare documenti elettronici','Creare e gestire fogli di lavoro','Creare presentazioni multimediali'];

async function prepare(page:Page,consent:boolean){
  await page.addInitScript((accepted)=>{
    localStorage.setItem('cq_cookie_consent',JSON.stringify({accepted}));localStorage.setItem('lang_banner_dismissed','1');
    (window as unknown as {__ga:unknown[][]}).__ga=[];
    // The stub is pinned with a getter and a no-op setter: the page's own GA snippet must not replace it with the
    // dataLayer version (that is what left the recorder empty in the earlier attempt).
    const stub=(...a:unknown[])=>{(window as unknown as {__ga:unknown[][]}).__ga.push(a);};
    Object.defineProperty(window,'gtag',{configurable:true,get:()=>stub,set:()=>{}});
  },consent);
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.hostname!=='127.0.0.1'&&url.hostname!=='localhost'){await r.abort();return;}
    if(url.pathname.startsWith('/api/backend/')){await r.fulfill({status:404,json:{error:'NOT_FOUND'}});return;}
    await r.continue();
  });
}

test('hydrated landing: no status panel or badge, 7 modules, no Premium/package CTA, module links only for available modules',async({page})=>{
  await prepare(page,false);
  const res=await page.goto(LANDING);
  expect(res?.status()).toBe(200);
  await page.waitForLoadState('networkidle');
  const main=page.locator('main');
  await expect(page.locator('#eipass-standard-coming-soon')).toHaveCount(0);
  const body=await page.locator('body').innerText();
  for(const re of EXP.removedLabels) expect(body,String(re)).not.toMatch(re);
  await expect(main.getByText('Domande non ancora disponibili',{exact:true})).toHaveCount(0);
  const text=await main.innerText();
  for(const m of MODULES) expect(text).toContain(m);
  expect(text).not.toMatch(/Passa a Premium|Preparazione completa|Inizia il quiz|Avvia (il )?quiz|Materiale di studio|Acquista|€/i);
  for(const re of EXP.mustSay) expect(text,String(re)).toMatch(re);
  for(const re of EXP.mustNotSay) expect(text,String(re)).not.toMatch(re);
  for(const re of EXP.neverSay) expect(text,String(re)).not.toMatch(re);
  const hrefs=await main.locator('a').evaluateAll(as=>as.map(a=>(a as HTMLAnchorElement).getAttribute('href')||''));
  expect(hrefs.filter(h=>/eipass-standard\//.test(h)||/\/ripass|\/scenari|mock-exam|\/premium|\/prezzi|checkout/i.test(h))).toEqual([]);
  expect(hrefs.filter(h=>/\/quiz\//.test(h)).sort(),'quiz links = one topic link per available module (none when dormant)').toEqual([...EXP.availableHrefs].sort());
  expect(hrefs).toContain(OFFICIAL);
  // the layout holds on a phone: no horizontal scroll
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(await page.title()).toMatch(/EIPASS Standard/);
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://www.certifyquiz.com'+LANDING);
  expect(await page.locator('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
  expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(0);
});

test('seven modules: available ones link to their topic, every other one is "Prossimamente" with a disabled button that starts nothing',async({page})=>{
  await prepare(page,true);
  const requests:string[]=[];
  page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/backend/')||/\/quiz\/|attempt|session/i.test(u.pathname))requests.push(r.method()+' '+u.pathname);});
  await page.goto(LANDING);
  await page.waitForLoadState('networkidle');
  const before=requests.length;
  const items=page.locator('li[data-module]');
  await expect(items).toHaveCount(7);
  for(let i=0;i<7;i++){
    const li=items.nth(i);
    const m=EXP.modules[i];
    await expect(li).toContainText(MODULES[i]);
    if(m.available){
      await expect(li.getByText('Disponibile',{exact:true})).toBeVisible();
      await expect(li.getByText('Prossimamente',{exact:true})).toHaveCount(0);
      await expect(li.getByRole('button')).toHaveCount(0);
      const link=li.getByRole('link',{name:"Inizia l'esercitazione"});
      await expect(link).toHaveAttribute('href',m.href as string);
      continue;
    }
    await expect(li.getByText('Prossimamente',{exact:true})).toBeVisible();
    await expect(li.getByRole('link')).toHaveCount(0);
    const btn=li.getByRole('button',{name:'Esercitazione non ancora disponibile'});
    await expect(btn).toBeDisabled();
    await expect(btn).toHaveAttribute('aria-disabled','true');
    await btn.dispatchEvent('click'); // dispatched on the element itself: a coordinate click on a phone could hit an overlay
  }
  await expect(page).toHaveURL(new RegExp(LANDING+'$'));
  // passive mount-time reads (session probe, package offer lookup) may land after networkidle in dev mode; only writes or quiz/attempt traffic would be caused by a click
  expect(requests.slice(before).filter(r=>!/^GET \/api\/backend\/(auth\/me|packages\/offers\/)/.test(r)),'clicking a disabled button sends nothing').toEqual([]);
  expect(await page.locator('main li[data-module] a').count()).toBe(EXP.availableCount);
  expect(await page.locator('main li[data-module] button[disabled]').count()).toBe(EXP.disabledCount);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('the Italian catalogue lists EIPASS Standard once and it opens the landing; other languages do not list it',async({page,request})=>{
  await prepare(page,true);
  await page.goto('/it/certificazioni');
  const card=page.locator('a[href="'+LANDING+'"]');
  await expect(card.first()).toBeVisible();
  expect(await card.count()).toBeGreaterThanOrEqual(1);
  const cardText=await card.first().innerText(); // read before navigating away
  for(const re of EXP.removedLabels) expect(cardText,String(re)).not.toMatch(re);
  expect(cardText).not.toMatch(/simulazione|garantit/i);
  await card.first().click();
  await expect(page).toHaveURL(new RegExp(LANDING+'$'));
  await expect(page.getByRole('heading',{name:'EIPASS Standard',level:1})).toBeVisible();
  for(const p of ['/certifications','/fr/certifications','/es/certificaciones','/it']){
    expect(await (await request.get(p)).text(),p).not.toContain('eipass-standard');
  }
});

test('Italian Quiz Home lists both EIPASS paths; Standard links only to its landing',async({page,request})=>{
  await prepare(page,true);
  await page.goto('/it/quiz-home');
  const base=page.locator('#base');
  await expect(base.getByRole('link',{name:'EIPASS 7 Moduli User',exact:true})).toBeVisible();
  const standard=base.getByRole('link',{name:'EIPASS Standard',exact:true});
  await expect(standard).toHaveCount(1);
  await expect(standard).toBeVisible();
  await expect(standard).toHaveAttribute('href',LANDING);
  await standard.click();
  await expect(page).toHaveURL(new RegExp(LANDING+'$'));
  for(const path of ['/quiz-home','/fr/quiz-home','/es/quiz-home']){
    const response=await request.get(path);
    expect(response.status(),path).toBe(200);
    expect(await response.text(),path).not.toContain('eipass-standard');
  }
});

test('no consent: clicking the pointer sends no analytics event',async({page})=>{
  await prepare(page,false);
  await page.goto('/it/certificazioni/eipass');
  await page.getByRole('link',{name:'EIPASS Standard (DigComp 2.2)'}).click({noWaitAfter:true}).catch(()=>{});
  const ga=await page.evaluate(()=>(window as unknown as {__ga:unknown[][]}).__ga).catch(()=>[]);
  expect(JSON.stringify(ga)).not.toContain('eipass_standard_link_click');
});

test('consent granted: the reciprocal links emit eipass_standard_link_click (no personal data)',async({page})=>{
  await prepare(page,true);
  const click=async(from:string,name:string|RegExp,to:string)=>{
    await page.goto(from);
    await page.waitForLoadState('networkidle');
    await page.evaluate(()=>{(window as unknown as {__ga:unknown[][]}).__ga.length=0;});
    const link=page.locator('main').getByRole('link',{name});
    await expect(link).toBeVisible();
    await Promise.all([page.waitForURL(new RegExp(to+'$')),link.click()]);
    return page.evaluate(()=>(window as unknown as {__ga:unknown[][]}).__ga.filter(a=>a[0]==='event'&&a[1]==='eipass_standard_link_click'));
  };
  const toStandard=await click('/it/certificazioni/eipass','EIPASS Standard (DigComp 2.2)',LANDING);
  expect(toStandard.length).toBe(1);
  expect((toStandard[0][2] as Record<string,unknown>).link_target).toBe('standard_coming_soon');
  expect((toStandard[0][2] as Record<string,unknown>).source_page).toBe('eipass_user_landing');
  const toUser=await click(LANDING,'EIPASS 7 Moduli User','/it/certificazioni/eipass');
  expect(toUser.length).toBe(1);
  const params=toUser[0][2] as Record<string,unknown>;
  expect(params.link_target).toBe('eipass_user_landing');
  expect(params.source_page).toBe('eipass_standard_landing');
  expect(JSON.stringify(params)).not.toMatch(/@|email|token|password/i);
});

test('the Standard landing links back to EIPASS 7 Moduli User with a plain link (no notice)',async({page})=>{
  await prepare(page,false);
  await page.goto(LANDING);
  const link=page.locator('main').getByRole('link',{name:'EIPASS 7 Moduli User'});
  await expect(link).toHaveAttribute('href','/it/certificazioni/eipass');
  const body=await page.locator('body').innerText();
  for(const re of EXP.removedLabels) expect(body,String(re)).not.toMatch(re);
});

test('the Italian EIPASS 7 Moduli User landing carries a plain pointer to EIPASS Standard and it works',async({page})=>{
  await prepare(page,true);
  await page.goto('/it/certificazioni/eipass');
  const pointer=page.getByRole('link',{name:'EIPASS Standard (DigComp 2.2)'});
  await expect(pointer).toBeVisible();
  for(const re of EXP.removedLabels) expect(await page.locator('body').innerText(),String(re)).not.toMatch(re);
  await pointer.click();
  await expect(page).toHaveURL(new RegExp(LANDING+'$'));
  await expect(page.getByRole('heading',{name:'EIPASS Standard',level:1})).toBeVisible();
});

test('every other Standard URL is a real 404 (status code, not a soft page)',async({request})=>{
  for(const p of ['/certifications/eipass-standard','/fr/certifications/eipass-standard','/es/certificaciones/eipass-standard',
    LANDING+'/modulo-1',LANDING+'/modulo-1/ripasso',LANDING+'/scenari','/it/quiz/eipass-standard','/en/quiz/eipass-standard/mock-exam','/it/ripassi/eipass-standard']){
    expect((await request.get(p,{maxRedirects:0})).status(),p).toBe(404);
  }
});
