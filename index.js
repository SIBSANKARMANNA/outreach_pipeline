
require('dotenv').config();
const readline = require('readline-sync');
const { findLookalikes } = require('./stages/apollo');
const { findDecisionMakers } = require('./stages/prospeo');
const { sendOutreach } = require('./stages/brevo');

async function runPipeline() {
  console.log('===========================================');
  console.log('🚀  AUTOMATED OUTREACH PIPELINE');
  console.log('===========================================');

  // Get seed domain from user
  const seedDomain = readline.question('\nEnter seed company domain (e.g. stripe.com): ');

  if (!seedDomain) {
    console.log('❌ No domain entered. Exiting.');
    process.exit(1);
  }

  // ── Stage 1: Find lookalike companies ──
  const companies = await findLookalikes(seedDomain);
  if (companies.length === 0) {
    console.log('❌ No companies found. Exiting.');
    process.exit(1);
  }

  // ── Stage 2: Find decision makers ──
  const contacts = await findDecisionMakers(companies);
  if (contacts.length === 0) {
    console.log('❌ No contacts found. Exiting.');
    process.exit(1);
  }



  // ── Safety Checkpoint ──
  console.log('\n===========================================');
  console.log('⚠️   SAFETY CHECKPOINT');
  console.log('===========================================');
  console.log(`\nAbout to send emails to ${contacts.length} contacts:\n`);
  contacts.forEach((c, i) => {
    console.log(`  ${i + 1}. ${c.firstName} ${c.lastName} — ${c.title} at ${c.company}`);
    console.log(`     📧 ${c.email}`);
  });

  console.log('\n─────────────────────────────────────────');
  console.log('Options:');
  console.log('  test  → send ONE test email to yourself only');
  console.log('  yes   → send to ALL real contacts above');
  console.log('  no    → cancel, send nothing');
  console.log('─────────────────────────────────────────');
  const confirm = readline.question('\n⚡ Your choice (test/yes/no): ');

  if (confirm.toLowerCase() === 'no') {
    console.log('\n🛑 Cancelled. No emails were sent.');
    process.exit(0);
  }

  if (confirm.toLowerCase() === 'test') {
    // Replace all contacts with just yourself for testing
    const testContact = [{
      firstName: 'Test',
      lastName: 'User',
      email: process.env.TEST_EMAIL, // your own email
      title: 'Test',
      company: 'test-company.com'
    }];
    console.log(`\n🧪 TEST MODE — sending only to ${process.env.TEST_EMAIL}`);
    await sendOutreach(testContact);
  } else if (confirm.toLowerCase() === 'yes') {
    await sendOutreach(contacts);
  }

  console.log('\n===========================================');
  console.log('✅  PIPELINE COMPLETE!');
  console.log('===========================================\n');
}

runPipeline().catch(err => {
  console.error('💥 Pipeline crashed:', err.message);
  process.exit(1);
});