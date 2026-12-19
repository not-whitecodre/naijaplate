import type { Metadata } from "next";
import { Wordmark } from "@/components/brand";
import { Icon } from "@/components/icons";
import { QuietFooter } from "@/components/quiet-footer";

export const metadata: Metadata = { title: "You're offline", robots: { index: false } };

/*
  Saved by the service worker and shown, at the URL the person asked for,
  when a page can't load. It must work with no network, so it uses one
  small inline script (no bundles): it picks the app or public wording
  from the path, lists public pages the worker has saved, and shows a
  summary of the last plan if the plan screen left one on this phone.
*/

const SCRIPT = `(function(){
var p=location.pathname;
var app=/^\\/(plan|profile|around-me|vendor|onboarding|welcome)(\\/|$)/.test(p);
document.getElementById("o-app").hidden=!app;
document.getElementById("o-public").hidden=app;
document.getElementById("o-retry").onclick=function(){location.reload()};
if(app){try{var s=JSON.parse(localStorage.getItem("np-last-plan")||"null");
if(s&&s.meals&&s.meals.length){var box=document.getElementById("o-plan");box.hidden=false;
document.getElementById("o-plan-when").textContent=s.when;
var ul=document.getElementById("o-plan-list");
s.meals.forEach(function(m){var li=document.createElement("li");li.className="flex gap-3 py-2";
var a=document.createElement("span");a.className="w-20 shrink-0 text-muted";a.textContent=m.slot;
var b=document.createElement("span");b.className="min-w-0";b.textContent=m.text;li.append(a,b);ul.append(li);});}}catch(e){}}
var NAMES={"/":"Home","/about":"About","/how-it-works":"How it works","/for-eaters":"For eaters","/for-vendors":"For vendors","/for-suppliers":"For suppliers","/guide":"Balanced eating","/privacy":"Privacy","/terms":"Terms","/market":"Market","/signin":"Sign in","/signup":"Create your account"};
if(window.caches){caches.open("naijaplate-pages").then(function(c){return c.keys()}).then(function(keys){
var list=document.getElementById("o-saved-list");var n=0;
keys.reverse().forEach(function(k){var path=new URL(k.url).pathname;if(!NAMES[path]||path===p)return;
var li=document.createElement("li");var a=document.createElement("a");a.href=path;a.textContent=NAMES[path];
a.className="flex min-h-11 items-center rounded-control px-3 font-medium text-primary hover:bg-primary-tint";li.append(a);list.append(li);n++;});
if(n)document.getElementById("o-saved").hidden=false;}).catch(function(){});}
})();`;

export default function OfflinePage() {
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-md items-center px-5">
        {/* A plain link on purpose: offline, a full page load lets the worker answer. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="inline-flex min-h-11 items-center rounded-lg" aria-label="NaijaPlate home">
          <Wordmark compact />
        </a>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-10 pb-16">
        <span className="grid size-14 place-items-center rounded-full bg-warn-tint text-warn">
          <Icon name="offline" size={26} />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-[30px] leading-tight font-semibold">You&apos;re offline</h1>
          <p id="o-public" className="text-[16px] leading-relaxed text-muted">
            Check your connection and try again.
          </p>
          <p id="o-app" hidden className="text-[16px] leading-relaxed text-muted">
            NaijaPlate needs a connection to check what vendors near you have today. Your plan will be here when you&apos;re back online.
          </p>
        </div>

        <section id="o-plan" hidden className="flex flex-col gap-2 rounded-card border border-line bg-surface p-5">
          <h2 className="font-semibold">
            Your last plan <span id="o-plan-when" className="font-normal text-muted" />
          </h2>
          <ul id="o-plan-list" className="flex flex-col divide-y divide-line text-[15px]" />
          <p className="text-[13px] text-muted">Saved on this phone. Prices and what&apos;s sold out may have changed.</p>
        </section>

        <button
          id="o-retry"
          type="button"
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-control bg-primary px-6 font-medium text-white hover:bg-primary-strong"
        >
          <Icon name="refresh" />
          Try again
        </button>

        <section id="o-saved" hidden className="flex flex-col gap-1">
          <h2 className="text-sm font-medium text-muted">Pages you can still open</h2>
          <ul id="o-saved-list" className="-mx-3 flex flex-col" />
        </section>
      </main>
      <QuietFooter tight sample={false} className="max-w-md" />
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}
