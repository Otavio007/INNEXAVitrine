export const retailStyle = `
@font-face{font-family:Atelier;src:url('/showcase/inter.woff2') format('woff2');font-weight:100 900;font-display:swap}
.iv-catalog{height:100%;min-height:0;flex:1;overflow:auto;background:var(--bg);color:var(--ink);font:400 16px/1.35 Atelier,Arial,sans-serif;letter-spacing:-.025em;overflow-wrap:anywhere}
.iv-catalog *{box-sizing:border-box}
.iv-catalog :is(button,input,select){font:inherit;letter-spacing:inherit;color:inherit;border:0;background:none;padding:0}
.iv-catalog :is(button,a,select){cursor:pointer;transition:color .18s,background .18s,border-color .18s}
.iv-catalog a{color:inherit;text-decoration:none}
.iv-catalog a:hover,.iv-meta button:hover{text-decoration:underline}
.iv-catalog :focus-visible,.iv-search:focus-within,.iv-lang:focus-within{outline:2px solid var(--accent);outline-offset:2px}
.iv-catalog svg{flex:none;stroke-width:1.65}
.iv-page{width:min(100%,1136px);margin:auto;padding:0 clamp(16px,1.6vw,26px) 20px}
.iv-catalog :is(header,.iv-name,.iv-search,.iv-lang,.iv-meta,.iv-meta span,.iv-meta button,.iv-tools,nav,.iv-price,.iv-detail,.iv-star,footer,footer div,footer a,.iv-bag){display:flex;align-items:center}
.iv-catalog header{position:sticky;top:0;z-index:4;gap:clamp(14px,2.4vw,32px);padding:10px 4px;margin-bottom:7px;background:var(--bg)}
.iv-name{gap:14px;max-width:42%}
.iv-name img{object-fit:contain;width:36px;height:36px;border-radius:10px}
.iv-name h1{font-size:clamp(21px,2.2vw,28px);font-weight:790;letter-spacing:-.055em;margin:0;line-height:1.12;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.iv-name small{font-size:clamp(11px,1vw,13px);padding:5px 10px;border-radius:8px;background:var(--light);white-space:nowrap}
.iv-search{gap:10px;flex:1;min-width:0;background:color-mix(in srgb,var(--ink) 7%,var(--bg));border-radius:11px;padding:0 13px;color:var(--ink)}
.iv-search input[type=search]{height:38px;font-size:15px;outline:0;min-width:0;width:100%}
.iv-search input::placeholder{color:var(--muted);opacity:1}
.iv-lang{position:relative;gap:7px;min-height:36px;font-size:14px}
.iv-lang select{position:absolute;inset:0;opacity:0;width:100%;height:100%}
.iv-catalog .iv-bag,.iv-tools nav button[aria-pressed=true]{background:var(--accent);color:var(--button);border-color:var(--accent)}
.iv-catalog .iv-bag{padding:0 13px;min-height:38px;border-radius:10px;font-size:14px;white-space:nowrap}
.iv-bag svg{margin-right:7px}
.iv-bag span{margin-right:4px}
.iv-bag:hover{filter:brightness(1.15)}
.iv-hero{position:relative;isolation:isolate;overflow:hidden;border-radius:19px;background:var(--accent);min-height:clamp(162px,15vw,198px);display:flex;align-items:center;padding:28px 4.6%;color:white}
.iv-hero img,.iv-hero:after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 33%;z-index:-2;opacity:0;transition:opacity .75s ease}
.iv-hero img.current{opacity:1}
.iv-hero:after{content:"";z-index:-1;opacity:1;background:linear-gradient(90deg,#080600b8,#08060070 43%,transparent 77%)}
.iv-copy{width:65%;text-shadow:0 1px 8px #0005}
.iv-copy h2{margin:0;font-size:clamp(26px,3vw,40px);font-weight:760;line-height:1.06;letter-spacing:-.045em}
.iv-copy p{margin:6px 0 0;font-size:clamp(15px,1.5vw,20px);line-height:1.32}
.iv-dots{position:absolute;left:10%;right:10%;bottom:5px;display:flex;justify-content:center;flex-wrap:wrap}
.iv-dots button{width:25px;height:26px;display:grid;place-items:center}
.iv-dots button:after{content:"";width:12px;height:12px;border-radius:100%;background:white;opacity:.5;box-shadow:0 1px 5px #0004}
.iv-dots button[aria-pressed=true]:after{opacity:1}
.iv-meta,.iv-tools,.iv-catalog footer{justify-content:space-between;gap:14px;margin:0 5px}
.iv-meta{border-bottom:1px solid var(--line);min-height:46px;font-size:15px;padding:4px 0}
.iv-reviews{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0}
.iv-catalog .iv-reviews a{border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:13px;font-weight:600;border-radius:18px;padding:8px 12px}
.iv-meta>div{display:grid;gap:5px}
.iv-meta span,.iv-meta button{gap:12px}
.iv-meta button{white-space:nowrap;min-height:38px}
.iv-tools{padding:12px 0 19px}
.iv-tools nav{gap:10px;overflow:auto;scrollbar-width:none;padding:4px;margin:-4px}
.iv-tools nav button{flex:none;border:1px solid color-mix(in srgb,var(--ink) 35%,transparent);border-radius:10px;padding:6px 16px;font-size:14px}
.iv-tools nav button[aria-pressed=true]{font-weight:700}
.iv-tools nav button:hover{border-color:var(--accent)}
.iv-tools>span{color:var(--muted);font-size:14px;white-space:nowrap}
.iv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px 14px}
.iv-catalog .iv-item{display:flex;flex-direction:column;text-align:left;background:var(--card);border-radius:13px;min-width:0}
.iv-photo{position:relative;display:grid;place-items:center;overflow:hidden;isolation:isolate;width:100%;aspect-ratio:1.12;background:var(--line);border-radius:13px;color:var(--muted)}
.iv-photo img{position:absolute;width:100%;height:100%;object-fit:cover;transition:transform .45s ease}
.iv-star{position:absolute;top:0;left:0;right:0;padding:12px 14px 22px;gap:8px;color:#fff;font-size:14px;background:linear-gradient(#0005,transparent);text-shadow:0 1px 4px #0005}
.iv-sold{position:absolute;bottom:12px;left:12px;color:#fff;background:#111b;border-radius:7px;padding:6px}
.iv-info{padding:10px 5px 6px;width:100%;flex:1;display:flex;flex-direction:column}
.iv-category{letter-spacing:.18em;text-transform:uppercase;font-size:11px;font-weight:580}
.iv-info strong{font-size:clamp(16px,1.5vw,20px);letter-spacing:-.035em;font-weight:750;margin:2px 0 7px}
.iv-price{gap:5px 8px;flex-wrap:wrap;font-size:clamp(15px,1.45vw,18px);margin-top:auto}
.iv-price b{font-weight:750}
.iv-price s{color:var(--muted);font-size:.76em}
.iv-detail{margin-left:auto;gap:4px;border:1px solid currentColor;border-radius:9px;padding:5px 11px;font-size:14px;transition:background .2s,color .2s}
.iv-item:is(:hover,:focus-visible) .iv-detail{background:var(--accent);color:var(--button);border-color:var(--accent)}
.iv-item:is(:hover,:focus-visible) .iv-photo img{transform:scale(1.04)}
.iv-catalog footer{border-top:1px solid var(--line);margin-top:24px;padding:16px 2px;font-size:14px;flex-wrap:wrap}
.iv-catalog footer div{gap:12px 26px;flex-wrap:wrap}
.iv-catalog footer a{gap:6px;min-height:30px}
 .iv-catalog header svg:not(.iv-cup),.iv-meta svg{max-width:20px;max-height:20px}
@media(max-width:1040px){
.iv-catalog header{gap:18px;padding-inline:0}
.iv-name{gap:8px}
.iv-search{padding:0 10px;gap:8px}
.iv-price{gap:7px}
.iv-detail{padding:6px 9px}
}
@media(max-width:860px){
.iv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
.iv-catalog header{flex-wrap:wrap;gap:7px 14px;margin-bottom:2px}
.iv-name{flex:1;max-width:none}
.iv-search{flex:1 0 100%;order:4}
.iv-search input[type=search]{height:36px;font-size:16px}
.iv-copy{width:73%}
.iv-hero img{object-position:70% center}
.iv-tools nav{gap:9px}
.iv-catalog footer{justify-content:center}
}
@media(max-width:610px){
.iv-page{padding-inline:12px}
.iv-catalog header{gap:7px;padding:6px 0}
.iv-name{display:grid;grid-template-columns:auto 1fr;gap:1px 6px}
.iv-name h1{font-size:18px;grid-column:2}
.iv-name img{grid-row:1/3;width:32px;height:32px}
.iv-name small{justify-self:start;grid-column:2;font-size:10px;padding:1px 5px;border-radius:4px}
.iv-lang{gap:4px;font-size:14px}
.iv-lang svg,.iv-meta svg,.iv-search svg{width:18px}
.iv-catalog .iv-bag{padding:0 10px;min-height:35px;font-size:14px}
.iv-bag svg{width:19px;margin-right:6px}
.iv-bag span{display:none}
.iv-hero{min-height:150px;border-radius:14px;padding:24px 17px 32px}
.iv-copy{width:68%}
.iv-copy h2{font-size:clamp(21px,5.7vw,27px)}
.iv-copy p{font-size:14px}
.iv-hero img{object-position:74% top}
.iv-dots button:after{width:8px;height:8px}
.iv-meta,.iv-tools{margin:0;gap:10px}
.iv-meta{font-size:13px;min-height:42px;padding:2px 0}
.iv-meta span,.iv-meta button{gap:5px}
.iv-tools{flex-wrap:wrap;padding:12px 0 10px;gap:8px}
.iv-tools nav{gap:6px;width:calc(100% + 8px)}
.iv-tools nav button{font-size:13px;padding:6px 10px;border-radius:8px}
.iv-tools>span{font-size:12px}
.iv-grid{gap:17px 10px}
.iv-photo{aspect-ratio:1.06;border-radius:10px}
.iv-star{font-size:12px;gap:4px;padding:9px 10px 19px}
.iv-star svg{width:14px}
.iv-info{padding:9px 3px 5px}
.iv-category{font-size:10px;letter-spacing:.12em}
.iv-info strong{font-size:15px;margin:2px 0 6px}
.iv-price{font-size:15px;gap:5px}
.iv-detail{margin:5px 0 0;width:100%;justify-content:center;font-size:13px;padding:6px 0}
.iv-catalog footer div{gap:10px 16px;justify-content:center}
}
@media(prefers-reduced-motion:reduce){.iv-catalog *{transition:none!important}}
`;
