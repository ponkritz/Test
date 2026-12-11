// Differences between Preact (preact/compat) and React that the app relies on, closed here so the components stay as
// they are for React.
//
// 1. Effect timing. Preact runs useEffect callbacks after the next paint. React does too, except after a discrete event (a click, a key
// press, typing, focus moving): then it runs them before the browser handles the next event, and the app relies on that
// (focus in a pop-up, the Escape handler of a drawer, the leave warning after typing). So after a discrete event the
// effects run right after the render; after anything else (pointing, a timer, a fetch) after the next paint as before —
// running those early too would, for example, let the scroll that brought an ⓘ into view close it again at once.
import { options } from 'preact'

const discreteEvents = ['beforeinput', 'change', 'click', 'compositionend', 'contextmenu', 'copy', 'cut', 'dblclick', 'focusin', 'focusout', 'input', 'keydown', 'keyup', 'mousedown', 'mouseup', 'paste', 'pointerdown', 'pointerup', 'submit', 'touchend', 'touchstart']
let discrete = false
for (const type of discreteEvents) window.addEventListener(type, () => { discrete = true; setTimeout(() => { discrete = false }) }, true)

// Preact's own "after the next paint": the next animation frame (or 35 ms when no frame comes), then a task.
function afterNextFrame(callback: () => void) {
  const done = () => { clearTimeout(timeout); cancelAnimationFrame(frame); setTimeout(callback) }
  const timeout = setTimeout(done, 35)
  const frame = requestAnimationFrame(done)
}

options.requestAnimationFrame = (callback) => { if (discrete) void Promise.resolve().then(callback); else afterNextFrame(callback) }

// 2. Props written as attributes. Preact sets a prop the element has as a property, and on removal sets that property
// to '' — for maxLength that is 0, so a field reused from another branch takes no text at all; React removes the
// attribute. And Preact writes an SVG element's props as attributes with the name as written, which for `tabIndex` is not
// the case-sensitive `tabindex`, so a chart is not focusable (its arrow keys and Enter would not work). These props are
// passed under their attribute name instead, so Preact sets and removes the attribute, as React does.
const asAttribute: Record<string, string> = { tabIndex: 'tabindex', maxLength: 'maxlength', minLength: 'minlength' }
// autoFocus: React focuses the element itself when it is first rendered, before any effect runs (a pop-up's own focus
// effect then leaves it there); Preact only writes the attribute. The element is focused once, right after the render.
const wantsFocus = new WeakSet<object>()
const focused = new WeakSet<Element>()
const vnode = options.vnode
options.vnode = (node) => {
  vnode?.(node) // preact/compat first: it gives an element's vnode a new props object
  const props = node.props as Record<string, unknown> | null
  if (typeof node.type === 'string' && props) {
    for (const name in asAttribute) if (name in props) { props[asAttribute[name]] = props[name]; delete props[name] }
    if ('autoFocus' in props) { if (props.autoFocus) wantsFocus.add(props); delete props.autoFocus }
  }
}

// 3. An attribute given as null or undefined. React removes it; Preact sets the element's property to '' instead, which
// leaves an empty attribute (title="" still counts as a title, e.g. the marker of a pop-up tab with an error). After each
// element is rendered, such an empty attribute is removed when its prop is null or undefined. `__e` is the element of a
// rendered vnode in Preact's build (its mangled `_dom`).
const removedWhenNull = ['title', 'id', 'lang', 'dir', 'name', 'placeholder', 'alt', 'autocomplete']
const diffed = options.diffed
options.diffed = (node) => {
  const element = (node as unknown as { __e?: Element | null }).__e
  const props = node.props as Record<string, unknown> | null
  if (typeof node.type === 'string' && element instanceof Element && props) {
    if (wantsFocus.has(props) && !focused.has(element)) { focused.add(element); void Promise.resolve().then(() => { if (element.isConnected) (element as HTMLElement).focus() }) }
    for (const name of removedWhenNull) if (props[name] == null && element.getAttribute(name) === '') element.removeAttribute(name)
    // 4. An input's value. React writes it to the value attribute as well as the property (so `input[value="…"]` finds
    // the field); Preact only sets the property.
    if (node.type === 'input' && props.type !== 'file' && (typeof props.value === 'string' || typeof props.value === 'number') && element.getAttribute('value') !== String(props.value)) element.setAttribute('value', String(props.value))
  }
  diffed?.(node)
}
