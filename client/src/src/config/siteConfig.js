const siteConfig = {
brand: {
name: 'Grovaya',
tagline: 'AI SEO + GEO Intelligence',
logoText: 'Rank',
accentText: 'AI',
logoIcon: 'sparkles',
primaryColor: '#8B5CF6',
secondaryColor: '#6366F1',
supportEmail: 'support@rankai.in',
},

navigation: [
{ label: 'Platform', href: '#platform' },
{ label: 'Solutions', href: '#solutions' },
{ label: 'How it works', href: '#how-it-works' },
{ label: 'Pricing', href: '#pricing' },
],

hero: {
eyebrow: 'AI SEO + GEO INTELLIGENCE PLATFORM',
title: 'Be the brand',
highlight: 'AI recommends.',
description:
'Understand how AI platforms discover and recommend your business. Find visibility gaps, analyse competitors and turn insights into measurable growth.',
primaryCta: 'Start your free trial',
secondaryCta: 'Explore the platform',
},

features: [
{
number: '01',
icon: 'scan',
title: 'AI Visibility Intelligence',
description:
'Discover when your business appears in AI-generated answers across supported providers and customer-intent prompts.',
tag: 'Discover',
},
{
number: '02',
icon: 'target',
title: 'Competitor Gap Finder',
description:
'Compare your brand with competitors and identify the prompts where they appear but your business does not.',
tag: 'Compare',
},
{
number: '03',
icon: 'microscope',
title: 'Evidence Explorer',
description:
'Inspect provider responses, detected mentions and available source references behind your visibility findings.',
tag: 'Verify',
},
{
number: '04',
icon: 'map',
title: 'Local GEO Intelligence',
description:
'Explore location-specific customer questions using your configured service areas, business category and services.',
tag: 'Local growth',
},
{
number: '05',
icon: 'search',
title: 'SEO Opportunity Audits',
description:
'Identify website and local SEO issues that may limit discoverability, with clear findings and improvement guidance.',
tag: 'Optimise',
},
{
number: '06',
icon: 'trending',
title: 'Actionable Growth Plans',
description:
'Turn findings into prioritised recommendations and compare future scans to understand what changed.',
tag: 'Improve',
},
],

steps: [
{
number: '01',
title: 'Set up your business',
description:
'Add your website, services, category, target locations and competitors.',
},
{
number: '02',
title: 'Discover your AI visibility',
description:
'Run configured prompts across the AI providers available in your plan.',
},
{
number: '03',
title: 'Turn insights into action',
description:
'Review evidence, find competitor gaps and follow prioritised recommendations.',
},
],

solutions: [
{
title: 'For local businesses',
description:
'Understand how your business appears for the services and locations that matter to your customers.',
bullets: [
'Location-specific visibility insights',
'Local competitor comparisons',
'Service and prompt opportunities',
],
},
{
title: 'For agencies',
description:
'Organise multiple client businesses and turn AI visibility findings into a repeatable reporting workflow.',
bullets: [
'Multi-client workspace foundation',
'Client-ready reporting',
'Centralised monitoring and recommendations',
],
},
],

pricing: {
trialDays: 7,
currency: 'INR',
plans: [
{
name: 'Starter',
price: 999,
interval: 'month',
description: 'For businesses starting with AI visibility.',
features: [
'Business visibility monitoring',
'Core AI scan access',
'GEO insights',
'Recommendations',
],
},
{
name: 'Growth',
price: 2499,
interval: 'month',
description: 'For growing businesses that need deeper insights.',
popular: true,
features: [
'Everything in Starter',
'Higher scan and response limits',
'Competitor intelligence',
'SEO opportunity insights',
'Reports and history',
],
},
{
name: 'Agency',
price: 5999,
interval: 'month',
description: 'For teams managing multiple client businesses.',
features: [
'Everything in Growth',
'Multi-client workflow',
'Higher usage limits',
'Client reporting workflow',
'Team access foundation',
],
},
],
disclaimer:
'Illustrative MVP pricing. Final quotas, taxes, payment terms and plan entitlements will be configured before paid launch.',
},

faqs: [
{
question: 'What does Grovaya measure?',
answer:
'Grovaya analyses observed responses from supported AI providers for your configured prompts. It helps you understand brand mentions, competitor presence and available evidence. It does not guarantee Google rankings or identical answers for every user.',
},
{
question: 'Which AI providers are supported?',
answer:
'The initial MVP is designed around OpenAI and Google Gemini. Availability depends on platform configuration, your workspace plan and valid provider access.',
},
{
question: 'Can I monitor multiple business locations?',
answer:
'Grovaya is being built for configurable businesses, service areas and locations. Available location analysis depends on the business profile and supported workflows.',
},
{
question: 'Is Grovaya suitable for agencies?',
answer:
'Yes. The MVP includes a workspace foundation for managing businesses and an agency-oriented workflow. Advanced white-label and enterprise features are planned for later.',
},
{
question: 'Does Grovaya automatically improve my rankings?',
answer:
'No platform can guarantee that. Grovaya identifies opportunities and recommends actions. You decide which changes to implement, then use later scans to observe changes in measured visibility.',
},
],

footer: {
description:
'Understand your visibility in AI-generated answers. Find gaps, verify evidence and take the next step.',
copyright: '© {year} Grovaya. All rights reserved.',
},
}

export default siteConfig
