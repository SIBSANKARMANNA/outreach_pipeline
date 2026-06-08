
const axios = require('axios');



async function findLookalikes(seedDomain) {
  console.log(`\n🔍 Stage 1: Finding companies similar to ${seedDomain}...`);

  try {
    // Step 1: Get seed company details first
    const seedResponse = await axios.post(
      'https://api.apollo.io/v1/organizations/search',
      {
        page: 1,
        per_page: 1,
        q_organization_domains: seedDomain
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.APOLLO_API_KEY
        }
      }
    );

    const seedCompanies = seedResponse.data.organizations || [];
    let industryTags = [];

    if (seedCompanies.length > 0) {
      const seed = seedCompanies[0];
      industryTags = seed.industry_tag_ids || [];
      console.log(`   Seed company: ${seed.name}, Industry: ${seed.industry}`);
    }

    // Step 2: Search for similar companies using industry tags
    const searchBody = industryTags.length > 0
      ? {
          page: 1,
          per_page: 20,
          organization_industry_tag_ids: industryTags
        }
      : {
          page: 1,
          per_page: 20,
          q_keywords: seedDomain.split('.')[0]
        };

    const response = await axios.post(
      'https://api.apollo.io/v1/organizations/search',
      searchBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.APOLLO_API_KEY
        }
      }
    );

    const companies = response.data.organizations || [];

    const domains = companies
      .map(c => c.primary_domain)
      .filter(Boolean)
      .filter(d => d !== seedDomain)
      .filter(d => !d.includes('linkedin'))
      .slice(0, 8);

    if (domains.length === 0) {
      console.log('⚠️  No similar companies found.');
      return [];
    }

    console.log(`✅ Found ${domains.length} similar companies:`);
    domains.forEach(d => console.log(`   → ${d}`));

    return domains;

  } catch (error) {
    console.error('❌ Apollo error:', error.response?.data || error.message);
    return [];
  }
}

module.exports = { findLookalikes };

