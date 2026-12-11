# Archive

Code taken out of the app but kept for reuse. Nothing in this folder is built into index.html.

## scene.js: the intro court story (removed from onboarding Dec 6 2026)

The overhead futsal court animation (lose 0-2 in the first half, train, switch ends, win 3-2). Ben removed it from onboarding because it was too distracting, and asked to keep it.

It used to play on two onboarding screens: "They call you Unc" (first half) and "Who's Unc now?" (second half). Its CSS is still in `src/style.css` (`.stage.scene`, `.obscene` and the scene rules), so only the JS and the markup need to come back.

### To restore it

1. Move `archive/scene.js` back to `src/scene.js`.
2. In `build.py`, add `'scene.js'` back to the JS list, after `'moves.js'`.
3. In `src/app.js`, `renderSetup()`:
   - Put the stage back in the screen markup, where you want it:
     `<div class="stage scene obscene" id="scene"></div>`
   - Mount it after `rag(el);`:
     ```js
     if(st==='why1')SCENE.mount($('#scene',el),{nocap:1,a:1800,b:9400,still:7000});
     if(st==='comeback')SCENE.mount($('#scene',el),{nocap:1,a:13300,b:28200,still:27400});
     ```
     `a` and `b` are the start and end times (ms) of the clip to play, and `still` is the frame shown when reduced motion is on. Drop `nocap` to show the narration captions.
4. Run `python3 build.py && node --test test/second-half.test.js`.

## The spinning ball on the Let's go button (removed Dec 6 2026)

Markup was `<span>Let's go!</span>'+icon('ball','goball')+'` inside the welcome `.btn.go`. The `.goball` CSS and `@keyframes goball` are still in `src/style.css`.
