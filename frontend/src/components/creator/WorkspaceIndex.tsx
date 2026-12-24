'use client';

const destinations = {
    library: [['catalog','Recordings'],['publishing-tools','Public presence'],['organize','Rights & tools'],['intake','Import']],
    projects: [['project-catalog','Project library'],['create-project','New project'],['public-featured-worlds','Featured Worlds'],['archived','Archive']],
};

export default function WorkspaceIndex({ area, hasCatalog=true }: {area:keyof typeof destinations; hasCatalog?:boolean}) {
    return <nav aria-label={`Jump within ${area}`} className="workspace-index">
        {destinations[area].filter(([id])=>hasCatalog || id!=='project-catalog').map(([id,label])=>
            <a key={id} href={`#${id}`} onClick={()=>{
                const target=document.getElementById(id);
                if (target instanceof HTMLDetailsElement) {
                    target.open=true;
                    target.querySelector('summary')?.focus({preventScroll:true});
                }
            }}>{label}</a>
        )}
    </nav>;
}
