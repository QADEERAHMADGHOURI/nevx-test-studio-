import assert from 'node:assert/strict';
import test from 'node:test';
import { buildUrlFromRoute, DEFAULT_ROUTE_STATE, parseLocationToRoute } from './routing';

test('parseLocationToRoute resolves root and standard pages cleanly', () => {
  assert.deepEqual(parseLocationToRoute('/'), DEFAULT_ROUTE_STATE);
  assert.equal(parseLocationToRoute('/free/').page, 'free');
  assert.equal(parseLocationToRoute('/sell').page, 'sell');
  assert.equal(parseLocationToRoute('/requests').page, 'requests');
  assert.equal(parseLocationToRoute('/messages').page, 'messages');
  assert.equal(parseLocationToRoute('/saved').page, 'saved');
  assert.equal(parseLocationToRoute('/profile').page, 'dashboard');
  assert.equal(parseLocationToRoute('/admin').page, 'admin');
});

test('parseLocationToRoute parses browse filters, campus group ID, and book listing ID', () => {
  const browse = parseLocationToRoute('/browse', '?q=CLRS&category=University+Books&city=Faisalabad');
  assert.equal(browse.page, 'buy');
  assert.equal(browse.browseQuery, 'CLRS');
  assert.equal(browse.browseCategory, 'University Books');
  assert.equal(browse.browseCity, 'Faisalabad');

  const grp = parseLocationToRoute('/groups/grp_gcuf');
  assert.equal(grp.page, 'groups');
  assert.equal(grp.selectedGroupId, 'grp_gcuf');

  const book = parseLocationToRoute('/book/lst_algo');
  assert.equal(book.page, 'detail');
  assert.equal(book.selectedListingId, 'lst_algo');
});

test('buildUrlFromRoute round-trips all views and query parameters', () => {
  const url = buildUrlFromRoute({
    page: 'buy',
    selectedListingId: '',
    selectedGroupId: null,
    browseQuery: 'Physics',
    browseCategory: 'College Books',
    browseCity: 'Lahore',
  });
  assert.equal(url, '/browse?q=Physics&category=College+Books&city=Lahore');
  assert.deepEqual(parseLocationToRoute('/browse', url.split('?')[1]), {
    ...DEFAULT_ROUTE_STATE,
    page: 'buy',
    browseQuery: 'Physics',
    browseCategory: 'College Books',
    browseCity: 'Lahore',
  });

  assert.equal(
    buildUrlFromRoute({ ...DEFAULT_ROUTE_STATE, page: 'groups', selectedGroupId: 'grp_nust' }),
    '/groups/grp_nust',
  );
  assert.equal(
    buildUrlFromRoute({ ...DEFAULT_ROUTE_STATE, page: 'detail', selectedListingId: 'lst_mdcat' }),
    '/book/lst_mdcat',
  );
  assert.equal(
    buildUrlFromRoute({ ...DEFAULT_ROUTE_STATE, page: 'requests', openRequestForm: true }),
    '/requests?new=1',
  );
  assert.equal(parseLocationToRoute('/requests', '?new=1').openRequestForm, true);
});

