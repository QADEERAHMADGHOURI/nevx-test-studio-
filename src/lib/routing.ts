import type { PageView } from '../types/marketplace';

export interface RouteState {
  page: PageView;
  selectedListingId: string;
  selectedGroupId: string | null;
  browseQuery: string;
  browseCategory: string;
  browseCity: string;
  openRequestForm?: boolean;
}

export const DEFAULT_ROUTE_STATE: RouteState = {
  page: 'home',
  selectedListingId: '',
  selectedGroupId: null,
  browseQuery: '',
  browseCategory: '',
  browseCity: '',
  openRequestForm: false,
};

function normalizePathname(pathname: string): string {
  const clean = (pathname || '/').replace(/\/+$/, '');
  return clean || '/';
}

export function parseLocationToRoute(pathname: string, search = ''): RouteState {
  const path = normalizePathname(pathname);
  const params = new URLSearchParams(search.startsWith('?') ? search : search ? `?${search}` : '');

  if (path === '/') {
    return { ...DEFAULT_ROUTE_STATE };
  }

  if (path === '/browse') {
    return {
      ...DEFAULT_ROUTE_STATE,
      page: 'buy',
      browseQuery: params.get('q') || '',
      browseCategory: params.get('category') || '',
      browseCity: params.get('city') || '',
    };
  }

  if (path === '/free') {
    return { ...DEFAULT_ROUTE_STATE, page: 'free' };
  }

  if (path === '/sell') {
    return { ...DEFAULT_ROUTE_STATE, page: 'sell' };
  }

  if (path === '/groups') {
    return { ...DEFAULT_ROUTE_STATE, page: 'groups', selectedGroupId: null };
  }

  if (path.startsWith('/groups/')) {
    const groupId = decodeURIComponent(path.slice('/groups/'.length)).trim();
    return {
      ...DEFAULT_ROUTE_STATE,
      page: 'groups',
      selectedGroupId: groupId || null,
    };
  }

  if (path === '/requests') {
    return {
      ...DEFAULT_ROUTE_STATE,
      page: 'requests',
      openRequestForm: params.get('new') === '1',
    };
  }

  if (path === '/messages') {
    return { ...DEFAULT_ROUTE_STATE, page: 'messages' };
  }

  if (path === '/saved') {
    return { ...DEFAULT_ROUTE_STATE, page: 'saved' };
  }

  if (path === '/profile') {
    return { ...DEFAULT_ROUTE_STATE, page: 'dashboard' };
  }

  if (path === '/admin') {
    return { ...DEFAULT_ROUTE_STATE, page: 'admin' };
  }

  if (path.startsWith('/book/')) {
    const listingId = decodeURIComponent(path.slice('/book/'.length)).trim();
    if (listingId) {
      return {
        ...DEFAULT_ROUTE_STATE,
        page: 'detail',
        selectedListingId: listingId,
      };
    }
    return { ...DEFAULT_ROUTE_STATE, page: 'buy' };
  }

  return { ...DEFAULT_ROUTE_STATE };
}

export function buildUrlFromRoute(route: RouteState): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'buy': {
      const params = new URLSearchParams();
      if (route.browseQuery.trim()) params.set('q', route.browseQuery.trim());
      if (route.browseCategory.trim()) params.set('category', route.browseCategory.trim());
      if (route.browseCity.trim()) params.set('city', route.browseCity.trim());
      const qs = params.toString();
      return qs ? `/browse?${qs}` : '/browse';
    }
    case 'free':
      return '/free';
    case 'sell':
      return '/sell';
    case 'groups':
      return route.selectedGroupId
        ? `/groups/${encodeURIComponent(route.selectedGroupId)}`
        : '/groups';
    case 'requests':
      return route.openRequestForm ? '/requests?new=1' : '/requests';
    case 'messages':
      return '/messages';
    case 'saved':
      return '/saved';
    case 'dashboard':
      return '/profile';
    case 'admin':
      return '/admin';
    case 'detail':
      return route.selectedListingId
        ? `/book/${encodeURIComponent(route.selectedListingId)}`
        : '/browse';
    default:
      return '/';
  }
}
