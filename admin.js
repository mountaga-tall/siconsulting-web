const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
let state = {content:null,leads:[],documents:[],backups:[]};

const PAGE_EDITORS = {
  home: {path:"accueil.html",fields:[
    ["home.hero.title1","Titre principal — première ligne"],["home.hero.title2","Titre principal — seconde ligne"],["home.hero.lead","Présentation principale"],
    ["home.solutions.lead","Introduction des solutions"],["home.gold.title","Titre — charbon actif"],["home.gold.lead","Texte — charbon actif"],
    ["home.water.title","Titre — traitement de l’eau"],["home.water.lead","Texte — traitement de l’eau"],["home.carbon.lead","Introduction ALCARBON®"],
    ["home.global.title","Titre — accompagnement"],["home.global.lead","Texte — accompagnement"],["home.news.title1","Actualités — première partie"],
    ["home.news.title2","Actualités — seconde partie"],["home.news.lead","Introduction des actualités"]
  ]},
  products: {path:"produits.html",fields:[
    ["solutions.hero.lead","Introduction de la page"],["solutions.carbon.title","Titre ALCARBON®"],["solutions.water.title","Titre HYDRAFFIN®"],
    ["solutions.air.title","Titre air et gaz"],["solutions.food.title","Titre alimentaire et chimie"],
    ["solutions.supply.title","Titre approvisionnement"],["solutions.cta.title","Titre de conclusion"]
  ]},
  incinerator: {path:"incinerateur.html",fields:[["solutions.incinerator.title"���q�^