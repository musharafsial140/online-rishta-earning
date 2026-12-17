import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-functions.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const functions = getFunctions(app, 'asia-south1');
const askRoGoAI = httpsCallable(functions, 'rogoAiAssistant', { timeout: 60000 });

if (!document.getElementById('rogoAiHelperStyles')) {
  const style = document.createElement('style'); style.id = 'rogoAiHelperStyles';
  style.textContent = '.rogo-report-ai-helper{margin:8px 0 14px;padding:10px;border:1px solid #cbd8e4;border-radius:12px;background:#f8fbff}.rogo-report-ai-helper button{padding:9px 13px;border:0;border-radius:9px;background:#138c2d;color:#fff;font-weight:800}.rogo-report-ai-helper p{font-size:13px}.rogo-ai-answer{white-space:pre-wrap;line-height:1.7;margin-top:8px;padding:10px;border-radius:10px;background:#fff}';
  document.head.append(style);
}
document.querySelectorAll('[data-rogo-ai-form]').forEach(form => {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = form.querySelector('[name="question"]');
    const status = form.querySelector('[data-ai-status]');
    const answer = form.querySelector('[data-ai-answer]');
    const question = String(input?.value || '').trim();
    if (question.length < 3) { status.textContent = 'براہِ کرم اپنا سوال واضح لکھیں۔'; return; }
    status.textContent = 'آپ کا سوال محفوظ طریقے سے بھیجا جا رہا ہے…';
    answer.textContent = '';
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    try {
      const result = await askRoGoAI({
        app: form.dataset.aiApp || 'help',
        context: form.dataset.aiContext || 'RoGo Help Centre',
        school: form.dataset.aiSchool || '',
        question
      });
      answer.textContent = result.data.answer || 'اس سوال کا جواب ابھی دستیاب نہیں۔';
      status.textContent = 'جواب تیار ہے۔';
      input.value = '';
    } catch (error) {
      const code = error?.code || '';
      status.textContent = code === 'functions/failed-precondition'
        ? 'AI سروس کی سرور کنفیگریشن ابھی مکمل نہیں؛ منتظم کو اطلاع دی گئی ہے۔'
        : (error?.message || 'جواب حاصل نہیں ہو سکا۔ کچھ دیر بعد دوبارہ کوشش کریں۔');
    } finally { if (button) button.disabled = false; }
  });
});


// Add an optional AI writing helper beside report-description fields on each app page.
const reportFields = ['#reportDetails', '#rishtaReportMessage', '#earningReportMessage', '#caption'];
reportFields.forEach(selector => {
  const field = document.querySelector(selector);
  if (!field || field.dataset.aiHelperAdded) return;
  field.dataset.aiHelperAdded = '1';
  const wrap = document.createElement('div');
  wrap.className = 'rogo-report-ai-helper';
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = 'AI سے رپورٹ بہتر لکھوائیں';
  const status = document.createElement('p'); status.setAttribute('role', 'status');
  const suggestion = document.createElement('div'); suggestion.className = 'rogo-ai-answer';
  button.addEventListener('click', async () => {
    const question = String(field.value || '').trim();
    if (question.length < 5) { status.textContent = 'پہلے اپنی رپورٹ کی مختصر تفصیل لکھیں۔'; return; }
    button.disabled = true; status.textContent = 'AI رپورٹ کی عبارت بہتر کر رہا ہے…'; suggestion.textContent = '';
    try {
      const result = await askRoGoAI({ app: 'report', context: 'Help the user improve a support report for ' + location.pathname, question: 'اس رپورٹ کو صرف میری دی ہوئی معلومات کے مطابق واضح اور مختصر بنائیں۔ کوئی بات خود سے شامل نہ کریں۔ متن: ' + question });
      suggestion.textContent = result.data.answer || 'کوئی تجویز دستیاب نہیں۔';
      status.textContent = 'تجویز تیار ہے؛ درست ہو تو خود اپنی رپورٹ میں شامل کریں۔';
    } catch (error) { status.textContent = error?.message || 'AI تجویز دستیاب نہیں۔'; }
    finally { button.disabled = false; }
  });
  wrap.append(button, status, suggestion); field.insertAdjacentElement('afterend', wrap);
});


