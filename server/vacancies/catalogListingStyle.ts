/**
 * B569: styles of the catalog list page, values taken from mockup 08
 * (08-vacancies.html) on the catalog's own tokens. Folding hides rows only
 * when the page script has run, so the table is complete without it.
 */
export const LISTING_STYLE = `
.lv-main{display:block}
.lv-main .ps-btn{min-height:44px;padding:0 18px;font-size:14px}
.lv-main .ps-btn.is-lg{min-height:52px;padding:0 24px;font-size:16px}
.lv-crumbs{display:flex;flex-wrap:wrap;gap:6px;font-size:13px;color:var(--ps-mute);padding-top:24px}
.lv-crumbs a:hover{color:var(--ps-ink)}
.lv-crumbs span[aria-hidden]{opacity:.6}
.lv-phero{padding:40px 0 24px}
.lv-phero h1{font-size:clamp(30px,3.4vw,44px);line-height:1.08;letter-spacing:-.03em;margin-top:16px;max-width:24ch;text-wrap:balance}
.lv-phero .cat-search{margin:32px 0 0}
.lv-facts{display:flex;flex-wrap:wrap;gap:6px 24px;font-size:16px;color:var(--ps-soft);margin-top:16px}
.lv-facts b{color:var(--ps-ink);font-variant-numeric:proportional-nums}
.lv-alert{color:var(--ps-blue);font-weight:600;display:inline-flex;align-items:center;gap:6px;min-height:auto}
.lv-grid{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:40px;align-items:start;padding-bottom:64px}
.lv-card{background:var(--ps-surface);border:1px solid var(--ps-line);border-radius:16px}
.lv-link{color:var(--ps-blue);font-weight:600;display:inline-flex;align-items:center;gap:6px;min-height:44px}
.lv-ic{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.lv-sec{padding:80px 0;border-top:1px solid var(--ps-line)}
.lv-prose{max-width:72ch;display:grid;gap:12px;font-size:16px;color:var(--ps-soft)}
.lv-prose h2{color:var(--ps-ink)}
.lv-prose h3{font-size:16px;color:var(--ps-ink);margin-top:8px}
.lv-intro-sal{list-style:none;padding:0;display:grid;gap:4px}
.lv-intro-sal b{color:var(--ps-ink);font-variant-numeric:tabular-nums}
.lv-facets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.lv-facets .lv-card{padding:20px}
.lv-facets h2{font-size:16px;margin-bottom:8px}
.lv-facet{list-style:none;padding:0;display:grid}
.lv-facet a{display:flex;justify-content:space-between;gap:12px;align-items:center;min-height:40px;font-size:16px;border-bottom:1px solid var(--ps-line)}
.lv-facet li:last-child a{border-bottom:0}
.lv-facet a:hover{color:var(--ps-blue)}
.lv-facet span{color:var(--ps-mute);font-size:14px;font-variant-numeric:proportional-nums}
.lv-prep{display:grid}
.lv-prep .lv-link{width:fit-content}
.lv-sh{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:64px;margin-bottom:48px;align-items:end}
.lv-sh h2{font-size:clamp(28px,3.2vw,40px);line-height:1.12;margin-top:12px}
.lv-faq{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 56px}
.lv-q{border-top:1px solid var(--ps-line)}
.lv-q summary{cursor:pointer;font-weight:600;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:56px;padding:12px 0}
.lv-q summary::-webkit-details-marker{display:none}
.lv-q summary::after{content:"";flex:none;width:10px;height:10px;margin-right:4px;border-right:1.8px solid var(--ps-mute);border-bottom:1.8px solid var(--ps-mute);transform:rotate(45deg) translate(-3px,-3px);transition:transform .18s}
.lv-q[open] summary::after{transform:rotate(225deg) translate(-2px,-2px)}
.lv-a{padding:0 0 20px;color:var(--ps-soft);font-size:16px;max-width:68ch}
.lv-a a{color:var(--ps-blue);font-weight:600}
.lv-fold-more{margin-top:16px}
.fx{display:none!important}
@media (min-width:761px){.fx-m{display:revert!important}.lv-fold-more.m-only{display:none}}
@media (max-width:1080px){.lv-grid{grid-template-columns:minmax(0,1fr)}.lv-facets{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:760px){
.lv-crumbs{padding-top:16px}
.lv-hm{display:none!important}
.lv-sec{padding:28px 0}
.lv-sh>p{display:none}
.lv-facets{grid-template-columns:minmax(0,1fr)}
.lv-sh,.lv-faq{grid-template-columns:minmax(0,1fr)}
}
.ps .fit{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid transparent;border-radius:10px;background:var(--ps-blue-soft);color:var(--ps-blue);font:600 14px/1 var(--ps-font);white-space:nowrap;cursor:pointer;transition:background-color .18s,color .18s}
.ps .fit i{display:grid;place-items:center;width:28px;height:28px;border-radius:7px;background:var(--ps-surface);border:1.5px dashed var(--ps-blue);font-style:normal;font-weight:650;font-size:16px;color:var(--ps-blue);transition:border-color .18s}
.ps .fit:hover{background:var(--ps-blue);color:var(--ps-surface)}
.ps .fit:hover i{border-color:transparent}
.ps .fit:active{transform:translateY(1px)}
.ps .fit:focus-visible{outline:2px solid var(--ps-blue);outline-offset:2px}
.ps .fit svg{width:20px;height:20px;flex:none}
.mt-back{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:24px;background:oklch(20% .02 260/.5);overflow:auto}
.mt-back[hidden]{display:none}
.mt-dlg{position:relative;display:grid;grid-template-columns:340px minmax(0,1fr);width:min(860px,100%);background:var(--ps-surface);border-radius:16px;overflow:hidden;box-shadow:0 24px 64px -16px oklch(20% .02 260/.4);color:var(--ps-ink);font:400 16px/1.5 var(--ps-font)}
.mt-x{position:absolute;right:12px;top:12px;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:10px;background:transparent;color:var(--ps-soft);cursor:pointer}
.mt-x:hover{background:var(--ps-bg-2);color:var(--ps-ink)}
.mt-job{padding:32px 28px;background:var(--ps-blue-soft);display:flex;flex-direction:column}
.mt-job b{display:block;font-size:19px;font-weight:600;line-height:1.3;letter-spacing:-.015em;overflow-wrap:anywhere}
.mt-job .m{margin-top:6px;font-size:14px;color:var(--ps-soft)}
.mt-job .s{margin-top:4px;font-size:14px;font-weight:600}
.mt-big{margin-top:auto;padding-top:28px;font-size:16px;font-weight:600;color:var(--ps-blue)}
.mt-big span{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:52px;line-height:1;font-weight:650;letter-spacing:-.03em}
.mt-big i{display:grid;place-items:center;width:84px;height:72px;border:2px dashed var(--ps-blue);border-radius:14px;background:var(--ps-surface);font-style:normal}
.mt-job .w{margin-top:18px;font-size:14px;color:var(--ps-soft)}
.mt-form{padding:32px 36px 24px;min-width:0}
.mt-form h2{margin:0;padding-right:40px;font-size:26px;font-weight:600;line-height:1.2;letter-spacing:-.025em}
.mt-form .sub{margin:8px 0 18px;font-size:15px;color:var(--ps-soft)}
.mt-f{display:grid;gap:6px;margin-bottom:14px}
.mt-f .h{display:flex;justify-content:space-between;align-items:center}
.mt-f label{font-size:14px;font-weight:600}
.mt-f .in{position:relative}
.mt-f input{box-sizing:border-box;width:100%;height:48px;padding:0 15px;border:1px solid var(--ps-line-2);border-radius:10px;background:var(--ps-surface);color:var(--ps-ink);font:400 16px var(--ps-font)}
.mt-f input::placeholder{color:var(--ps-mute)}
.mt-f input:focus{outline:2px solid var(--ps-blue);outline-offset:1px}
.mt-f .eye{position:absolute;right:2px;top:2px;width:44px;height:44px;display:grid;place-items:center;border:0;background:none;color:var(--ps-soft);cursor:pointer}
.mt-f .e{display:none;margin:0;font-size:13px;color:oklch(50% .19 27)}
.mt-dlg.err .e{display:block}.mt-dlg.err .mt-f.bad input{border-color:oklch(50% .19 27)}
.mt-c{display:grid;grid-template-columns:20px minmax(0,1fr);gap:12px;padding:6px 0;font-size:13px;line-height:1.45;color:var(--ps-soft);cursor:pointer}
.mt-c input{width:20px;height:20px;margin:0;accent-color:var(--ps-blue)}
.mt-c a,.mt-form .lk{color:var(--ps-blue);font-weight:600;text-decoration:none}
.mt-go{width:100%;min-height:52px;margin-top:12px;border:0;border-radius:10px;background:var(--ps-blue);color:var(--ps-surface);font:600 16px var(--ps-font);cursor:pointer}
.mt-go:hover{background:var(--ps-blue-hover)}
.mt-alt{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:6px;font-size:14px;color:var(--ps-soft)}
.mt-form .lk{min-height:44px;padding:0;border:0;background:none;font:600 14px var(--ps-font);cursor:pointer;display:inline-flex;align-items:center}
.mt-dlg.login .reg,.mt-dlg:not(.login) .log{display:none}
@media(max-width:760px){
.mt-back{padding:0;place-items:end stretch}
.mt-dlg{grid-template-columns:minmax(0,1fr);width:100%;border-radius:16px 16px 0 0}
.mt-job{padding:20px 64px 16px 16px;display:grid;grid-template-columns:minmax(0,1fr)}
.mt-job b{font-size:16px}.mt-job .m{margin-top:2px;font-size:13px}
.mt-big{margin:0;padding-top:10px;display:flex;align-items:center;gap:8px;font-size:16px}
.mt-big span{margin:0;font-size:26px;gap:6px}.mt-big i{width:44px;height:38px;border-radius:9px;border-width:1.5px}
.mt-job .w{display:none}
.mt-form{padding:18px 16px calc(12px + env(safe-area-inset-bottom))}
.mt-form h2{font-size:22px;padding:0}.mt-form .sub{margin:4px 0 14px;font-size:14px}
.mt-c{padding:8px 0}
}
@media(prefers-reduced-motion:reduce){.ps *{transition:none!important}}
.mt-x{z-index:1}
@media(min-width:761px){.ps .hm .card-h.k .n{margin-left:auto}.ps .hm .card-h.k .sp{margin-left:0}}
.ps .lv-grid.k{display:block;padding-bottom:64px}
.ps .jl{border:1px solid var(--ps-line);border-radius:16px;background:var(--ps-surface);overflow:hidden}
.ps .more{display:flex;justify-content:center;margin-top:16px}
.ps .more .ps-btn{min-width:220px;min-height:52px;font-size:16px}
.ps .more .ps-btn[disabled]{opacity:1;color:var(--ps-mute);background:var(--ps-bg-2)}
.ps .sk{height:18px;border-radius:6px;background:var(--ps-bg-2)}.ps .sk.s{height:14px;margin-top:8px}.ps .sk.bt{width:183px;height:44px;border-radius:10px}
.ps .er{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:16px;padding:16px 24px;border:1px solid var(--ps-line-2);border-radius:16px;background:var(--ps-surface)}
.ps .er b{font-weight:600}.ps .er p{font-size:15px;color:var(--ps-soft)}
.ps .al{display:flex;justify-content:space-between;align-items:center;gap:20px 40px;margin-top:40px;padding:28px 32px;border-radius:16px;background:oklch(17% .02 258);color:oklch(97% .008 255)}
.ps .al b{font-size:24px;font-weight:600;line-height:1.25;letter-spacing:-.025em}.ps .al p{margin-top:6px;color:oklch(80% .02 255)}
.ps .al .ps-btn{flex:none;min-height:52px;font-size:16px;padding:0 24px}
.ps .sa{margin-top:40px}.ps .sa h2{font-size:24px}
.ps .sg3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px;margin-top:8px;padding-top:20px;border-top:1px solid var(--ps-line-2)}.ps .sa.two .sg3{grid-template-columns:repeat(2,minmax(0,1fr))}
.ps .sg3>div{display:flex;flex-direction:column;align-items:flex-start}
.ps .sa h3{font-size:16px;line-height:22px;font-weight:600}
.ps .sa .big{margin:14px 0 0;font-size:32px;line-height:38px;font-weight:650;letter-spacing:-.02em;color:var(--ps-ink)}.ps .sa .big small{font-size:16px;font-weight:400;letter-spacing:0;color:var(--ps-soft);white-space:nowrap}
.ps .sa .half{margin:4px 0 0;font-size:15px;line-height:22px;color:var(--ps-soft)}.ps .sa .nb{white-space:nowrap}
.ps .sa .lv-link{display:inline-flex;align-items:center;min-height:44px;margin-top:4px;font-size:15px}
.ps .sa ul{list-style:none;width:100%;margin:8px 0 0;padding:0}
.ps .sa li{position:relative;border-bottom:1px solid var(--ps-line)}
.ps .sa li>progress{display:block;min-height:0;padding:0;position:absolute;left:0;bottom:-2px;width:100%;height:3px;border:0;background:transparent;appearance:none;-webkit-appearance:none}
.ps .sa li progress::-webkit-progress-bar{background:transparent}
.ps .sa li progress::-webkit-progress-value{border-radius:2px;background:var(--ps-blue)}
.ps .sa li progress::-moz-progress-bar{border-radius:2px;background:var(--ps-blue)}
@media(min-width:761px){.ps h2.nx.nx0{padding-left:0}}
.ps .sa li>*{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:44px;padding:8px 0;font-size:15px;line-height:22px;color:var(--ps-ink)}
.ps .sa li span{min-width:0;overflow-wrap:anywhere}.ps .sa li b{flex:none;font-weight:600;font-variant-numeric:tabular-nums}
.ps .sa li a:hover span{color:var(--ps-blue)}.ps .sa li a:focus-visible{outline:2px solid var(--ps-blue);outline-offset:2px;border-radius:4px}
.ps .sa .n{margin:auto 0 0;padding-top:12px;font-size:14px;line-height:20px;color:var(--ps-mute)}
.ps .ps-btn.is-go{background:var(--ps-blue);border-color:var(--ps-blue);color:oklch(98% .01 256)}
.ps .em{padding-top:40px;padding-bottom:24px}.ps .em h1{font-size:clamp(30px,3.4vw,44px);line-height:1.1;letter-spacing:-.03em}.ps .em>p{margin:14px 0 0;font-size:17px;color:var(--ps-soft);max-width:60ch}
.ps .em .al{margin-top:28px}.ps h2.nx{font-size:24px;margin:40px 0 16px}
.ps .fb{padding:20px;border-radius:16px;background:var(--ps-blue-soft)}
.ps .fb h2{font-size:19px;line-height:1.3}.ps .fb p{margin:8px 0 16px;font-size:15px;color:var(--ps-soft)}
.ps .fb .fit{width:100%;min-height:56px;font-size:17px;background:var(--ps-blue);color:var(--ps-surface)}
.ps .fb .fit i{width:36px;height:36px;font-size:20px;border-color:transparent}
.ps .fb .fit:hover{background:var(--ps-blue-hover)}
.ps .fb.mo{display:none}
@media(max-width:900px){.ps .fb.mo{display:block;margin-top:20px}.ps .cat-side .fb{display:none}}
@media(max-width:760px){
.ps .lv-grid.k{padding-left:0;padding-right:0;padding-bottom:40px}
.ps .jl{border-radius:0;border-left:0;border-right:0}
.ps .more,.ps .sa,.ps .er{margin-left:16px;margin-right:16px}.ps .more .ps-btn{width:100%}
.ps .er{display:grid}
.ps .al{display:grid;margin:24px 16px 0;padding:20px}.ps .al b{font-size:20px}.ps .al .ps-btn{width:100%}
.ps .sg3,.ps .sa.two .sg3{grid-template-columns:minmax(0,1fr);gap:28px}.ps .sa .big{font-size:28px;line-height:34px}
.ps .em{padding-top:24px;padding-bottom:24px}.ps .em .al{margin-left:0;margin-right:0}
.ps .lv-main{padding-bottom:0}
}
.ps .jt{width:100%;table-layout:fixed;border-collapse:collapse;font-size:15px;line-height:22px;text-align:left}
.ps .jt .k2{width:190px}.ps .jt .k3{width:136px}.ps .jt .k4{width:124px}.ps .jt .k5{width:163px}.ps .jt .k6{width:203px}
.ps .jt thead th{height:44px;padding:0 16px 0 0;font-size:14px;font-weight:600;color:var(--ps-soft);background:var(--ps-bg-2);vertical-align:middle;white-space:nowrap}
.ps .jt thead .c1,.ps .jt td.c1{padding-left:20px}
.ps .jt td{height:77px;padding:16px 16px 16px 0;vertical-align:middle;overflow-wrap:break-word;color:var(--ps-ink)}
.ps .jt td.c6{padding-right:20px}
.ps .jt tbody tr+tr td{border-top:1px solid var(--ps-line)}
.ps .jt tbody tr{transition:background-color .18s}.ps .jt tbody tr:not(.skr):hover{background:oklch(98% .006 250)}
.ps .jt h3{text-wrap:balance;font-size:16px;line-height:22px;font-weight:600;letter-spacing:-.01em}
.ps .jt h3 a{display:inline-block;padding:8px 0;margin:-8px 0}.ps .jt h3 a:hover{color:var(--ps-blue)}
.ps .jt td i{display:none;font-style:normal}
.ps .jt td b{display:block;font-weight:600}.ps .jt .pl,.ps .jt .nb{display:inline-block;white-space:nowrap}.ps .jt .pl{white-space:normal}.ps .jt td small{display:block;font-size:14px;line-height:20px;color:var(--ps-soft)}
.ps .jt .no{color:var(--ps-mute)}
@media(max-width:1099px){
.ps .jt,.ps .jt tbody,.ps .jt tr{display:block}.ps .jt thead,.ps .jt colgroup{display:none}
.ps .jt tr{padding:16px}.ps .jt tbody tr+tr{border-top:1px solid var(--ps-line)}.ps .jt tbody tr+tr td{border:0}
.ps .jt td,.ps .jt td.c1,.ps .jt td.c6{display:block;height:auto;padding:0}
.ps .jt td.c2,.ps .jt td.c3,.ps .jt td.c4,.ps .jt td.c5{display:grid;grid-template-columns:80px minmax(0,1fr);gap:0 12px;margin-top:4px}.ps .jt td.c2{margin-top:10px}
.ps .jt td i{display:block;font-size:14px;color:var(--ps-mute)}
.ps .jt td b,.ps .jt td small{display:inline;font-size:15px}
.ps .jt td.c6{margin-top:14px}
.ps .jt .skr td.c2,.ps .jt .skr td.c3,.ps .jt .skr td.c4,.ps .jt .skr td.c5{display:block;max-width:280px}
}
.ps .cat-search.k5f{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) 184px 160px auto}
.ps .k5f .cat-in::placeholder{color:var(--ps-mute);opacity:1;font-weight:400}
.ps .fm{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px;width:100%;padding:0;border:0;background:none;font:500 16px/24px var(--ps-font);color:var(--ps-ink);text-align:left;cursor:pointer}
.ps .fm::after{content:"";position:absolute;inset:0;border-radius:10px}
.ps .fm:focus{outline:0}.ps .fm:focus-visible::after{outline:2px solid var(--ps-blue);outline-offset:-2px}
.ps .fm svg,.ps .flt svg{flex:none;color:var(--ps-soft);transition:transform .18s}
.ps .fm[aria-expanded=true] svg,.ps .flt[aria-expanded=true] svg{transform:rotate(180deg)}
.ps .fl .cat-ac li{min-height:44px;font-size:15px}.ps .fl .cat-ac{border-color:var(--ps-line-2)}
.ps .fl .cat-ac li svg{color:var(--ps-blue);visibility:hidden}.ps .fl .cat-ac li[aria-selected=true]{font-weight:600;background:var(--ps-blue-soft)}.ps .fl .cat-ac li[aria-selected=true] svg{visibility:visible}
.ps .flt,.ps .fp{display:none}
@media(min-width:761px) and (max-width:1099px){.ps .cat-search.k5f{grid-template-columns:repeat(6,minmax(0,1fr))}.ps .k5f .f1,.ps .k5f .f2{grid-column:span 3}.ps .k5f .f3,.ps .k5f .f4,.ps .k5f>.ps-btn{grid-column:span 2}.ps .k5f .f3{border-left:0}}
@media(max-width:760px){
.ps .cat-search.k5f{grid-template-columns:minmax(0,1fr)}
.ps .k5f>.f3,.ps .k5f>.f4{display:none}
.ps .flt{display:flex;align-items:center;gap:12px;min-height:52px;padding:0 14px;border:0;border-top:1px solid var(--ps-line);background:none;font:600 16px/22px var(--ps-font);color:var(--ps-ink);text-align:left;cursor:pointer}
.ps .flt:focus-visible{outline:2px solid var(--ps-blue);outline-offset:-2px;border-radius:10px}
.ps .flt .v{flex:1;min-width:0;text-align:right;font-size:15px;font-weight:400;color:var(--ps-soft)}
.ps .fp:not([hidden]){display:grid;gap:8px;margin-top:-8px}
.ps .fp .cat-fld{border:0}
.ps .fp fieldset{border:0;margin:0;padding:6px 14px 10px;min-width:0}.ps .fp legend{padding:0;font-size:13px;font-weight:600;color:var(--ps-mute)}
.ps .fp .sg{display:grid;grid-template-columns:1fr 1.35fr 1.1fr .95fr;gap:6px;margin-top:8px}
.ps .fp .sg label{position:relative;display:grid;place-items:center;min-height:44px;border:1px solid var(--ps-line-2);border-radius:10px;font-size:14px;font-weight:500;color:var(--ps-ink);cursor:pointer}
.ps .fp .sg input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.ps .fp .sg label:has(:checked){border-color:var(--ps-blue);background:var(--ps-blue-soft);color:var(--ps-blue);font-weight:600}
.ps .fp .sg label:has(:focus-visible){outline:2px solid var(--ps-blue);outline-offset:2px}
}
@media(max-width:760px){.ps .lv-grid.k h2.nx.ps-wrap{padding-left:16px!important}}
`;
