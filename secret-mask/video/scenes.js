// The markup of each scene. Text marked data-line is typed in by video.js, in the big line and
// in the app window at the same time. Every secret is made up.
const big = (line) => `<p class="big"><span data-line="${line}"></span><i class="caret" data-caret="${line}"></i></p>`
const typed = (line) => `<span><span data-line="${line}"></span><i class="caret small" data-caret="${line}"></i></span>`
const bar = (title) => `<div class="bar"><i></i><i></i><i></i><span>${title}</span></div>`
const row = (number, html) => `<p data-n="${number}">${html}</p>`
const person = (name, color) => `<div class="person" style="background:${color}">${name[0]}<small>${name}</small></div>`

export const SCENES = `
<section class="scene" id="hook">
  <p class="big">You can't read my
<span data-line="hook"></span><i class="caret" data-caret="hook"></i>
<span data-line="hookEnd"></span><i class="caret" data-caret="hookEnd"></i></p>
</section>

<section class="scene" id="share">
  <span class="tag">Screen shares</span>
  <div class="keys"><kbd>⌘</kbd><kbd>V</kbd></div>
  ${big('share')}
  <div class="window">
    ${bar('You are sharing your screen')}
    <div class="call">
      <div class="code">
        ${row(1, '<span># .env</span>')}
        ${row(2, '<span>PORT=8080</span>')}
        ${row(3, '<span>DB_PASSWORD="correct horse battery"</span>')}
        ${row(4, typed('share'))}
      </div>
      <div class="people">
        ${person('Priya', '#ff8fb8')}
        ${person('Sam', '#ffd84d')}
        ${person('You', '#6fd9b8')}
      </div>
    </div>
    <p class="toast" style="top:440px"><b>Sam</b>  is that a real key?</p>
    <p class="toast" style="top:544px"><b>Priya</b>  can't tell</p>
  </div>
</section>

<section class="scene" id="shell">
  <span class="tag">Terminals</span>
  ${big('shell')}
  <div class="window">
    ${bar('~/app')}
    <div class="term">
      <p><b>$</b> export GITHUB_TOKEN=ghp_EXAMPLEabcdefghij0123456789</p>
      <p><b>$</b> pip install sk-video</p>
      <p class="dim">Successfully installed sk-video-1.1.10</p>
      <p><b>$</b> ${typed('shell')}</p>
      <p class="output dim">Connected to db as admin</p>
      <p class="output"><b>app=&gt;</b> <i class="caret small"></i></p>
    </div>
  </div>
</section>

<section class="scene" id="chat">
  <span class="tag">Group chats</span>
  ${big('chat')}
  <div class="window">
    ${bar('#general')}
    <ul>
      <li><b>sam</b><span>if you type your password, it shows as dots</span></li>
      <li class="me"><b>you</b><span>password: hunter2</span></li>
      <li><b>sam</b><span>wait, it actually works</span></li>
    </ul>
  </div>
</section>

<section class="scene" id="code">
  <span class="tag">Code stays code</span>
  ${big('code')}
  <div class="window">
    ${bar('login.ts')}
    <div class="code">
      ${row(1, '<span><span class="k">async function</span> <span class="f">login</span>(user) {</span>')}
      ${row(2, '<span>  <span class="k">const</span> password = <span class="s">"hunter2"</span></span>')}
      ${row(3, `<span>  ${typed('code')}</span>`)}
      ${row(4, '<span>  <span class="k">return</span> <span class="f">connect</span>(user, password, token)</span>')}
      ${row(5, '<span>}</span>')}
    </div>
  </div>
</section>

<section class="scene" id="end">
  <h1>Hush Mono</h1>
  <h2>The free font that hides your secrets.</h2>
  <span class="link"><span data-line="link"></span><i class="caret" data-caret="link"></i></span>
</section>`
