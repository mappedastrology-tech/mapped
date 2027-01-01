// @ts-nocheck
/** A made-up person and made-up people around them. Nobody real. */
import {calculateChart} from "@/lib/astro/calculateChart";
import {calculateTransits} from "@/lib/astro/calculateTransits";
import {dollyChartFromRow} from "@/lib/dollyChart";
import {calculateSynastry} from "@/lib/astro/calculateSynastry";
const pl=(name:string,birthDate:string,birthTime:string|null)=>({name,birth_date:birthDate,birth_time:birthTime,unknown_time:!birthTime,latitude:30.27,longitude:-97.74,timezone:"America/Chicago"});
export function row(p:any){const c:any=calculateChart({name:p.name,birthDate:p.birth_date,birthTime:p.birth_time||"12:00",unknownTime:p.unknown_time,latitude:p.latitude,longitude:p.longitude,timezone:p.timezone} as any);
 return {...p,big_three:c.bigThree,planets:c.planets,houses:c.houses,special_points:c.specialPoints,ascendant:c.ascendant,midheaven:c.midheaven,raw:c}}
const PEOPLE=[["Ana","sister","1991-03-04","08:15"],["Ben","husband","1988-07-19","14:40"],["Cleo","mother","1962-11-30",null],["Dov","father","1960-02-11","05:05"],["Eli","friend","1993-09-09","21:30"],["Fay","friend","1990-12-25",null],["Gus","brother","1997-05-17","11:11"],["Hal","boss","1975-10-02",null],["Ivy","friend","1992-06-06","03:20"]] as const;
export function mockUser(n:number,timed=true):any{
 const me=row(pl("Sam Rivera","1992-04-23",timed?"06:45":null)); const chart=dollyChartFromRow(me as any);
 const today=new Date().toISOString().slice(0,10);
 const transits=calculateTransits({natalPlanets:me.planets,natalHouses:me.houses,transitDate:today} as any);
 const ppl=PEOPLE.slice(0,n).map(([name,rel,d,t])=>({...row(pl(name,d,t)),relationship:rel}));
 const connections=ppl.map(r=>({name:r.name,relationship:r.relationship,category:"family",bigThree:r.big_three,planets:r.planets,houses:r.houses,unknownTime:r.unknown_time}));
 const conRows=ppl.map(r=>{let syn:any=null;try{syn=(calculateSynastry as any)(me.raw,r.raw)}catch(e){console.error("syn",String(e).slice(0,100))} return {name:r.name,relationship:r.relationship,unknown_time:r.unknown_time,synastry:syn}});
 const rows={chart:me,profile:{name:"Sam"},numerologyName:"Samantha Jane Rivera",connections:conRows,
  tarot:Array.from({length:8},(_,i)=>({read_at:`2026-12-${20-i}`,spread_name:"Past/Present/Future",deck:"tarot",cards:[{name:"The Tower",position:"Past"},{name:"Two of Cups",position:"Present",reversed:true},{name:"The Star",position:"Future"}]})),
  rituals:[{ritual_title:"Full moon release bath",completed_at:"2026-12-20",mood_word:"lighter",fit_rating:"yes",moon_phase:"Waxing Gibbous"}],customRituals:[{data:{title:"Sunday reset"}}],
  palms:[{person_name:"Sam",is_self:true,hand:"right",reading:{summary:"A long curved heart line and a head line that starts apart from the life line suggest warmth with a mind of its own.",sections:[{title:"Heart line",headline:"You love out loud"}]}}],
  resonance:[],reflections:[],
  journal:[{date:"2026-12-28",content:"Told my boss I can't take on the Harlow project. I felt sick for an hour and then weirdly proud. I always say yes first and resent it later.",mood:"proud"},{date:"2026-12-21",content:"Mom called three times. I let it ring. I want to want to talk to her.",mood:"heavy"}],
  courses:[{course_id:"astrology-foundations",completed_lesson_ids:["a","b"]}],certificates:[],
  horoscope:{date:today,response:{headline:"Say the smaller thing first",horoscope:"A steady day for finishing what you started. Somebody may want an answer before you have one; it is fine to say you need until tomorrow.",vibes:["Finish one task"],avoid:["Rushing a reply"]}}};
 return {chart,transits,connections,rows,me}}
