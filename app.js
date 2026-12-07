'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
// The account feature has been removed; clear legacy demo credentials from older versions.
try { localStorage.removeItem('move-demo-account-v1'); localStorage.removeItem('move-demo-session-v1'); } catch { /* storage may be disabled */ }

// Mobile navigation
const menuButton = $('.menu-toggle');
const nav = $('.main-nav');
menuButton.addEventListener('click', () => {
  const opened = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(opened));
});
$$('.main-nav a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuButton.setAttribute('aria-expanded','false');
}));
// Highlight the section currently in view.
const navLinks=$$('.main-nav a');
if('IntersectionObserver' in window){const navObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){navLinks.forEach(link=>{const active=link.getAttribute('href')===`#${entry.target.id}`;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}}),{rootMargin:'-28% 0px -58% 0px',threshold:0});navLinks.forEach(link=>{const target=$(link.getAttribute('href'));if(target)navObserver.observe(target);});}

// Choose a starter route. All output is static trusted copy; no user input is inserted as HTML.
const routes = {
  move: {title:'Твой фокус — движение',text:'Не обязательно тренироваться часами. Начни с комфортной активности, которая тебе нравится.',steps:['Пройдись пешком 15–20 минут','Потянися или сделай короткую разминку','Выбери активность, которая приносит удовольствие']},
  sleep: {title:'Твой фокус — восстановление',text:'Сон — не потерянное время. Это ресурс для настроения, внимания и энергии.',steps:['Попробуй ложиться примерно в одно время','За 30 минут до сна отложи экран','Создай спокойный ритуал перед отдыхом']},
  food: {title:'Твой фокус — питание без крайностей',text:'Не строгие запреты, а небольшие добавления и внимательность к своему самочувствию.',steps:['Добавь овощи или фрукты к одному приёму пищи','Сделай паузу и ешь без спешки','Замечай, что даёт тебе энергию и насыщение']},
  mind: {title:'Твой фокус — внутренний баланс',text:'Твоя эмоциональная энергия тоже заслуживает заботы. Паузы помогают перезагрузиться.',steps:['Проведи 3 минуты без уведомлений','Сделай несколько спокойных вдохов','Напиши или проговори, что сейчас чувствуешь']}
};
const routeResult = $('#route-result');
let selectedRouteCard = null, routeCloseTimer = 0;
function closeRouteHint(){
  if(routeResult.hidden) return;
  clearTimeout(routeCloseTimer);
  routeResult.classList.remove('route-open');routeResult.classList.add('route-closing');
  $$('.route-card').forEach(c=>c.classList.remove('route-selected'));
  selectedRouteCard=null;
  routeCloseTimer=setTimeout(()=>{routeResult.hidden=true;routeResult.classList.remove('route-closing');},420);
}
$$('.route-card').forEach(card => card.addEventListener('click', () => {
  if(selectedRouteCard===card && !routeResult.hidden){closeRouteHint();return;}
  clearTimeout(routeCloseTimer);const route=routes[card.dataset.route];if(!route)return;
  $$('.route-card').forEach(c=>c.classList.remove('route-selected'));card.classList.add('route-selected');selectedRouteCard=card;
  routeResult.replaceChildren();
  const top=document.createElement('div');top.className='route-result-top';
  const heading=document.createElement('h3');heading.textContent=route.title;
  const close=document.createElement('button');close.type='button';close.className='route-close';close.setAttribute('aria-label','Скрыть подсказку');close.textContent='×';close.addEventListener('click',closeRouteHint);
  top.append(heading,close);
  const para=document.createElement('p');para.textContent=route.text;
  const list=document.createElement('ul');route.steps.forEach(step=>{const li=document.createElement('li');li.textContent=step;list.append(li);});
  routeResult.append(top,para,list);routeResult.hidden=false;routeResult.classList.remove('route-closing');requestAnimationFrame(()=>routeResult.classList.add('route-open'));
}));

