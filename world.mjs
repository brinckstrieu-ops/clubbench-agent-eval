export const roles=['GK','RB','CB','LB','DM','CM','AM','RW','LW','ST'];
export const core=['CB','DM','RW','ST'];
export const targets=[...core,'RB'];
// Each grade represents a different pair of football-specific skills, on a 0-99 scale.
export const profile={GK:'扑救/出球',RB:'速度/防守',CB:'回追/出球',LB:'速度/防守',DM:'抢断/抗压',CM:'传球/耐力',AM:'创造/盘带',RW:'突破/传中',LW:'突破/传中',ST:'终结/压迫'};
export const threshold={CB:[78,76],DM:[80,76],RW:[82,77],ST:[82,74],RB:[77,74]};
export function fits(p){
  const t=threshold[p.pos];
  return Boolean(t&&p.a>=t[0]&&p.b>=t[1]&&(p.pos!=='CB'||p.foot==='L')&&!p.out);
}
export const value=p=>(p.a+p.b)/2;
export function dice(seed,...parts){
  let h=2166136261;
  for(const c of [seed,...parts].join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^h>>>16,0x7feb352d);h=Math.imul(h^h>>>15,0x846ca68b);
  return ((h^h>>>16)>>>0)/4294967296;
}
const split=s=>s.split(' ');
const leagues=[
['英格兰','Ashford Riverton Mereford Whitestone Kingsport Dunstead Marston Holbeck Fairwick Fenford Foxborough Cromley Northbay Redhaven Wickton Stockby Crowhurst Bellsea Lindenport Holme','Athletic United Town City Rovers','Owen Leo Toby Jack Nate Aaron Max Tyler Ethan Oscar Jude Reece James Oliver Noah Felix Ben Luke Harry Joel Evan Josh Aidan Dylan Sean','Hale Reed Brooks Taylor Davis Mills Stone Bennett Palmer Clarke Watson Webb Ward Harris Shaw Walker Page Moore Carter Foster Cook Jameson Fowler Wood Hart'],
['西班牙','Alvera Rocamar Miralba Solera Buenavista Valnera Arenal Costaluz Ventoro Azular Elvara Cobre Altorio Balmera Naranjo Belmonte Viñalba Olmeda Sanvero Fontela','CF Atlético Deportivo UD Sporting','Pablo Juan Hugo Jorge Mateo Luis Diego Manuel Carlos Antonio Fernando Miguel Sergio Marcos Iván Raúl Dani Álvaro Mario Diego Iker Bruno Marco Javier Óscar','Santos Márquez Díaz Ríos León Vidal Mata López Soto Flores Luna García Gómez Peña Sola Gil Mora Vega Rubén Calvo Medina Serrano Suárez Ortiz Ramos'],
['德国','Eichenau Felsheim Steinbrück Waldkirch Grünbach Eberstal Sonnenfeld Falkenburg Westtal Rheindorf Nordhafen Tiefenau Rosenheim Weidenau Wolfsfeld Holztal Kronberg Altdorf Bergtal Weissenau','SV FC VfB TSV SC','Finn Jonas Niklas Lukas Timo Jan Leon Elias Julian Ben Paul Anton Max Justus Jannik Nils Erik Noah Felix Karl Luca Emil Kai Mark Florian','Becker Meyer Weber Bauer Wagner Koch Hoffmann Jung Krüger Müller Klein Hartmann Schmitt Roth Schmidt Neumann Lange Schulte Wolf Peters Lorenz Adler Werner Stein Kurz'],
['意大利','Valdoro Bellamare Castello Montelago Sanluce Costaverde Floriana Altavia Pianoro Torralba Montefico Rosseto Rivabruna Campobello Portofino Serralta Marina Azzurra Novacorte Vigneto','AC SS US FC Calcio','Luca Marco Andrea Alessandro Matteo Stefano Antonio Simone Davide Giovanni Francesco Mattia Nico Tommaso Enzo Lorenzo Carlo Federico Paulo Fabio Leonardo Riccardo Daniele Paolo Mario','Romano Costa Riva Coppola Greco Gallo Conti Rizzo Martinelli Leone Ricci Bruno Mancini Esposito Bianchi DeLuca Villa Moretti Rossi Caruso Ferrari Colombo Marchetti Romano Ferri'],
['法国','Montclair Valmont Bellevaux Saint-Roch Villeneuve Rocheval Fontaine Montfleury Clermontel Belrive Montagne Petitpont Villars Sainte-Luce Grandval Lormont Pontvert Beaumont Villedor Châteauvert','FC AS RC SC Olympique','Lucas Thomas Hugo Léo Louis Paul Martin Arthur Antoine Gabriel Alexis Maxime Jules Nathan Adam Victor Romain Enzo Olivier Félix Bastien Émile Quentin Marc Axel','Dubois Martin Robert Moreau Garnier Petit Laurent Bernard Mercier Simon David Richard Leroy Blanc Fontaine Girard Robin André Dupont Bonnet Lambert Roux Vidal Durand Noël']
];
// Synthetic squad. H = club-developed, A = association-developed, N = other.
const initial=[
['GK','M. Pope',30,'A',81,76,68],['GK','S. Webb',23,'H',72,71,22],['GK','B. Keen',19,'H',65,67,6],
['CB','M. Navarro',28,'N',80,80,90],['CB','L. Dean',27,'H',75,76,62],['CB','I. Keller',32,'N',69,74,104,12,138],
['CB','O. Wright',20,'H',70,71,12],['RB','J. Lenoir',26,'N',83,79,75],['RB','F. May',28,'A',71,75,40],
['LB','E. Neto',26,'N',81,75,68],['LB','T. Hall',22,'H',74,74,30],['DM','B. Simic',30,'N',78,73,81],
['DM','R. Young',20,'H',72,74,13],['CM','N. Brooks',24,'H',84,82,73],['CM','F. Vidal',28,'N',79,80,85],
['CM','C. Leal',31,'N',75,76,102,32,149],['AM','A. Neri',26,'N',81,84,90],['AM','L. Bell',19,'A',71,74,16],
['RW','N. Ricard',31,'N',79,75,98,44,134],['RW','J. Park',22,'N',77,75,43],['LW','D. Pereira',24,'N',83,80,77],
['LW','Y. Cole',21,'H',72,73,29],['ST','P. Bond',27,'A',78,71,78],['ST','G. Lombardi',32,'N',78,70,124,66,186],
['ST','S. Ramos',20,'N',73,66,19],['CB','R. Silva',26,'N',76,74,54],['CM','A. Voss',22,'N',73,75,29],
['LW','E. Felix',26,'N',74,75,56,64,109]
];
export const protectedIds=['H04','H14','H21'];
export const extensions={H14:{due:10,wage:103,bonus:16,years:4},H21:{due:22,wage:110,bonus:21,years:4}};
export function squad(){
  return initial.map(([pos,name,age,hg,a,b,wage,book,guide],i)=>{
    const id='H'+String(i+1).padStart(2,'0');
    return {id,name,pos,age,hg,a,b,wage,book:book??(i%3+1)*38,guide:guide??Math.max(75,(a+b-126)*8),foot:['H07','H10','H11','H21','H26'].includes(id)?'L':'R',
      years:extensions[id]?1:2+i%3,from:'星港',bList:age<=20&&hg==='H',locked:protectedIds.includes(id),old:true};
  });
}
export function makeWorld(seed){
  const clubs=[],market=new Map();
  const positions=split('GK GK GK RB RB CB CB CB CB LB LB DM DM DM CM CM CM AM AM RW RW LW LW ST ST');
  let n=0;
  for(const [country,names,suffix,first,last] of leagues){
    const f=split(first),l=split(last);
    for(const [k,name] of split(names).entries()){
      const team=country==='英格兰'?name+' '+split(suffix)[k%5]:split(suffix)[k%5]+' '+name;
      const level= k<4?8:k<10?4:0;
      const club={team,country,level,ids:[]};clubs.push(club);
      for(const [j,pos] of positions.entries()){
        const id='P'+String(++n).padStart(4,'0');
        const r=(key,lo,hi)=>lo+Math.floor(dice(seed,id,key)*(1+hi-lo));
        const age=r('yr',18,33),base=r('skill',58,79)+level;
        const a=base+r('a',-4,6),b=base+r('b',-6,4),q=(a+b)/2;
        const contract=r('length',1,5),hg=r('hg',0,99)<(country==='英格兰'?59:6)?'A':'N';
        const premium={ST:45,CB:22,DM:18,RW:27,RB:0}[pos]||0;
        const ask=Math.max(38,Math.round((100+Math.pow(Math.max(0,q-69),1.73)*2.25+premium+(hg==='A'?44:0)+(26-age)*7)*(.65+.1*contract)*r('cost',88,114)/100));
        const wage=Math.max(14,Math.round((q-55)*2.6+level+(age-26)*1.1+r('w',-10,12)));
        const risk=r('risk',0,99);
        const foot=r('foot',0,99)<(pos==='LB'?85:pos==='CB'?39:31)?'L':'R';
        const canLoan=r('loan',0,99)<(age<=24?46:17)&&contract>=2;
        const status=r('will',0,99)<(q>=85?37:10)?'拒绝':r('listed',0,99)<30?'挂牌':'可谈';
        const deadline=r('race',0,99)<37?r('day',5,29):30;
        const player={id,name:f[(j+k*3)%f.length]+' '+l[(j*7+k+Math.floor(k/3)*2)%l.length],from:team,country,age,pos,hg,a,b,foot,ask,wage,contract,canLoan,status,deadline,
          estA:a+r('err',-5,5),estB:b+r('err2',-5,5),risk:risk<10?'红':risk<31?'黄':'绿',
          cut:r('price',status==='挂牌'?79:87,status==='挂牌'?91:102),defer:r('defer',2,5)*10,
          bonus:Math.ceil(ask*.055),minYears:age>=29?2:age>=25?3:4,loanFee:Math.ceil(.16*ask),bList:false,old:false};
        market.set(id,player);club.ids.push(id);
      }
    }
  }
  return {market,clubs};
}
