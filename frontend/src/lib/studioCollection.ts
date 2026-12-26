// Editorial previews only. No provider, checkout URL, or entitlement.
export const studio = [
    {
        kind:'free', slug:'hook-production-demo', name:'Hook Production Demo', format:'Short film', section:'Originals',
        status:'Coming soon', price:'Free', color:'#ffc472', motif:'wave',
        description:'Hear how a single vocal idea can grow into a hook. Follow the lead, doubles and space between phrases.',
        outcome:'Listen for the point where another layer adds lift and where it starts to crowd the lead.',
        includes:'A short original video following a hook from first take to layered playback.',
        requires:'Headphones or speakers. No recording software needed to watch.',
        availability:'The video is coming soon. Playback will appear once the film is ready.'
    },
    {
        kind:'download',slug:'vocal-chain-cheat-sheet',name:'Vocal Chain Cheat Sheet',format:'Quick reference',section:'Originals',
        status:'Planned',price:'Proposed $5',color:'#f9b8d0',motif:'chain',
        description:'Take one vocal pass at a time. A compact reference for deciding what your chain needs next.',
        outcome:'Identify what to listen for before adding EQ, compression or space.',
        includes:'One PDF reference sheet for quick decisions about vocal EQ, compression and space.',
        requires:'A vocal recording and a DAW for practice.',availability:'This product is not yet available for purchase, preorder or download.'
    },
    {
        kind:'download',slug:'session-blueprint',name:'Session Blueprint',format:'Session map',section:'Originals',
        status:'Planned',price:'Proposed $9',color:'#91bfff',motif:'map',
        description:'See a session from above. Map vocal groups, sends and returns before pressing record.',
        outcome:'Trace a channel from input to mix bus and plan a clear session layout.',
        includes:'Two versions of the same session map: a fillable PDF for working on screen and a printable PDF for planning on paper.',
        requires:'A DAW for applying the routing ideas.',availability:'This product is not yet available for purchase, preorder or download.'
    },
    {
        kind:'download', slug:'vocal-production-guide', name:'Vocal & Production Guide', format:'Field guide', section:'Originals',
        status:'In development', price:'Proposed $15', color:'#8be6ef', motif:'stack',
        description:'Follow the voice from microphone to master. Trace the decisions behind the COSMIC recording workflow.',
        outcome:'Map signal flow, build a processing chain and tell which decisions belong in the mix or the master.',
        includes:'A written walkthrough of recording, routing, processing, mixing and mastering.',
        requires:'A recording setup and a DAW for hands-on practice. Specific plug-in requirements are still under review.',
        availability:'The guide is being written. No download or preorder is available.'
    },
    {
        kind:'bundle', slug:'studio-toolkit', name:'Studio Toolkit', format:'Session resources', section:'Originals',
        status:'Planned', price:'Proposed $49', color:'#c5abff', motif:'grid',
        description:'Start a session with a place for every take. Turn the guide into a repeatable Pro Tools workspace.',
        outcome:'Organize vocal tracks, route a session and use reference sheets to check the setup before recording.',
        includes:'The guide, a downloadable Pro Tools template, reference sheets and supporting resources.',
        requires:'Pro Tools for the template. Version and plug-in compatibility will be specified before release.',
        availability:'Planned resources only. Files are unavailable and no purchase is open.'
    },
    {
        kind:'course', slug:'studio-masterclass', name:'Studio Masterclass', format:'Guided course', section:'Experiences',
        status:'Planned', price:'Proposed $79', color:'#ffa193', motif:'arc',
        description:'Build a personal production template from a blank session, then take a first song through to the final bounce.',
        outcome:'Develop a template around your own recording habits and use it to move from tracking through mix review.',
        includes:'A guided A–Z sequence covering template design, recording, arrangement, mixing and export.',
        requires:'A DAW, monitoring and an idea to record. Software and lesson format are still being defined.',
        availability:'The course is planned. Enrollment has not opened.'
    },
    {
        kind:'service', slug:'studio-intensive', name:'Studio Intensive', format:'One to one', section:'Experiences',
        status:'Planned', price:'Proposed $249', color:'#9de5ba', motif:'lens',
        description:'Bring one session and one stubborn production question to a personalized 90-minute studio consultation.',
        outcome:'Identify a bottleneck in your session and decide what to try on your next take or mix.',
        includes:'A focused conversation and guided review of your recording or production workflow.',
        requires:'A session you have permission to share and a specific question. Do not send files now.',
        availability:'Planned consultation. No appointments or deposits are being accepted.'
    }
] as const;
export type StudioItem = typeof studio[number];
