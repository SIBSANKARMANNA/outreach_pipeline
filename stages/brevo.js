const axios = require('axios');

function generateEmailBody(contact) {
  return `
Hi ${contact.firstName},

I came across ${contact.company} and was genuinely impressed by what your team is building.

I'm reaching out because we help companies like yours streamline their operations and scale faster — without adding overhead.

A few things we've helped similar companies achieve:
- 40% reduction in manual work through smart automation
- Faster decision-making with real-time data pipelines
- Seamless integration with existing tools

I'd love to show you a quick 15-minute demo tailored to ${contact.company}'s specific challenges.

Would you be open to a quick call this week?

Best regards,
Sibu
  `.trim();
}

async function sendOutreach(contacts) {
  console.log(`\n📧 Stage 3: Sending emails to ${contacts.length} contacts...`);

  let successCount = 0;
  let failCount = 0;

  for (const contact of contacts) {
    try {
      await axios.post(
        'https://api.brevo.com/v3/smtp/email',
        {
          sender: {
            name: 'Sibu',
            email: 'manna.sibsankar8@gmail.com' // ← replace with your Gmail
          },
          to: [
            {
              email: contact.email,
              name: `${contact.firstName} ${contact.lastName}`
            }
          ],
          subject: `Quick idea for ${contact.company}`,
          textContent: generateEmailBody(contact)
        },
        {
          headers: {
            'api-key': process.env.BREVO_API_KEY,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log(`   ✅ Email sent to ${contact.email} (${contact.title} at ${contact.company})`);
      successCount++;

      // Small delay between emails
      await new Promise(r => setTimeout(r, 300));

    } catch (error) {
      console.error(`   ❌ Failed to send to ${contact.email}:`, error.response?.data || error.message);
      failCount++;
    }
  }

  console.log(`\n📊 Email Summary: ${successCount} sent, ${failCount} failed`);
}

module.exports = { sendOutreach };