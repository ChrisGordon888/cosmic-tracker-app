export type Metric={key:string|number|null;label?:string;attempts:number;starts:number;plays:number;seconds:number;completed:number;durationKnown:number;skips:number;replays:number;sessions:number};
export type ListeningReport={rangeDays:number;asOf:string;coverage:string;collectionEnabled:boolean;total:Metric[];songs:Metric[];worlds:Metric[];realms:Metric[];sources:Metric[];kinds:Metric[];daysSeries?:Metric[];transitions:{from:string;to:string;count:number}[]};
export const milestones={plays:[10,25,50,100,250,500,1000],hours:[1,5,10,25,50,100],sessions:[5,10,25,50,100,250]};
export function milestone(value:number,steps:readonly number[]){const next=steps.find(step=>step>value);return {next:next??null,progress:next?Math.min(1,Math.max(0,value/next)):1};}
export function ranked(rows:Metric[],field:'plays'|'seconds'='plays'){return [...rows].filter(row=>row[field]>0).sort((a,b)=>b[field]-a[field]||b.seconds-a.seconds||String(a.key).localeCompare(String(b.key)));}
export function revenueScenario(streams:string,rate:string):number|null{
 if(!/^\d+$/.test(streams.trim())||!/^\d+(\.\d+)?$/.test(rate.trim()))return null;
 const count=Number(streams),assumption=Number(rate),result=count*assumption;
 return Number.isSafeInteger(count)&&count<=1e12&&Number.isFinite(result)&&result<=1e12?result:null;
}
export type Goal={name:string;metric:'plays'|'hours'|'sessions';target:number;days:number};
export function validGoal(value:unknown,days:number):value is Goal{
 if(!value||typeof value!=='object')return false;const g=value as Goal;
 return typeof g.name==='string'&&g.name.trim().length>0&&g.name.length<=80&&['plays','hours','sessions'].includes(g.metric)&&[7,30,90].includes(days)&&g.days===days&&Number.isFinite(g.target)&&g.target>0&&g.target<=1e9&&(g.metric==='hours'||Number.isInteger(g.target));
}
export function goalProgress(goal:Goal,total:Metric|undefined){const current=goal.metric==='hours'?(total?.seconds??0)/3600:total?.[goal.metric]??0;return {current,remaining:Math.max(0,goal.target-current),percentage:Math.min(100,current/goal.target*100),complete:current>=goal.target};}
export function goalStorageKey(owner:string,days:number){return `cosmic:listening-goal:v1:${encodeURIComponent(owner)}:${days}`;}
export function opportunitySignals(report:ListeningReport){
 const observations:{title:string;evidence:string;action:string;kind:'track'|'world'|'realm'|'source';key:string}[]=[];
 const top=(rows:Metric[],field:'plays'|'seconds',kind:'track'|'world'|'realm'|'source',action:string)=>{const row=ranked(rows,field)[0];if(row)observations.push({title:`Leading ${kind}`,evidence:`${row.label||String(row.key??'Unassigned')} · ${field==='seconds'?`${(row.seconds/60).toFixed(1)} measured minutes`:`${row.plays} qualified plays`} · ${report.rangeDays} days`,action,kind,key:String(row.key??'')});};
 top(report.songs,'plays','track','Review this recording when choosing your next share.');top(report.worlds.filter(r=>r.key!==null),'seconds','world','Review the World’s presentation; membership does not prove a page visit.');top(report.realms,'seconds','realm','Explore the creative direction receiving measured attention.');top(report.sources,'plays','source','Review your presentation on this player-reported entry surface.');
 const skip=report.songs.filter(r=>r.starts>=20&&r.skips>=5&&r.skips/r.starts>=.5).sort((a,b)=>b.skips/b.starts-a.skips/a.starts)[0];
 if(skip)observations.push({title:'Review skip pattern',evidence:`${skip.label||'Recording'} · ${skip.skips}/${skip.starts} starts ended in explicit skips · ${report.rangeDays} days`,action:'Audition the opening and check source quality. Skips do not establish early exits or dissatisfaction.',kind:'track',key:String(skip.key)});
 return observations;
}
