
const axios = require('axios');

function cleanDomain(domain) {
  return domain
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
    .trim();
}

async function findDecisionMakers(domains) {
  console.log(`\n👥 Stage 2: Finding decision makers for ${domains.length} companies...`);

  const allContacts = [];
  const cleanDomains = domains.map(cleanDomain);

  try {
    console.log('   Searching Prospeo database...');

    const searchResponse = await axios.post(
      'https://api.prospeo.io/search-person',
      {
        page: 1,
        filters: {
          company: {
            websites: {
              include: cleanDomains
            }
          },
          person_seniority: {
            include: [
              "C-Suite",
              "Vice President",
              "Director",
              "Founder/Owner",
              "Head"
            ]
          }
        }
      },
      {
        headers: {
          'X-KEY': process.env.PROSPEO_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );

    const results = searchResponse.data.results || [];
    console.log(`   ✅ Found ${results.length} decision makers in search`);

    if (results.length === 0) {
      console.log('   ⚠️  No results from Prospeo search.');
      return [];
    }

    // Enrich top 5 only to save credits
    for (const result of results.slice(0, 5)) {
      const person = result.person;
      const company = result.company;

      try {
        console.log(`   📧 Getting email for ${person.first_name} ${person.last_name}...`);

        // ✅ CORRECT FORMAT: person_id goes inside "data" object
        const enrichResponse = await axios.post(
          'https://api.prospeo.io/enrich-person',
          {
            only_verified_email: false,
            data: {
              person_id: person.person_id  // ✅ inside data, correct field name
            }
          },
          {
            headers: {
              'X-KEY': process.env.PROSPEO_API_KEY,
              'Content-Type': 'application/json'
            }
          }
        );

        const enriched = enrichResponse.data.person;

        if (enriched?.email?.email) {
          allContacts.push({
            firstName: person.first_name || '',
            lastName: person.last_name || '',
            email: enriched.email.email,           // ✅ correct path
            title: person.job_title || '',
            company: company?.domain || company?.name || ''
          });
          console.log(`   ✅ ${person.first_name} ${person.last_name} — ${enriched.email.email}`);
        } else {
          console.log(`   ⚠️  No email for ${person.first_name} ${person.last_name}`);
        }

        // 2 second delay to avoid rate limit
        await new Promise(r => setTimeout(r, 2000));

      } catch (enrichError) {
        console.error(`   ❌ Enrich error:`, enrichError.response?.data || enrichError.message);
        await new Promise(r => setTimeout(r, 2000)); // wait even on error
      }
    }

  } catch (error) {
    console.error('❌ Prospeo search error:', error.response?.data || error.message);
  }

  console.log(`\n✅ Total valid contacts: ${allContacts.length}`);
  return allContacts;
}

module.exports = { findDecisionMakers };