import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../../lib/learning/catalog.json', import.meta.url)));
const surveyKey = 'tcf_course_interests';
const hvac = {strength:'hands', interest:'climate', setting:'buildings', practice:'fix', goal:'trade'};
const dataSkills = {strength:'details', interest:'data', setting:'office', practice:'check', goal:'tech'};
const a = '00000000-0000-4000-8000-000000000001';
const b = '00000000-0000-4000-8000-000000000002';

function testUser(id, name, answers) {
  return {
    id, email: name.toLowerCase() + '@example.test', aud: 'authenticated', role: 'authenticated',
    app_metadata: {provider: 'email'},
    user_metadata: {full_name: name, ...(answers && {[surveyKey]: {version: 1, answers}})},
  };
}

async function mockBackend(context, {completed = [], holdCatalogForB, failFirstSave = false} = {}) {
  const users = {[a]: testUser(a, 'LearnerA'), [b]: testUser(b, 'LearnerB', dataSkills)};
  const writes = [];
  const token = id => 'test-token-' + id;
  const userFrom = request => Object.values(users).find(user =>
    request.headers().authorization === 'Bearer ' + token(user.id));

  // Exercise the real Supabase JS client and its auth events against synthetic HTTP responses.
  await context.route('**/auth/v1/**', async route => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (pathname.endsWith('/token')) {
      const user = Object.values(users).find(entry => entry.email === request.postDataJSON().email);
      if (!user) return route.fulfill({status: 400, json: {msg: 'Unknown synthetic learner'}});
      return route.fulfill({json: {
        access_token: token(user.id), refresh_token: 'test-refresh-' + user.id,
        expires_in: 3600, token_type: 'bearer', user,
      }});
    }
    if (pathname.endsWith('/logout')) return route.fulfill({status: 204});

    const user = userFrom(request);
    if (!pathname.endsWith('/user') || !user) {
      return route.fulfill({status: 401, json: {msg: 'Unknown synthetic session'}});
    }
    if (request.method() === 'PUT') {
      if (failFirstSave) {
        failFirstSave = false;
        return route.fulfill({status: 422, json: {msg: 'Synthetic save failure'}});
      }
      const {data} = request.postDataJSON();
      writes.push({id: user.id, data});
      Object.assign(user.user_metadata, data);
    }
    return route.fulfill({json: user});
  });

  await context.route('**/api/organization/access', route => route.fulfill({json: {canAccessAdmin: false}}));
  await context.route('**/api/learning/catalog', async route => {
    const id = userFrom(route.request())?.id;
    if (id === b && holdCatalogForB) await holdCatalogForB;
    const courses = catalog.map(course => {
      const finished = id === a && completed.includes(course.slug);
      return {...course, accessible: id === a, percent: finished ? 100 : 0,
        completed: finished ? course.lesson_count : 0, nextLesson: 1};
    });
    await route.fulfill({json: {courses}});
  });
  return writes;
}

