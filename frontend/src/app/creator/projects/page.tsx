"use client";

import WorkspaceIndex from "@/components/creator/WorkspaceIndex";

import { projectWorkspaceGroup, projectRealmIds, type ProjectWorkspaceView } from '@/lib/projectWorkspaceView';
import { REALM_NAMES, REALM_COLORS, type RealmId } from '@/lib/musicRegistry';
import {usePlatformAccess} from '@/context/PlatformAccessProvider';
import { publicWorldHref } from '@/lib/releaseSharing';
import { activeCreatorProjects } from "@/lib/creatorNavigation";

import ArtistPresentationControl from '@/components/creator/ArtistPresentationControl';
import ProjectCanonControl from "@/components/creator/ProjectCanonControl";
import Link from "next/link";
import { gql, useMutation, useQuery } from "@apollo/client";
import { signIn, useSession } from "next-auth/react";
import { FormEvent, useMemo, useState } from "react";
import "@/styles/creatorProjects.css";

const ARTIST_FEATURES=gql`query MyArtistFeaturedWorldIds {myArtistFeaturedWorldIds}`;
const SAVE_ARTIST_FEATURES=gql`mutation SaveArtistFeaturedWorldIds($ids:[ID!]!,$expectedIds:[ID!]!){setMyArtistFeaturedWorldIds(ids:$ids,expectedIds:$expectedIds)}`;
const PROJECT_PINS=gql`query MyProjectPins {myProjectPins}`;
const SAVE_PROJECT_PINS=gql`mutation SaveProjectPins($ids:[ID!]!,$expectedIds:[ID!]!){setMyProjectPins(ids:$ids,expectedIds:$expectedIds)}`;
const PROJECT_REALMS = gql`query CreatorProjectRealms { myCatalogTracks { id releaseWorldId realmId } }`;
const MY_CREATIVE_PROFILES = gql`
  query MyCreativeProfiles {
    myCreativeProfiles {
      id
      artistName
      slug
      displayName
      isPublic
      isFeatured
    }
  }
`;

const MY_RELEASE_WORLDS = gql`
  query MyReleaseWorlds {
    myReleaseWorlds {
      artistUniverseIncluded
      id
      title
      slug
      releaseType
      status
      visibility
      publicCanon
      isFeatured
      oneLineSummary
      story
      fullDropDate
      coverArtUrl
      coverAssetId
      currentFocus
      secondFocus
      updatedAt
      lastOpenedAt
    }
  }
`;

const CREATE_RELEASE_WORLD = gql`
  mutation CreateReleaseWorld($input: ReleaseWorldInput!) {
    createReleaseWorld(input: $input) {
      id
      title
      slug
      releaseType
      status
      visibility
      publicCanon
      isFeatured
      oneLineSummary
      story
      fullDropDate
      coverArtUrl
      coverAssetId
      currentFocus
      secondFocus
      updatedAt
      lastOpenedAt
    }
  }
`;

const DROP_RELEASE_WORLD = gql`
  mutation DropReleaseWorld($releaseWorldId: ID!) {
    dropReleaseWorld(releaseWorldId: $releaseWorldId) {
      releaseWorld {
        id
        title
        slug
        releaseType
        status
        visibility
      publicCanon
        isFeatured
        oneLineSummary
        story
        fullDropDate
        coverArtUrl
        coverAssetId
        currentFocus
        secondFocus
        updatedAt
        lastOpenedAt
      }
      tracksUpdated
      tracksSkipped
      skippedTrackTitles
      message
    }
  }
`;

type CreativeProfile = {
  id: string;
  artistName: string;
  slug: string;
  displayName?: string | null;
  isPublic: boolean;
  isFeatured: boolean;
};

type ReleaseWorld = {
  artistUniverseIncluded?:boolean|null;
  id: string;
  title: string;
  slug: string;
  releaseType: string;
  status: string;
  publicCanon?: boolean | null;
  visibility: string;
  isFeatured: boolean;
  oneLineSummary?: string | null;
  story?: string | null;
  fullDropDate?: string | null;
  coverArtUrl?: string | null;
  coverAssetId?: string | null;
  currentFocus?: string | null;
  secondFocus?: string | null;
  updatedAt?: string | null;
  lastOpenedAt?: string | null;
};

type NewProjectForm = {
  title: string;
  slug: string;
  releaseType: string;
  status: string;
  visibility: string;
  oneLineSummary: string;
  story: string;
  currentFocus: string;
  secondFocus: string;
  fullDropDate: string;
};

