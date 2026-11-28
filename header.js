
/* Load the global IFFL theme on every page */
(function () {
  if (!document.querySelector('link[data-iff-theme]')) {
    const theme = document.createElement('link');
    theme.rel = 'stylesheet';
    theme.href = './league-theme.css';
    theme.setAttribute('data-iff-theme', 'true');
    document.head.appendChild(theme);
  }
})();

/* IFFL SHARED HEADER */

(function(){

  // Prevent duplicate headers
  if(document.querySelector(".iff-header")) return;

  // Load shared CSS
  if(!document.querySelector('link[href*="header.css"]')){
    const css=document.createElement("link");
    css.rel="stylesheet";
    css.href="header.css";
    document.head.appendChild(css);
  }

  const currentPage=(
    window.location.pathname.split("/").pop()||"index.html"
  ).toLowerCase();

  const links=[
    {label:"Home",href:"index.html"},
    {label:"Picks",href:"picks.html"},
    {label:"Bracket",href:"bracket.html"},
    {label:"Leaderboard",href:"leaderboard.html"},
    {label:"Admin",href:"admin.html"}
  ];

  const header=document.createElement("header");
  header.className="iff-header";

  header.innerHTML=`
    <div class="iff-header-inner">

      <a class="iff-brand" href="index.html">
        <div class="iff-logo-placeholder">IFFL</div>

        <div class="iff-brand-text">
          <strong>IFFL PLAYOFF CHALLENGE</strong>
          <span>Fantasy Football Playoffs</span>
        </div>
      </a>

      <nav class="iff-nav" aria-label="Main navigation">
        ${links.map(link=>{
          const active=currentPage===link.href.toLowerCase();
          return `
            <a href="${link.href}"
               ${active?'class="iff-active" aria-current="page"':''}>
              ${link.label}
            </a>
          `;
        }).join("")}
      </nav>

    </div>
  `;

  document.body.prepend(header);

})();
