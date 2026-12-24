import Link from 'next/link';

type Props = {loading?:boolean; failed?:boolean; retry:()=>void; noun:string};
export default function CollectionState({loading,failed,retry,noun}:Props){
    return <div className="collection-state metal-panel" role={failed?'alert':'status'}>
        <p className="metal-label">{failed?'Connection interrupted':loading?'Loading':'Collection'}</p>
        {failed ? <><h2>We couldn’t load {noun}.</h2><button onClick={retry}>Try again</button></>
            : loading ? <p>Opening {noun}…</p> : <><h2>No {noun} here yet.</h2>
                <Link className="metal-link" href="/nexus">Listen in Nexus →</Link></>}
    </div>;
}
