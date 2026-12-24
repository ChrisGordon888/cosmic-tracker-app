// Static engraved line work. No audio, canvas or animation loop.
export default function StudioPlate({ variant = 0 }: { variant?: number }) {
    const count = [42, 28, 24, 36][variant];
    return <svg viewBox="-160 -160 320 320" aria-hidden="true" className="studio-plate" fill="none" stroke="currentColor">
        <circle r="150" opacity=".32" />
        <circle r="145" strokeDasharray="1 5.5" strokeWidth="3" />
        <g strokeWidth=".85">
            {Array.from({length: count}, (_, i) => (
                <ellipse key={i} rx={130-i%3} ry={[52,34,80,42][variant]}
                    cx={[4,0,0,0][variant]} cy={[18,12,42,6][variant]}
                    transform={`rotate(${i*360/count})`} opacity={0.4 + i/count*.55}/>
            ))}
        </g>
        <circle r="27" fill="#101318" />
        <circle r="19" strokeDasharray="1 3"/>
        <circle r="5" fill="currentColor"/>
    </svg>;
}
