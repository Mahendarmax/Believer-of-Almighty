// Opens a page. The motion for leaving one page and arriving on the next is
// handled in one place for every navigation (see PageMotion in App.jsx), so
// this only navigates. The event argument is kept for existing callers.
export function openPage(navigate, to) {
  navigate(to)
}