// Habit checklist with local-only persistence. No personal data is collected or transmitted.
const habitBoxes = $$('[data-habit]');
const habitStorageKey = `move-habits-v1-${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`;
let habitState = {};
try { habitState = JSON.parse(localStorage.getItem(habitStorageKey) || '{}') || {}; } catch { habitState = {}; }
habitBoxes.forEach(box => { box.checked = habitState[box.dataset.habit] === true; box.addEventListener('change', () => {
  habitState[box.dataset.habit] = box.checked;
  try { localStorage.setItem(habitStorageKey, JSON.stringify(habitState)); } catch { /* storage disabled; page still works */ }
  updateProgress(true);
}); });
function updateProgress(animatePour=false){
  const done=habitBoxes.filter(box=>box.checked).length, total=habitBoxes.length;
  const percent=Math.round(done/total*100);
  $('#progress-count').textContent=`${done} / ${total}`; $('#progress-percent').textContent=`${percent}%`;
  const battery=$('#progress-battery'), liquid=$('#battery-liquid');
  liquid.style.setProperty('--charge', `${percent}%`);
  battery.setAttribute('aria-label', `Заряд привычек: ${percent} процентов`);
  battery.classList.remove('charging'); void battery.offsetWidth; battery.classList.add('charging');
  if(animatePour){const batteryWrap=$('.battery-wrap');batteryWrap.classList.remove('pouring');void batteryWrap.offsetWidth;batteryWrap.classList.add('pouring');window.setTimeout(()=>batteryWrap.classList.remove('pouring'),1250);}
  const messages=['Один маленький шаг — и ты уже начал.','Отличное начало. Продолжай в своём темпе.','Ты создаёшь привычки, а не гонку.','Почти готово — замечай свой прогресс!','Вау, столько заботы о себе сегодня!','Сегодня ты сделал(а) многое для себя!'];
  $('#progress-message').textContent=messages[done] || messages[0];
}
$('#reset-habits').addEventListener('click',()=>{habitBoxes.forEach(box=>box.checked=false);habitState={};try{localStorage.removeItem(habitStorageKey);}catch{}updateProgress();});
updateProgress();

