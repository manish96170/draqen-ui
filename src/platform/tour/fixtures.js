// Test fixture tour and its strings (not a pilot; pilot steps are TOUR-pilot). Used by the component test and
// the e2e page. The strings live here, not in locales/, because nothing in the product shows them.
/** @type {import('./tour-registry.js').TourDef} */
export const fixtureTour = {
  id: 'fixture.tour',
  steps: [
    {
      id: 'one',
      target: 'fixture.page.first',
      titleKey: 'tour.fixture.first.title',
      bodyKey: 'tour.fixture.first.body',
    },
    {
      id: 'two',
      target: 'fixture.page.second',
      titleKey: 'tour.fixture.second.title',
      bodyKey: 'tour.fixture.second.body',
      advanceOn: { event: 'click' },
    },
    {
      id: 'three',
      target: 'fixture.page.third',
      titleKey: 'tour.fixture.third.title',
      bodyKey: 'tour.fixture.third.body',
    },
  ],
};

export const fixtureStrings = {
  'tour.fixture.first.title': 'First',
  'tour.fixture.first.body': 'This is the first element.',
  'tour.fixture.second.title': 'Second',
  'tour.fixture.second.body': 'Click the second element.',
  'tour.fixture.third.title': 'Third',
  'tour.fixture.third.body': 'The last one.',
};