async function signIn(page, name) {
  await page.goto('/login');
  await page.getByLabel('Email', {exact: true}).fill(name.toLowerCase() + '@example.test');
  await page.getByLabel('Password', {exact: true}).fill('synthetic-password');
  await page.getByRole('button', {name: 'User Login', exact: true}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', {name: 'Welcome back, ' + name + '.'})).toBeVisible();
}

function recommendations(page) {
  return page.getByRole('list', {name: 'Your suggested courses'});
}

async function answer(page, answers) {
  for (const [question, choice] of Object.entries(answers)) {
    await page.locator(`input[name="${question}"][value="${choice}"]`).check();
    await page.getByRole('button', {name: question === 'goal' ? 'See my three courses' : 'Next question'}).click();
  }
}

async function expectResults(page, topSlug) {
  const cards = recommendations(page).getByRole('listitem');
  await expect(cards).toHaveCount(3);
  await expect(cards.first().getByRole('link')).toHaveAttribute('href', new RegExp('^/learn/' + topSlug + '(?:/|$)'));
}

test('shows three matches after save, replaces them on retake, and restores them in a new session', async ({page, context}) => {
  const writes = await mockBackend(context);
  await signIn(page, 'LearnerA');
  await page.getByRole('button', {name: 'Start interest survey'}).click();
  await answer(page, hvac);
  await expectResults(page, 'hvac-foundations');
  await expect(page.getByRole('heading', {name: 'Suggested courses for you'})).toBeFocused();

  await page.getByRole('button', {name: 'Retake survey'}).click();
  await expect(page.getByRole('radio', {name: 'Using my hands and tools'})).toBeChecked();
  await page.getByRole('button', {name: 'Cancel', exact: true}).click();
  await expectResults(page, 'hvac-foundations');

  await page.getByRole('button', {name: 'Retake survey'}).click();
  await answer(page, dataSkills);
  await expectResults(page, 'data-spreadsheets');
  expect(writes).toEqual([hvac, dataSkills].map(answers => ({
    id: a, data: {[surveyKey]: {version: 1, answers}},
  })));

  await page.reload();
  await expectResults(page, 'data-spreadsheets');
  await page.getByRole('button', {name: /Sign out/}).click();
  await expect(recommendations(page)).toHaveCount(0);
  await signIn(page, 'LearnerA');
  await expectResults(page, 'data-spreadsheets');
});

test('switches accounts in an open dashboard without inheriting access or progress', async ({page, context}) => {
  let releaseCatalog;
  const holdCatalogForB = new Promise(resolve => { releaseCatalog = resolve; });
  await mockBackend(context, {completed: ['office-documents'], holdCatalogForB});
  try {
    await signIn(page, 'LearnerA');
    await page.getByRole('button', {name: 'Start interest survey'}).click();
    await answer(page, hvac);
    await expectResults(page, 'hvac-foundations');
    await expect(recommendations(page).getByRole('link', {name: /^Open /})).toHaveCount(3);

    // Signing in from another tab exercises the SDK's cross-tab auth event.
    const otherTab = await context.newPage();
    await signIn(otherTab, 'LearnerB');
    await expect(page.getByRole('heading', {name: 'Welcome back, LearnerB.'})).toBeVisible();
    await expectResults(page, 'data-spreadsheets');
    await expect(recommendations(page).getByRole('link', {name: /^Explore /})).toHaveCount(3);
    await expect(recommendations(page).locator('a[href="/learn/office-documents"]')).toHaveCount(1);

    releaseCatalog();
    await expect(page.getByText('Your organization administrator can assign', {exact: false})).toBeVisible();
    await expect(recommendations(page).getByRole('link', {name: /^Explore /})).toHaveCount(3);
  } finally {
    releaseCatalog();
  }
});

test('routes restricted matches to outlines and keeps completed courses behind unfinished options', async ({page, context}) => {
  await mockBackend(context, {completed: ['hvac-foundations']});
  await signIn(page, 'LearnerA');
  await page.getByRole('button', {name: 'Start interest survey'}).click();
  await answer(page, hvac);
  await expect(recommendations(page).getByRole('listitem')).toHaveCount(3);
  await expect(recommendations(page).locator('a[href^="/learn/hvac-foundations"]')).toHaveCount(0);
  await expect(recommendations(page).getByRole('link', {name: /^Open /})).toHaveCount(3);

  await signIn(page, 'LearnerB');
  await expectResults(page, 'data-spreadsheets');
  await recommendations(page).getByRole('link', {name: /^Explore /}).first().click();
  await expect(page).toHaveURL(/\/learn\/data-spreadsheets$/);
  await expect(page.getByRole('link', {name: /Ask your organization for course access/})).toBeVisible();
  await expect(page.locator('a[href^="/learn/data-spreadsheets/"]')).toHaveCount(0);
});

test.describe('mobile survey', () => {
  test.use({viewport: {width: 320, height: 740}, isMobile: true, hasTouch: true});

  test('supports touch, keyboard focus and retrying a failed save at 320 pixels', async ({page, context}) => {
    const writes = await mockBackend(context, {failFirstSave: true});
    await signIn(page, 'LearnerA');
    await page.getByRole('button', {name: 'Start interest survey'}).tap();
    const survey = page.getByRole('region', {name: 'Course interest survey'});
    await expect(survey.locator('legend')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(survey.getByRole('radio').first()).toBeFocused();
    await page.keyboard.press('Space');
    await expect(survey.getByRole('radio').first()).toBeChecked();
    await survey.getByRole('button', {name: 'Next question'}).tap();
    await expect(survey.getByRole('radio', {name: 'How heating and cooling systems work'})).toBeVisible();

    const {strength, ...remaining} = hvac;
    await answer(page, remaining);
    await expect(survey.getByRole('alert')).toContainText('Your picks are still here');
    await expect(survey.getByRole('radio', {name: 'Explore training for a skilled trade'})).toBeChecked();
    await expect(recommendations(page)).toHaveCount(0);

    await survey.getByRole('button', {name: 'See my three courses'}).tap();
    await expectResults(page, 'hvac-foundations');
    expect(writes).toHaveLength(1);
    expect(await page.evaluate(() => window.innerWidth)).toBe(320);
    expect(await recommendations(page).evaluate(list => {
      const viewportWidth = window.innerWidth;
      return [...list.children].every(card => {
        const {left, right} = card.getBoundingClientRect();
        return left >= 0 && right <= viewportWidth;
      });
    })).toBe(true);
  });
});
