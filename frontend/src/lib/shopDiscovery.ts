import {commerceCategories, type CommerceOffer} from './commerce';

// Editorial groupings only. References cannot admit an unpublished offer.
export const collections: {name: string; slugs: string[]}[] = [
    {name: 'Studio Essentials', slugs: ['unison-audio-producer-tools']},
    {name: 'Creative Workflow', slugs: []},
    {name: 'Creator Infrastructure', slugs: []},
];

export function shopDiscovery(offers: CommerceOffer[], filter: string) {
    const sorted = [...offers].sort((a,b) => (a.featured || Infinity) - (b.featured || Infinity) || (a.sortOrder||0)-(b.sortOrder||0));
    const categories = Object.entries(commerceCategories).map(([key,label]) => ({
        key, label, rows: sorted.filter(item => item.category === key),
    }));
    const selects = sorted.filter(item => item.category === 'selects');
    const groups = collections.map(({name,slugs}) => ({
        key: name, label: name, rows: selects.filter(item => item.shopCollection ? item.shopCollection === name : slugs.includes(item.slug)),
    }));
    const filters = [...categories, ...groups].filter(({rows}) => rows.length && rows.length < sorted.length);
    return {filters, rows: filter === 'all' ? sorted : filters.find(f => f.key === filter)?.rows ?? []};
}

// Only for the signed-in operator. Never derive a checkout or a public URL from a draft.
export function studioDraftCards(drafts: CommerceOffer[], publicRows: CommerceOffer[], studioSlugs: string[]) {
    const publicSlugs = new Set(publicRows.map(o => o.slug));
    return drafts.filter(o => o.status === 'draft' && !o.privateReview && o.shopCollection === 'COSMIC Studio' &&
        studioSlugs.includes(o.slug) && !publicSlugs.has(o.slug))
        .map(({slug,title,description,artwork,price,currency,pricing,topic,category,productType,provider,sortOrder,shopCollection}) => ({
            slug,title,description,artwork,topic,category,productType,provider,sortOrder,shopCollection,
            pricing: price && currency ? (Number(price)===0 ? 'Free' : 'Proposed '+currency+' '+price) : pricing,
            status:'draft',featured:0,merchant:'',recommendation:'',destination:'',display:'',cta:'',included:'',evidence:'',faq:'',campaigns:[]
        }));
}
