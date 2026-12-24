/** A static engraving, independent of playback and measurement. */
export default function Etching({shape = 0}: {shape?: number}) {
    const tilt = [28, -20, 56, -46][shape % 4];
    return <svg className="etching" aria-hidden="true" focusable="false" viewBox="0 0 400 180"
        fill="none" stroke="currentColor" strokeWidth=".85">
        {Array.from({length: 26}, (_,i)=>{
            const t = i / 25;
            return <path key={i} opacity={.35 + t*.62}
                d={`M0 ${90 + tilt*t} C100 ${-80+220*t} 125 ${254-250*t} 208 ${86+tilt*(1-t)} S310 ${-70+260*t} 400 ${108-tilt*t}`}/>;
        })}
        <circle cx="208" cy="90" r="76" opacity=".36"/>
        <circle cx="208" cy="90" r="81" strokeDasharray="1 5" opacity=".7"/>
    </svg>;
}
