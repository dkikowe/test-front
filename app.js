'use strict';
const $ = s => document.querySelector(s);
const number = motor.phone.replace(/\D/g, '');
const booking = message => 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
document.querySelectorAll('[data-book]').forEach(a => a.href = booking(motor.message));
document.querySelectorAll('[data-phone]').forEach(a => {
  a.href = 'tel:+' + number;
  a.querySelector('span').textContent = motor.phone;
});
const menu = $('#menu');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  $('#nav').classList.toggle('open', open);
}
menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
$('header').addEventListener('focusout', e => {
  if (e.relatedTarget && !$('header').contains(e.relatedTarget)) showMenu(false);
});
for (const {name,image} of motor.services) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = booking('Здравствуйте! Меня интересует услуга «' + name + '». Подскажите, пожалуйста, стоимость и ближайшее свободное время.');
  card.target = '_blank';
  card.rel = 'noopener';
  card.innerHTML = '<span class="photo"><img alt="" width="615" height="301"></span><span class="caption"><strong></strong><span>Узнать цену в WhatsApp</span></span>';
  card.querySelector('strong').textContent = name;
  card.querySelector('img').src = 'assets/' + image + '.webp';
  $('#cards').append(card);
}
