// Preact runs useEffect callbacks after the next paint; React runs them before the browser handles the next event
// after a click or a key press. The app relies on that (focus in a pop-up, the Escape handler of a drawer, the leave
// warning after typing), so effects are run right after the render instead of a frame later.
import { options } from 'preact'

options.requestAnimationFrame = (callback) => { void Promise.resolve().then(callback) }