// Three-stage quiz: each attempt draws a fresh random set. A mistake restarts the
// current stage; a perfect stage unlocks the next one.
const quizRounds = [
  [
    {q:'Как проще закрепить новую привычку?',a:['Пытаться сделать всё сразу','Выбрать маленькое действие и повторять','Ждать идеального настроения','Ставить себе очень жёсткие сроки'],correct:1,why:'Небольшое действие легче повторять, а повторение помогает привычке закрепиться.'},
    {q:'Что можно считать физической активностью?',a:['Только занятия в спортзале','Только бег','Прогулка, танцы, велосипед или разминка','Только тренировки с тренером'],correct:2,why:'Подходящая активность может быть разной. Главное — выбрать комфортный вариант и двигаться регулярно.'},
    {q:'Зачем нужен отдых?',a:['Чтобы восстановить силы и внимание','Чтобы потерять прогресс','Отдых мешает формированию привычек','Он нужен только после спорта'],correct:0,why:'Восстановление — часть здорового ритма, оно поддерживает самочувствие и энергию.'},
    {q:'Как лучше относиться к полезным привычкам?',a:['Как к соревнованию с друзьями','Как к способу наказать себя','Как к заботе, которую можно делать постепенно','Требовать от себя идеального результата'],correct:2,why:'Забота о себе не должна превращаться в наказание или гонку.'},
    {q:'Что лучше сделать, если пропустил день привычки?',a:['Бросить, ведь серия прервалась','Начать снова с ближайшего удобного момента','Удвоить нагрузку в наказание','Сравнить себя с другими'],correct:1,why:'Пропуск — нормальная часть процесса. Возвращайся к привычке без наказаний.'},
    {q:'Какой вариант помогает больше двигаться в обычный день?',a:['Не вставать до вечера','Выбрать лестницу или короткую прогулку, если это удобно','Отменить все паузы','Двигаться только при идеальной погоде'],correct:1,why:'Небольшие движения, встроенные в день, тоже полезны и доступны многим.'}
  ],
  [
    {q:'Почему регулярный режим сна может быть полезен?',a:['Он помогает поддерживать восстановление и бодрость','Он отменяет потребность отдыхать днём','Он гарантирует отсутствие стресса','Он важен только спортсменам'],correct:0,why:'Режим сна помогает организму восстанавливаться, хотя потребности в отдыхе индивидуальны.'},
    {q:'Что значит сбалансированный подход к питанию?',a:['Запретить себе любимые продукты','Есть только один вид еды','Разнообразить питание и учитывать самочувствие','Пропускать приёмы пищи ради правил'],correct:2,why:'Разнообразие и гибкость помогают питаться устойчиво, без крайних запретов.'},
    {q:'Как лучше поступить, если чувствуешь усталость?',a:['Игнорировать сигналы тела','Дать себе паузу и оценить, что сейчас нужно','Срочно увеличить нагрузку','Отказаться от сна'],correct:1,why:'Пауза и внимание к собственному состоянию помогают вовремя восстановиться.'},
    {q:'Как сделать перерыв от экрана более полезным?',a:['Сменить экран на другой экран','Немного размяться, посмотреть вдаль или пройтись','Открыть больше вкладок','Считать отдых потерей времени'],correct:1,why:'Смена деятельности, движение и отдых для глаз помогают переключиться.'},
    {q:'Какой подход к воде разумнее?',a:['Пить чрезмерно много за короткое время','Ориентироваться на жажду и собственные обстоятельства','Не пить до вечера','Всем обязательно одинаковое количество'],correct:1,why:'Потребности в жидкости различаются; полезно учитывать жажду, условия и рекомендации специалистов.'},
    {q:'Что помогает справляться с напряжением в течение дня?',a:['Короткая пауза, дыхание или разговор с близким','Запрет на любые эмоции','Постоянно отвлекаться на ленту','Не замечать усталость'],correct:0,why:'Небольшая пауза, дыхательная практика или поддержка могут помочь снизить напряжение.'}
  ],
  [
    {q:'Что значит принцип постепенности?',a:['Увеличивать нагрузку резко','Менять план каждый час','Добавлять посильные шаги и оценивать самочувствие','Не отдыхать, пока цель не достигнута'],correct:2,why:'Постепенные изменения легче адаптировать к жизни и своим возможностям.'},
    {q:'Почему сравнение себя с другими не всегда полезно?',a:['У всех одинаковые условия','У людей разные обстоятельства, старт и потребности','Сравнение всегда мотивирует','Оно заменяет личные цели'],correct:1,why:'У каждого свой темп и обстоятельства; лучше отслеживать собственные изменения.'},
    {q:'Как поступить, если активность вызывает боль или сильный дискомфорт?',a:['Продолжать любой ценой','Увеличить скорость','Остановиться, прислушаться к телу и при необходимости обратиться за помощью','Скрыть симптомы'],correct:2,why:'Не нужно преодолевать боль любой ценой. Остановись и оцени состояние, а при необходимости обратись к специалисту.'},
    {q:'Что лучше помогает сделать привычку устойчивой?',a:['Связать её с привычным моментом и сделать доступной','Полагаться только на силу воли','Ставить слишком сложную цель','Начинать каждый раз с нуля'],correct:0,why:'Простой контекстный сигнал и доступное действие могут облегчить повторение.'},
    {q:'Как можно заботиться об эмоциональном благополучии?',a:['Никогда не говорить о чувствах','Замечать эмоции, поддерживать связь и обращаться за помощью при необходимости','Изолироваться от всех','Требовать постоянного хорошего настроения'],correct:1,why:'Эмоции естественны. Поддержка, внимание к себе и обращение за помощью — нормальные способы заботы.'},
    {q:'Что делать, если полезная привычка не подходит твоему расписанию?',a:['Считать себя неуспешным','Отказаться от заботы о себе','Изменить время или выбрать более простой вариант','Копировать чужой режим точно'],correct:2,why:'Привычки лучше адаптировать под реальную жизнь — это делает их устойчивее.'}
  ]
];
const QUESTIONS_PER_ROUND = 5;
let quizRoundIndex=0, quizQuestions=[], quizIndex=0, quizChoice=null, quizRoundScore=0, quizAnswers=[];
const quizBox=$('#quiz-box'),quizResult=$('#quiz-result'),answersBox=$('#quiz-answers'),nextButton=$('#quiz-next');
const quizRestartButton=$('#quiz-restart');
function shuffle(items){const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
function prepareRound(){quizQuestions=shuffle(quizRounds[quizRoundIndex]).slice(0,QUESTIONS_PER_ROUND);quizIndex=0;quizChoice=null;quizRoundScore=0;quizAnswers=[];renderQuiz();}
function renderQuiz(){
  const item=quizQuestions[quizIndex];if(!item)return;
  quizChoice=null;nextButton.disabled=true;
  nextButton.innerHTML=quizIndex===quizQuestions.length-1?'Проверить уровень <span>→</span>':'Далее <span>→</span>';
  $('#quiz-progress').textContent=`УРОВЕНЬ ${quizRoundIndex+1} · ВОПРОС ${String(quizIndex+1).padStart(2,'0')} / ${quizQuestions.length}`;
  $('#quiz-progress-bar').style.width=`${((quizIndex+1)/quizQuestions.length)*100}%`;
  $('#quiz-question').textContent=item.q;$('#quiz-hint').textContent='Выбери один ответ';answersBox.replaceChildren();
  shuffle(item.a.map((answer,index)=>({answer,index}))).forEach(({answer,index})=>{
    const button=document.createElement('button');button.type='button';button.className='quiz-answer';
    button.dataset.choice=String(index+1);
    const letter=document.createElement('span');letter.className='answer-letter';letter.textContent=String.fromCharCode(65+answersBox.children.length);
    const text=document.createElement('span');text.textContent=answer;button.append(letter,text);
    button.addEventListener('click',()=>{quizChoice=index;$$('.quiz-answer',answersBox).forEach(btn=>btn.classList.remove('selected'));button.classList.add('selected');nextButton.disabled=false;});
    answersBox.append(button);
  });
}
function renderRoundSummary(passed){
  quizBox.hidden=true;quizResult.hidden=false;
  const completedFinal=passed&&quizRoundIndex===quizRounds.length-1;
  $('#quiz-result-title').textContent=passed?(completedFinal?'Маршрут пройден!':'Уровень открыт!'):'Нужно попробовать ещё раз';
  const roundName=['Старт','Устойчивые привычки','Осознанный выбор'][quizRoundIndex];
  $('#quiz-result-text').textContent=passed?(completedFinal?`Ты завершил все ${quizRounds.length} уровня и ответил верно на ${quizRoundScore} из ${quizQuestions.length} вопросов последнего этапа. Отличная работа!`:`${roundName}: ${quizRoundScore} из ${quizQuestions.length} верно. Все ответы правильные — следующий уровень готов!`):`${roundName}: ${quizRoundScore} из ${quizQuestions.length}. Есть ошибка — перечитай пояснения и повтори уровень. В следующей попытке вопросы перемешаются.`;
  quizRestartButton.textContent=passed?(completedFinal?'Пройти квиз заново ↺':'Следующий уровень →'):'Повторить уровень ↺';
  quizRestartButton.dataset.action=passed?(completedFinal?'restart':'next'):'retry';
  const review=$('#quiz-review');review.replaceChildren();
  quizAnswers.forEach((answer,index)=>{
    const article=document.createElement('article');article.className='quiz-review-item';
    const heading=document.createElement('h4');heading.textContent=`${index+1}. ${answer.question}`;
    const status=document.createElement('p');status.className=answer.isCorrect?'quiz-review-status correct':'quiz-review-status incorrect';status.textContent=answer.isCorrect?'✓ Верно':'✗ Ошибка';
    const chosen=document.createElement('p');chosen.textContent=`Твой ответ: ${answer.chosen}`;
    const correct=document.createElement('p');correct.textContent=`Правильный ответ: ${answer.correct}`;
    const explanation=document.createElement('p');explanation.className='quiz-review-why';explanation.textContent=answer.why;
    article.append(heading,status,chosen,correct,explanation);review.append(article);
  });
}
nextButton.addEventListener('click',()=>{
  if(quizChoice===null)return;const item=quizQuestions[quizIndex],correct=quizChoice===item.correct;
  if(correct)quizRoundScore++;
  quizAnswers.push({question:item.q,chosen:item.a[quizChoice],correct:item.a[item.correct],isCorrect:correct,why:item.why});
  quizIndex++;if(quizIndex<quizQuestions.length){renderQuiz();return;}
  renderRoundSummary(quizRoundScore===quizQuestions.length);
});
quizRestartButton.addEventListener('click',()=>{
  const action=quizRestartButton.dataset.action;
  if(action==='next'){quizRoundIndex++;prepareRound();quizBox.hidden=false;quizResult.hidden=true;return;}
  if(action==='restart')quizRoundIndex=0;
  prepareRound();quizBox.hidden=false;quizResult.hidden=true;
});
prepareRound();
// Seven-day prompt selector
const dailyTasks=['Пройдись немного пешком и замечай, что вокруг.','Добавь в день короткую паузу без экрана.','Попробуй включить в один приём пищи овощ или фрукт.','Сделай лёгкую растяжку, если тебе комфортно.','Подумай, что сегодня помогло тебе почувствовать себя лучше.','Выбери приятный способ двигаться — музыка, прогулка, игра.','Поблагодари себя за любой шаг, который ты сделал на этой неделе.'];
function selectChallengeDay(dayIndex){
  const dayButtons=$$('#challenge-days button');
  dayButtons.forEach(button=>{const active=Number(button.dataset.day)===dayIndex;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  const task=$('#challenge-task');task.replaceChildren();
  const label=document.createElement('span');label.className='task-label';label.textContent='ДЕНЬ '+(dayIndex+1)+' / ТВОЁ ЗАДАНИЕ';
  const strong=document.createElement('strong');strong.textContent=dailyTasks[dayIndex];task.append(label,strong);
}
const challengeToday=(new Date().getDay()+6)%7; // Monday=0 ... Sunday=6
$$('#challenge-days button').forEach(button=>button.addEventListener('click',()=>selectChallengeDay(Number(button.dataset.day))));
selectChallengeDay(challengeToday);
$('#year').textContent=new Date().getFullYear();
// Pause decorative animations when the tab is hidden to reduce CPU/GPU work.
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('page-hidden',document.hidden));

// Keep the battery's decorative liquid animation idle until the habits block is visible.
const batteryWrap=$('.battery-wrap');
if(batteryWrap && 'IntersectionObserver' in window){
  const batteryObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>batteryWrap.classList.toggle('is-offscreen',!entry.isIntersecting));
  },{rootMargin:'120px'});
  batteryObserver.observe(batteryWrap);
}

