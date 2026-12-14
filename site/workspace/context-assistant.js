// Context-aware owner assistant. The showroom is a deterministic guided demo,
// not an LLM; the real gateway remains a separate authenticated capability.
const rows={
 title:['Assistente AI','AI assistant','ИИ-помощник','ШІ-помічник','Assistant IA','KI-Assistent','Asistente IA'],
 demo:['Demo interattiva · dati fittizi','Interactive demo · fictional data','Интерактивное демо · тестовые данные','Інтерактивне демо · тестові дані','Démo interactive · données fictives','Interaktive Demo · Testdaten','Demo interactiva · datos ficticios'],
 intro:['Descrivi la modifica o scegli uno scenario. Verifica e conferma prima di applicare.','Describe a change or choose a scenario. Review and confirm before applying.','Опишите задачу или выберите сценарий. Проверьте и подтвердите изменения.','Опишіть завдання або виберіть сценарій. Перевірте й підтвердьте зміни.','Décrivez une modification ou choisissez un scénario. Vérifiez et confirmez avant application.','Beschreiben Sie eine Änderung oder wählen Sie ein Szenario. Vor dem Anwenden prüfen und bestätigen.','Describe un cambio o elige un escenario. Revisa y confirma antes de aplicar.'],
 limit:['Scenari guidati, senza modello AI collegato. Nessun dato reale.','Guided scenarios, no connected AI model. No real data.','Управляемые сценарии без подключённой AI-модели. Только вымышленные данные.','Керовані сценарії без підключеної AI-моделі. Лише вигадані дані.','Scénarios guidés, sans modèle IA connecté. Aucune donnée réelle.','Geführte Szenarien ohne verbundenes KI-Modell. Keine echten Daten.','Escenarios guiados, sin modelo IA conectado. Sin datos reales.'],
 context:['Sezione attuale','Current section','Текущий раздел','Поточний розділ','Section actuelle','Aktueller Bereich','Sección actual'],
 type:['Scrivi la tua richiesta…','Type your request…','Напишите, что хотите изменить…','Напишіть, що хочете змінити…','Décrivez votre demande…','Beschreiben Sie Ihren Wunsch…','Escribe tu solicitud…'],
 choose:['Scegli scenario','Choose a scenario','Выберите сценарий','Виберіть сценарій','Choisir un scénario','Szenario wählen','Elegir escenario'],
 review:['Prepara anteprima','Prepare preview','Подготовить изменения','Підготувати зміни','Préparer un aperçu','Vorschau vorbereiten','Preparar vista previa'],
 apply:['Conferma e applica','Confirm and apply','Подтвердить и применить','Підтвердити й застосувати','Confirmer et appliquer','Bestätigen und anwenden','Confirmar y aplicar'],
 done:['Modifiche demo applicate e verificate.','Demo changes applied and verified.','Изменения в демо применены и проверены.','Зміни в демо застосовано та перевірено.','Modifications de démo appliquées et vérifiées.','Demo-Änderungen angewendet und geprüft.','Cambios de demo aplicados y verificados.'],
 before:['Prima','Before','Было','Було','Avant','Vorher','Antes'],
 after:['Dopo','After','Станет','Стане','Après','Nachher','Después'],
 preview:['Anteprima · nessuna modifica applicata','Preview · no changes applied','Предпросмотр · изменения ещё не внесены','Попередній перегляд · зміни не внесено','Aperçu · aucune modification appliquée','Vorschau · keine Änderungen angewendet','Vista previa · sin cambios aplicados'],
 price:['Modifica prezzo e durata','Edit price and duration','Изменить цену и длительность','Змінити ціну й тривалість','Modifier tarif et durée','Preis und Dauer ändern','Editar precio y duración'],
 create:['Crea un servizio','Create a service','Создать услугу','Створити послугу','Créer une prestation','Leistung erstellen','Crear servicio'],
 schedule:['Aggiorna orari di lavoro','Update working hours','Настроить график работы','Налаштувати графік роботи','Modifier les horaires','Arbeitszeiten ändern','Cambiar horario laboral'],
 block:['Blocca un intervallo','Block time','Закрыть время для записи','Закрити час для запису','Bloquer un créneau','Zeit blockieren','Bloquear horario'],
 hero:['Modifica la homepage','Edit website homepage','Изменить главную страницу сайта','Змінити головну сторінку','Modifier la page d’accueil','Website-Startseite bearbeiten','Editar inicio del sitio'],
 sitePage:['Modifica una pagina','Edit a website page','Редактировать страницу сайта','Редагувати сторінку сайту','Modifier une page','Website-Seite bearbeiten','Editar una página'],
 visible:['Visibile sul sito','Visible on website','Показывать на сайте','Показувати на сайті','Visible sur le site','Auf Website sichtbar','Visible en el sitio'],
 appointments:['Appuntamenti','Appointments','Записи','Записи','Rendez-vous','Termine','Citas'],
 waiting:['Lista di attesa','Waitlist','Лист ожидания','Лист очікування','Liste d’attente','Warteliste','Lista de espera'],
 offer:['Prepara un’offerta','Prepare an offer','Подготовить акцию','Підготувати акцію','Préparer une offre','Angebot vorbereiten','Preparar una oferta'],
 package:['Crea un abbonamento','Create a membership','Создать абонемент','Створити абонемент','Créer un forfait','Paket erstellen','Crear un bono'],
 reminders:['Configura promemoria','Configure reminders','Настроить напоминания','Налаштувати нагадування','Configurer les rappels','Erinnerungen einstellen','Configurar recordatorios'],
 name:['Nome','Name','Название','Назва','Nom','Name','Nombre'],
 service:['Servizio','Service','Услуга','Послуга','Prestation','Leistung','Servicio'],
 provider:['Professionista','Professional','Мастер','Майстер','Professionnel','Fachkraft','Profesional'],
 cost:['Prezzo base (€)','Base price (€)','Базовая цена (€)','Базова ціна (€)','Prix de base (€)','Grundpreis (€)','Precio base (€)'],
 duration:['Durata (min)','Duration (min)','Длительность (мин)','Тривалість (хв)','Durée (min)','Dauer (Min.)','Duración (min)'],
 start:['Inizio','Start','Начало','Початок','Début','Beginn','Inicio'],
 end:['Fine','End','Конец','Кінець','Fin','Ende','Fin'],
 date:['Data','Date','Дата','Дата','Date','Datum','Fecha'],
 days:['Giorni di lavoro','Working days','Рабочие дни','Робочі дні','Jours travaillés','Arbeitstage','Días de trabajo'],
 break:['Pausa (facoltativa)','Break (optional)','Перерыв (необязательно)','Перерва (необов’язково)','Pause (facultative)','Pause (optional)','Descanso (opcional)'],
 headline:['Titolo','Headline','Заголовок','Заголовок','Titre','Überschrift','Título'],
 body:['Testo introduttivo','Intro text','Вступительный текст','Вступний текст','Texte d’introduction','Einleitung','Texto introductorio'],
 visits:['Numero visite','Number of visits','Число посещений','Кількість відвідувань','Nombre de visites','Anzahl Besuche','Número de visitas'],
 validity:['Validità (giorni)','Validity (days)','Срок действия (дни)','Термін дії (дні)','Validité (jours)','Gültigkeit (Tage)','Validez (días)'],
 draft:['Salvato come bozza, pubblicazione separata','Saved as a draft; publishing is separate','Сохранение черновика, публикация отдельно','Збереження чернетки, публікація окремо','Enregistré en brouillon, publication séparée','Als Entwurf gespeichert; Veröffentlichung separat','Guardado como borrador; publicación aparte'],
 speech:['Detta richiesta','Dictate request','Продиктовать задачу','Продиктувати завдання','Dicter la demande','Anfrage diktieren','Dictar solicitud'],
 speechNote:['Il riconoscimento vocale dipende dal browser. Può usare servizi del dispositivo; non dettare dati personali.','Speech recognition depends on the browser and may use device services; do not dictate personal data.','Распознавание речи зависит от браузера и может использовать его сервисы; не диктуйте личные данные.','Розпізнавання мовлення залежить від браузера; не диктуйте особисті дані.','La reconnaissance vocale dépend du navigateur ; ne dictez pas de données personnelles.','Spracherkennung hängt vom Browser ab; keine persönlichen Daten diktieren.','El reconocimiento depende del navegador; no dictes datos personales.'],
 unsupported:['Usa la tastiera o la dettatura del dispositivo.','Use your keyboard or device dictation.','Используйте клавиатуру или системную диктовку.','Скористайтеся клавіатурою або диктуванням пристрою.','Utilisez le clavier ou la dictée de l’appareil.','Tastatur oder Gerätediktat verwenden.','Usa el teclado o dictado del dispositivo.'],
 clarify:['Completa i campi evidenziati per preparare una modifica precisa.','Fill in the fields below to prepare a precise change.','Уточните параметры ниже — так помощник подготовит точное изменение.','Уточніть параметри нижче для точної зміни.','Complétez les champs pour préparer une modification précise.','Felder ausfüllen, um eine genaue Änderung vorzubereiten.','Completa los campos para preparar un cambio preciso.'],
 save:['Salva richiesta','Save request','Сохранить запрос','Зберегти запит','Enregistrer la demande','Anfrage speichern','Guardar solicitud'],
 saved:['Richiesta salvata, nessuna modifica applicata.','Request saved; no changes applied.','Запрос сохранён, изменения не внесены.','Запит збережено, зміни не внесено.','Demande enregistrée, aucun changement appliqué.','Anfrage gespeichert, keine Änderung angewendet.','Solicitud guardada, sin cambios aplicados.'],
 personal:['Collega il tuo ChatGPT','Connect your ChatGPT','Подключить личный ChatGPT','Підключити особистий ChatGPT','Connecter votre ChatGPT','Eigenes ChatGPT verbinden','Conectar tu ChatGPT'],
 live:['Nessun modello AI integrato. Usa il collegamento ChatGPT per gli strumenti disponibili.','No embedded AI model is connected. Use the ChatGPT connection for available tools.','Встроенная AI-модель не подключена. Доступные инструменты находятся во вкладке ChatGPT.','Вбудована AI-модель не підключена. Доступні інструменти у вкладці ChatGPT.','Aucun modèle IA intégré connecté. Utilisez la connexion ChatGPT.','Kein integriertes KI-Modell verbunden. ChatGPT-Verbindung nutzen.','No hay modelo IA integrado. Usa la conexión ChatGPT.'],
 edit:['Apri editor della sezione','Open section editor','Открыть редактор раздела','Відкрити редактор розділу','Ouvrir l’éditeur','Bereichseditor öffnen','Abrir editor'],
 details:['Riepilogo attività','Business summary','Сводка по бизнесу','Зведення бізнесу','Résumé de l’activité','Geschäftsübersicht','Resumen del negocio'],
 active:['Servizi attivi','Active services','Активные услуги','Активні послуги','Prestations actives','Aktive Leistungen','Servicios activos'],
 staff:['Professionisti','Professionals','Мастера','Майстри','Professionnels','Fachkräfte','Profesionales'],
};
const langs=['it','en','ru','uk','fr','de','es'];
export const assistantText=(key,lang)=>rows[key]?.[langs.indexOf(lang)]??rows[key]?.[1]??key;
const make=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};
const add=(el,...nodes)=>{el.append(...nodes.filter(Boolean));return el};
const action=(text,fn,cls='secondary')=>{const b=make('button',cls,text);b.type='button';b.onclick=fn;return b};
const isoToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(new Date());
const dayList=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
const addDays=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export function createContextAssistant({lang,page,section,api,icon,routeLabel,scope,demo,owner,onApplied}){
 const L=k=>assistantText(k,lang),box=make('div','context-assistant'),current=routeLabel||page,storageKey='beauty-assistant-request-'+scope+'-'+page;
 const request=make('textarea','assistant-request');request.rows=3;request.maxLength=2000;request.placeholder=L('type');request.setAttribute('aria-label',L('type'));try{request.value=localStorage.getItem(storageKey)||''}catch{}
 const status=make('p','assistant-status');status.setAttribute('role','status');
 const info=make('div','assistant-intro');info.append(add(make('div','assistant-title-line'),icon('assistant'),make('span','assistant-badge',L(demo?'demo':'live'))),make('strong','',L('context')+' · '+current),make('p','muted',L(demo?'intro':'live')));
 const personal=make('a','assistant-personal',L('personal'));personal.href='#chatgpt';personal.onclick=()=>document.getElementById('modal')?.close();
 box.append(info);
 if(!demo||!owner){box.append(make('p','muted',L('live')),personal);return box;}
 let context=null,selected=null,build=null,sequence=0,recognition=null;
 const chooser=make('div','assistant-scenarios'),fields=make('div','assistant-fields'),result=make('div','assistant-result');
 const suggest=action(L('choose'),()=>{const text=request.value.toLocaleLowerCase(lang);const match=[
 ['create',/create a service|new service|nuovo servizio|созда.{0,12}услуг|нов.{0,10}услуг|створ.{0,12}послуг|créer une prestation|neue leistung|crear servicio/iu],
 ['price',/price|prezz|цен|цін|tarif|prix|preis|precio|durat|длительн|тривал/iu],
 ['schedule',/hours|schedule|orar|график|распис|розклад|horair|arbeitszeit|horario/iu],
 ['block',/block|blocc|закры|закри|bloqu|sperr/iu],
 ['hero',/website|homepage|sito|сайт|страниц|сторін|accueil|startseite|inicio/iu],
 ['offer',/offer|promo|акци|акці|offr|angebot|oferta/iu],
 ['package',/package|membership|abbonament|абонемент|forfait|paket|bono/iu],
 ['reminders',/reminder|promemoria|напомина|нагад|rappel|erinner|recordatorio/iu],
 ['create',/create|crea|созда|створ|créer|erstellen/iu]
 ].find(([,re])=>re.test(text));choose(match?.[0]||selected||suggestions[0]);status.textContent=L('clarify');});
 const speak=action('',()=>{},'secondary assistant-mic');speak.setAttribute('aria-label',L('speech'));speak.title=L('speech');speak.append(icon('mic'));
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 document.getElementById('modal')?.addEventListener('close',()=>{try{recognition?.abort()}catch{}},{once:true});
 speak.onclick=()=>{if(!Speech){status.textContent=L('unsupported');return;}try{if(recognition){recognition.stop();return;}recognition=new Speech();recognition.lang={it:'it-IT',en:'en-US',ru:'ru-RU',uk:'uk-UA',fr:'fr-FR',de:'de-DE',es:'es-ES'}[lang]||'en-US';recognition.interimResults=false;recognition.onresult=ev=>{request.value=(request.value+' '+ev.results[0][0].transcript).trim().slice(0,2000);suggest.click()};recognition.onend=()=>{recognition=null;speak.removeAttribute('aria-pressed')};recognition.onerror=()=>{status.textContent=L('unsupported')};speak.setAttribute('aria-pressed','true');recognition.start();}catch{recognition=null;status.textContent=L('unsupported')}};
 const save=action(L('save'),()=>{if(!request.value.trim())return;try{localStorage.setItem(storageKey,request.value.trim());status.textContent=L('saved')}catch(e){status.textContent=e.message;}});
 box.append(make('p','muted',L('limit')),request,add(make('div','assistant-input-actions'),speak,suggest,save),make('small','muted',L('speechNote')),chooser,fields,result,status,personal);
 const primary=page==='cms'&&['offers','discounts'].includes(section)?'offer':page==='cms'&&section==='pages'?'sitePage':page==='cms'||page==='website'?'hero':page==='services'?'price':page==='team'||page==='settings'?'schedule':page==='calendar'?'block':page==='promotions'||page==='discounts'?'offer':page==='packages'?'package':page==='automation'||page==='messages'?'reminders':'details';
 const suggestions=[...new Set([primary,...(primary==='details'?[]:['details']),'price','create','schedule','block',...(scope==='legacy'?[]:['hero','sitePage','offer']),'package','reminders'])].filter(x=>scope!=='legacy'||!['hero','sitePage','offer'].includes(x));
 const field=(k,input)=>add(make('label','assistant-field'),make('span','',L(k)),input);
 const val=(type,value='',min,max)=>{const n=make('input');n.type=type;n.value=value;n.required=true;if(min!==undefined)n.min=min;if(max!==undefined)n.max=max;return n};
 const dropdown=items=>{const n=make('select');for(const [v,label]of items){const o=make('option','',label);o.value=v;n.append(o)}return n};
 const number=(v,min,max)=>val('number',v,min,max);
 const money=v=>{const x=number(v,0,100000);x.step='.01';return x};
 const check=(text,checked)=>{const n=val('checkbox');n.required=false;n.checked=checked;return [n,add(make('label','checkline'),n,make('span','',text))]};
 const service=()=>dropdown(context.services.map(s=>[s.id,s.name]));
 const provider=()=>dropdown(context.professionals.map(p=>[p.id,p.name]));
 const readNumber=x=>Number(x.value);
 const invalidate=()=>{sequence++;result.replaceChildren()};
 function choose(k){if(!context||!suggestions.includes(k))return;selected=k;invalidate();for(const b of chooser.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.scenario===k));fields.replaceChildren(make('h3','',L(k)));build=null;
  const grid=make('div','assistant-field-grid');fields.append(grid);
  if(k==='details'){for(const [v,label]of [[context.services.length,'active'],[context.professionals.length,'staff'],[context.summary?.appointments||0,'appointments'],[context.summary?.waitlist||0,'waiting']])grid.append(add(make('div','assistant-summary'),make('strong','',v),make('span','muted',L(label))));return;}
  if(k==='price'||k==='create'){
   const sel=service(),staff=provider(),name=val('text'),price=money(0),duration=number(45,5,720);name.maxLength=100;
   const update=()=>{const s=context.services.find(x=>x.id===Number(sel.value));if(s){price.value=s.price;duration.value=s.duration;}};sel.onchange=update;if(k==='price')update();
   // Only prefill an explicit amount in a request with an unambiguous EUR marker.
   const m=request.value.match(/(?:€\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|евро))/i);if(m)price.value=(m[1]||m[2]).replace(',','.');
   const mins=request.value.match(/(\d{1,3})\s*(?:min\b|мин\b|хв\b|minutes\b)/iu);if(mins)duration.value=mins[1];
   add(grid,k==='price'?field('service',sel):field('name',name),k==='create'?field('provider',staff):null,field('cost',price),field('duration',duration));build=()=>({kind:'service',...(k==='price'?{id:readNumber(sel)}:{name:name.value,providerId:readNumber(staff)}),price:readNumber(price),duration:readNumber(duration)});
  }else if(k==='schedule'){
   const p=provider(),start=val('time','09:00'),end=val('time','18:00'),bs=val('time','13:00'),be=val('time','14:00');bs.required=be.required=false;const checks=dayList.map((d,i)=>check(new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2026,0,5+i))),i<6));
   function refresh(){const plan=context.professionals.find(x=>x.id===Number(p.value))?.workingPlan||{};checks.forEach(([n],i)=>n.checked=!!plan[dayList[i]]);const w=dayList.map(d=>plan[d]).find(Boolean);start.value=w?.start?.slice(0,5)||'09:00';end.value=w?.end?.slice(0,5)||'18:00';bs.value=w?.breaks?.[0]?.start||'';be.value=w?.breaks?.[0]?.end||'';}p.onchange=refresh;refresh();
   const times=[...request.value.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)].map(m=>m[1].padStart(2,'0')+':'+m[2]);if(times.length===2||times.length===4){start.value=times[0];end.value=times[1];if(times.length===4){bs.value=times[2];be.value=times[3]}}
   grid.append(field('provider',p),add(make('div','assistant-field assistant-full'),make('span','',L('days')),add(make('div','assistant-days'),...checks.map(x=>x[1]))),field('start',start),field('end',end),add(make('div','assistant-field assistant-full'),make('span','',L('break')),add(make('div','assistant-field-grid'),bs,be)));build=()=>({kind:'schedule',providerId:readNumber(p),plan:Object.fromEntries(dayList.map((d,i)=>[d,checks[i][0].checked?{start:start.value,end:end.value,breaks:bs.value||be.value?[{start:bs.value,end:be.value}]:[]}:null]))});
  }else if(k==='block'){
   const p=provider(),d=val('date',addDays(isoToday(),7)),start=val('time','09:00'),end=val('time','11:00');d.min=isoToday();const requestedDate=request.value.match(/\b\d{4}-\d{2}-\d{2}\b/);if(requestedDate)d.value=requestedDate[0];grid.append(field('provider',p),field('date',d),field('start',start),field('end',end));build=()=>({kind:'block',providerId:readNumber(p),date:d.value,start:start.value,end:end.value});
  }else if(k==='hero'){
   const title=val('text',context.website?.hero?.title?.[lang]||''),body=make('textarea');title.maxLength=180;body.maxLength=800;body.rows=3;body.value=context.website?.hero?.body?.[lang]||'';grid.append(field('headline',title),field('body',body));build=()=>({kind:'hero',language:lang,title:title.value,...(body.value.trim()?{body:body.value}:{})});
  }else if(k==='sitePage'){
   const pages=context.website?.pages||{},keys=Object.keys(pages).filter(k=>context.business.mode==='salon'||['services','offers','bundles','gallery','about','faq','contact','chat'].includes(k)),sel=dropdown(keys.map(k=>[k,k])),title=val('text'),body=make('textarea');title.maxLength=120;body.rows=3;body.maxLength=1000;const [visible,control]=check(L('visible'),true);const refresh=()=>{const p=pages[sel.value];title.value=p?.title?.[lang]||'';body.value=p?.body?.[lang]||'';visible.checked=p?.visible===true};sel.onchange=refresh;refresh();
   grid.append(field('sitePage',sel),field('headline',title),field('body',body),control);build=()=>({kind:'site-page',key:sel.value,language:lang,title:title.value,...(body.value.trim()?{body:body.value}:{}),visible:visible.checked});
  }else if(k==='offer'||k==='package'){
   const s=service(),name=val('text'),price=money(50),a=val('date',isoToday()),b=val('date',addDays(isoToday(),14)),visits=number(5,1,100),validity=number(90,0,730);name.maxLength=100;grid.append(field('name',name),field('service',s),field('cost',price),...(k==='offer'?[field('start',a),field('end',b)]:[field('visits',visits),field('validity',validity)]),make('p','muted assistant-full',L('draft')));build=()=>k==='offer'?{kind:k,serviceId:readNumber(s),language:lang,title:name.value,price:readNumber(price),start:a.value,end:b.value}:{kind:k,serviceId:readNumber(s),name:name.value,price:readNumber(price),visits:readNumber(visits),validityDays:readNumber(validity)};
  }else if(k==='reminders'){
   const keys=['reminder24','reminder2','waitlist'],names=['24 h','2 h','Waitlist'],checks=keys.map((v,i)=>check(names[i],context.rules[v]!==false));grid.append(...checks.map(x=>x[1]));build=()=>({kind:'reminders',...Object.fromEntries(keys.map((v,i)=>[v,checks[i][0].checked]))});
  }
  grid.addEventListener('input',invalidate);grid.addEventListener('change',invalidate);
  const review=action(L('review'),async()=>{if(!build)return;const controls=[...grid.querySelectorAll('input,select,textarea')];if(controls.some(x=>!x.reportValidity()))return;const token=++sequence;review.disabled=true;result.replaceChildren();status.textContent='…';try{
   const plan={version:1,operations:[build()]},draft=await api('chatgpt-preview',{plan});if(token!==sequence||!box.isConnected)return;status.textContent='';result.append(make('h3','',L('preview')));
   for(const step of draft.steps){const d=make('div','assistant-change');d.append(make('strong','',step.label));if(step.details.before!==undefined)d.append(make('small','muted',L('before')),make('pre','',JSON.stringify(step.details.before,null,2)),make('small','muted',L('after')),make('pre','',JSON.stringify(step.details.after,null,2)));else d.append(make('pre','',JSON.stringify(step.details,null,2)));result.append(d);}
   const apply=action(L('apply'),async()=>{if(token!==sequence)return;apply.disabled=true;status.textContent='…';try{const out=await api('chatgpt-apply',{id:draft.id,confirmed:true});if(out.status!=='done'||out.results.some(x=>x.status!=='applied'))throw Error('Apply not verified');context=await api('chatgpt-context',{});result.replaceChildren(make('p','assistant-success',L('done')));status.textContent='';onApplied?.();}catch(e){status.textContent=e.message;apply.disabled=false}},'');apply.dataset.assistantApply='1';result.append(apply);
  }catch(e){if(token===sequence)status.textContent=e.message}finally{review.disabled=false}},'');review.dataset.assistantPreview='1';fields.append(review);
 }
 async function start(){try{context=await api('chatgpt-context',{});if(!box.isConnected)return;for(const k of suggestions){const b=action(L(k),()=>choose(k));b.dataset.scenario=k;b.setAttribute('aria-pressed','false');chooser.append(b)}choose(suggestions[0]);}catch(e){status.textContent=e.message}}
 queueMicrotask(start);
 return box;
}
