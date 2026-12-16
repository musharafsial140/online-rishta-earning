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
