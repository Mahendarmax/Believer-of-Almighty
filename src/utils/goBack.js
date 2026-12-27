// The header Back arrow. Goes to the previous screen when there is one inside
// the app; otherwise (page opened from a link, or after a refresh) it goes to
// the page's parent, so Back never does nothing and never leaves the app.
export function goBack(navigate, fallback = '/') {
  const idx = window.history.state?.idx
  if (typeof idx === 'number' && idx > 0) navigate(-1)
  else navigate(fallback, { replace: true })
}
