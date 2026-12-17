export const menuStyle = `
.iv-restaurant{--trim:color-mix(in srgb,var(--accent) 31%,var(--bg));--gap:clamp(16px,2vw,26px)}
.iv-restaurant .iv-page{max-width:1260px;padding-inline:clamp(15px,1.8vw,22px)}
.iv-restaurant header{padding:16px 7px 16px 24px;gap:clamp(16px,3.8vw,50px);margin-bottom:9px}
.iv-restaurant .iv-name{gap:10px}
.iv-restaurant .iv-name h1{font-size:clamp(22px,2.55vw,32px);letter-spacing:-.04em}
.iv-restaurant .iv-cup{width:42px;height:42px}
.iv-restaurant small{border-radius:28px;background:var(--light);font-size:13px;padding:6px 12px}
.iv-restaurant .iv-lang{font-weight:650;font-size:16px;gap:7px}
.iv-restaurant .iv-lang svg:first-child{width:21px}
.iv-restaurant .iv-lang:after{content:"";height:30px;border-right:1px solid var(--trim);margin:0 -2vw 0 1vw}
.iv-restaurant .iv-lang:last-child:after{display:none}
.iv-restaurant .iv-search{border:1px solid var(--trim);border-radius:30px;padding:0 14px;gap:10px;background:color-mix(in srgb,var(--ink) 3%,var(--bg))}
.iv-restaurant .iv-search input[type=search]{height:40px;font-size:16px}
.iv-restaurant .iv-bag{font-size:16px;font-weight:600;min-height:45px;border-radius:13px}
.iv-restaurant .iv-hero{min-height:clamp(210px,23.2vw,292px);border-radius:22px;padding:46px 4%}
.iv-restaurant .iv-hero img{object-position:50% 49%}
.iv-restaurant .iv-hero:after{background:linear-gradient(90deg,#15070097,#15070040 47%,transparent 75%)}
.iv-restaurant .iv-copy h2{font-size:clamp(32px,3.95vw,50px);letter-spacing:-.035em}
.iv-restaurant .iv-copy p{margin-top:10px;font-size:clamp(18px,2.35vw,28px)}
.iv-restaurant .iv-dots{justify-content:start;left:3.8%;bottom:9%}
.iv-restaurant .iv-dots button{width:21px}
.iv-restaurant .iv-meta{padding:9px 9px 9px 14px;min-height:58px;border-color:var(--trim);font-size:clamp(15px,1.53vw,18px)}
.iv-restaurant .iv-meta span{white-space:pre-wrap}
.iv-restaurant .iv-tools{padding:20px 0 30px}
.iv-restaurant nav{gap:11px}
.iv-restaurant nav button{border-radius:40px;border-color:var(--trim);padding:10px clamp(18px,2.4vw,30px);font-size:clamp(15px,1.56vw,18px)}
.iv-menu,.iv-dishes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap)}
.iv-menu{margin:0 5px 30px}
.iv-menu section{grid-column:1/-1;display:flex;flex-direction:column}
.iv-menu h2{display:flex;align-items:center;gap:18px;margin:0 0 15px;font-size:clamp(24px,2.85vw,34px);line-height:1.25;letter-spacing:-.035em;font-weight:790}
.iv-menu h2:after{content:"";height:1px;flex:1;background:var(--trim)}
.iv-menu .iv-single{grid-column:auto}
.iv-single .iv-dishes{grid-template-columns:minmax(0,1fr)}
.iv-dishes{flex:1}
.iv-restaurant .iv-dish{border:1px solid var(--trim);border-radius:16px;background:var(--card);padding:9px;display:grid;grid-template-columns:minmax(0,1fr) 36%;gap:10px;text-align:left}
.iv-dish-copy{padding:13px 6px 13px 15px;display:flex;flex-direction:column;gap:4px}
.iv-dish-copy strong,.iv-dish-copy b{font-size:clamp(18px,2vw,24px);line-height:1.23;letter-spacing:-.03em;font-weight:760}
.iv-dish-copy strong svg{vertical-align:-.1em;color:#edac00;width:.96em;height:.96em}
.iv-dish-copy>span{color:var(--muted);font-size:clamp(15px,1.55vw,18px);line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.iv-dish-copy b{margin-top:auto;padding-top:15px}
.iv-dish-copy s{color:var(--muted);font-size:.74em;font-weight:400;margin-left:8px}
.iv-dish-photo{position:relative;overflow:hidden;border-radius:13px;display:grid;place-items:center;background:var(--light);min-height:clamp(138px,14.3vw,176px)}
.iv-dish-photo img{position:absolute;width:100%;height:100%;object-fit:cover;transition:transform .38s}
.iv-dish-photo span{position:absolute;right:7px;bottom:5px;display:grid;place-items:center;background:var(--accent);color:var(--button);width:40px;height:40px;border-radius:50%;border:1.5px solid currentColor;box-shadow:0 2px 5px #0003}
.iv-dish-photo span svg{stroke-width:2.4}
.iv-dish:is(:hover,:focus-visible){border-color:var(--accent)}
.iv-dish:is(:hover,:focus-visible) img{transform:scale(1.05)}
.iv-restaurant .iv-order{position:sticky;bottom:10px;bottom:max(10px,env(safe-area-inset-bottom));z-index:2;display:grid;grid-template-columns:1fr 1.4fr 1fr;background:var(--accent);color:var(--button);align-items:center;padding:16px 2.4%;border-radius:17px;width:100%;font-size:clamp(16px,1.85vw,22px);font-weight:700;box-shadow:0 5px 18px #0001}
.iv-order strong{font-size:1.18em;border-inline:1px solid color-mix(in srgb,currentColor 76%,transparent)}
.iv-order span{display:flex;align-items:center;gap:12px}
.iv-order span:last-child{justify-content:end}
.iv-order svg{width:1.45em;height:1.45em}
.iv-restaurant footer{border:0;margin-top:8px;padding-top:8px}
@media(max-width:1030px){
.iv-restaurant header{padding-inline:0;gap:18px}
.iv-restaurant .iv-lang:after{display:none}
.iv-dish-copy{padding:8px 0 8px 7px}
}
@media(max-width:860px){
.iv-restaurant header{padding:10px 0;gap:12px}
.iv-restaurant .iv-hero img{object-position:72% center}
.iv-restaurant .iv-tools{padding:14px 0 20px}
.iv-menu,.iv-dishes{grid-template-columns:minmax(0,1fr);gap:14px}
.iv-dish-photo{min-height:148px}
.iv-restaurant .iv-dish{grid-template-columns:minmax(0,1fr) min(36%,190px)}
.iv-menu h2{margin:3px 0 10px}
}
@media(max-width:610px){
.iv-restaurant .iv-page{padding-inline:12px}
.iv-restaurant header{gap:9px;margin-bottom:3px}
.iv-restaurant .iv-name{display:grid;grid-template-columns:auto 1fr;gap:2px 6px}.iv-restaurant .iv-name h1:first-child{grid-column:1/-1}.iv-restaurant .iv-name h1:first-child + small{grid-column:1/-1}
.iv-restaurant .iv-name h1{font-size:18px}
.iv-restaurant .iv-name small{justify-self:start;font-size:10px;padding:1px 7px}
.iv-restaurant .iv-cup{width:28px;height:28px;grid-row:1/3}
.iv-restaurant .iv-lang{font-size:13px;gap:3px}
.iv-restaurant .iv-bag{min-height:39px;font-size:14px}
.iv-restaurant .iv-hero{padding:29px 16px 40px;min-height:170px;border-radius:16px}
.iv-restaurant .iv-copy{width:63%}
.iv-restaurant .iv-copy h2{font-size:clamp(22px,6.2vw,30px)}
.iv-restaurant .iv-copy p{font-size:14px;margin-top:6px}
.iv-restaurant .iv-dots{bottom:5px}
.iv-restaurant .iv-meta{padding:9px 1px;font-size:12px;min-height:48px}
.iv-restaurant .iv-meta span{white-space:normal}
.iv-restaurant nav{gap:6px}
.iv-restaurant nav button{padding:9px 13px;font-size:14px}
.iv-restaurant .iv-tools{padding:10px 0 15px}
.iv-menu{margin:0 0 20px}
.iv-menu h2{font-size:22px}
.iv-restaurant .iv-dish{padding:7px;border-radius:13px;gap:6px}
.iv-dishes{gap:10px}
.iv-dish-copy{padding:6px}
.iv-dish-copy strong,.iv-dish-copy b{font-size:16px}
.iv-dish-copy>span{font-size:13px}
.iv-dish-copy b{padding-top:7px}
.iv-dish-photo{min-height:111px;border-radius:9px}
.iv-dish-photo span{width:32px;height:32px;right:4px;bottom:4px}
.iv-dish-photo span svg{width:20px}
.iv-restaurant .iv-order{font-size:14px;grid-template-columns:.85fr 1.1fr 1fr;padding:14px 9px;border-radius:13px}
.iv-order strong{font-size:1.06em}
.iv-order span{gap:5px}
.iv-order svg{width:18px}
}
@media(max-width:370px){.iv-order svg:last-child{display:none}.iv-restaurant .iv-lang svg:first-child{display:none}.iv-restaurant .iv-order{font-size:13px}}
@media(prefers-reduced-motion:reduce){.iv-dish-photo img{transition:none}}
`;
