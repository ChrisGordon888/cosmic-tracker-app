"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { UserCircleIcon } from "@heroicons/react/24/outline";
import { usePlatformAccess } from "@/context/PlatformAccessProvider";
import CreatorModeSwitch from "@/components/creator/CreatorModeSwitch";
import { supportsCreatorViewMode } from "@/lib/creatorViewRoutes";

import { primaryDestinations, isRouteActive, publicDestinations, isPublicJourney, isPublicWorld } from "@/lib/publicJourney";

type NavItem = { href: string; label: string; description: string };

const publicItems: NavItem[] = publicDestinations.filter(item => item.href !== "/creator");
const deeperItems: NavItem[] = [
    { href: "/find-your-realm", label: "Align", description: "Find your current realm" },
    { href: "/scroll", label: "Scroll", description: "Reflection and story" },
];

const memberItems: NavItem[] = [
    { href: "/practice", label: "Practice", description: "Private daily practice" },
    { href: "/leaderboard", label: "Rank", description: "Traveler rankings" },
];

const creatorItems: NavItem[] = [
    { href: "/creator", label: "Creator OS", description: "Creative command center" },
    { href: "/creator/projects", label: "Projects", description: "Workshop and release planning" },
    { href: "/creator/listening", label: "Listening", description: "Private insights and goals" },
    { href: "/creator/library#catalog", label: "Creator Library", description: "Manage every track" },
];

const adminItems: NavItem[] = [
    { href: "/admin", label: "Admin Console", description: "Manage creators and platform access" },
];

export default function CosmicTopNav({ title }: { title?: string }) {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();
    const menuButton = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!isOpen) return;
        function dismiss(event: Event) {
            if (event.target instanceof Node && !menu.current?.contains(event.target) &&
                !menuButton.current?.contains(event.target)) setIsOpen(false);
        }
        document.addEventListener('pointerdown', dismiss);
        document.addEventListener('focusin', dismiss);
        return () => {
            document.removeEventListener('pointerdown', dismiss);
            document.removeEventListener('focusin', dismiss);
        };
    }, [isOpen]);
    const publicSurface = isPublicJourney(pathname);
    const worldSurface = isPublicWorld(pathname);
    const {
        isAuthenticated,
        canAccessCreatorOS,
        canAccessAdmin,
        loading: accessLoading,
    } = usePlatformAccess();
    const supportsViewMode = supportsCreatorViewMode(pathname);

    const renderItems = (sectionLabel: string, items: NavItem[], accentClass: string) => (
        <>
            <div className="px-3 py-2">
                <p className={`text-[10px] uppercase tracking-[0.22em] ${accentClass}`}>{sectionLabel}</p>
            </div>
            <div className="space-y-1">
                {items.map((item) => {
                    const isActive = isRouteActive(pathname, item.href);
                    return (
                        <Link key={item.href} aria-current={isActive ? "page" : undefined} href={item.href} onClick={() => setIsOpen(false)} className={`block rounded-xl px-3 py-3 transition ${isActive ? "bg-white/[0.08] text-white" : "text-white/70 hover:bg-white/[0.05] hover:text-white"}`}>
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium uppercase tracking-[0.12em]">{item.label}</p>
                                    <p className="mt-0.5 text-xs text-white/45">{item.description}</p>
                                </div>
                                <span className="text-white/35">→</span>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </>
    );

    return (
        <header className={`cosmic-chrome sticky top-0 z-50 border-b border-white/10 bg-[#070A12]/90 backdrop-blur-xl ${publicSurface ? 'public-nav' : ''} ${worldSurface ? 'is-world' : ''}`} onKeyDown={event => {
            if (event.key === 'Escape' && isOpen) { setIsOpen(false); menuButton.current?.focus(); }
        }}>
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
                <div className="relative flex items-center gap-3">
                    <button ref={menuButton} onKeyDown={event=>{
                        if (event.key==='Tab' && isOpen && !event.shiftKey) {
                            event.preventDefault();
                            menu.current?.querySelector('a')?.focus();
                        }
                    }} aria-controls={isOpen ? "cosmic-navigation-menu" : undefined} type="button" onClick={() => setIsOpen((previous) => !previous)} aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={isOpen} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.03] text-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition hover:border-[#DCBA5C]/40 hover:text-[#DCBA5C]">
                        <span className="text-lg leading-none">{isOpen ? "×" : "☰"}</span>
                    </button>
                    <Link href="/" className="public-wordmark text-lg font-semibold tracking-[0.28em] text-white" onClick={() => setIsOpen(false)}>COSMIC</Link>
                    {isOpen && (
                        <nav ref={menu} id="cosmic-navigation-menu" aria-label="All destinations" className="absolute left-0 top-14 max-h-[calc(100vh-5rem)] w-[min(88vw,340px)] overflow-y-auto rounded-2xl border border-white/10 bg-[#090D17]/95 p-2 shadow-2xl backdrop-blur-xl">
                            {renderItems("Explore", canAccessCreatorOS ? publicItems : publicDestinations, "text-[#DCBA5C]/80")}
                            <details className="public-nav-secondary"><summary>More to explore</summary>{renderItems("Reflection", deeperItems, "text-white/50")}</details>
                            {isAuthenticated && (<><div className="mx-3 my-2 border-t border-white/10" />{renderItems("Your Space", memberItems, "text-[#A884FF]/80")}</>)}
                            {!accessLoading && canAccessCreatorOS && (<><div className="mx-3 my-2 border-t border-white/10" />{renderItems("Creator OS", creatorItems, "text-[#7ED3FF]/80")}</>)}
                            {!accessLoading && canAccessAdmin && (<><div className="mx-3 my-2 border-t border-white/10" />{renderItems("Platform", adminItems, "text-[#F4D982]/80")}</>)}
                        </nav>
                    )}
                </div>

                {publicSurface && !worldSurface && <nav className="public-nav-links" aria-label="Public navigation">{primaryDestinations.map(item => <Link key={item.href} href={item.href} aria-current={isRouteActive(pathname, item.href) ? 'page' : undefined}>{item.label}</Link>)}</nav>}

                {title && <h1 className="hidden text-sm font-medium tracking-[0.14em] text-white/70 sm:block">{title}</h1>}

                <div className="flex items-center gap-2">
                    {supportsViewMode && <div className="hidden md:block"><CreatorModeSwitch compact /></div>}
                    {isAuthenticated && (
                        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-white/70 transition hover:border-[#DCBA5C]/35 hover:bg-[#DCBA5C]/10 hover:text-white max-[420px]:px-3">
                            <span className="hidden sm:inline">Sign Out</span><span className="sm:hidden">Out</span>
                        </button>
                    )}
                    <Link href={isAuthenticated?"/profile":"/auth"} aria-label={isAuthenticated?"Open profile":"Sign in to COSMIC"} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 bg-white/[0.03] text-white/75 transition hover:border-white/30 hover:text-white">
                        <UserCircleIcon className="h-7 w-7" />
                    </Link>
                </div>
            </div>
        </header>
    );
}
