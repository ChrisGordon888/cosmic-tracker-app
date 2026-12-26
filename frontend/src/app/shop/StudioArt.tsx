import type {StudioItem} from '@/lib/studioCollection';
import styles from './shop.module.css';

export default function StudioArt({item}:{item:StudioItem}) {
    return <div className={styles.print} style={{color:item.color}} aria-hidden="true">
        <svg viewBox="0 0 360 210" fill="none" stroke="currentColor" strokeWidth=".85">
            <circle cx="180" cy="105" r="87" opacity=".25" strokeDasharray="1 4"/>
            <path d="M12 105H348M180 12V198" opacity=".2"/>
            {Array.from({length:32},(_,i)=>{
                const phase=i/31;
                return <g key={i} opacity={.28+.7*phase}>
                    {item.motif==='wave' && <path d={`M24 105 C90 105 94 ${-95+210*phase} 180 105 S270 ${105+50*phase} 336 105`}/>}
                    {item.motif==='stack' && <path transform={`translate(0 ${i*3})`} d="M76 58l104 -36 104 36 -104 36Z"/>}
                    {item.motif==='chain' && <circle cx={45+i*8.6} cy={105+32*Math.sin(i*.3)} r={24}/>}
                    {item.motif==='map' && <path d={`M50 ${26+i*5} H${105+i*4} l45 -20 H310`}/>}
                    {item.motif==='grid' && <rect x="115" y="40" width="130" height="130" rx="18" transform={`rotate(${i*2} 180 105) scale(1)`}/>}
                    {item.motif==='arc' && <ellipse cx="180" cy="105" rx="102" ry="26" transform={`rotate(${i*5.625} 180 105)`}/>}
                    {item.motif==='lens' && <circle cx={125+phase*110} cy="105" r={50+25*Math.sin(Math.PI*phase)}/>}
                </g>;
            })}
            <circle cx="180" cy="105" r="4" fill="white"/>
        </svg>
        <span>CS / 0{['wave','stack','grid','arc','lens','chain','map'].indexOf(item.motif)+1}</span>
        <span>{item.format}</span>
    </div>;
}