// Universal AI chat launcher for every RoGo service. Voice input/output use
// browser-native speech APIs; AI replies continue through the existing callable.
(function installRoGoAiChat(){
  if(document.getElementById('rogoAiChatLauncher')) return;
  const path=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  const appMap={
    'index.html':['all-in-one','RoGo All-in-One'],
    'rishta.html':['rishta','RoGo Rishta'],
    'earning.html':['earning','RoGo Earning'],
    'earning-welcome.html':['earning','RoGo Earning'],
    'video.html':['video','RoGo Video'],
    'callchat.html':['callchat','RoGo Call & Chat'],
    'akhirat.html':['akhirat','RoGo Dunya & Akhirat'],
    'help.html':['help','RoGo Help Centre']
  };
  const [appName,appTitle]=appMap[path]||['help','RoGo'];
  const style=document.createElement('style');
  style.id='rogoAiChatStyles';
  style.textContent=`
    #rogoAiChatLauncher{position:fixed;z-index:10020;inset-inline-end:16px;bottom:18px;border:0;border-radius:999px;padding:13px 18px;background:#145fc4;color:#fff;font:800 15px system-ui;box-shadow:0 5px 20px #102b4a55;cursor:pointer}
    #rogoAiChatPanel{position:fixed;z-index:10021;inset-inline:12px;bottom:78px;margin-inline:auto;width:min(430px,calc(100% - 24px));height:min(590px,calc(100dvh - 110px));background:#fff;color:#172334;border:1px solid #cbd8e4;border-radius:18px;box-shadow:0 12px 40px #102b4a44;display:none;flex-direction:column;overflow:hidden;font-family:system-ui,sans-serif;direction:rtl}
    #rogoAiChatPanel[aria-hidden="false"]{display:flex}
    #rogoAiChatPanel .ra-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:13px 15px;background:#145fc4;color:white}
    #rogoAiChatPanel .ra-head strong{font-size:17px}
    #rogoAiChatPanel button{cursor:pointer;font:700 14px system-ui}
    #rogoAiChatClose{border:1px solid #ffffff88;background:transparent;color:white;border-radius:9px;padding:6px 10px}
    #rogoAiChatMessages{flex:1;overflow:auto;padding:12px;background:#f4f7fb;display:flex;flex-direction:column;gap:9px}
    #rogoAiChatMessages .ra-msg{max-width:90%;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65;padding:10px 12px;border-radius:13px;background:#fff;align-self:flex-start}
    #rogoAiChatMessages .ra-user{background:#e1efff;align-self:flex-end}
    #rogoAiChatForm{padding:10px;border-top:1px solid #e2e8f0;background:white}
    #rogoAiChatInput{box-sizing:border-box;width:100%;min-height:62px;max-height:120px;resize:vertical;padding:10px;border:1px solid #cbd5e1;border-radius:11px;font:15px system-ui}
    #rogoAiChatActions{display:flex;align-items:center;gap:7px;margin-top:8px}
    #rogoAiChatActions button{border:0;border-radius:10px;padding:10px 12px;background:#145fc4;color:#fff}
    #rogoAiChatActions #rogoAiMic{background:#e8f1ff;color:#124d98}
    #rogoAiChatStatus{font-size:12px;color:#64748b;min-height:18px;margin:5px 0 0}
    @media(min-width:700px){#rogoAiChatPanel{inset-inline:auto;right:18px;bottom:82px}}
  `;
  document.head.append(style);
  const launcher=document.createElement('button');
  launcher.id='rogoAiChatLauncher';launcher.type='button';
  launcher.textContent='🤖 AI میسج';
  launcher.setAttribute('aria-controls','rogoAiChatPanel');launcher.setAttribute('aria-expanded','false');
  const panel=document.createElement('section');
  panel.id='rogoAiChatPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');
  panel.setAttribute('aria-label',appTitle+' AI چیٹ');panel.setAttribute('aria-hidden','true');
  panel.innerHTML=`
    <header class="ra-head"><strong>🤖 ${appTitle} AI</strong><button id="rogoAiChatClose" type="button">بند کریں ✕</button></header>
    <div id="rogoAiChatMessages" aria-live="polite"><div class="ra-msg">السلام علیکم! ${appTitle} کے بارے میں اپنا سوال لکھیں یا مائیک سے بولیں۔</div></div>
    <form id="rogoAiChatForm"><textarea id="rogoAiChatInput" maxlength="1500" required placeholder="AI سے میسج کریں…"></textarea>
    <div id="rogoAiChatActions"><button type="submit" id="rogoAiSend">بھیجیں</button><button type="button" id="rogoAiMic">🎙️ وائس</button><button type="button" id="rogoAiSpeak" disabled>🔊 جواب سنیں</button></div><p id="rogoAiChatStatus" role="status" aria-live="polite">وائس فیچر براؤزر اور ڈیوائس کی سپورٹ کے مطابق کام کرے گا۔</p></form>`;
  document.body.append(launcher,panel);
  const messages=panel.querySelector('#rogoAiChatMessages');
  const input=panel.querySelector('#rogoAiChatInput');
  const status=panel.querySelector('#rogoAiChatStatus');
  const send=panel.querySelector('#rogoAiSend');
  const speak=panel.querySelector('#rogoAiSpeak');
  let latestAnswer='';
  const addMessage=(value,who)=>{const node=document.createElement('div');node.className='ra-msg'+(who==='user'?' ra-user':'');node.textContent=value;messages.append(node);messages.scrollTop=messages.scrollHeight;};
  const open=()=>{panel.setAttribute('aria-hidden','false');launcher.setAttribute('aria-expanded','true');input.focus();};
  const close=()=>{panel.setAttribute('aria-hidden','true');launcher.setAttribute('aria-expanded','false');};
  launcher.addEventListener('click',()=>panel.getAttribute('aria-hidden')==='true'?open():close());
  panel.querySelector('#rogoAiChatClose').addEventListener('click',close);
  panel.querySelector('#rogoAiChatForm').addEventListener('submit',async event=>{
    event.preventDefault();const question=input.value.trim();if(question.length<3){status.textContent='براہِ کرم سوال واضح لکھیں۔';return;}
    addMessage(question,'user');input.value='';send.disabled=true;status.textContent='AI جواب تیار کر رہا ہے…';speak.disabled=true;
    try{
      const result=await askRoGoAI({app:appName,context:appTitle+' کے صارف کی رہنمائی کریں۔ اسی ایپ کے فیچرز اور استعمال پر توجہ دیں۔ اردو میں جواب دیں، ضرورت پر مختصر واضح سوال کریں۔',question});
      latestAnswer=String(result.data.answer||'جواب دستیاب نہیں۔');addMessage(latestAnswer,'ai');speak.disabled=!latestAnswer;status.textContent='جواب آ گیا۔ آپ اگلا سوال بھی پوچھ سکتے ہیں۔';
    }catch(error){
      console.error('RoGo AI chat failed:', {code:error?.code, message:error?.message});
      const code=String(error?.code||'');
      let friendly='AI سروس سے جواب نہیں ملا۔ براہِ کرم دوبارہ کوشش کریں۔';
      if(code==='functions/failed-precondition') friendly='AI کی سرور کنفیگریشن مکمل نہیں۔ منتظم کو ROGO_AI_API_KEY اور Firebase Function چیک کرنا ہوگا۔';
      else if(code==='functions/not-found' || code==='functions/unavailable') friendly='AI سرور دستیاب نہیں یا ابھی تعینات نہیں ہوا۔ منتظم کو rogoAiAssistant Function چیک کرنا ہوگا۔';
      else if(code==='functions/unauthenticated') friendly='درخواست کی تصدیق نہیں ہو سکی۔ صفحہ ریفریش کرکے دوبارہ کوشش کریں۔';
      else if(code==='functions/resource-exhausted') friendly='AI کی عارضی سوال حد پوری ہوگئی۔ کچھ دیر بعد دوبارہ کوشش کریں۔';
      else if(code==='functions/invalid-argument') friendly=error?.message||'سوال کی عبارت درست نہیں؛ دوبارہ لکھیں۔';
      addMessage(friendly,'ai');status.textContent='خرابی: '+(code||'unknown')+' — تفصیل محفوظ لاگ میں درج ہے۔';
    }
    finally{send.disabled=false;input.focus();}
  });
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const mic=panel.querySelector('#rogoAiMic');
  if(SpeechRecognition){mic.addEventListener('click',()=>{const recognition=new SpeechRecognition();recognition.lang='ur-PK';recognition.interimResults=false;recognition.maxAlternatives=1;status.textContent='سن رہا ہوں…';mic.disabled=true;recognition.onresult=e=>{input.value=(input.value+' '+e.results[0][0].transcript).trim();status.textContent='آواز متن میں تبدیل ہوگئی؛ بھیجنے کے لیے بٹن دبائیں۔';};recognition.onerror=()=>status.textContent='وائس ان پٹ دستیاب نہیں؛ اجازت یا براؤزر چیک کریں۔';recognition.onend=()=>mic.disabled=false;try{recognition.start();}catch(_){mic.disabled=false;status.textContent='مائیک شروع نہیں ہو سکا۔';}});}
  else {mic.disabled=true;mic.title='اس براؤزر میں وائس ٹائپنگ سپورٹ نہیں؛ کی بورڈ مائیک استعمال کریں۔';}
  if(!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) { speak.disabled=true; speak.title='اس ڈیوائس پر جواب سنانے کی سہولت دستیاب نہیں۔'; }
  speak.addEventListener('click',()=>{if(!latestAnswer)return;if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){status.textContent='اس ڈیوائس پر آواز میں جواب دستیاب نہیں؛ متن پڑھ سکتے ہیں۔';return;}window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(latestAnswer);utterance.lang='ur-PK';window.speechSynthesis.speak(utterance);});
})();
