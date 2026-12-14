import { articles, categories } from "./library.js";
import { bands, suggestions, findAnswer } from "./answer.js";

const main = document.querySelector("main");
const read = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};
const options = (items, selected) => items.map(([value, label]) =>
  '<option value="' + value + '"' + (value === selected ? ' selected' : '') + '>' + label + '</option>'
).join("");
let band = read("admissions.band") === "senior" ? "senior" : "junior";
let profile = band;
let country = "";
let context;
let pending = "";
let messages = [];
let selectedCategory = "";
let query = "";

function escape(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function tally(key, difference = 1) {
  const name = "admissions.count." + key;
  write(name, String(Math.max(0, (Number(read(name)) || 0) + difference)));
}
const card = (a) => '<a class="resource" href="#library/' + a.id + '"><span class="chip">' + a.category + '</span><h3>' + a.title + '</h3><p>' + a.summary + '</p><span class="card-link">查看资料</span></a>';
const searchForm = (id, placeholder) => '<form class="input-row" id="' + id + '"><input name="question" aria-label="输入升学问题" maxlength="300" placeholder="' + placeholder + '" required><button class="primary">提问</button></form>';
function home() {
  const eligible = articles.filter(a => a.bands.includes(band));
  const recommended = [...eligible];
  for (let index = recommended.length - 1; index > 0; index--) {
    const selected = Math.floor(Math.random() * (index + 1));
    [recommended[index], recommended[selected]] = [recommended[selected], recommended[index]];
  }
  const timeline = articles.find(a => a.id === "timeline");
  main.innerHTML = `
    <section class="hero"><div class="hero-copy">
      <p class="kicker"><span></span> 升学规划与探索</p>
      <h1>升学路上，<br><em>知道下一步。</em></h1>
      <p class="intro">为学习者与家长准备的升学工作台。按学段探索资料，或把你的问题交给升学助手。</p>
      ${searchForm("home-ask", "例如：我该怎么准备标化考试？")}
      <a class="text-link" href="#library">浏览资料库</a>
    </div><div class="hero-art" aria-hidden="true"><div class="orb"></div><div class="orbit orbit-a"></div><div class="orbit orbit-b"></div><div class="orbit orbit-c"></div><span class="star star-one">✦</span><span class="star star-two">✦</span><span class="star star-three">✦</span><span class="route-dot"></span></div></section>
    <div class="content">
      <section><div class="section-head"><h2>现在该做什么</h2><div class="segmented" role="group" aria-label="学段">
        ${Object.entries(bands).map(([key, label]) => '<button data-band="' + key + '" aria-pressed="' + (key === band) + '">' + label + '</button>').join("")}
      </div></div>
      ${band === "junior" ? '<div class="grid four">' + eligible.filter(a => a.category !== categories[4]).map(card).join("") + '</div>' :
        '<ol class="steps">' + timeline.sections.map(([title, detail]) => '<li><h3>' + title + '</h3><p>' + detail + '</p></li>').join("") + '</ol><p class="muted">示例时间线 · 校内安排请以学校通知为准</p>'}
      </section>
      <section class="recommend"><div class="section-head"><h2>为你推荐</h2><a class="text-link" href="#library">全部资料</a></div><div class="grid">${recommended.slice(0, 3).map(card).join("")}</div></section>
    </div>`;
  main.querySelectorAll("[data-band]").forEach(button => button.onclick = () => {
    band = button.dataset.band;
    profile = band;
    write("admissions.band", band);
    home();
    main.querySelector('[data-band="' + band + '"]').focus();
  });
  main.querySelector("#home-ask").onsubmit = (event) => {
    event.preventDefault();
    pending = new FormData(event.currentTarget).get("question").trim();
    if (pending) location.hash = "agent";
  };
}
function renderResults() {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = articles.filter(a => (!selectedCategory || selectedCategory === a.category)
    && terms.every(term => [a.title, a.category, a.summary, ...a.keywords, ...a.sections.flat()].join(" ").toLowerCase().includes(term)));
  main.querySelector("#results").innerHTML = '<p class="muted" role="status">' + results.length + ' 条资料</p>'
    + (results.length ? '<div class="grid">' + results.map(card).join("") + '</div>' : '<p class="empty">没有匹配的资料。试试其他关键词或切换分类。</p>');
}
function library(id) {
  const article = articles.find(a => a.id === id);
  if (id && !article) {
    main.innerHTML = '<div class="content page"><h1>未找到这条资料</h1><a class="text-link" href="#library">返回资料库</a></div>';
    return;
  }
  if (article) {
    main.innerHTML = `<article class="content page detail"><a class="text-link" href="#library">返回资料库</a><p><span class="chip">${article.category}</span></p><h1>${article.title}</h1><p class="intro">${article.summary}</p>
      <p class="muted">适用学段 ${article.bands.map(key => bands[key]).join("、")} · 示例资料</p>
      ${article.sections.map(([title, detail]) => "<section><h2>" + title + "</h2><p>" + detail + "</p></section>").join("")}
      ${article.image ? '<img src="' + escape(article.image.url) + '" alt="' + escape(article.image.alt) + '">' : ""}
      ${article.video ? '<video controls preload="metadata" src="' + escape(article.video) + '"></video>' : ""}
      <div class="detail-actions"><a class="primary" href="#agent/${article.id}">向升学助手继续提问</a></div></article>`;
    return;
  }
  main.innerHTML = `<div class="content page"><p class="kicker">升学资料</p><h1>资料库</h1><p class="intro">按主题查找准备方法和申请资料。</p>
    <label class="search-label" for="search">搜索资料</label><input id="search" type="search" placeholder="搜索选课、活动、申请材料等" value="${escape(query)}">
    <div class="filters" role="group" aria-label="资料分类">${["", ...categories].map((category, index) => '<button data-category="' + index + '" aria-pressed="' + (category === selectedCategory) + '">' + (category || "全部") + '</button>').join("")}</div>
    <div id="results"></div><p class="muted library-note">此处为示例内容。</p></div>`;
  main.querySelector("#search").oninput = (event) => { query = event.currentTarget.value; renderResults(); };
  main.querySelectorAll("[data-category]").forEach(button => button.onclick = () => {
    selectedCategory = ["", ...categories][Number(button.dataset.category)];
    main.querySelectorAll("[data-category]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    renderResults();
  });
  renderResults();
}
function referral() {
  return '<div class="referral"><strong>也可以联系升学老师</strong><p>请通过学校公布的渠道联系你所在年级的升学老师。</p></div>';
}
function answerMarkup(message, index) {
  const { result, question, feedback, grade } = message;
  const content = result.article
    ? '<p>' + result.intro + '</p>' + result.article.sections.map(([title, detail]) => '<p><strong>' + title + '</strong><br>' + detail + '</p>').join("")
      + '<p class="source"><a href="#library/' + result.article.id + '">资料来源 · ' + result.article.title + '</a></p>'
    : '<p><strong>资料库里没有这方面的信息。</strong></p><p>' + result.reason + '</p>' + referral(grade);
  return '<div class="bubble question">' + escape(question) + '</div><article class="bubble answer">' + content
    + '<div class="feedback" role="group" aria-label="评价这条回答"><button data-feedback="yes" data-index="' + index + '" aria-pressed="' + (feedback === "yes") + '">有用</button><button data-feedback="no" data-index="' + index + '" aria-pressed="' + (feedback === "no") + '">没用</button></div></article>';
}
function drawMessages() {
  const feed = main.querySelector("#conversation");
  const activeBand = profile === "senior" || ["g11", "g12"].includes(profile) ? "senior" :
    profile === "junior" || ["g9", "g10"].includes(profile) ? "junior" : band;
  feed.innerHTML = messages.length ? messages.map(answerMarkup).join("")
    : '<div class="empty"><h2>想从哪里开始？</h2><div class="filters">' + suggestions[activeBand].map((item, i) => '<button data-suggest="' + i + '">' + item + '</button>').join("") + '</div></div>';
  feed.querySelectorAll("[data-suggest]").forEach(button => button.onclick = () => ask(suggestions[activeBand][Number(button.dataset.suggest)]));
  feed.querySelectorAll("[data-feedback]").forEach(button => button.onclick = () => {
    const message = messages[Number(button.dataset.index)];
    const vote = button.dataset.feedback;
    if (message.feedback) tally(message.feedback, -1);
    message.feedback = message.feedback === vote ? "" : vote;
    if (message.feedback) tally(message.feedback);
    button.parentElement.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item.dataset.feedback === message.feedback)));
  });
}
function ask(question) {
  if (!question) return;
  const gradeBand = profile ? (profile === "senior" || ["g11", "g12"].includes(profile) ? "senior" : "junior") : "";
  const result = findAnswer(question, gradeBand, country, context);
  if (!result.article) tally("unanswered");
  if (result.article) context = result.article.id;
  messages.push({ question, result, feedback: "", grade: profile });
  drawMessages();
  main.querySelector(".answer:last-child")?.scrollIntoView({ block: "nearest" });
}
function agent(id) {
  const article = articles.find(a => a.id === id);
  if (article) context = article.id;
  main.innerHTML = `<div class="content page assistant"><p class="kicker">升学问答</p><div class="section-head"><h1>升学助手</h1><button id="clear">新对话</button></div>
    <p class="intro">根据资料库中的示例条目回答。请勿输入姓名、联系方式或成绩单等个人信息。</p>
    <div class="settings"><label>年级（可选）<select id="profile">${options([["","通用"], ...Object.entries(bands), ...["g9","g10","g11","g12"].map(grade => [grade, grade.toUpperCase()])], profile)}</select></label>
    <label>目标国家或地区（可选）<select id="country">${options([["","不限"], ...["美国","英国","加拿大","澳大利亚","新加坡","中国香港","其他国家或地区"].map(value => [value,value])], country)}</select></label></div>
    ${article ? '<p class="source">当前资料 <a href="#library/' + article.id + '">' + article.title + '</a></p>' : ""}
    <div id="conversation" aria-live="polite"></div>${searchForm("agent-ask", article ? "可以问：具体怎么做？" : "输入你的升学问题")}
    <p class="muted">问题仅留在当前会话中。有用、没用和未命中次数保存在此浏览器。</p></div>`;
  main.querySelector("#profile").onchange = (event) => { profile = event.currentTarget.value; drawMessages(); };
  main.querySelector("#country").onchange = (event) => { country = event.currentTarget.value; };
  main.querySelector("#clear").onclick = () => { messages = []; context = article?.id; drawMessages(); };
  main.querySelector("#agent-ask").onsubmit = (event) => {
    event.preventDefault();
    const input = event.currentTarget.elements.question;
    const question = input.value.trim();
    if (!question) return;
    input.value = "";
    ask(question);
  };
  drawMessages();
  if (pending) {
    const question = pending;
    pending = "";
    ask(question);
  }
}
function render() {
  const [section, id] = (location.hash.slice(1) || "home").split("/");
  const page = ["library", "agent"].includes(section) ? section : "home";
  document.querySelectorAll("nav a").forEach(a => {
    if (a.hash === "#" + page) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (page === "library") library(id);
  else if (page === "agent") agent(id);
  else home();
}
window.addEventListener("hashchange", () => {
  if (location.hash === "#main") return;
  window.scrollTo(0, 0);
  render();
  main.focus({ preventScroll: true });
});
render();
