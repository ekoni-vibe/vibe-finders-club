const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const businessModels = require('../business-models');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('all four business models load with correct pipeline stages', () => {
  const expected = {
    finder: ['Lead', 'NCND Signed', 'Verified', 'Referral Payout'],
    wholesaler: ['Lead', 'Analysis', 'Contract', 'Assignment/Double Close', 'Closing'],
    agent: ['Lead', 'Pre-Listing', 'Active Listing', 'Under Contract', 'Closed'],
    international: ['Lead', 'Underwriting', 'LLC Acquisition', 'PM Handoff', 'Cash Flow'],
  };
  assert.deepEqual(Object.keys(businessModels.models), Object.keys(expected));
  for (const [id, stages] of Object.entries(expected)) {
    const model = businessModels.getModel(id);
    assert.deepEqual(model.stages, stages);
    assert.ok(model.stages.length > 0);
    assert.equal(new Set(model.stages).size, model.stages.length);
  }
});

test('underwriting calculators output correct math', () => {
  const wholesale = businessModels.calculateUnderwriting('wholesaler', {
    arv: 200000, rehab: 30000, listPrice: 100000, assignmentBuyerPrice: 120000,
  });
  assert.equal(wholesale.maximumAllowableOffer, (200000 * 0.7) - 30000);
  assert.equal(wholesale.assignmentFee, 20000);

  const investor = businessModels.calculateUnderwriting('international', {
    listPrice: 200000, monthlyRent: 2000, annualTaxes: 3000,
    annualOperatingExpenses: 2000, debtService: 6000, cashInvested: 50000,
    propertyManagementPercent: 10,
  });
  assert.equal(investor.capRate, 8.3);
  assert.equal(investor.cashOnCash, 21.2);

  const agent = businessModels.calculateUnderwriting('agent', {
    salePrice: 450000, commissionRatePercent: 6, agentSplitPercent: 80,
  });
  assert.equal(agent.grossCommission, 27000);
  assert.equal(agent.agentCommission, 21600);

  assert.equal(businessModels.calculateUnderwriting('finder', { fee: 5000 }).referralFee, 5000);
  assert.equal(
    businessModels.calculateUnderwriting('finder', {
      finderFeeType: 'assignment-percent', assignmentAmount: 20000, finderFeePercent: 15,
    }).referralFee,
    3000,
  );
});

test('no paywalls, checkout links, or Pro feature gates in DOM', () => {
  assert.doesNotMatch(html, /upgrade to pro/i);
  assert.doesNotMatch(html, /paid license required/i);
  assert.doesNotMatch(html, /commercial use requires/i);
  assert.doesNotMatch(html, /purchase a license/i);
  assert.doesNotMatch(html, /(?:href|src)\s*=\s*["'][^"']*(?:checkout|payment)/i);
  assert.doesNotMatch(html, /Stripe|Lemon Squeezy|Chapa/);
});

test('Support This Project modal displays donation instructions', () => {
  const modal = html.match(/<section id="support-project-modal"[\s\S]*?<\/section>/)?.[0];
  assert.ok(modal, 'Support This Project dialog should exist.');
  assert.match(modal, /Support This Project/);
  assert.match(modal, /Ebisa Wakjira Korssa/);
  assert.match(modal, /\+251 911 763 270/);
  assert.match(modal, /Western Union/);
  assert.match(modal, /MoneyGram/);
});

test('no Stripe, Lemon Squeezy, Chapa, or paid tier references remain', () => {
  assert.doesNotMatch(html, /Stripe/);
  assert.doesNotMatch(html, /Lemon Squeezy/);
  assert.doesNotMatch(html, /Chapa/);
  assert.doesNotMatch(html, /paid tier/i);
  const js = fs.readFileSync(path.join(root, 'business-models.js'), 'utf8');
  assert.doesNotMatch(js, /Stripe|Lemon Squeezy|Chapa/);
  assert.doesNotMatch(js, /paid tier/i);
});
