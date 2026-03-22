export const getCleanRouteLocation = (route) => {
  const query = { ...route.query }
  delete query.returnTo

  const location = { path: route.path }
  if (Object.keys(query).length > 0) {
    location.query = query
  }
  if (route.hash) {
    location.hash = route.hash
  }

  return location
}

export const getReturnToPath = (route, router) =>
  router.resolve(getCleanRouteLocation(route)).fullPath
