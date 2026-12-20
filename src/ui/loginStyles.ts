export const loginStyles = `
@font-face{font-family:LoginInter;src:url(/showcase/inter.woff2) format('woff2');font-weight:100 900;font-display:swap}
.login-page{--accent:#14213D;--ink:#14213D;--paper:#F4EDE0;--sub:#474E5C;--line:#928A7F;--hint:#525567;display:grid;grid-template-columns:47.6% 1fr;padding-inline:max(0px,calc((100% - clamp(1280px,175vh,1640px))/2));flex:1;overflow:auto;min-height:0;color:var(--ink);background:var(--paper);font:400 16px/1.35 LoginInter,Arial,sans-serif;letter-spacing:-.025em}
.login-page[data-dark=true]{--ink:#F4EDE0;--paper:#14213D;--line:#596982;--sub:#c8d2e2;--hint:#a9b7cf;--accent:#F4EDE0;color-scheme:dark}
.login-page *{box-sizing:border-box}
.login-page :is(a,button,select){cursor:pointer;color:inherit;text-decoration:none;transition:color .2s,transform .2s}
.login-page :is(input,button,select){font:inherit;letter-spacing:inherit;background:transparent;border:0;padding:0}
.login-page :is(a,button,select):focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.login-page :is(a,button):hover{color:var(--accent)}
.login-page button,.login-page header,.login-page .language,.login-input,.login-pass,.login-page nav{display:flex;align-items:center}
.login-page svg{width:1.3em;height:1.3em;stroke-width:1.7;flex:none}
.login-side{display:flex;flex-direction:column;min-width:0;padding:clamp(20px,2.6vh,32px) 5.7%}
.login-page header{gap:1.2em;font-size:.92em}
.login-page .login-wordmark{font-weight:850;font-size:clamp(23px,2.15vw,32px);letter-spacing:-.065em;margin-right:auto;white-space:nowrap;line-height:1}
.login-wordmark span,.login-page .register a,.login-page .login-pass button{color:var(--accent)}
.login-page .language{position:relative}
.login-page select{appearance:none;padding:6px 1.3em 6px 1.8em;font-weight:500}
.login-page option{background:var(--paper)}
.login-page .language svg{position:absolute;pointer-events:none}
.login-page .language svg:last-child{right:0;width:1em}
.login-page .theme-switch{padding-left:1.15em;border-left:1px solid var(--line)}
.login-side main{display:flex;align-items:center;justify-content:center;flex:1;padding:clamp(34px,6vh,85px) 0}
.login-page form{width:81%;max-width:410px}
.login-page h1{font-size:clamp(34px,3vw,44px);font-weight:800;letter-spacing:-.06em;line-height:1.05;margin:0}
.login-page p{font-size:1.1em;margin:.3em 0 1.4em;color:var(--sub)}
.login-page label{font-size:15px;font-weight:650}
.login-input{--ink:#14213D;--hint:#586174;background:#F4EDE0;color-scheme:light;gap:.88em;height:46px;padding:0 0 0 .92em;border:1px solid var(--line);border-radius:9px;margin-top:.42em;color:var(--hint);transition:box-shadow .2s,border-color .2s}
.login-input:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px #14213D20}
.login-input svg{color:var(--ink)}
.login-input input{width:100%;min-width:0;height:100%;background:#F4EDE0;color:var(--ink);caret-color:var(--ink);outline:0}
.login-input input:is(:autofill, :-webkit-autofill){box-shadow:inset 0 0 0 1000px #F4EDE0;-webkit-text-fill-color:var(--ink)}
.login-input input::placeholder{opacity:1;color:var(--hint)}
.login-input input[type=email]{margin-right:12px}
.login-input button{justify-content:center;height:100%;padding:0 .9em;flex:none}
.login-pass{justify-content:space-between;gap:5px;margin-top:1.4em;flex-wrap:wrap}
.login-page .login-pass button{font-size:.9em;font-weight:540}
.login-page .login-submit{height:46px;justify-content:center;gap:.4em;font-weight:640;width:100%;background:#F25C54;color:#14213D;font-size:1.02em;border-radius:9px;margin-top:1.4em}
.login-page .login-submit:disabled{cursor:default}
.login-page .login-submit:enabled:hover{color:#14213D;transform:translateY(-2px);box-shadow:0 6px 16px #14213D30}
.login-page .register{text-align:center;margin-top:1.35em;font-size:.9em}
.login-page .register a{font-weight:700}
.login-page [role=alert],.login-page [role=status]{margin-top:1em;font-size:.88em;overflow-wrap:anywhere}
.login-page [role=alert]{color:#c02626}
.login-page[data-dark=true] [role=alert]{color:#ffaaaa}
.login-page footer{text-align:center;font-size:.75em;color:var(--sub)}
.login-page nav{justify-content:center;gap:2em;margin-bottom:.7em;font-size:1.12em;flex-wrap:wrap}
.login-page aside{position:relative;margin:.85vw .75vw .85vw 0;border-radius:clamp(24px,2vw,36px);overflow:hidden;background:radial-gradient(ellipse,#304363,#14213D);container-type:size}
.login-poster{position:absolute;top:0;left:0;height:100%;width:100%;container-type:inline-size}
.login-poster h2{position:absolute;top:clamp(4.5cqw,calc(50% - 50cqw),11cqw);width:100%;color:#F4EDE0;text-align:center;font-size:min(7.4cqw,60px);font-weight:820;letter-spacing:-.057em;line-height:.99;margin:0}
.login-poster h2 span{display:block;color:#F25C54}
.login-phone{position:absolute;top:max(24cqw,calc(100% - 86cqw));width:100%;height:86cqw;background:url(/showcase/login-art.png) -92.8cqw -31.7cqw / 194.36cqw auto no-repeat;clip-path:polygon(11.6% 100%,22.7% 18%,24% 14%,27% 11%,31% 9.5%,68% 4%,72% 4.5%,76% 7%,79% 11%,79.4% 15%,76.3% 52%,92.7% 52%,94% 52.4%,94.9% 53.4%,95.3% 55%,95.3% 62%,94.9% 63.5%,94% 64.5%,92.7% 65%,74.6% 65%,71.6% 100%);border-radius:0 0 5cqw 5cqw}
.order-copy{position:absolute;top:45.6cqw;left:64cqw;width:30cqw;background:#fcfcfe;padding:.4cqw .6cqw;font-size:2.15cqw;line-height:1.38;color:#121212}
.order-copy b{display:block;font-size:3.2cqw}
@container (aspect-ratio < 3/4){.login-poster h2{top:calc((100% - 86cqw)/2 - 9cqw)}}
@media(max-width:900px){.login-page{grid-template-columns:1fr}.login-page aside{display:none}.login-page form{width:100%;max-width:410px}.login-side{padding:22px max(6%,20px)}.login-page header{gap:.9em}.login-page h1{font-size:clamp(32px,8vw,38px)}.login-page p{font-size:1.08em}.login-page nav{gap:1.35em}}
@media(max-width:390px){.login-page header{font-size:13px;gap:.65em}.login-page .theme-switch{padding-left:.65em}.login-page .login-wordmark{font-size:21px}}
@media(prefers-reduced-motion:reduce){.login-page *{transition:none!important;transform-origin:center}.login-page .login-submit:enabled:hover{transform:none}}
`;