const initialForm: NewProjectForm = {
  title: "",
  slug: "",
  releaseType: "ep",
  status: "draft",
  visibility: "private",
  oneLineSummary: "",
  story: "",
  currentFocus: "",
  secondFocus: "",
  fullDropDate: "",
};

function getCalendarDateParts(value?: string | null) {
  if (!value) return null;

  const cleanValue = String(value).trim();
  const datePrefixMatch = cleanValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (datePrefixMatch) {
    const [, year, month, day] = datePrefixMatch;
    return {
      year: Number(year),
      month: Number(month),
      day: Number(day),
    };
  }

  const numericValue = Number(cleanValue);
  const parsedDate = Number.isFinite(numericValue)
    ? new Date(numericValue)
    : new Date(cleanValue);

  if (Number.isNaN(parsedDate.getTime())) return null;

  return {
    year: parsedDate.getUTCFullYear(),
    month: parsedDate.getUTCMonth() + 1,
    day: parsedDate.getUTCDate(),
  };
}

function formatDate(value?: string | null) {
  const dateParts = getCalendarDateParts(value);

  if (!dateParts) return "Not opened yet";

  const localCalendarDate = new Date(dateParts.year, dateParts.month - 1, dateParts.day);

  if (Number.isNaN(localCalendarDate.getTime())) return "Unknown";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(localCalendarDate);
}

