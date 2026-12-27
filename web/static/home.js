import { mount } from './calc.js';
import { ask } from './app.js';
const hero = document.querySelector('[data-hero]');
mount(hero);
hero.querySelector('[data-calc]').addEventListener('click', (e) => {
  const calc = e.currentTarget.dataset.calc;
  ask({ type: 'selection', title: 'Підібрати обладнання', text: calc, button: 'Отримати підбір', payload: () => ({ calc }), summary: () => `Підбір обладнання. ${calc}` });
});