// Reveal elements as they enter view (falls back to visible without IntersectionObserver)
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});$$('.route-card,.habit-item,.quiz-box,.challenge-content,.intro-grid,.survey-field').forEach(el=>{el.classList.add('reveal');observer.observe(el);});}
// Register offline cache on static-hosting-compatible origin
if('serviceWorker' in navigator && location.protocol==='https:'){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));}

// MOVE Fit Finder: client-side only. Answers are not saved or sent anywhere.
const fitSurvey=$('#wellbeing-survey'), fitResult=$('#survey-result');
if(fitSurvey && fitResult){
 fitSurvey.addEventListener('submit',(event)=>{
  event.preventDefault();
  const data=new FormData(fitSurvey);
  const activity=data.get('activity'), likes=data.get('likes'), food=data.get('food'), time=data.get('time'), goal=data.get('goal'), place=data.get('place'), sleep=data.get('sleep'), pace=data.get('pace'), comfort=data.get('comfort')==='yes';
  const minutes=Number(time)||10;
  const minutesLabel=minutes<=10?'10 минут':minutes<=20?'15–20 минут':minutes===30?'30 минут':'30–45 минут';
  const movementMap={walk:'ходьба и прогулки',dance:'танцы под любимую музыку',strength:'простая силовая с собственным весом',calm:'мягкая растяжка и мобилити',games:'подвижные игры или прогулка с друзьями'};
  const foodMap={home:'продолжай использовать домашние блюда и добавляй разнообразие',fast:'планируй простые удобные перекусы и по возможности сочетай их с фруктом/овощем',irregular:'попробуй заранее определить удобные паузы для еды',varied:'сохраняй разнообразие и ориентируйся на комфортную регулярность'};
  const goalMap={energy:'фокус на отдыхе, регулярных коротких прогулках и комфортном ритме',movement:'фокус на регулярной лёгкой активности с постепенным увеличением по самочувствию',routine:'фокус на небольших повторяемых привычках, привязанных к уже существующему распорядку',calm:'фокус на спокойных паузах, дыхании и занятиях без соревнования',food:'фокус на разнообразии, простых блюдах и удобных перекусах'};
  const sleepMap={good:'оставь привычный режим сна, если он тебе подходит',late:'выбери мягкое напоминание начать подготовку ко сну немного раньше',variable:'попробуй постоянный небольшой вечерний ритуал',restless:'сделай вечер спокойнее; если проблемы со сном регулярно мешают, обсуди их со специалистом'};
  const activityText=activity==='study'?'Учебный день: делай короткие перерывы между занятиями.':activity==='workdesk'?'Сидячая работа: добавь перерывы на смену положения и движение.':activity==='active'?'Ты уже много двигаешься: приоритет — восстановление и удобная обувь/паузы.':'Гибкий день: выбирай план по ситуации, не старайся выполнить всё сразу.';
  let suggestion='';
  if(likes==='walk') suggestion='Прогулка';else if(likes==='dance')suggestion='Танцевальная разминка';else if(likes==='strength')suggestion='Лёгкая тренировка';else if(likes==='calm')suggestion='Растяжка';else suggestion='Активная прогулка / игра';
  const baseMove=likes==='calm'?'мягкая растяжка и мобилити':likes==='dance'?'танцевальная разминка под любимую музыку':likes==='strength'?'лёгкий комплекс с собственным весом':likes==='games'?'подвижная игра или прогулка с другом':'прогулка в комфортном темпе';
  const dayPlans=[
    {title:'Понедельник · мягкий старт',move:`${Math.min(minutes,15)} минут: ${baseMove}. Начни спокойно.`,food:'Добавь к одному приёму пищи овощ, фрукт или другой продукт, который любишь.',reset:'Вечером 3 минуты без экрана: выдохни и отпусти напряжение.'},
    {title:'Вторник · немного движения',move:`${minutes<=10?10:15} минут: повтори ${baseMove}, можно разбить на два коротких подхода.`,food:'Подготовь удобный перекус заранее или возьми с собой фрукт.',reset:'Сделай короткую паузу между делами и размять плечи.'},
    {title:'Среда · смена ритма',move:'Выбери другой приятный вариант активности на 10–20 минут: прогулка, танец или растяжка.',food:'Попробуй новый ингредиент или сочетание в привычном блюде.',reset:'Небольшая прогулка без спешки или 5 минут тишины.'},
    {title:'Четверг · восстановление',move:'Лёгкая активность по самочувствию: 5–10 минут подвижности или спокойная прогулка.',food:'Поешь в удобное время и не пропускай приём пищи из-за занятости.',reset:'Сделай вечер чуть спокойнее: приглуши свет и отложи телефон.'},
    {title:'Пятница · твой выбор',move:`${minutes<=10?10:20} минут любимого занятия: ${baseMove}.`,food:'Собери простой сбалансированный приём пищи из привычных продуктов.',reset:'Отметь одну вещь, которая на этой неделе получилась хорошо.'},
    {title:'Суббота · на свежем воздухе',move:'Если хочется — прогулка, активная игра или поездка в новое место. Без обязательной нормы.',food:'Попробуй сезонный овощ или фрукт и пей воду по жажде.',reset:'Оставь время на занятие, которое помогает переключиться.'},
    {title:'Воскресенье · перезагрузка',move:'День восстановления: лёгкая растяжка или отдых. Выбери то, что сейчас нужно телу.',food:'Продумай пару простых идей еды на следующую неделю без строгих правил.',reset:'Подведи итоги недели и выбери одну небольшую привычку на завтра.'}
  ];
  const heading=document.createElement('h3');heading.textContent='Твой стартовый маршрут';
  const lead=document.createElement('p');lead.className='fit-result-lead';lead.textContent=`Под твой график (${minutesLabel} свободного времени) мы предлагаем: ${suggestion.toLowerCase()}. ${activityText} ${goalMap[goal]||''}.`;
  const focus=document.createElement('div');focus.className='fit-focus';
  const focusTitle=document.createElement('strong');focusTitle.textContent='Твои ориентиры';
  const focusList=document.createElement('ul');[movementMap[likes]||'приятная активность',foodMap[food]||'разнообразное питание',sleepMap[sleep]||'бережный режим отдыха'].forEach(text=>{const li=document.createElement('li');li.textContent=text;focusList.append(li)});focus.append(focusTitle,focusList);
  const plan=document.createElement('div');plan.className='fit-plan-grid';dayPlans.forEach((day,idx)=>{const card=document.createElement('article');card.className='fit-day-card';card.dataset.day=String(idx+1).padStart(2,'0');const h=document.createElement('h4');h.textContent=day.title;const tasks=[['ДВИЖЕНИЕ',day.move],['ПИТАНИЕ',day.food],['ПАУЗА / ОТДЫХ',day.reset]];card.append(h);tasks.forEach(([label,txt])=>{const p=document.createElement('p');const b=document.createElement('b');b.textContent=label+' · ';p.append(b,document.createTextNode(txt));card.append(p)});plan.append(card)});
  const note=document.createElement('p');note.className='fit-note';note.textContent='Это общий, гибкий пример, не медицинский план и не индивидуальная диета. При боли, недомогании, травмах или особых потребностях адаптируй нагрузку и проконсультируйся со специалистом. Любой пункт можно заменить или пропустить.';
  fitResult.replaceChildren(heading,lead,focus,plan,note);fitResult.hidden=false;fitResult.classList.add('result-visible');fitResult.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 });
}