function formatLabel(value?: string | null) {
  if (!value) return "Unknown";

  return value
    .split("-")
    .join(" ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type ReadinessItem = {
  label: string;
  isComplete: boolean;
  hint: string;
};

function getReadinessItems(world: ReleaseWorld): ReadinessItem[] {
  return [
    {
      label: "Portal public",
      isComplete: world.visibility === "public",
      hint: world.visibility === "public" ? "Public release page can be shared." : "Use Prepare Release to review and publish.",
    },
    {
      label: "Cover art",
      isComplete: Boolean(world.coverArtUrl?.trim()),
      hint: world.coverArtUrl?.trim() ? "Artwork is attached." : "Add cover art in the Workshop assets.",
    },
    {
      label: "Story",
      isComplete: Boolean(world.story?.trim() || world.oneLineSummary?.trim()),
      hint: world.story?.trim() ? "Story is ready for the portal." : "Add a stronger release story or summary.",
    },
    {
      label: "Drop date",
      isComplete: Boolean(world.fullDropDate),
      hint: world.fullDropDate ? `World opens ${formatDate(world.fullDropDate)}.` : "Set the release drop date.",
    },
    {
      label: "Focus signals",
      isComplete: Boolean(world.currentFocus?.trim() || world.secondFocus?.trim()),
      hint: world.currentFocus?.trim() || world.secondFocus?.trim() ? "Lead/contrast signals are named." : "Name a lead signal or second signal.",
    },
  ];
}

function getReadinessScore(world: ReleaseWorld) {
  const items = getReadinessItems(world);
  const completeCount = items.filter((item) => item.isComplete).length;
  const percent = Math.round((completeCount / items.length) * 100);

  return {
    items,
    completeCount,
    totalCount: items.length,
    percent,
    label:
      percent === 100
        ? "Foundations complete"
        : percent >= 60
          ? "Nearly ready"
          : "Needs setup",
  };
}

function getProjectTypeCopy(world: ReleaseWorld) {
  const releaseType = formatLabel(world.releaseType);
  const status = formatLabel(world.status);
  const visibility = formatLabel(world.visibility);

  return `${releaseType} • ${status} • ${visibility}`;
}

export default function CreatorProjectsPage() {
  const { status } = useSession();
  const {user:creatorIdentity}=usePlatformAccess();
  const featuresQuery=useQuery<{myArtistFeaturedWorldIds:string[]}>(ARTIST_FEATURES,{skip:status!=='authenticated',fetchPolicy:'network-only'});
  const features=featuresQuery.data?.myArtistFeaturedWorldIds??[];
  const [saveFeatures,{loading:featureSaving}]=useMutation(SAVE_ARTIST_FEATURES);
  const [featureError,setFeatureError]=useState('');
  async function changeFeatures(ids:string[]){try{setFeatureError('');await saveFeatures({variables:{ids,expectedIds:features}});await featuresQuery.refetch();}catch{setFeatureError('Could not save featured Worlds. Refresh and check eligibility before retrying.');}}
  const pinsQuery=useQuery<{myProjectPins:string[]}>(PROJECT_PINS,{skip:status!=='authenticated',fetchPolicy:'network-only'});
  const [savePins,{loading:pinSaving}]=useMutation(SAVE_PROJECT_PINS);
  const [pinError,setPinError]=useState(''),[projectSearch,setProjectSearch]=useState('');
  const pins=pinsQuery.data?.myProjectPins??[];
  async function changePins(next:string[]){try{setPinError('');await savePins({variables:{ids:next,expectedIds:pins}});await pinsQuery.refetch();}catch{setPinError('Could not save stars. Refresh pins and retry.');}}
  const [projectView, setProjectView] = useState<ProjectWorkspaceView>('active');
  const projectRealms = useQuery(PROJECT_REALMS, {skip: status !== 'authenticated'});
  const [form, setForm] = useState<NewProjectForm>(initialForm);
  const [formMessage, setFormMessage] = useState("");
  const [droppingWorldId, setDroppingWorldId] = useState<string | null>(null);
  const [dropMessages, setDropMessages] = useState<Record<string, string>>({});

  const {
    data: profileData,
    loading: profilesLoading,
    error: profilesError,
  } = useQuery(MY_CREATIVE_PROFILES, {
    skip: status !== "authenticated",
    fetchPolicy: "cache-and-network",
  });

  const {
    data,
    loading,
    error,
    refetch,
  } = useQuery(MY_RELEASE_WORLDS, {
    skip: status !== "authenticated",
    fetchPolicy: "cache-and-network",
  });

  const [createReleaseWorld, { loading: isCreating }] = useMutation(CREATE_RELEASE_WORLD);
  const [dropReleaseWorld] = useMutation(DROP_RELEASE_WORLD);

  const releaseWorlds: ReleaseWorld[] = data?.myReleaseWorlds ?? [];
  const activeWorlds = activeCreatorProjects(releaseWorlds);
  const visibleWorlds = activeWorlds.filter(world=>(projectView==='all'||projectView==='starred'?projectView==='all'||pins.includes(world.id):projectView==='other'?world.releaseType==='campaign':projectView==='singles'?world.releaseType==='single':projectWorkspaceGroup(world)===projectView)&&world.title.toLowerCase().includes(projectSearch.toLowerCase()));
  const archivedWorlds = releaseWorlds.filter(world => world.status === "archived");
  const creativeProfiles: CreativeProfile[] = profileData?.myCreativeProfiles ?? [];

  const activeProfile = useMemo(() => {
    return creativeProfiles.find((profile) => profile.isFeatured) ?? creativeProfiles[0] ?? null;
  }, [creativeProfiles]);

  function updateForm<K extends keyof NewProjectForm>(key: K, value: NewProjectForm[K]) {
    setForm((current) => {
      const next = {
        ...current,
        [key]: value,
      };

      if (key === "title" && !current.slug.trim()) {
        next.slug = slugify(String(value));
      }

      return next;
    });
  }

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!activeProfile) {
      setFormMessage("Create a CreativeProfile first. No artist profile found for this account.");
      return;
    }

    const title = form.title.trim();
    const slug = slugify(form.slug || form.title);

    if (!title || !slug) {
      setFormMessage("Project title and slug are required.");
      return;
    }

    try {
      setFormMessage("Creating project...");

      await createReleaseWorld({
        variables: {
          input: {
            creativeProfileId: activeProfile.id,
            title,
            slug,
            releaseType: form.releaseType,
            status: form.status,
            visibility: form.visibility,
            isFeatured: false,
            oneLineSummary: form.oneLineSummary.trim(),
            story: form.story.trim(),
            currentFocus: form.currentFocus.trim(),
            secondFocus: form.secondFocus.trim(),
            fullDropDate: form.fullDropDate || null,
          },
        },
      });

      setForm(initialForm);
      setFormMessage("Project created. Open its Workshop to start building.");
      await refetch();
    } catch (createError) {
      const message =
        createError instanceof Error ? createError.message : "Unknown create project error.";
      setFormMessage(`Could not create project: ${message}`);
    }
  }

  async function handleDropEP(world: ReleaseWorld) {
    const confirmed = window.confirm(
      `Publish ${world.title} now? Every non-archived track with a full audio URL will become public and playable.`,
    );

    if (!confirmed) return;

    try {
      setDroppingWorldId(world.id);
      setDropMessages((current) => ({
        ...current,
        [world.id]: "Publishing release...",
      }));

      const result = await dropReleaseWorld({
        variables: {
          releaseWorldId: world.id,
        },
      });

      const dropResult = result.data?.dropReleaseWorld;
      const skipped = dropResult?.skippedTrackTitles ?? [];
      const skippedDetail =
        skipped.length > 0 ? ` Skipped: ${skipped.join("; ")}` : "";

      setDropMessages((current) => ({
        ...current,
        [world.id]:
          `${dropResult?.message ?? `${world.title} is live.`}${skippedDetail}`,
      }));

      await refetch();
    } catch (dropError) {
      const message =
        dropError instanceof Error
          ? dropError.message
          : "Unknown release publishing error.";

      setDropMessages((current) => ({
        ...current,
        [world.id]: `Could not publish release: ${message}`,
      }));
    } finally {
      setDroppingWorldId(null);
    }
  }

  const sortedVisibleWorlds = [...visibleWorlds].sort((a, b) =>
    (pins.includes(a.id) ? pins.indexOf(a.id) : 999) -
      (pins.includes(b.id) ? pins.indexOf(b.id) : 999) ||
    Number(b.isFeatured) - Number(a.isFeatured) ||
    a.title.localeCompare(b.title)
  );
  const artworkWorlds = sortedVisibleWorlds.filter(world => Boolean(world.coverArtUrl?.trim()));
  const titleOnlyWorlds = sortedVisibleWorlds.filter(world => !world.coverArtUrl?.trim());

  function renderProjectCard(world: ReleaseWorld) {
              const realmIds=projectRealmIds(projectRealms.data?.myCatalogTracks??[],world.id);
              const fallbackColor=realmIds.length===1&&realmIds[0]!==null?REALM_COLORS[realmIds[0] as RealmId]:undefined;
              const readiness = getReadinessScore(world);
              const featuredClassName = world.isFeatured ? " is-featured" : "";

              return (
                <article
                  className={`creator-projects-card creator-projects-release-card creator-projects-release-card-v2${featuredClassName}${!world.coverArtUrl?.trim()?" is-compact-title":""}`}
                  key={world.id}
                >
                  <div className="creator-projects-release-card-topline">
                    <button type="button" aria-pressed={pins.includes(world.id)} disabled={pinSaving||pinsQuery.loading||!!pinsQuery.error} onClick={()=>void changePins(pins.includes(world.id)?pins.filter(id=>id!==world.id):[...pins,world.id])}>{pins.includes(world.id)?'★ Starred':'☆ Star'}</button>
                    {pins.indexOf(world.id)>0&&<button type="button" disabled={pinSaving} aria-label={`Move ${world.title} earlier in starred projects`} onClick={()=>{const next=[...pins],index=next.indexOf(world.id);[next[index-1],next[index]]=[next[index],next[index-1]];void changePins(next);}}>Move earlier</button>}
                    <span>{world.publicCanon===true ? "Canon World" : "Release project"} · {getProjectTypeCopy(world)}</span>
                    {world.isFeatured && <span>Your featured project</span>}
                  </div>

                  <div className="creator-projects-release-card-mainline">
                    {world.coverArtUrl?.trim() ? (
                      <div className="creator-projects-release-card-cover" aria-label={`${world.title} cover art`}>
                        <img src={world.coverArtUrl} alt={`${world.title} cover art`} />
                      </div>
                    ) : (
                      <div className="creator-projects-release-card-cover creator-projects-release-card-cover-empty" style={{borderBottom:`2px solid ${fallbackColor||'#8795b0'}`}}>
                        <span>{world.title}</span>
                      </div>
                    )}

                    <div>
                      <h2>{world.title}</h2>

                      <p className="creator-projects-release-card-summary">
                        {world.oneLineSummary?.trim() ||
                          world.story?.trim() ||
                          "No public summary yet. Add a one-line signal or story from the Workshop."}
                      </p>
                    </div>
                  </div>

                  <div className="creator-projects-release-card-actions creator-projects-release-card-actions-v2">
                    <Link href={`/releases/${world.slug}/board`} className="creator-projects-primary-button">Open Workshop</Link>
                    {world.visibility === "public" && <Link href={publicWorldHref(world.slug, world.id)} className="creator-projects-secondary-button">View Portal</Link>}
                  </div>
                  <p>Realm: {projectRealms.error?'Unavailable — retry by refreshing':projectRealms.loading?'Loading…':projectRealmIds(projectRealms.data?.myCatalogTracks??[],world.id).map(id=>id===null?'Unassigned':REALM_NAMES[id as RealmId]??`Realm ${id}`).join(' · ')||'Unassigned'} · Artist Page: {world.artistUniverseIncluded===false?'Excluded':'Included'}</p>
                  <details className="creator-project-details">
                    <summary>Manage presentation &amp; publishing</summary>
                    <Link href={`/creator/listening?world=${encodeURIComponent(world.id)}#release-performance`}>Listening performance →</Link>
                    <div className="creator-public-feature-control"><strong>Public Artist Page feature: {featuresQuery.loading?'Checking…':featuresQuery.error?'Unavailable':features.includes(world.id)?`Selected · position ${features.indexOf(world.id)+1}`:'Not selected'}</strong>{features.includes(world.id)&&(world.visibility!=='public'||!['active','released'].includes(world.status)||world.artistUniverseIncluded===false)&&<small>Selected, but currently hidden by this World’s publication or Artist Page inclusion settings.</small>}{creatorIdentity&&<Link href={`/artists/${creatorIdentity.id}`}>Preview my Artist Universe →</Link>}<button type="button" aria-pressed={features.includes(world.id)} disabled={featureSaving||featuresQuery.loading||!!featuresQuery.error||(!features.includes(world.id)&&(world.visibility!=='public'||!['active','released'].includes(world.status)||world.artistUniverseIncluded===false))} onClick={()=>void changeFeatures(features.includes(world.id)?features.filter(id=>id!==world.id):[...features,world.id])}>{features.includes(world.id)?'Unfeature World':'Feature World'}</button><small>Separate from private stars, inclusion, publication and Nexus. Requires an included Public Active/Released World.</small></div>
                    <ArtistPresentationControl kind="world" record={world} onSaved={refetch}/><ProjectCanonControl world={world} onSaved={refetch} />
                    <p className="creator-projects-release-card-slug">/{world.slug}</p>
                    {world.visibility !== "public" && <Link href={publicWorldHref(world.slug, world.id)}>Preview Portal</Link>}
                    <Link href="/nexus" className="creator-projects-secondary-button">View Nexus</Link>
                  <div className="creator-project-readiness-panel">
                    <div className="creator-project-readiness-header">
                      <div>
                        <span>Project setup</span>
                        <strong>{readiness.label}</strong>
                      </div>
                      <div className="creator-project-readiness-score">
                        {readiness.completeCount}/{readiness.totalCount}
                      </div>
                    </div>

                    <div className="creator-project-readiness-bar" aria-hidden="true">
                      <span style={{ width: `${readiness.percent}%` }} />
                    </div>

                    <div className="creator-project-readiness-list">
                      {readiness.items.map((item) => (
                        <div
                          key={item.label}
                          className={item.isComplete ? "is-complete" : "is-incomplete"}
                          title={item.hint}
                        >
                          <span>{item.isComplete ? "✓" : "○"}</span>
                          <strong>{item.label}</strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="creator-projects-release-card-meta creator-projects-release-card-meta-v2">
                    <div>
                      <span>World opens</span>
                      <strong>{formatDate(world.fullDropDate)}</strong>
                    </div>
                    <div>
                      <span>Lead signal</span>
                      <strong>{world.currentFocus || "TBD"}</strong>
                    </div>
                    <div>
                      <span>Second signal</span>
                      <strong>{world.secondFocus || "TBD"}</strong>
                    </div>
                    <div>
                      <span>Updated</span>
                      <strong>{formatDate(world.updatedAt)}</strong>
                    </div>
                  </div>

                  <div className="creator-project-publishing-panel">
                    <div>
                      <span>Publishing</span>
                      <strong>
                        {world.status === "active" && world.visibility === "public"
                          ? "Live release"
                          : "Private or in progress"}
                      </strong>
                    </div>

                    <div className="creator-project-publishing-actions">
                      <Link
                        href={`/creator/releases/${world.slug}/publish`}
                        className="creator-projects-publishing-review-link"
                      >
                        Prepare Release →
                      </Link>
                      <button
                        type="button"
                        className="creator-projects-drop-button"
                        disabled={droppingWorldId === world.id}
                        onClick={() => handleDropEP(world)}
                      >
                        {droppingWorldId === world.id
                          ? "Publishing..."
                          : world.status === "active" && world.visibility === "public"
                            ? "Sync Release"
                            : "Publish Release"}
                      </button>
                    </div>
                  </div>

                  </details>

                  {dropMessages[world.id] && (
                    <p className="creator-projects-drop-message" role="status">
                      {dropMessages[world.id]}
                    </p>
                  )}
                </article>
              );
  }

  return (
    <main className="creator-projects-page">
      <section className="creator-projects-shell">
        <div className="creator-projects-hero">
          <div>
            <p className="creator-projects-kicker">Creator OS</p>
            <h1>Projects</h1>
            <p className="creator-projects-subtitle">
              Build and manage singles, EPs, albums, and campaigns from one project-level dashboard.
            </p>
          </div>

          <div className="creator-projects-hero-actions">
            <Link href="/creator" className="creator-projects-ghost-button">
              Creator Home
            </Link>
            <Link href="/nexus" className="creator-projects-ghost-button">
              Nexus
            </Link>
          </div>
        </div>

        {status === "authenticated" && !error && <WorkspaceIndex area="projects" hasCatalog={releaseWorlds.length > 0} />}
        <div className="creator-projects-status-strip">
          <div>
            <span className="creator-projects-status-label">Release system</span>
            <strong>Creator OS + Nexus</strong>
          </div>
          <div>
            <span className="creator-projects-status-label">Library</span>
            <strong>
              {activeWorlds.length} active project{activeWorlds.length === 1 ? "" : "s"}
            </strong>
          </div>
          <div>
            <span className="creator-projects-status-label">Profile</span>
            <strong>
              {profilesLoading
                ? "Loading..."
                : activeProfile?.displayName || activeProfile?.artistName || "No profile"}
            </strong>
          </div>
        </div>

        {status === "loading" && (
          <section className="creator-projects-card creator-projects-message-card">
            <p className="creator-projects-kicker">Loading Session</p>
            <h2>Checking your creator access...</h2>
          </section>
        )}

        {status === "unauthenticated" && (
          <section className="creator-projects-card creator-projects-message-card">
            <p className="creator-projects-kicker">Sign In Required</p>
            <h2>Connect your session to view saved projects.</h2>
            <p>
              Sign in to open your private creator workspace and manage saved release worlds.
            </p>
            <button
              className="creator-projects-primary-button"
              type="button"
              onClick={() => signIn("github")}
            >
              Sign in with GitHub
            </button>
          </section>
        )}

        {status === "authenticated" && profilesError && (
          <section className="creator-projects-card creator-projects-message-card creator-projects-error-card">
            <p className="creator-projects-kicker">Profile Error</p>
            <h2>Could not load creative profiles.</h2>
            <p>{profilesError.message}</p>
          </section>
        )}

        {status === "authenticated" && (
          <details className="creator-projects-card creator-projects-create-card" id="create-project">
            <summary>Create a Single / EP / Album</summary>
            <div className="creator-projects-create-heading">
              <div>
                <p className="creator-projects-kicker">New Release World</p>
                <h2>Create a project</h2>
                <p>
                  Start a new single, EP, album, or campaign. The Workshop is the private workbench; the Release Page becomes the public portal.
                </p>
              </div>

              <div className="creator-projects-profile-pill">
                <span>Attached to</span>
                <strong>{activeProfile?.artistName ?? "No profile found"}</strong>
              </div>
            </div>

            <form className="creator-projects-form" onSubmit={handleCreateProject}>
              <div className="creator-projects-form-grid">
                <label>
                  Project title
                  <input
                    value={form.title}
                    onChange={(event) => updateForm("title", event.target.value)}
                    placeholder="Example: The Moon Tape"
                  />
                </label>

                <label>
                  Slug
                  <input
                    value={form.slug}
                    onChange={(event) => updateForm("slug", slugify(event.target.value))}
                    placeholder="the-moon-tape"
                  />
                </label>

                <label>
                  Release type
                  <select
                    value={form.releaseType}
                    onChange={(event) => updateForm("releaseType", event.target.value)}
                  >
                    <option value="single">Single</option>
                    <option value="ep">EP</option>
                    <option value="album">Album</option>
                    <option value="campaign">Campaign</option>
                  </select>
                </label>

                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(event) => updateForm("status", event.target.value)}
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="released">Released</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>

                <label>
                  Visibility
                  <select
                    value={form.visibility}
                    onChange={(event) => updateForm("visibility", event.target.value)}
                  >
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="public">Public</option>
                  </select>
                </label>

                <label>
                  Drop date
                  <input
                    type="date"
                    value={form.fullDropDate}
                    onChange={(event) => updateForm("fullDropDate", event.target.value)}
                  />
                </label>
              </div>

              <label>
                One-line summary
                <input
                  value={form.oneLineSummary}
                  onChange={(event) => updateForm("oneLineSummary", event.target.value)}
                  placeholder="A short sentence that explains the world."
                />
              </label>

              <div className="creator-projects-form-grid">
                <label>
                  Current focus
                  <input
                    value={form.currentFocus}
                    onChange={(event) => updateForm("currentFocus", event.target.value)}
                    placeholder="Lead single / main idea"
                  />
                </label>

                <label>
                  Second focus
                  <input
                    value={form.secondFocus}
                    onChange={(event) => updateForm("secondFocus", event.target.value)}
                    placeholder="Second single / contrast idea"
                  />
                </label>
              </div>

              <label>
                Story
                <textarea
                  value={form.story}
                  onChange={(event) => updateForm("story", event.target.value)}
                  placeholder="What is this release world about?"
                  rows={4}
                />
              </label>

              <div className="creator-projects-form-footer">
                <p>{formMessage || "Create a project, then open its Workshop to begin."}</p>
                <button
                  className="creator-projects-primary-button"
                  type="submit"
                  disabled={isCreating || !activeProfile}
                >
                  {isCreating ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </details>
        )}

        {status === "authenticated" && loading && (
          <section aria-label={projectView==='active'?'Active release artwork shelf':'Project workspaces'} className={`creator-projects-grid creator-projects-compact ${projectView==='active'?'creator-projects-art-grid':''}`}>
            <article className="creator-projects-card creator-projects-loading-card">
              <p className="creator-projects-kicker">Loading</p>
              <h2>Pulling your release worlds...</h2>
              <p>Gathering your current projects and release progress.</p>
            </article>
          </section>
        )}

        {status === "authenticated" && error && (
          <section className="creator-projects-card creator-projects-message-card creator-projects-error-card">
            <p className="creator-projects-kicker">GraphQL Error</p>
            <h2>Could not load projects yet.</h2>
            <p>{error.message}</p>
            <button
              className="creator-projects-primary-button"
              type="button"
              onClick={() => refetch()}
            >
              Try Again
            </button>
          </section>
        )}

        {status === "authenticated" && !loading && !error && activeWorlds.length === 0 && (
          <section className="creator-projects-card creator-projects-message-card">
            <p className="creator-projects-kicker">Empty Library</p>
            <h2>No active projects yet.</h2>
            <p>
              Create your first release world above and it will appear here.
            </p>
          </section>
        )}

        {status==='authenticated'&&<details id="public-featured-worlds" className="creator-projects-card creator-feature-order"><summary>Public featured Worlds · order ({featuresQuery.loading?'Checking…':featuresQuery.error?'Unavailable':features.length})</summary>
          <p>{creatorIdentity&&<Link href={`/artists/${creatorIdentity.id}`}>Preview my Artist Universe →</Link>}</p>
          <p>These selected Worlds appear on your Artist Page when eligible. Reordering never publishes a World or changes its Nexus placement.</p>
          {(featuresQuery.error||featureError)&&<p role="status">{featureError||'Featured selection unavailable.'} <button onClick={()=>void featuresQuery.refetch()}>Refresh</button></p>}
          <p className="creator-feature-hint">Drag to reorder on desktop, or use the arrow buttons. Changes save when you drop or use an arrow.</p>
          <ol className="creator-feature-sort-list">{features.map((id,index)=>{
            const world = releaseWorlds.find(w=>w.id===id);
            const title = world?.title || 'Unavailable World';
            const move = (targetIndex:number) => {
              if(targetIndex<0 || targetIndex>=features.length || featureSaving) return;
              const next=[...features];
              next.splice(index,1);
              next.splice(targetIndex,0,id);
              void changeFeatures(next);
            };
            return <li key={id} className="creator-feature-sort-item"
              draggable={!featureSaving && !featuresQuery.loading && !featuresQuery.error}
              onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',id);}}
              onDragOver={event=>{if(!featureSaving){event.preventDefault();event.dataTransfer.dropEffect='move';}}}
              onDrop={event=>{
                event.preventDefault();
                const draggedId=event.dataTransfer.getData('text/plain');
                if(featureSaving || !features.includes(draggedId) || draggedId===id) return;
                const next=features.filter(value=>value!==draggedId);
                next.splice(index,0,draggedId);
                void changeFeatures(next);
              }}>
              <span className="creator-feature-drag" title="Drag to change featured World order" aria-hidden="true">⠿</span>
              <span className="creator-feature-position">{index+1}</span>
              <span className="creator-feature-artwork" aria-hidden="true">{world?.coverArtUrl?.trim()?<img src={world.coverArtUrl} alt="" />:'♪'}</span>
              <span className="creator-feature-title">{title}</span>
              <span className="creator-feature-controls">
                <button type="button" disabled={featureSaving||featuresQuery.loading||!!featuresQuery.error||index===0} aria-label={`Move ${title} earlier`} onClick={()=>move(index-1)}>↑</button>
                <button type="button" disabled={featureSaving||featuresQuery.loading||!!featuresQuery.error||index===features.length-1} aria-label={`Move ${title} later`} onClick={()=>move(index+1)}>↓</button>
                <button type="button" disabled={featureSaving||featuresQuery.loading||!!featuresQuery.error} onClick={()=>void changeFeatures(features.filter(value=>value!==id))}>Unfeature</button>
              </span>
            </li>;
          })}</ol>
        </details>}
        {status === 'authenticated' && !error && releaseWorlds.length > 0 && <section id="project-catalog" tabIndex={-1} aria-label="Project views" className="creator-projects-card creator-project-browser">
          <div className="creator-project-browser-header"><div><h2>Project library</h2><p>Find and manage your current work.</p></div><span>{activeWorlds.length} current</span></div>
          <label className="creator-project-search-label">Search projects <input type="search" placeholder="Search project titles…" value={projectSearch} onChange={event=>setProjectSearch(event.target.value)}/></label>
          {pinsQuery.error&&<p>Stars unavailable. <button onClick={()=>void pinsQuery.refetch()}>Retry</button></p>}{pinError&&<p role="status">{pinError} <button onClick={()=>void pinsQuery.refetch()}>Refresh pins</button></p>}
          <div className="creator-projects-release-card-actions">
            {([{id:'active',label:'Active Releases'},{id:'drafts',label:'Drafts & Singles'},{id:'singles',label:'Singles'},{id:'other',label:'Other / Campaigns'},{id:'starred',label:'Starred'},{id:'all',label:'All current projects'}] as const).map(view=><button type="button" key={view.id} className="creator-projects-secondary-button" aria-pressed={projectView===view.id} onClick={()=>setProjectView(view.id)}>{view.label} ({activeWorlds.filter(world=>view.id==='all'||(view.id==='starred'?pins.includes(world.id):view.id==='other'?world.releaseType==='campaign':view.id==='singles'?world.releaseType==='single':projectWorkspaceGroup(world)===view.id)).length})</button>)}
          </div>
          {visibleWorlds.length===0&&<p>No projects in this view. Choose Drafts &amp; Singles or create a project above.</p>}
        </section>}
        {status === "authenticated" && !error && visibleWorlds.length > 0 && (
          <details open className="creator-project-results"><summary><span>Current projects</span><span className="creator-project-disclosure-count">{visibleWorlds.length} shown</span></summary>
            {artworkWorlds.length > 0 && (
              <div className="creator-project-gallery-group">
                <div className="creator-project-gallery-heading">
                  <h2>Artwork projects</h2>
                  <span>{artworkWorlds.length} with cover art</span>
                </div>
                <section aria-label="Projects with cover artwork" className="creator-projects-grid creator-projects-compact creator-projects-art-grid">
                  {artworkWorlds.map(renderProjectCard)}
                </section>
              </div>
            )}
            {titleOnlyWorlds.length > 0 && (
              <div className="creator-project-gallery-group">
                <div className="creator-project-gallery-heading">
                  <h2>Projects without artwork</h2>
                  <span>{titleOnlyWorlds.length} compact workspaces</span>
                </div>
                <section aria-label="Projects without cover artwork" className="creator-projects-grid creator-projects-compact creator-projects-title-grid">
                  {titleOnlyWorlds.map(renderProjectCard)}
                </section>
              </div>
            )}</details>
        )}
        {status === "authenticated" && !error && (
          <details className="creator-projects-card creator-project-archive" id="archived">
            <summary><span>Archived projects</span><span className="creator-project-disclosure-count">{archivedWorlds.length} archived</span></summary>
            <p>Kept safely out of active work. Open release settings to review and restore; restoring does not publish.</p>
            {archivedWorlds.filter(world=>world.title.toLowerCase().includes(projectSearch.toLowerCase())).map(world => <article key={world.id}>
              <div><strong>{world.title}</strong><p>{formatLabel(world.releaseType)} · Archived</p></div>
              <Link href={`/creator/releases/${world.slug}/publish`}>Review / restore →</Link>{pins.includes(world.id)&&<button disabled={pinSaving} onClick={()=>void changePins(pins.filter(id=>id!==world.id))}>Unstar {world.title}</button>}
            </article>)}
          </details>
        )}
      </section>
    </main>
  );
}