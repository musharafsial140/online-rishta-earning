import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/11.6.0/firebase-functions.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const functions = getFunctions(app, 'asia-south1');
const askRoGoAI = httpsCallable(functions, 'rogoAiAssistant', { timeout: 60000 });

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
