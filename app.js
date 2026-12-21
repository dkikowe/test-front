'use strict';
const $ = s => document.querySelector(s);
const number = motor.phone.replace(/\D/g, '');
const booking = message => 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
document.querySelectorAll('[data-book]').forEach(a => a.href = booking(motor.message));
document.querySelectorAll('[data-phone]').forEach(a => {
  a.href = 'tel:+' + number;
  a.querySelector('span').textContent = motor.phone;
});
document.querySelectorAll('[data-demo]').forEach(el => el.hidden = !motor.demo[el.dataset.demo]);
$('#hours').textContent = motor.hours;
$('#address').textContent = motor.address;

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
const modal = $('dialog');
function details(service, price, image) {
  $('#service-title').textContent = service.name;
  $('dialog .price').textContent = price;
  $('.description').textContent = service.details;
  $('.detail-image').src = image;
  $('dialog .booking').href = booking('Здравствуйте! Хочу записаться в автосервис «Мотор» на услугу «' + service.name + '». Подскажите, пожалуйста, стоимость и ближайшее свободное время.');
  modal.showModal();
  modal.scrollTop = 0;
}
$('.close').onclick = () => modal.close();
modal.onclick = e => {
  if (e.target === modal) modal.close();
};
const more = $('#more');
const cards = motor.services.map((service, i) => {
  const card = document.createElement('button');
  const image = 'assets/' + service.image + '.webp';
  const price = 'от ' + service.price.toLocaleString('ru-RU', {useGrouping:'always'}) + ' ₸';
  card.className = 'card';
  card.setAttribute('aria-haspopup', 'dialog');
  card.innerHTML = '<span class="photo"><img alt="" width="615" height="301"></span><span class="caption"><span class="name"></span><span class="price"></span><svg class="icon" aria-hidden="true"><use href="#plus"/></svg></span>';
  card.querySelector('.name').textContent = service.name;
  card.querySelector('.price').textContent = price;
  card.querySelector('img').src = image;
  card.hidden = i >= 4;
  card.onclick = () => details(service, price, image);
  $('#cards').append(card);
  return card;
});
more.hidden = cards.length <= 4;
more.onclick = () => {
  const expand = more.getAttribute('aria-expanded') === 'false';
  cards.slice(4).forEach(card => card.hidden = !expand);
  more.setAttribute('aria-expanded', String(expand));
  more.querySelector('span').textContent = expand ? 'Свернуть' : 'Все услуги';
  if (expand && cards[4].getBoundingClientRect().top > innerHeight - 100) {
    cards[4].scrollIntoView({block:'center'});
  }
};
motor.reviews.forEach(review => {
  const quote = document.createElement('figure');
  quote.innerHTML = '<div class="stars" role="img" aria-label="5 из 5">' +
    '<svg class="icon" aria-hidden="true"><use href="#star"/></svg>'.repeat(5) + '</div><blockquote></blockquote><figcaption></figcaption>';
  quote.querySelector('blockquote').textContent = review.text;
  quote.querySelector('figcaption').textContent = review.title;
  $('.quotes').append(quote);
});
