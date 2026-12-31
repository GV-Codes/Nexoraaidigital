(function(){
var N=window.NexoraGames=window.NexoraGames||{games:{}};
/* compact layout: hide headings and long help text, size boards to the panel height */
var BASE='header,footer,.bottom-note,.instructions,.tip,.note,.info,.divider,.legend,.status:empty{display:none!important}'+
'html{overflow:hidden}body{min-height:0!important;padding:6px!important;margin:0}'+
'.shell,.panel,.side,.game-card,.game-shell{padding:8px!important}.toolbar,.topbar,.topline,.mode-row,.playerline,.status,.message,.progressline,.progress,.tray-title,.tools,.controls,.actions{margin-top:4px!important;margin-bottom:4px!important}'+
'.layout,.app{gap:8px!important}button.action,button.tool,.btn,.mode,select{padding-top:6px!important;padding-bottom:6px!important}.stat{padding:3px 8px!important}';
var CAP=function(sel,used,ratio){return sel+'{width:100%;max-width:max(200px,calc((100vh - '+used+'px)*'+(ratio||1)+'))!important;margin-left:auto!important;margin-right:auto!important}';};
var CSS={
 chess:CAP('.board-wrap',24)+'h1,.subtitle{display:none}.app{align-items:start!important}.move-list{height:60px!important}@media(max-width:760px){.move-list,.section-label{display:none!important}.board-wrap{max-width:max(200px,calc(100vh - 150px))!important}}'+'@media(max-aspect-ratio:1/1){.app{grid-template-columns:1fr!important}.move-list,.section-label{display:none!important}.board-wrap{max-width:max(200px,calc(100vh - 150px))!important}}',
 crossword:CAP('.board-shell',150)+'.clue-list{max-height:90px!important}.panel-title{display:none}#currentClue{min-height:0!important}'+'@media(max-aspect-ratio:1/1){.layout{grid-template-columns:1fr!important}.clue-list{display:none!important}.board-shell{max-width:max(200px,calc(100vh - 230px))!important}}',
 tictactoe:CAP('.board',190)+'.side .side-title:last-of-type{display:none}@media(max-width:700px){.board{max-width:max(200px,calc(100vh - 330px))!important}}'+'@media(max-aspect-ratio:1/1){.app{grid-template-columns:1fr!important}.side-title,.score .label{display:none!important}.mode-options{margin-bottom:6px!important}.score{padding:2px!important}.score .symbol,.score .number{display:inline;font-size:16px!important;margin:0 4px}.board{max-width:max(200px,calc(100vh - 230px))!important}}',
 solitaire:'.column{min-height:120px!important}',
 blocks:CAP('.board-wrap',270)+'.piece{min-height:64px!important}',
 sudoku:CAP('.board-frame',320)+'.side{display:none!important}.layout{grid-template-columns:1fr!important}#board{aspect-ratio:1;grid-template-rows:repeat(9,minmax(0,1fr))!important}#board>*{aspect-ratio:auto!important;min-width:0;min-height:0;padding:0!important;line-height:1;font-size:max(13px,calc((100vh - 320px)/17))!important}',
 connect4:CAP('.board-wrap',190,1.15),
 memory:CAP('.board-wrap',150)
};
function fit(box,f){
  var d=f.contentDocument,bw=box.clientWidth,bh=box.clientHeight;
  if(!d||!d.body||!bw||!bh)return;
  d.body.style.marginTop='0';
  var w,h,need;
  for(var k=1;k<=3.2;k+=0.08){
    w=Math.round(bw*k);h=Math.round(bh*k);
    f.style.width=w+'px';f.style.height=h+'px';
    need=d.body.offsetHeight;
    if(need<=h&&d.documentElement.scrollWidth<=w)break;
  }
  var s=Math.min(bw/w,bh/need);
  f.style.transform='scale('+s+')';
  f.style.left=Math.max(0,(bw-w*s)/2)+'px';
  d.body.style.marginTop=Math.max(0,(h-need)/2)+'px';
}
N.add=function(id,html){
  N.games[id]=function(box){
    var f=document.createElement('iframe'),ro,timer;
    f.className='ngframe';f.title=id;
    function later(){clearTimeout(timer);timer=setTimeout(function(){fit(box,f);},60);}
    f.onload=function(){
      fit(box,f);
      if(window.ResizeObserver){if(ro)ro.disconnect();ro=new ResizeObserver(later);ro.observe(box);ro.observe(f.contentDocument.body);}
    };
    function load(){f.srcdoc=html.replace('</head>',function(){return '<style>'+BASE+(CSS[id]||'')+'</style></head>';});}
    box.appendChild(f);load();
    return {reset:load,destroy:function(){clearTimeout(timer);if(ro)ro.disconnect();f.remove();}};
  };
};
})();
