export const styles = `
@font-face{font-family:InnexaInter;src:url(/showcase/inter.woff2) format('woff2');font-weight:100 900;font-display:swap}
.home{--navy:#14213D;--cream:#F4EDE0;--coral:#F25C54;--brand:var(--navy);--text:#101522;--body:#30394A;--paper:var(--cream);--ice:#E6DCCE;--stroke:#D2C9BA;flex:1;overflow:auto;overflow-x:hidden;scroll-behavior:smooth;scroll-padding-top:100px;color:var(--text);background:var(--paper);font:500 16px/1.4 InnexaInter,Arial,sans-serif;letter-spacing:-.025em}
.home[data-dark=true]{--brand:var(--cream);--text:var(--cream);--body:#E6DCCE;--paper:var(--navy);--ice:#202F4B;--stroke:#536078}
.home *{box-sizing:border-box}
.home :is(h1,h2,h3,p){margin:0}
.home a,.home header button{display:inline-flex;align-items:center;gap:.55em;color:inherit;text-decoration:none;transition:color .25s,transform .25s,box-shadow .25s;cursor:pointer;font-weight:650}
.home header button{background:none;border:none;padding:6px 0;font-size:13px}
.home header svg,.home .primary svg,.home small svg,.integration svg{width:1.25em;height:1.25em}
.home :is(a,button):focus-visible{outline:3px solid var(--brand);outline-offset:4px}
.home .wrap{width:min(1160px,93%);margin:auto}
.home header{position:sticky;top:0;background:var(--paper);z-index:12;border-bottom:1px solid var(--stroke)}
.home header .wrap,.home nav,.home footer,.actions,.hero small,.integration,#recursos p{display:flex;align-items:center;gap:clamp(15px,2vw,32px)}
.home header .wrap{height:76px;font-size:15px}
.home nav{margin:auto}
.home .mark{font-size:clamp(22px,2.35vw,33px);letter-spacing:-.065em;font-weight:840;gap:.19em;white-space:nowrap}
.home .mark span,.hero h1 span,.steps h3 span,.home header :is(a,button):hover,.hero small svg,.actions a:hover,#recursos svg,.integration a{color:var(--brand)}
.home .primary,.home header .primary:hover{background:var(--coral);color:var(--navy);padding:.8em 1.3em;border-radius:9px;white-space:nowrap;justify-content:center}
.home .primary:hover{transform:translateY(-3px);color:var(--navy);box-shadow:0 8px 20px #14213D36}
.home a svg{transition:transform .28s}
.home a:hover svg{transform:translateX(3px)}
.home h1,.home h2,.home h3{line-height:1.045;font-weight:820;letter-spacing:-.052em;text-wrap:balance}
.home h2{text-align:center;font-size:clamp(32px,4vw,48px);margin-bottom:clamp(26px,3.4vw,46px)}
.home main section{margin-top:clamp(52px,6vw,88px)}
.home main .hero{margin-top:clamp(44px,5vw,74px);display:grid;grid-template-columns:47% 51%;gap:2%;align-items:center}
.hero h1{font-size:min(6.07vw,76px);line-height:1.01;letter-spacing:-.064em;font-weight:850;text-wrap:wrap}
.hero p{font-size:clamp(16px,1.65vw,21px);color:var(--body);margin:1em 0 1.3em;max-width:26em;font-weight:450}
.actions{gap:1.1em;font-size:clamp(14px,1.38vw,18px);flex-wrap:wrap}
.actions a:last-child svg{color:var(--brand);border:2px solid;border-radius:50%;padding:.29em;width:1.72em;height:1.72em}
.hero small{gap:7px;margin-top:14px;color:var(--body)}
.home .scene{position:relative;display:block;aspect-ratio:1.34;container-type:inline-size;background:linear-gradient(135deg,#D0C1AB,#EAE1D2 50%,#C9B79C);border-radius:7% / 9%;color:#08090d}
.art{position:absolute;inset:-15% -5% 0;overflow:hidden;border-radius:0 0 12% 12%}
.art>svg{position:absolute;left:0;bottom:0;width:95.45%;height:87%;border-radius:0 9% 0 16%}
.handset{position:absolute;width:49%;height:118%;left:24%;top:5%;background:black;border: .65cqw solid #424242;box-shadow:inset 0 0 0 .18cqw #fff9,2cqw 3cqw 5cqw #00132b66;border-radius:10cqw;padding:1.25cqw}
.screen{background:var(--cream);height:100%;border-radius:8.2cqw;overflow:hidden;font-size:1.92cqw}
.status,.shopbar,.tabs,.goods{display:flex;align-items:center;justify-content:space-between;padding:0 3cqw}
.status{padding:1.6cqw 5cqw 1cqw}
.status i{background:#080808;border-radius:4cqw;width:12cqw;height:3.6cqw}
.shopbar{padding:1.4cqw 2cqw 2cqw;gap:1.4cqw;font-size:2.95cqw}
.shopbar svg,.goods svg{width:3cqw;height:3cqw}
.shopbar b{margin:auto}
.collection{height:28cqw;background:linear-gradient(90deg,#432107bc,transparent 63%),url(/showcase/fashion.jpg) center 35%/cover;color:var(--cream);padding:6cqw 24cqw 0 3cqw;font:italic 5.2cqw/.97 Georgia}
.tabs{padding:2cqw 3cqw;justify-content:flex-start;gap:4cqw}
.tabs b{background:#E6DCCE;border-radius:8cqw;padding:1cqw 2cqw}
.goods{padding:0 1.5cqw;gap:1cqw;font-size:1.8cqw;line-height:1.65}
.goods>div{flex:1}
.goods img{width:100%;height:18cqw;object-fit:cover;border-radius:1.6cqw;display:block}
.goods svg{background:var(--coral);color:var(--navy);border-radius:1cqw;float:right}
.order{position:absolute;right:8%;bottom:14%;background:var(--cream);display:flex;align-items:center;gap:2cqw;font-size:2.15cqw;box-shadow:0 2cqw 5cqw #09265744;padding:2cqw 3cqw;border-radius:2.5cqw;transform:rotate(-4deg);transition:translate .4s}
.scene:hover .order{translate:0 -3cqw}
.order strong{display:block;font-size:2.85cqw}
.chat{display:grid;place-items:center;width:1em;height:1em;border:.075em solid;border-radius:50% 50% 50% 9%}
.order .chat{font-size:7cqw;background:#13bf5b;border:none;color:var(--cream)}
.examples,.steps{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.home .examples a{isolation:isolate;position:relative;overflow:hidden;border-radius:20px;aspect-ratio:2.6;color:var(--cream);background:#332010;font-size:clamp(24px,3vw,38px);line-height:1.08;letter-spacing:-.04em;padding:6%}
.examples img,.examples a:after{position:absolute;inset:0;width:100%;height:100%;z-index:-1;object-fit:cover;transition:transform .65s}
.examples a:after{content:'';background:linear-gradient(90deg,#1b0e06e6,transparent 95%)}
.examples strong{max-width:6.5em}
.examples svg{width:.94em;height:.94em;vertical-align:bottom}
.examples a:hover img{transform:scale(1.09)}
.home .examples a:hover svg{transform:translate(4px,-4px)}
.steps{grid-template-columns:repeat(3,1fr);gap:4%}
.steps article>div{font-size:clamp(60px,7vw,88px);color:var(--brand);margin:0 0 24px 12%;position:relative}
.steps article:not(:last-child)>div:after{content:'';position:absolute;top:50%;left:45%;width:53%;border-top:3px dotted}
.steps article>div>svg{width:1em;height:1em;display:block;stroke-width:1.6}
.steps article>div>*{transition:transform .35s}
.steps article:hover>div>*{transform:translateY(-6px) rotate(-5deg)}
.steps h3,.integration h3{font-size:clamp(21px,2.25vw,29px);display:flex;gap:.5em}
.steps p{margin:14px 0 0 12%;font-size:clamp(16px,1.5vw,19px);font-weight:440;color:var(--body)}
#recursos,.integration{background:linear-gradient(110deg,var(--ice),color-mix(in srgb,var(--ice),var(--paper) 33%),var(--ice));border-radius:30px}
#recursos{display:grid;grid-template-columns:55% 39%;gap:6%;align-items:center;padding:6% 4% 9%}
#recursos h2{text-align:left;font-size:clamp(38px,4.7vw,60px);margin-bottom:.7em}
#recursos p{font-size:clamp(16px,2vw,24px);margin-top:.65em;gap:.7em}
#recursos svg{stroke-width:3}
.monitor{position:relative;transform:perspective(900px) rotateY(7deg);transition:transform .6s;margin-bottom:8%}
.monitor:hover{transform:perspective(900px) rotateY(0)}
.monitor img{display:block;width:100%;border:1.4vw solid #171719;border-width:clamp(9px,1.3vw,17px);border-radius:16px 16px 0 0}
.monitor:after,.monitor:before{content:'';position:absolute;top:100%;width:100%;height:13%;background:linear-gradient(98deg,#aaa,#eee,#bfc2ca);border-radius:0 0 14px 14px}
.monitor:before{height:32%;width:36%;left:32%;background:linear-gradient(#333 38%,#aaa 51%,#eee 86%,#999 96%);clip-path:polygon(17% 0,83% 0,88% 84%,100% 94%,100% 100%,0 100%,0 94%,12% 84%)}
.home .integration{justify-content:space-between;border-radius:16px;padding:3% 5%;margin-top:34px}
.integration p{font-size:14px;margin-top:9px;color:var(--body)}
.integration a{white-space:nowrap;font-size:clamp(16px,1.8vw,22px)}
.home .finish{text-align:center;color:var(--cream);background:radial-gradient(ellipse at -15% -10%,transparent 25%,#354967 25.2%,transparent 44%),radial-gradient(ellipse at 112% 128%,transparent 24%,#354967 24.5%,transparent 39%),var(--navy);border-radius:24px;padding:5% 3%}
.finish h2{margin-bottom:.65em}
.home .finish a{background:var(--coral);color:var(--navy)}
.home :is(.finish,.price-slot[data-popular=true]) :focus-visible{outline-color:var(--cream)}
.home footer{padding:36px 0 70px;justify-content:space-between}
.home footer small{white-space:nowrap}
@media(max-width:980px){.home nav{display:none}.home header .mark{margin-right:auto}.actions{gap:12px;font-size:13px}.actions .primary{padding:.85em}.home footer{flex-direction:column}}
@media(max-width:760px){
.home header .wrap{height:62px;gap:13px;font-size:14px}.home header .primary{display:none}.home header button{font-size:12px}.home .wrap{width:90%}
.home main .hero{grid-template-columns:1fr;gap:56px;margin-top:34px}.hero h1{font-size:min(11.6vw,72px)}.hero p{font-size:17px}
.hero small{font-size:12px}.actions{font-size:clamp(12px,3.5vw,16px)}.scene{width:96%;justify-self:center}
.examples,.steps,#recursos{grid-template-columns:1fr;gap:16px}.home .examples a{font-size:7vw;aspect-ratio:2.4;border-radius:15px}
.steps{gap:28px}.steps article{display:grid;grid-template-columns:52px 1fr;gap:8px 16px}.steps article>div{grid-row:span 2;font-size:46px;margin:0}.steps article>div:after{display:none}.steps p{margin:0}
#recursos{padding:9% 7%;gap:44px}.monitor{margin-bottom:14%}#recursos h2{font-size:34px}.home .integration{padding:24px;align-items:flex-start;flex-direction:column}.home .finish{padding:36px 16px}
}
@media(prefers-reduced-motion:reduce){.home{scroll-behavior:auto}.home *{transition:none!important;animation:none!important}}
@media(prefers-reduced-motion:no-preference){.hero h1,.handset,.order{animation:arrive .75s ease-out backwards}.order{animation-delay:.35s}@keyframes arrive{from{opacity:0;translate:0 20px}}}
`;
