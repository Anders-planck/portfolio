import { ScriptOnce } from '@tanstack/react-router'

/**
 * Where TanStack's scroll restoration keeps each history entry's position (the
 * router's `storageKey`, which `react-router` does not export); the reload test
 * of `e2e/block-first-paint.spec.ts` fails if it moves.
 */
const SCROLL_STORAGE_KEY = 'tsr-scroll-restoration-v1_3'

/**
 * Goes where the page is going to be, the saved position after a reload or
 * Back and else the anchor, then marks that chapter (`data-here`): the last
 * whose top the viewport has reached, a few pixels short included, as sections
 * are laid out in whole pixels.
 */
const LAND = `(function(){try{
var saved;
if(performance.getEntriesByType('navigation')[0].type!=='navigate'){
var entry=(JSON.parse(sessionStorage.getItem('${SCROLL_STORAGE_KEY}'))||{})[history.state&&history.state.__TSR_key||location.href];
saved=entry&&entry.window&&entry.window.scrollY}
if(saved!==undefined)scrollTo(0,saved);
else if(location.hash){var anchor=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(anchor)anchor.scrollIntoView()}
}catch(error){}
var here;
document.querySelectorAll('section[data-arrival]').forEach(function(section){if(section.getBoundingClientRect().top<=4)here=section});
if(here)here.setAttribute('data-here','')})()`

/**
 * Runs as the page is parsed, before the first paint: the server cannot know
 * where the page lands, so the CSS it renders for each chapter
 * (`opening-frame-style.tsx`, the `shift-*` variants) waits for this mark. The
 * browser would scroll only later, and the build leaves out TanStack's own
 * inline restoration.
 */
export function ArrivalScript() {
  return <ScriptOnce>{LAND}</ScriptOnce>
}
