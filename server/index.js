import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(cors());
app.use(express.json());

// In-memory data store - NEW STRUCTURE: Firms and Contacts separated
const data = {
  firms: [],
  contacts: [],
  conversations: [],
  tasks: [],
  rounds: []
};

// Hardcoded users for demo
const users = [
  { id: '1', email: 'matt@demo.com', password: 'password123', name: 'Matt Vaillant' },
  { id: '2', email: 'sarah@demo.com', password: 'password123', name: 'Sarah Johnson' },
  { id: '3', email: 'demo@demo.com', password: 'demo', name: 'Demo User' }
];

// Simple session store (in-memory)
const sessions = new Map();

// Seed with real VC data - now split into Firms and Contacts
const seedData = () => {
  // Create the default round first
  data.rounds = [
    {
      id: 'round-1',
      name: 'SYNQ Seed+',
      targetAmount: 5000000,
      currency: 'USD',
      status: 'Active',
      startDate: new Date('2024-01-15'),
      description: 'SYNQ $5M US Seed+ Round',
      createdAt: new Date()
    }
  ];

  // Create firms first - with potentialChequeSize and roundId
  const firmsData = [
    // Active pipeline firms
    { name: 'LFX', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Follow Up', ownerId: '1', roundId: 'round-1' },
    { name: 'Progress Ventures', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 750000, website: '', notes: '', status: 'In Discussion', ownerId: '1', roundId: 'round-1' },
    { name: 'Penny Jar', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 250000, website: '', notes: '', status: 'Follow Up', ownerId: '1', roundId: 'round-1' },
    { name: 'Inovia', stage: 'Seed to Growth', focus: 'B2B/B2C SaaS, marketplaces', fundSize: 'Multiple funds', chequeSize: '', potentialChequeSize: 1500000, website: '', notes: '', status: 'In Discussion', ownerId: '1', roundId: 'round-1' },
    { name: 'BDC', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Passed', ownerId: '1', roundId: 'round-1' },
    { name: 'Silverton Partners', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 1000000, website: '', notes: '', status: 'In Discussion', ownerId: '1', roundId: 'round-1' },
    { name: 'Silicon Road Ventures', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 400000, website: '', notes: '', status: 'Follow Up', ownerId: '2', roundId: 'round-1' },
    { name: 'VMG Partners', stage: 'Growth', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: '', status: 'Passed', ownerId: '2', roundId: 'round-1' },
    { name: 'James Mccann (Angel)', stage: 'Angel', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 100000, website: '', notes: '', status: 'In Discussion', ownerId: '1', roundId: 'round-1' },
    { name: 'W23', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 500000, website: '', notes: '', status: 'Follow Up', ownerId: '2', roundId: 'round-1' },
    { name: 'Framework', stage: 'Seed', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 350000, website: '', notes: '', status: 'Follow Up', ownerId: '2', roundId: 'round-1' },
    // Target firms
    { name: 'Forerunner Ventures', stage: 'Early-stage', focus: 'Consumer & retail/CPG tech, AI', fundSize: '$500M (Fund VII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Glossier, Jet.com, Warby Parker, Chime. AI + consumer-centric themes. Total AUM ~$3B.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Strong AI + consumer thesis aligns well with our positioning. High-value target for Series A.' },
    { name: 'Maveron', stage: 'Early-stage', focus: 'Consumer-only (tech-enabled products/services)', fundSize: '$225M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Founded by Howard Schultz (Starbucks). Focused exclusively on consumer startups. AUM ~$1.3B.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Consumer-only focus. Strong operational support from Starbucks founder network.' },
    { name: 'JamJar Investments', stage: 'Early-stage', focus: 'Consumer tech and FMCG', fundSize: '~$100M est.', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Run by Innocent Drinks founders. London-based. Invested in Graze, Propercorn. B2C only.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'B2C only - evaluate fit. Strong FMCG/D2C expertise from Innocent Drinks background.' },
    { name: 'CircleUp Growth Partners', stage: 'Growth', focus: 'CPG and consumer brands, AI-driven analytics', fundSize: '$125M (Growth Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Strong AI data layer (Helio) used in investment decisions. Invested in Halo Top, Liquid I.V.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'AI-first investment approach with Helio platform. Good alignment on data-driven thesis.' },
    { name: 'Imaginary Ventures', stage: 'Early to Growth', focus: 'Retail tech, D2C, CPG brands', fundSize: '$500M (Fund III)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised $500M Fund III; portfolio includes Skims, Reformation. Consumer-focused, transatlantic (US & EU).', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Large fund with consumer/retail focus. Transatlantic presence good for expansion.' },
    { name: 'XRC Ventures', stage: 'Pre-seed to Seed', focus: 'Retail tech, supply chain, CPG, logistics', fundSize: '$100M+ (Accelerator Fund V)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Active accelerator fund. Focus on enterprise retail innovation. Backs early pilots with major retailers.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Accelerator model with retail pilot connections. Good for early validation partnerships.' },
    { name: 'Selva Ventures', stage: 'Seed', focus: 'Consumer health & wellness brands', fundSize: '$34M (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Verb Energy, Madhappy, JuneShine. Consumer brand heavy; supports go-to-market strategies.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Smaller fund but strong GTM support. Good for consumer brand positioning.' },
    { name: 'BrandProject', stage: 'Seed', focus: 'Consumer brand and tech startups', fundSize: '$43M (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Backed Freshly, Persona, Daily Harvest. Seed-stage focus with heavy operational support.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Strong operational support model. Good fit for hands-on investor relationship.' },
    { name: 'Left Lane Capital', stage: 'Series A/B to Growth', focus: 'Consumer internet & commerce infrastructure', fundSize: '$1.4B (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised $1.4B Fund II for growth/early-stage rounds. Also does growth-stage but actively backs Series A/B in CPG & retail.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Large fund with flexibility across stages. Good for Series A with growth potential.' },
    { name: 'GV (Google Ventures)', stage: 'Multi-stage', focus: 'Sector-agnostic; strong consumer/retail presence', fundSize: '$5B+ AUM', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Actively investing in retail tech, marketplaces, and consumer AI. Backed Nest, Jet.com, Blue Bottle.', status: 'Bounced', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC with Google resources. Email bounced - find alternate contact.' },
    { name: 'General Catalyst', stage: 'Early to Growth', focus: 'Consumer, commerce tech, and marketplaces', fundSize: '$4.6B (Fund XI)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Ongoing investments across early to growth stages. Backers of Airbnb, Warby Parker, Gopuff.', status: 'Bounced', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC. Email bounced - find alternate contact through network.' },
    { name: 'Bain Capital Ventures', stage: 'Multi-stage', focus: 'Commerce infra, B2B SaaS, retail tech', fundSize: '$1.9B (2023)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Closed new funds totaling $1.9B in 2023. Invested in Attentive, Mirakl, GoCardless.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Strong commerce infrastructure thesis. Good fit for retail tech positioning.' },
    { name: 'Lerer Hippeau', stage: 'Seed', focus: 'Consumer products, commerce tech', fundSize: '$230M (Seed Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Active seed funder with strong D2C and CPG focus. Backers of Allbirds, Glossier, Casper.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Seed specialists with iconic D2C portfolio. Strong brand-building expertise.' },
    { name: 'Felicis Ventures', stage: 'Early to Breakout', focus: 'Consumer, retail SaaS, AI/ML', fundSize: '$825M (Fund VIII)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Closed $825M in 2023 for early and breakout stages. Invested in Shopify, Gusto, Notion.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'AI/ML + consumer thesis. Strong portfolio companies. High priority target.' },
    { name: 'Torch Capital', stage: 'Early-stage', focus: 'Brand-driven tech companies (consumer)', fundSize: '$200M est. (Fund II)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Raised second fund in 2022, active in food and consumer platforms. Invested in Sweetgreen, Daring, OpenStore.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Food/consumer platform focus. Good fit for retail/consumer positioning.' },
    { name: 'Peterson Ventures', stage: 'Pre-seed/Seed', focus: 'Consumer, commerce infra', fundSize: '$65M (Fund IV)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Focused on very early stage; 100+ consumer investments. Backed Bonobos, Allbirds, Ethos.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'High volume seed investor. Good for early stage if raising smaller round.' },
    { name: 'Unilever Ventures', stage: 'Growth', focus: 'Beauty, wellness, retail-focused CPG', fundSize: 'Corporate evergreen', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Corporate venture arm investing in growth-stage CPG and tech. Backed True Botanicals, Nutrafol, Seventh Sense.', status: 'Target', ownerId: '1', roundId: 'round-1', insights: 'Strategic corporate VC. Good for distribution/partnership opportunities.' },
    // Canadian VCs
    { name: 'Real Ventures', stage: 'Seed', focus: 'Tech across Canada, SaaS/AI', fundSize: 'Multiple seed funds', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Nationwide reach; founder-first approach; HQ in Montreal and Toronto.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'Strong Canadian seed presence. Good for local ecosystem support.' },
    { name: 'Version One Ventures', stage: 'Seed', focus: 'SaaS, fintech, crypto, marketplaces', fundSize: '~$35M+', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Vancouver-based; early backer of Indochino, Wattpad, Uniswap.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'Strong marketplace/commerce background. Good Vancouver connection.' },
    { name: 'Golden Ventures', stage: 'Seed', focus: 'Software, AI, info tech', fundSize: '', chequeSize: '$500K–$2M', potentialChequeSize: 0, website: '', notes: 'Toronto-based; invested in ApplyBoard, Yesware.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'Toronto seed specialist. Good for Canadian market entry.' },
    { name: 'Panache Ventures', stage: 'Pre-seed/Seed', focus: 'Nationwide tech investing', fundSize: '', chequeSize: '$250K–$1M', potentialChequeSize: 0, website: '', notes: 'Wide sector coverage; many early-stage Canadian tech founders.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'High activity pre-seed/seed. Good for smaller check sizes.' },
    { name: 'Vanedge Capital', stage: 'Early to Growth', focus: 'Hard tech, analytics, B2B software', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Vancouver HQ; deep-tech orientation.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'Deep-tech focus may align with hardware/AI angle.' },
    { name: 'Staircase Ventures', stage: 'Seed', focus: 'AI in western Canada', fundSize: 'C$34M (Fund I)', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Calgary-based; invested in Fillip, Sibli, Galatea.', status: 'Target', ownerId: '2', roundId: 'round-1', insights: 'AI-focused seed fund. Good fit for AI radio positioning.' },
    { name: '20VC Fund', stage: 'Seed to Series A', focus: 'Tech', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', roundId: 'round-1', insights: 'High profile fund with podcast reach. Good for visibility.' },
    { name: 'Gil Capital', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', roundId: 'round-1' },
    { name: 'Zeev Ventures', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', roundId: 'round-1' },
    { name: 'Basecase', stage: 'Earlier stage', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Email - responded not a fit. She does earlier.', status: 'Not a Fit', ownerId: '1', roundId: 'round-1', insights: 'Stage mismatch - they focus on earlier stage than our current round.' },
    { name: 'Wishcoff Ventures', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', roundId: 'round-1' },
    { name: 'Also Capital', stage: '', focus: '', fundSize: '', chequeSize: '', potentialChequeSize: 0, website: '', notes: 'Outreach via LinkedIn.', status: 'Contacted', ownerId: '1', roundId: 'round-1' },
    // Greenfield - Top prospects for retail/frontline worker tech (100+ firms)
    // === TIER 1: IDEAL FIT - Frontline Worker & Workforce Management Focused ===
    { name: 'Emergence Capital', stage: 'Series A to B', focus: 'Enterprise SaaS, Cloud, Frontline Workers', fundSize: '$1B+ AUM', chequeSize: '$10-25M', potentialChequeSize: 0, website: 'https://www.emcap.com', notes: 'Premier enterprise SaaS investor. Backed Salesforce, Box, Zoom, Yammer. Strong thesis on "Service Cloud" and frontline worker enablement. 2.7B deskless workers is core thesis.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'IDEAL FIT: Explicit frontline worker thesis. Portfolio includes workforce enablement companies. Strong enterprise sales expertise.' },
    { name: 'Acadian Ventures', stage: 'Seed to Series A', focus: 'HR Tech, Workforce Management, Enterprise Software', fundSize: '$50M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://acadianventures.com', notes: 'Portfolio includes Deputy (scheduling), Beekeeper (frontline comms), Harri (hospitality workforce). Partners have operational HR tech experience.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'PERFECT THESIS MATCH: Dedicated HR tech/workforce management focus. Similar frontline worker personas.' },
    { name: 'Counterpart Ventures', stage: 'Seed to Series A', focus: 'HR Tech, B2B SaaS, Mobility, Marketplaces', fundSize: '$100M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://counterpart.vc', notes: 'Specialized HR tech fund. Backed RemoFirst. Focus on global employment and remote work platforms. Speed, conviction, partnership emphasis.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'HR tech specialist with workforce management expertise. Fast decision-making.' },
    { name: 'NFX', stage: 'Seed', focus: 'HR Tech, Network Effects, Marketplaces', fundSize: '$500M+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.nfx.com', notes: 'Consistently ranked top-3 seed investor in HR tech. Focus on network effects businesses. Strong marketplace and platform thesis.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Top-ranked HR tech seed investor. Network effects expertise could help scale retail platform.' },
    { name: 'Workday Ventures', stage: 'Seed to Series B', focus: 'HR Tech, AI, Enterprise Software', fundSize: 'Corporate Evergreen', chequeSize: '$2-10M', potentialChequeSize: 0, website: 'https://www.workday.com/ventures', notes: '10+ AI-focused HR investments since 2023 including Censia, Sana, Paradox. Strategic corporate investor with distribution.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strategic value: Workday distribution and enterprise HR buyer relationships.' },

    // === TIER 1: IDEAL FIT - Retail Technology Focused ===
    { name: 'Commerce Ventures', stage: 'Seed to Series C', focus: 'Retail Tech, Commerce Infrastructure, Fintech', fundSize: '$200M+ (Fund IV)', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://commerce.ventures', notes: '181 portfolio companies, 19 IPOs including Bill.com, Marqeta, Forter. Deep retailer network: Walmart, Target, Kroger.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'HIGHLY RELEVANT: Pure-play retail tech investor with direct retailer relationships.' },
    { name: 'XRC Labs', stage: 'Pre-seed to Seed', focus: 'Retail Tech, Supply Chain, CPG, Logistics', fundSize: '$100M+ (Fund V)', chequeSize: '$100K-500K', potentialChequeSize: 0, website: 'https://www.xrclabs.com', notes: 'Accelerator fund with enterprise retail innovation focus. Facilitates pilots with major retailers. Active corporate partner network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Accelerator with retail pilot connections. Good for early validation partnerships.' },
    { name: 'Pereg Ventures', stage: 'Seed to Series B', focus: 'Retail Tech, Data Analytics, Commerce', fundSize: '$150M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://peregventures.com', notes: 'Data and analytics-focused retail tech investor. Portfolio includes Bringg, RetailNext. Strong operational retail expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Retail data/analytics focus. Could help with retail intelligence positioning.' },
    { name: 'RevTech Ventures', stage: 'Seed to Series A', focus: 'Retail Tech, E-commerce, Consumer', fundSize: '$75M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://revtechventures.com', notes: 'Dallas-based retail tech specialist. Portfolio includes Cart.com, FindMine. Strong CPG and retail brand network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Pure retail tech focus with CPG network connections.' },
    { name: 'Mu Ventures', stage: 'Seed', focus: 'Commerce Enablement, Retail Tech, B2B', fundSize: '$50M+', chequeSize: '$500K-2M', potentialChequeSize: 0, website: 'https://muventures.com', notes: 'NYC-based commerce enablement specialist. Portfolio includes Balance, Alloy Automation. Focus on B2B commerce infrastructure.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Commerce enablement focus aligns with retail infrastructure play.' },

    // === TIER 2: STRONG FIT - Enterprise SaaS & B2B ===
    { name: 'Work-Bench', stage: 'Seed to Series A', focus: 'Enterprise Tech, B2B Software, NYC-focused', fundSize: '$97M (Fund III)', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://www.work-bench.com', notes: 'Fortune 500 corporate network. Portfolio includes Cockroach Labs, Catalyst, Socure. Known for enterprise pilot facilitation.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'STRATEGIC VALUE: Enterprise network could accelerate retail partnerships.' },
    { name: 'FJ Labs', stage: 'Seed to Series B', focus: 'Marketplaces, Commerce, Consumer Tech', fundSize: '$500M+ AUM', chequeSize: '$250K-5M', potentialChequeSize: 0, website: 'https://www.fjlabs.com', notes: '36 retail investments last year. 1000+ portfolio companies, 300+ exits. Founded by OLX/Craigslist entrepreneurs.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'HIGH VOLUME: Most active retail investor. Fast decisions, founder-friendly.' },
    { name: 'Matrix Partners', stage: 'Seed to Series B', focus: 'B2B SaaS, Digital Health, AI/ML, Software', fundSize: '$4B+ AUM', chequeSize: '$1-20M', potentialChequeSize: 0, website: 'https://www.matrixpartners.com', notes: 'Founded 1977. $4B+ invested. Portfolio includes HubSpot, Canva, Zendesk. Strong B2B SaaS track record.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 B2B SaaS investor with strong operational support.' },
    { name: 'Point Nine Capital', stage: 'Seed', focus: 'B2B SaaS, Marketplaces, Mobile Apps', fundSize: '$300M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://www.pointnine.com', notes: 'Berlin-based. 65%+ of seed companies raise Series A. Strong European presence with US/Canada reach.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'High seed-to-Series A conversion. Good for international expansion.' },
    { name: 'SaaStr Fund', stage: 'Seed to Series A', focus: 'SaaS, B2B, Enterprise', fundSize: '$90M', chequeSize: '$500K-6M', potentialChequeSize: 0, website: 'https://www.saastr.com/fund', notes: 'Pure SaaS focus. Portfolio includes RevenueCat, Algolia, Talkdesk. Strong SaaS community and events network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'SaaS specialist with strong community reach.' },
    { name: 'Frontline Ventures', stage: 'Seed to Series B', focus: 'B2B SaaS, Enterprise Software', fundSize: '$300M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://frontline.vc', notes: 'Europe/North America B2B focus. Portfolio includes Navan, Workvivo, Signal AI. Frontline Growth helps US expansion.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong B2B portfolio. Good for transatlantic expansion.' },
    { name: 'Bessemer Venture Partners', stage: 'Multi-stage', focus: 'Cloud, SaaS, Consumer, Healthcare', fundSize: '$19B AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.bvp.com', notes: 'Century-old firm. Portfolio includes Pinterest, Shopify, Twilio, LinkedIn. Active in HR AI including Leena AI, Hibob.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC with HR tech interest. Strong brand and network.' },
    { name: 'Accel', stage: 'Multi-stage', focus: 'Software, SaaS, Consumer, Fintech', fundSize: '$3B+ (recent funds)', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.accel.com', notes: '23 deals Q2 2024 including HR workforce software. Portfolio includes Spotify, Slack, Dropbox, Facebook.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC actively investing in workforce software.' },
    { name: 'Greylock Partners', stage: 'Seed to Series B', focus: 'Enterprise, Consumer, AI/ML', fundSize: '$1B+ (Fund 17)', chequeSize: '$1-25M', potentialChequeSize: 0, website: 'https://greylock.com', notes: 'Early-stage focus spanning talent acquisition to people analytics. Portfolio includes LinkedIn, Airbnb, Discord.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong enterprise SaaS and people tech interest.' },
    { name: 'Kleiner Perkins', stage: 'Seed to Growth', focus: 'Enterprise, Consumer, Hardtech, Climate', fundSize: '$1.8B+ (Fund 20)', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.kleinerperkins.com', notes: 'Backed Rippling from early stages. Portfolio includes Google, Amazon, Slack. Strong operational support.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 with active HR tech interest (Rippling backer).' },

    // === TIER 2: STRONG FIT - Consumer & D2C (Retail Brand Expertise) ===
    { name: 'Forerunner Ventures', stage: 'Seed to Series B', focus: 'Consumer, E-commerce, Retail, D2C', fundSize: '$500M (Fund VII)', chequeSize: '$5-15M', potentialChequeSize: 0, website: 'https://forerunnerventures.com', notes: '36 investments last year. 147 portfolio companies, 6 unicorns. Backed Warby Parker, Glossier, Chime, Oura.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Premier consumer/retail investor. Deep brand and retail expertise.' },
    { name: 'Lerer Hippeau', stage: 'Pre-seed to Seed', focus: 'Consumer, D2C, Commerce Tech', fundSize: '$230M (Fund VIII)', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://www.lererhippeau.com', notes: '400+ portfolio companies. Backed Allbirds, Casper, Glossier, Warby Parker. NYC-based with strong brand focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Iconic D2C portfolio. Strong brand-building expertise.' },
    { name: 'Felix Capital', stage: 'Seed to Growth', focus: 'Digital Lifestyle, Creative Brands, Consumer Tech', fundSize: '$600M+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.felixcap.com', notes: '85 portfolio companies, 11 unicorns. Backed Farfetch, Peloton, Ledger. London-based with global reach.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong digital lifestyle thesis. European presence valuable.' },
    { name: 'Greycroft', stage: 'Seed to Series A', focus: 'Consumer, Marketplaces, Sustainability, D2C', fundSize: '$500M+', chequeSize: '$4-12M', potentialChequeSize: 0, website: 'https://www.greycroft.com', notes: '461 portfolio companies. Backed Venmo, Acorns, Bird, Bumble, HuffPost. Strong consumer brand track record.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Large consumer portfolio with marketplace expertise.' },
    { name: 'Maveron', stage: 'Seed to Series B', focus: 'Consumer-only, Tech-enabled Products', fundSize: '$225M (Fund VIII)', chequeSize: '$3-15M', potentialChequeSize: 0, website: 'https://www.maveron.com', notes: 'Founded by Howard Schultz (Starbucks). B Corp certified. Consumer-only focus, culture-changing brands.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Consumer-only. Starbucks founder network = retail operations expertise.' },
    { name: 'Cowboy Ventures', stage: 'Seed', focus: 'D2C, Marketplaces, Consumer Software', fundSize: '$100M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://www.cowboy.vc', notes: 'Backed Dollar Shave Club, Brandless. Focus on "Life 2.0" products transforming daily life.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong D2C exits. Consumer transformation thesis.' },
    { name: 'Craft Ventures', stage: 'Seed to Series B', focus: 'Enterprise, Consumer Electronics, E-Commerce, Marketplaces', fundSize: '$2B+', chequeSize: '$2-30M', potentialChequeSize: 0, website: 'https://www.craftventures.com', notes: 'Founded by David Sacks. Portfolio includes Tesla, SpaceX, Reddit. Strong operational expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'High-profile fund with operational support.' },
    { name: 'CRV', stage: 'Seed to Growth', focus: 'Consumer Tech, E-commerce Infrastructure, PropTech', fundSize: '$3B+ AUM', chequeSize: '$5-50M', potentialChequeSize: 0, website: 'https://www.crv.com', notes: 'Founded 1970. Portfolio includes Twitter, Zendesk, DoorDash. Strong consumer and commerce infrastructure.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 with commerce infrastructure interest.' },

    // === TIER 2: STRONG FIT - CPG & Consumer Brands ===
    { name: 'VMG Partners', stage: 'Growth', focus: 'Branded Consumer Products, CPG, D2C', fundSize: '$1B+', chequeSize: '$10-100M', potentialChequeSize: 0, website: 'https://vmgpartners.com', notes: 'Notable exits: Drunk Elephant ($845M), Justin\'s (Hormel). KIND, Sun Bum in portfolio. Deep CPG operational expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Premier CPG investor. Strong retail distribution expertise.' },
    { name: 'VMG Catalyst', stage: 'Early to Growth', focus: 'Food, Beverage, Beauty, Wellness', fundSize: '$200M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://vmgpartners.com/catalyst', notes: 'Earlier stage arm of VMG. Consumer brand focus with strong operational support.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'VMG network access at earlier stage.' },
    { name: 'CircleUp Growth Partners', stage: 'Early-stage', focus: 'CPG Brands, AI-driven Analytics', fundSize: '$125M (Growth Fund II)', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://circleup.com', notes: 'AI data layer (Helio) for investment decisions. Portfolio includes Halo Top, HUM Nutrition, 4505 Meats.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'AI-first approach. Data-driven thesis alignment.' },
    { name: 'L Catterton', stage: 'Growth Equity/Buyouts', focus: 'Consumer Brands All Categories', fundSize: '$30B+ AUM', chequeSize: '$50-500M+', potentialChequeSize: 0, website: 'https://www.lcatterton.com', notes: 'LVMH-backed. Portfolio includes Peloton, Sweaty Betty. Largest consumer-focused PE firm globally.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strategic for later rounds. Global consumer brand expertise.' },
    { name: 'TSG Consumer Partners', stage: 'Growth Equity', focus: 'Food, Beverage, Beauty, Fitness Brands', fundSize: '$10B+ AUM', chequeSize: '$50-500M', potentialChequeSize: 0, website: 'https://www.tsgconsumer.com', notes: 'Portfolio includes Revolve, Canyon Bicycles, Backcountry. Deep CPG operational expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'CPG growth equity leader. Strong for later rounds.' },
    { name: 'BrandProject', stage: 'Seed', focus: 'Consumer Brand and Tech Startups', fundSize: '$43M (Fund II)', chequeSize: '$250K-2M', potentialChequeSize: 0, website: 'https://brandproject.com', notes: 'Backed Freshly, Persona, Daily Harvest. Heavy operational support for early-stage brands.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Hands-on operational support for consumer brands.' },
    { name: 'Coefficient Capital', stage: 'Seed to Series A', focus: 'D2C Brands, Commerce Infrastructure', fundSize: '$100M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://coefficient.vc', notes: 'Focus on modern commerce brands. Strong founder community and network effects.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'D2C specialist with commerce infrastructure interest.' },

    // === TIER 3: GOOD FIT - General Tech with Retail/Consumer Interest ===
    { name: 'a16z (Andreessen Horowitz)', stage: 'Multi-stage', focus: 'Software, Consumer, Fintech, Bio, Crypto', fundSize: '$35B AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://a16z.com', notes: 'Tier 1 VC. Portfolio includes Facebook, Coinbase, Airbnb, Instacart. Strong operational platform.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC. Consumer and marketplace expertise.' },
    { name: 'Sequoia Capital', stage: 'Multi-stage', focus: 'Technology, Consumer, Enterprise', fundSize: '$85B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.sequoiacap.com', notes: 'Backed Rippling Series G. Portfolio includes Apple, Google, WhatsApp, Stripe. Premier VC globally.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 VC with active HR tech interest.' },
    { name: 'General Catalyst', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Healthcare, Climate', fundSize: '$25B+ AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.generalcatalyst.com', notes: 'Led Awardco Series A. Portfolio includes Stripe, Snapchat, Airbnb, Gopuff.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 with active HR tech and commerce investments.' },
    { name: 'Tiger Global', stage: 'Growth', focus: 'Consumer, Software, Fintech', fundSize: '$51B AUM', chequeSize: '$10-100M+', potentialChequeSize: 0, website: 'https://www.tigerglobal.com', notes: 'Aggressive growth investor. Portfolio includes Spotify, Peloton, Warby Parker. Fast due diligence.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Fast-moving growth capital for later rounds.' },
    { name: 'Coatue Management', stage: 'Growth', focus: 'Technology, Consumer, Enterprise', fundSize: '$75B+ AUM', chequeSize: '$10-200M', potentialChequeSize: 0, website: 'https://www.coatue.com', notes: 'Led Rippling Series F at $13.5B. Aggressive crossover fund with public market expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Active HR tech investor (Rippling backer).' },
    { name: 'Insight Partners', stage: 'Growth', focus: 'Software, Data, Tech-enabled Services', fundSize: '$90B+ AUM', chequeSize: '$10-500M', potentialChequeSize: 0, website: 'https://www.insightpartners.com', notes: 'ScaleUp platform for growth companies. $400M+ annual software investment. Strong operational support.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'ScaleUp program valuable for growth stage.' },
    { name: 'Index Ventures', stage: 'Multi-stage', focus: 'Consumer, Marketplaces, SaaS, Fintech', fundSize: '$3B+', chequeSize: '$2-100M', potentialChequeSize: 0, website: 'https://www.indexventures.com', notes: 'Portfolio includes Dropbox, Etsy, Glossier, Figma. Strong marketplace and D2C track record.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong marketplace thesis and D2C expertise.' },
    { name: 'Lightspeed Venture Partners', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Healthcare', fundSize: '$18B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://lsvp.com', notes: 'Portfolio includes Snapchat, Nest, Stitch Fix. Consumer and enterprise focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong consumer portfolio with operational support.' },
    { name: 'Thrive Capital', stage: 'Growth', focus: 'Internet, Software, Consumer Products', fundSize: '$10B+', chequeSize: '$5-100M', potentialChequeSize: 0, website: 'https://www.thrivecap.com', notes: 'Portfolio includes Instagram, Spotify, Warby Parker. Consumer tech expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong consumer tech portfolio.' },
    { name: 'NEA (New Enterprise Associates)', stage: 'Multi-stage', focus: 'Technology, Healthcare, Consumer', fundSize: '$25B+ AUM', chequeSize: '$1-100M+', potentialChequeSize: 0, website: 'https://www.nea.com', notes: 'Portfolio includes Casper, Jet.com, Groupon. One of largest VCs globally.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Large fund with consumer tech interest.' },
    { name: 'Redpoint Ventures', stage: 'Multi-stage', focus: 'Consumer, SaaS, Fintech, Applications', fundSize: '$4B AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.redpoint.com', notes: 'Portfolio includes Twilio, DraftKings, Netflix. Strong consumer and SaaS focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Balanced consumer/enterprise portfolio.' },
    { name: 'GV (Google Ventures)', stage: 'Multi-stage', focus: 'Consumer, Enterprise, Life Science', fundSize: '$8B+ AUM', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.gv.com', notes: 'Google-backed. Portfolio includes Uber, Slack, Stripe. Strategic distribution potential.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Google ecosystem access and distribution.' },
    { name: 'Sapphire Ventures', stage: 'Series A to Growth', focus: 'Enterprise Software, AI, Cloud', fundSize: '$8B+ AUM', chequeSize: '$5-100M', potentialChequeSize: 0, website: 'https://sapphireventures.com', notes: 'Backed Paradox before Workday acquisition. SAP-affiliated with enterprise distribution.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Enterprise distribution through SAP network.' },
    { name: 'Founders Fund', stage: 'Multi-stage', focus: 'Technology, Frontier Tech, Consumer', fundSize: '$11B+ AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://foundersfund.com', notes: '$310M commitment to Rippling Series F - largest single check in fund history. Thiel-founded.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong HR tech conviction (Rippling backer).' },
    { name: 'Y Combinator', stage: 'Pre-seed to Seed', focus: 'Technology Broadly', fundSize: 'Accelerator', chequeSize: '$500K', potentialChequeSize: 0, website: 'https://www.ycombinator.com', notes: 'Backed Rippling from W17 batch. Portfolio includes Stripe, Airbnb, DoorDash. Strong founder network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Accelerator with strong HR tech track record.' },

    // === TIER 3: GOOD FIT - European & International ===
    { name: 'Seedcamp', stage: 'Seed', focus: 'SaaS, Fintech, Future of Work', fundSize: '£78M', chequeSize: '£100K-500K', potentialChequeSize: 0, website: 'https://seedcamp.com', notes: 'Europe\'s seed fund. Portfolio includes Hopin, Wise, Revolut, UiPath. Strong future of work thesis.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'European seed leader with future of work focus.' },
    { name: 'BREEGA', stage: 'Seed to Series A', focus: 'HR Tech, Fintech, Healthcare, SaaS', fundSize: '€465M', chequeSize: '€500K-5M', potentialChequeSize: 0, website: 'https://breega.com', notes: 'Pan-European VC. Portfolio includes WayKonect, Ponicode. HR tech and enterprise focus.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'European HR tech interest. Good for EU expansion.' },
    { name: 'Capnamic', stage: 'Pre-seed to Series A', focus: 'HR Tech, SaaS, Enterprise, Fintech', fundSize: '€305M', chequeSize: '€250K-3M', potentialChequeSize: 0, website: 'https://capnamic.com', notes: 'German VC with HR tech focus. Strong enterprise SaaS portfolio.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'German market entry opportunity.' },
    { name: 'Icebreaker.vc', stage: 'Pre-seed to Seed', focus: 'HR Tech, SaaS, Cybersecurity, AI/ML', fundSize: '€126M', chequeSize: '€200K-1M', potentialChequeSize: 0, website: 'https://icebreaker.vc', notes: 'Nordic VC with HR tech focus. Portfolio includes HoxHunt, Logmore, Flowhaven.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'Nordic market access.' },
    { name: 'Luminar Ventures', stage: 'Pre-seed to Series A', focus: 'HR Tech, Fintech, AI/ML, Automation', fundSize: '€132.7M', chequeSize: '€200K-2M', potentialChequeSize: 0, website: 'https://luminarventures.com', notes: 'Nordic VC. Portfolio includes Muninn, Debricked. Strong automation thesis.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'Automation focus aligns with AI radio.' },
    { name: 'Samaipata', stage: 'Pre-seed to Series A', focus: 'HR Tech, SaaS, Marketplace, E-Commerce', fundSize: '€200M', chequeSize: '€500K-4M', potentialChequeSize: 0, website: 'https://www.samaipata.vc', notes: 'Spanish VC. Portfolio includes Geomiq, Karmen, Fintecture. Strong marketplace thesis.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'Southern European market access.' },
    { name: 'JME Ventures', stage: 'Seed to Series A', focus: 'HR Tech, Fintech, Automation, Logistics', fundSize: '$115.3M', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://jme.vc', notes: 'Spanish VC. Portfolio includes Twenix, GoTrendier, Multiverse.com. HR tech focus.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'HR tech focus in Spanish-speaking markets.' },
    { name: 'Monk\'s Hill Ventures', stage: 'Seed to Series A', focus: 'HR Tech, Fintech, Healthcare, E-Commerce', fundSize: '$80M', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://www.monkshill.com', notes: 'Southeast Asia focus. Portfolio includes Starboard, Upmesh, Tigerhall.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'APAC market expansion opportunity.' },
    { name: 'Canary', stage: 'Multi-stage', focus: 'HR Tech, SaaS, Fintech, Marketplace', fundSize: '$3B', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://canary.com.br', notes: 'Latin America focus. Portfolio includes Docket, Trybe, Gupy (HR tech). Regional leader.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'LATAM market access through HR tech portfolio.' },

    // === TIER 3: GOOD FIT - Specialized Consumer/Retail ===
    { name: 'Amplify.LA', stage: 'Seed', focus: 'D2C Brands, Marketplaces, Consumer Tech', fundSize: '$100M+', chequeSize: '$100K-1M', potentialChequeSize: 0, website: 'https://amplify.la', notes: 'LA-based. Portfolio includes MeUndies, The Honest Company. Strong D2C network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'LA consumer brand ecosystem.' },
    { name: 'Primary Venture Partners', stage: 'Seed', focus: 'NYC-based Consumer, Commerce', fundSize: '$350M+', chequeSize: '$1-3M', potentialChequeSize: 0, website: 'https://www.primary.vc', notes: 'NYC seed fund. Portfolio includes Jet.com, Mirror. Strong NYC network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'NYC consumer/commerce seed specialist.' },
    { name: 'Homebrew', stage: 'Seed', focus: 'Consumer Marketplaces, D2C, Fintech', fundSize: '$200M+', chequeSize: '$500K-2M', potentialChequeSize: 0, website: 'https://homebrew.co', notes: 'Portfolio includes The Farmer\'s Dog, Plaid. Consumer marketplace expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong marketplace thesis.' },
    { name: 'Canaan Partners', stage: 'Seed to Series B', focus: 'Consumer Tech, Healthcare, Enterprise', fundSize: '$800M+', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://www.canaan.com', notes: 'Portfolio includes The RealReal, Lending Club. Consumer marketplace expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Consumer marketplace track record.' },
    { name: 'Foundry Group', stage: 'Seed to Series B', focus: 'Technology-enabled Consumer, Software', fundSize: '$1.5B+', chequeSize: '$5-50M', potentialChequeSize: 0, website: 'https://foundrygroup.com', notes: 'Boulder-based. Portfolio includes Fitbit, Zynga. Technology-enabled consumer focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tech-enabled consumer expertise.' },
    { name: 'Bolt', stage: 'Pre-seed to Seed', focus: 'Hardware, Software, Healthcare, Consumer', fundSize: '$100M+', chequeSize: '$250K-2M', potentialChequeSize: 0, website: 'https://bolt.io', notes: 'Hardware-focused accelerator. Strong manufacturing and supply chain network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Hardware expertise for radio product.' },
    { name: '645 Ventures', stage: 'Seed to Series A', focus: 'Infrastructure, Security, Consumer, D2C', fundSize: '$300M+', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://645ventures.com', notes: 'NYC-based. Focus on category-defining companies with strong moats.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Focus on defensible businesses.' },
    { name: 'Mouro Capital', stage: 'Seed to Growth', focus: 'Fintech, E-Commerce, Logistics, D2C, Climate', fundSize: '$500M+', chequeSize: '$5-30M', potentialChequeSize: 0, website: 'https://mourocapital.com', notes: 'Santander-backed. Portfolio includes fintech-enabled commerce brands.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Fintech integration opportunities.' },
    { name: 'Vorwerk Ventures', stage: 'Seed to Series A', focus: 'Consumer Electronics, E-Commerce, D2C', fundSize: '€150M+', chequeSize: '€1-20M', potentialChequeSize: 0, website: 'https://vorwerk-ventures.com', notes: 'Thermomix parent company. European D2C and consumer electronics focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Consumer electronics manufacturing expertise.' },
    { name: 'SuperAngel.Fund', stage: 'Pre-seed to Seed', focus: 'D2C, Sustainability, Consumer', fundSize: '$50M+', chequeSize: '$100K-1M', potentialChequeSize: 0, website: 'https://superangel.fund', notes: 'Focus on D2C brands with deep brand story and mission. Design and innovation focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Brand storytelling expertise.' },
    { name: 'Allied Venture Partners', stage: 'Pre-seed to Seed', focus: 'AI, B2B, B2C, E-Commerce, Fintech, SaaS', fundSize: '$50M+', chequeSize: '$100K-500K', potentialChequeSize: 0, website: 'https://alliedvp.com', notes: 'Broad early-stage focus with e-commerce and consumer interest.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Flexible early-stage investor.' },
    { name: 'Flow Capital', stage: 'Series A to Growth', focus: 'SaaS, Fintech, E-Commerce, D2C, Consumer', fundSize: '$200M+', chequeSize: '$2-20M', potentialChequeSize: 0, website: 'https://flowcap.com', notes: 'Revenue-based financing for growth companies. Non-dilutive option.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Non-dilutive growth capital option.' },

    // === TIER 3: GOOD FIT - Growth & Late Stage ===
    { name: 'Sixth Street Growth', stage: 'Growth', focus: 'Capital-efficient SaaS, Technology', fundSize: '$10B+', chequeSize: '$50-300M', potentialChequeSize: 0, website: 'https://sixthstreet.com', notes: 'Co-led Awardco Series B. Focus on capital-efficient growth companies.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Growth capital for later rounds.' },
    { name: 'Spectrum Equity', stage: 'Growth', focus: 'SaaS, Information Services, Internet', fundSize: '$5B+', chequeSize: '$50-300M', potentialChequeSize: 0, website: 'https://spectrumequity.com', notes: 'Co-led Awardco Series B. Strong SaaS growth equity track record.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'SaaS growth equity specialist.' },
    { name: 'Thoma Bravo', stage: 'Growth to Buyout', focus: 'Software, Enterprise Tech', fundSize: '$130B+ AUM', chequeSize: '$100M-5B', potentialChequeSize: 0, website: 'https://www.thomabravo.com', notes: 'Backed Paradox before Workday acquisition. Largest software PE firm.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Software PE leader for late stage.' },
    { name: 'Summit Partners', stage: 'Growth', focus: 'Software, Healthcare, E-Commerce, SaaS', fundSize: '$25B+ AUM', chequeSize: '$10-500M', potentialChequeSize: 0, website: 'https://www.summitpartners.com', notes: 'Strong e-commerce and SaaS growth equity track record.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Flexible growth equity with e-commerce interest.' },
    { name: 'Alkeon Capital', stage: 'Growth', focus: 'AI, Enterprise Software, Consumer', fundSize: '$20B+ AUM', chequeSize: '$25-200M', potentialChequeSize: 0, website: 'https://alkeon.com', notes: 'Led Ashby Series D. Active in AI and recruiting tech. Crossover fund.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Active HR tech growth investor.' },

    // === TIER 3: GOOD FIT - Angels & Individual Investors ===
    { name: 'Lachy Groom', stage: 'Seed to Growth', focus: 'Enterprise SaaS, Fintech', fundSize: 'Individual', chequeSize: '$1-25M', potentialChequeSize: 0, website: '', notes: 'Co-led Ashby Series C and D. Former Stripe executive. Enterprise SaaS pattern recognition.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'High-signal angel with enterprise expertise.' },
    { name: 'Elad Gil', stage: 'Angel to Growth', focus: 'Enterprise, Consumer, Fintech', fundSize: 'Individual/Fund', chequeSize: '$100K-25M', potentialChequeSize: 0, website: 'https://eladgil.com', notes: 'Angel and growth investor. Invested in Ashby, Airbnb, Stripe, Coinbase. Author of High Growth Handbook.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'High-signal angel. Operational expertise.' },
    { name: 'SV Angel', stage: 'Seed', focus: 'Technology Broadly', fundSize: '$500M+', chequeSize: '$100K-500K', potentialChequeSize: 0, website: 'https://svangel.com', notes: 'Early investor in Rippling. Portfolio includes Airbnb, Twitter, Pinterest. Strong founder network.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'High-signal seed with HR tech track record.' },
    { name: 'F-Prime Capital', stage: 'Seed to Series B', focus: 'Healthcare, Vertical SaaS, Fintech', fundSize: '$3B+ AUM', chequeSize: '$1-25M', potentialChequeSize: 0, website: 'https://fprimecapital.com', notes: 'Fidelity-backed. Backed Ashby rounds. Strong vertical SaaS expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Vertical SaaS expertise. Fidelity network.' },

    // === ADDITIONAL GREENFIELD FIRMS - Completing to 100+ ===
    { name: 'Menlo Ventures', stage: 'Seed to Growth', focus: 'Enterprise, AI, Consumer', fundSize: '$6B+ AUM', chequeSize: '$2-50M', potentialChequeSize: 0, website: 'https://menlovc.com', notes: 'Portfolio includes Sana ($140M before $1.1B Workday acquisition). AI knowledge platform expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Active HR tech AI investor.' },
    { name: 'Battery Ventures', stage: 'Multi-stage', focus: 'Technology, Enterprise, Consumer', fundSize: '$16B+ AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.battery.com', notes: 'Strong enterprise software portfolio. Active in B2B SaaS and marketplaces.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Enterprise SaaS expertise.' },
    { name: 'Social Capital', stage: 'Multi-stage', focus: 'Technology, Consumer, Healthcare', fundSize: '$2B+', chequeSize: '$1-50M', potentialChequeSize: 0, website: 'https://www.socialcapital.com', notes: 'Founded by Chamath. Portfolio includes Slack, Box. Data-driven investment approach.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Data-driven approach, enterprise interest.' },
    { name: 'First Round Capital', stage: 'Seed', focus: 'Technology Broadly', fundSize: '$1B+', chequeSize: '$1-3M', potentialChequeSize: 0, website: 'https://firstround.com', notes: 'Premier seed fund. Portfolio includes Uber, Square, Notion. Strong founder support.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 seed with strong support.' },
    { name: 'True Ventures', stage: 'Seed', focus: 'Technology, Consumer, Enterprise', fundSize: '$2.8B+', chequeSize: '$1-5M', potentialChequeSize: 0, website: 'https://trueventures.com', notes: 'Founder-focused seed fund. Portfolio includes Fitbit, Ring, Peloton.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Founder-focused with consumer expertise.' },
    { name: 'Initialized Capital', stage: 'Seed', focus: 'Technology Broadly', fundSize: '$700M+', chequeSize: '$1-3M', potentialChequeSize: 0, website: 'https://initialized.com', notes: 'Founded by Alexis Ohanian and Garry Tan. Portfolio includes Coinbase, Instacart, Flexport.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Strong founder network.' },
    { name: 'Floodgate', stage: 'Pre-seed to Seed', focus: 'Technology Broadly', fundSize: '$500M+', chequeSize: '$500K-3M', potentialChequeSize: 0, website: 'https://floodgate.com', notes: 'Thunder Lizard investing thesis. Portfolio includes Twitter, Lyft, Okta.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Category-creating companies focus.' },
    { name: 'Unusual Ventures', stage: 'Seed to Series A', focus: 'Enterprise, Infrastructure, AI', fundSize: '$400M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://unusual.vc', notes: 'Enterprise-focused with go-to-market support. Strong operational expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'GTM support for enterprise sales.' },
    { name: 'Uncork Capital', stage: 'Seed', focus: 'Enterprise, Consumer, Fintech', fundSize: '$500M+', chequeSize: '$1-4M', potentialChequeSize: 0, website: 'https://uncorkcapital.com', notes: 'SF seed fund. Portfolio includes Postmates, Poshmark, Fitbit.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Consumer and enterprise balance.' },
    { name: 'Norwest Venture Partners', stage: 'Multi-stage', focus: 'Enterprise, Consumer, Healthcare', fundSize: '$12.5B+ AUM', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://www.nvp.com', notes: 'Strong enterprise portfolio. Active in SaaS and consumer tech.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Flexible stage and sector.' },
    { name: 'Benchmark', stage: 'Seed to Series A', focus: 'Technology, Consumer, Enterprise', fundSize: '$425M per fund', chequeSize: '$5-20M', potentialChequeSize: 0, website: 'https://www.benchmark.com', notes: 'Equal partnership model. Portfolio includes Uber, Twitter, eBay, Snapchat.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Tier 1 with deep founder support.' },
    { name: 'Union Square Ventures', stage: 'Seed to Series A', focus: 'Technology, Networks, Marketplaces', fundSize: '$1B+', chequeSize: '$1-15M', potentialChequeSize: 0, website: 'https://www.usv.com', notes: 'Network effects thesis. Portfolio includes Twitter, Etsy, Coinbase.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Network effects expertise.' },
    { name: 'Ribbit Capital', stage: 'Multi-stage', focus: 'Fintech, Financial Services', fundSize: '$4B+', chequeSize: '$1-100M', potentialChequeSize: 0, website: 'https://ribbitcap.com', notes: 'Fintech specialist. Portfolio includes Robinhood, Coinbase, Credit Karma.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Fintech expertise for payment/payroll features.' },
    { name: 'Costanoa Ventures', stage: 'Seed to Series A', focus: 'Enterprise, Data, AI', fundSize: '$700M+', chequeSize: '$1-10M', potentialChequeSize: 0, website: 'https://costanoavc.com', notes: 'Enterprise data and AI focus. Strong B2B SaaS portfolio.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Data and AI enterprise focus.' },
    { name: 'Felicis Ventures', stage: 'Seed to Growth', focus: 'Consumer, Retail SaaS, AI/ML', fundSize: '$825M (Fund VIII)', chequeSize: '$1-25M', potentialChequeSize: 0, website: 'https://www.felicis.com', notes: 'Portfolio includes Shopify, Gusto, Notion. AI/ML + consumer thesis.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'AI/ML + consumer. Strong portfolio.' },
    { name: 'Bowery Capital', stage: 'Seed to Series A', focus: 'B2B Software, SaaS', fundSize: '$200M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://bowerycap.com', notes: 'B2B software specialist. Strong operational support for enterprise sales.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'B2B sales support.' },
    { name: 'Boldstart Ventures', stage: 'Pre-seed to Seed', focus: 'Enterprise, Developer Tools, B2B', fundSize: '$200M+', chequeSize: '$500K-2M', potentialChequeSize: 0, website: 'https://boldstart.vc', notes: 'Enterprise-first seed fund. Focus on technical founders.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Enterprise-first approach.' },
    { name: 'Correlation Ventures', stage: 'Co-investor', focus: 'Technology Broadly', fundSize: '$350M+', chequeSize: '$100K-4M', potentialChequeSize: 0, website: 'https://correlationvc.com', notes: 'Data-driven co-investor. Quick decisions, founder-friendly terms.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Fast co-investment partner.' },
    { name: 'Day One Ventures', stage: 'Pre-seed to Seed', focus: 'HR Tech, Legal, Productivity, Crypto', fundSize: '$72.6M', chequeSize: '$250K-1M', potentialChequeSize: 0, website: 'https://www.dayoneventures.com', notes: 'Portfolio includes You.com, Continuum. HR tech and productivity focus.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'HR tech focus with PR support.' },
    { name: 'Fireside Ventures', stage: 'Seed to Series B', focus: 'D2C, Consumer Brands, India', fundSize: '$400M+', chequeSize: '$500K-5M', potentialChequeSize: 0, website: 'https://firesideventures.com', notes: 'India consumer focus. Portfolio includes Mamaearth, boAt, Vahdam Teas.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'India market expansion.' },
    { name: 'DSG Consumer Partners', stage: 'Growth', focus: 'Emerging Consumer Brands', fundSize: '$500M+', chequeSize: '$10-50M', potentialChequeSize: 0, website: 'https://www.dsgcp.com', notes: 'Portfolio includes Kind Snacks, Coolhaus. Emerging brand expertise.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Consumer brand growth expertise.' },
    { name: 'Encore Consumer Capital', stage: 'Growth Equity', focus: 'Food, Beverage, Personal Care', fundSize: '$600M+', chequeSize: '$20-150M', potentialChequeSize: 0, website: 'https://encoreconsumercapital.com', notes: 'Portfolio includes Mighty Leaf Tea, Alterna Haircare. CPG growth equity.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'CPG growth expertise.' },
    { name: 'AF Ventures', stage: 'Seed', focus: 'Food Tech, Sustainable Consumer', fundSize: '$100M+', chequeSize: '$100K-1M', potentialChequeSize: 0, website: 'https://www.af.ventures', notes: 'Alternative protein and sustainable food focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Sustainable consumer focus.' },
    { name: 'Seaside Ventures', stage: 'Pre-seed to Seed', focus: 'Health, Wellness, Lifestyle D2C', fundSize: '$50M+', chequeSize: '$250K-1M', potentialChequeSize: 0, website: 'https://seaside.vc', notes: 'Health and wellness consumer brands focus.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Health/wellness brand expertise.' },
    { name: 'Consumer Ventures', stage: 'Seed', focus: 'US Consumer Brands', fundSize: '$50M+', chequeSize: '$250K-2M', potentialChequeSize: 0, website: 'https://consumerventures.com', notes: 'Focus on US brands with $500K-$10M revenue.', status: 'Greenfield', ownerId: '1', roundId: 'round-1', insights: 'Revenue-stage consumer brands.' },
    { name: 'Fluid Ventures', stage: 'Seed', focus: 'Digital-first Consumer Brands', fundSize: '$100M+', chequeSize: '$200K-2M', potentialChequeSize: 0, website: 'https://fluidventures.in', notes: 'India-based digital-first consumer focus.', status: 'Greenfield', ownerId: '2', roundId: 'round-1', insights: 'India digital consumer market.' },
  ];

  // Create firms with IDs
  data.firms = firmsData.map((firm, index) => ({
    id: uuidv4(),
    ...firm,
    createdAt: new Date(Date.now() - (firmsData.length - index) * 24 * 60 * 60 * 1000)
  }));

  // Create contacts linked to firms
  const contactsData = [
    // Active pipeline contacts
    { firmId: 0, name: 'Janie Yu', title: '', email: '', phone: '', linkedin: '', notes: 'Had several good conversations. Interested in what our next round looks like.', insights: 'Previously passed but expressed interest in next round. Good candidate for re-engagement when raising Series A.', isPrimary: true },
    { firmId: 1, name: 'Sam Thompson', title: '', email: '', phone: '', linkedin: '', notes: 'Really likes the concept, understands the value. Deploying capital mid \'26, still in talks.', insights: 'Strong product-market fit understanding. Timeline aligns with mid-2026 deployment. Maintain regular touchpoints.', isPrimary: true },
    { firmId: 2, name: 'Rich Scudarelli', title: '', email: '', phone: '', linkedin: '', notes: 'This was well before AI radio, so attempting to re-engage.', insights: 'Initial conversations pre-dated AI radio pivot. Re-engagement opportunity with updated product positioning.', isPrimary: true },
    { firmId: 3, name: 'Manpreet Deol', title: '', email: '', phone: '', linkedin: '', notes: 'In talks. Passed before AI radio, but love what we\'re doing now.', insights: 'Sentiment shifted positive after AI radio pivot. High engagement - prioritize this relationship.', isPrimary: true },
    { firmId: 4, name: 'Angus Fudge', title: '', email: '', phone: '', linkedin: '', notes: 'The hardware component was a challenge with their seed fund thesis.', insights: 'Hardware concerns don\'t align with seed fund thesis. May revisit if hardware strategy changes or at later stage.', isPrimary: true },
    { firmId: 5, name: 'Matthew Saitta', title: '', email: '', phone: '', linkedin: '', notes: 'Interested in the business, wanting to see a pilot convert. Still in discussions.', insights: 'Pilot conversion is key milestone for moving forward. Share pilot results as soon as available.', isPrimary: true },
    { firmId: 6, name: 'Ross Kimble', title: '', email: '', phone: '', linkedin: '', notes: 'Had an intro call early in the process, no answer either way. Still chasing.', insights: 'No clear signal yet. Schedule follow-up with updated traction metrics to re-engage.', isPrimary: true },
    { firmId: 7, name: 'Indy Gupta', title: '', email: '', phone: '', linkedin: '', notes: 'We\'re a bit too early for them and HW was a concern.', insights: 'Stage and hardware concerns. Better fit for Series A or later when hardware risk is de-risked.', isPrimary: true },
    { firmId: 8, name: 'James Mccann', title: 'Angel Investor', email: '', phone: '', linkedin: '', notes: 'In talks with James, wants us to find a lead.', insights: 'Will follow once lead investor is secured. Keep warm and update on lead investor progress.', isPrimary: true },
    { firmId: 9, name: 'Bradley Armstrong', title: '', email: '', phone: '', linkedin: '', notes: 'Strong interest, but one of the backers was not sure on the radio angle. Keeping in touch for future rounds.', insights: 'Internal alignment issue on radio strategy. Maintain relationship for future rounds when radio thesis is proven.', isPrimary: true },
    { firmId: 10, name: 'Jack Thompson', title: '', email: '', phone: '', linkedin: '', notes: 'A little early for them, interested in our next round.', insights: 'Stage mismatch for current round. Strong candidate for Series A outreach.', isPrimary: true },
    // Target contacts
    { firmId: 11, name: 'Kirsten Green', title: 'Founder & Managing Partner', email: 'kgreen@forerunnerventures.com', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
    { firmId: 29, name: 'Boris Wertz', title: 'Founder', email: '', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
    { firmId: 35, name: 'Harry Stebbings', title: 'Founder', email: '', phone: '', linkedin: '', notes: '', insights: '', isPrimary: true },
    // Greenfield contacts - key decision makers at top firms
    // Tier 1: Frontline Worker & Workforce Focused
    { firmId: 89, name: 'Jason Green', title: 'General Partner', email: '', phone: '', linkedin: 'https://linkedin.com/in/jasonmgreen', notes: 'Leads deskless workforce investments. Former Salesforce executive.', insights: 'Key decision maker for frontline worker thesis at Emergence.', isPrimary: true },
    { firmId: 89, name: 'Santi Subotovsky', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Focus on enterprise cloud and SaaS platforms.', insights: 'Strong enterprise SaaS pattern recognition.', isPrimary: false },
    { firmId: 90, name: 'Jake Flomenberg', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Leads HR tech investments at Acadian.', insights: 'Deep workforce management expertise from portfolio.', isPrimary: true },
    { firmId: 91, name: 'Armando Biondi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Focus on B2B SaaS and marketplaces.', insights: 'Strong operational background.', isPrimary: true },
    { firmId: 92, name: 'Morgan Beller', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Top-ranked HR tech seed investor. Focus on network effects.', insights: 'High-signal investor in HR tech space.', isPrimary: true },
    { firmId: 93, name: 'Mark Crane', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'Leads strategic investments at Workday Ventures.', insights: 'Direct line to Workday distribution and partnerships.', isPrimary: true },
    // Tier 1: Retail Tech Focused
    { firmId: 94, name: 'Dan Rosen', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: '181 portfolio companies, 19 IPOs. Deep retailer network.', insights: 'Direct relationships with Walmart, Target, Kroger.', isPrimary: true },
    { firmId: 95, name: 'Pano Anthos', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: 'Accelerator model with enterprise retail innovation focus.', insights: 'Can facilitate retail pilot programs.', isPrimary: true },
    { firmId: 96, name: 'Adam Wexler', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Data and analytics-focused retail tech.', insights: 'Strong retail data intelligence background.', isPrimary: true },
    { firmId: 97, name: 'David Nussbaum', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Dallas-based retail tech specialist.', insights: 'Strong CPG network connections.', isPrimary: true },
    { firmId: 98, name: 'Michael Chen', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Commerce enablement focus.', insights: 'B2B commerce infrastructure expertise.', isPrimary: true },
    // Tier 2: Enterprise SaaS & B2B
    { firmId: 99, name: 'Jessica Lin', title: 'Co-Founder & Partner', email: '', phone: '', linkedin: '', notes: 'Enterprise-focused with Fortune 500 network.', insights: 'Strong corporate development connections.', isPrimary: true },
    { firmId: 100, name: 'Fabrice Grinda', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'OLX/Craigslist entrepreneur. 1000+ investments.', insights: 'Fast decision maker, founder-friendly.', isPrimary: true },
    { firmId: 100, name: 'Jose Marin', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Marketplace and commerce expertise.', insights: 'Strong operating background.', isPrimary: false },
    { firmId: 101, name: 'Ilya Sukhar', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Focus on B2B SaaS and developer tools.', insights: 'Former Parse founder (acquired by Facebook).', isPrimary: true },
    { firmId: 102, name: 'Christoph Janz', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'B2B SaaS specialist. Strong European network.', insights: 'High seed-to-Series A conversion rate.', isPrimary: true },
    { firmId: 103, name: 'Jason Lemkin', title: 'Founder & Managing Partner', email: '', phone: '', linkedin: '', notes: 'SaaStr founder. Pure SaaS focus.', insights: 'Massive SaaS community reach.', isPrimary: true },
    { firmId: 104, name: 'Will Prendergast', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'B2B SaaS, enterprise software.', insights: 'Europe/North America reach.', isPrimary: true },
    { firmId: 105, name: 'Tess Hatch', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Focus on cloud and SaaS.', insights: 'Strong HR tech interest (Leena AI, Hibob).', isPrimary: true },
    { firmId: 106, name: 'Arun Mathew', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Software and SaaS focus.', insights: 'Active in workforce software.', isPrimary: true },
    { firmId: 107, name: 'Sarah Guo', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'AI and enterprise focus.', insights: 'Strong people tech interest.', isPrimary: true },
    { firmId: 108, name: 'Mamoon Hamid', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Rippling early backer.', isPrimary: true },
    // Consumer & D2C
    { firmId: 109, name: 'Eurie Kim', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and retail focus.', insights: 'Deep brand and retail expertise.', isPrimary: true },
    { firmId: 110, name: 'Eric Hippeau', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'D2C and commerce tech.', insights: 'Iconic D2C portfolio (Allbirds, Casper).', isPrimary: true },
    { firmId: 111, name: 'Antoine Nussenbaum', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Digital lifestyle brands.', insights: '11 unicorns in portfolio.', isPrimary: true },
    { firmId: 112, name: 'Ian Sigalow', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and marketplaces.', insights: '461 portfolio companies.', isPrimary: true },
    { firmId: 113, name: 'Dan Levitan', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Consumer-only focus.', insights: 'Starbucks founder network access.', isPrimary: true },
    { firmId: 114, name: 'Aileen Lee', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Coined term "unicorn". D2C focus.', insights: 'Strong D2C exits (Dollar Shave Club).', isPrimary: true },
    { firmId: 115, name: 'David Sacks', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Former PayPal COO.', insights: 'High-profile operational expertise.', isPrimary: true },
    { firmId: 116, name: 'Saar Gur', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and commerce infrastructure.', insights: 'Strong commerce track record.', isPrimary: true },
    // CPG & Consumer Brands
    { firmId: 117, name: 'Michael Burgmaier', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Deep CPG operational expertise.', insights: 'Notable exits: Drunk Elephant ($845M).', isPrimary: true },
    { firmId: 118, name: 'Abby Levy', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'VMG earlier stage arm.', insights: 'VMG network access.', isPrimary: true },
    { firmId: 119, name: 'Pat Robinson', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'AI data layer (Helio) for investment decisions.', insights: 'Data-driven thesis alignment.', isPrimary: true },
    { firmId: 120, name: 'Michael Chu', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'LVMH-backed global consumer fund.', insights: 'Strategic for later rounds.', isPrimary: true },
    { firmId: 121, name: 'Blythe Jack', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Deep CPG operational expertise.', insights: 'CPG growth equity leader.', isPrimary: true },
    { firmId: 122, name: 'Andrew Mitchell', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Operational support for early-stage brands.', insights: 'Hands-on brand building.', isPrimary: true },
    { firmId: 123, name: 'Dylan Whitman', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Modern commerce brands.', insights: 'Commerce infrastructure interest.', isPrimary: true },
    // General Tech Tier 1
    { firmId: 124, name: 'Andrew Chen', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and marketplaces.', insights: 'Growth expertise.', isPrimary: true },
    { firmId: 125, name: 'Roelof Botha', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Led Rippling investment.', insights: 'Active HR tech interest.', isPrimary: true },
    { firmId: 126, name: 'Hemant Taneja', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Led Awardco Series A.', insights: 'Active HR tech and commerce.', isPrimary: true },
    { firmId: 127, name: 'Chase Coleman', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Aggressive growth investor.', insights: 'Fast due diligence.', isPrimary: true },
    { firmId: 128, name: 'Philippe Laffont', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Led Rippling Series F.', insights: 'Active HR tech investor.', isPrimary: true },
    { firmId: 129, name: 'Jeff Horing', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'ScaleUp program leader.', insights: 'Strong operational support.', isPrimary: true },
    { firmId: 130, name: 'Danny Rimer', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Marketplace expertise.', insights: 'D2C track record (Glossier).', isPrimary: true },
    { firmId: 131, name: 'Nicole Quinn', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer focus.', insights: 'Strong brand investments.', isPrimary: true },
    { firmId: 132, name: 'Josh Kushner', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Consumer tech expertise.', insights: 'Strong portfolio.', isPrimary: true },
    { firmId: 133, name: 'Scott Sandell', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Consumer tech.', insights: 'Large fund resources.', isPrimary: true },
    { firmId: 134, name: 'Satish Dharmaraj', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and SaaS.', insights: 'Balanced portfolio.', isPrimary: true },
    { firmId: 135, name: 'Tyson Clark', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Google ecosystem access.', isPrimary: true },
    { firmId: 136, name: 'Jai Das', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'Enterprise software.', insights: 'SAP network distribution.', isPrimary: true },
    { firmId: 137, name: 'Keith Rabois', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Largest check to Rippling.', insights: 'Strong HR tech conviction.', isPrimary: true },
    { firmId: 138, name: 'Michael Seibel', title: 'Managing Director', email: '', phone: '', linkedin: '', notes: 'YC batch selection.', insights: 'Strong HR tech track record.', isPrimary: true },
    // European & International
    { firmId: 139, name: 'Reshma Sohoni', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Europe seed leader.', insights: 'Future of work thesis.', isPrimary: true },
    { firmId: 140, name: 'Ben Marrel', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'Pan-European HR tech.', insights: 'EU expansion support.', isPrimary: true },
    { firmId: 141, name: 'Jörg Rheinboldt', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'German HR tech focus.', insights: 'German market entry.', isPrimary: true },
    { firmId: 142, name: 'Miki Kuusi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Nordic HR tech.', insights: 'Nordic market access.', isPrimary: true },
    { firmId: 143, name: 'Filip Lindvall', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Automation thesis.', insights: 'AI alignment.', isPrimary: true },
    { firmId: 144, name: 'José del Barrio', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Spanish marketplace.', insights: 'Southern EU access.', isPrimary: true },
    { firmId: 145, name: 'Borja Gonzalez', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'HR tech Spanish.', insights: 'LATAM connections.', isPrimary: true },
    { firmId: 146, name: 'Peng T. Ong', title: 'Managing Partner', email: '', phone: '', linkedin: '', notes: 'SEA focus.', insights: 'APAC expansion.', isPrimary: true },
    { firmId: 147, name: 'Marcos Toledo', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'LATAM HR tech.', insights: 'Brazil/LATAM market.', isPrimary: true },
    // More US VCs
    { firmId: 148, name: 'Theresia Gouw', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'LA consumer brands.', insights: 'Strong D2C network.', isPrimary: true },
    { firmId: 149, name: 'Ben Sun', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'NYC seed fund.', insights: 'Consumer commerce.', isPrimary: true },
    { firmId: 150, name: 'Hunter Walk', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Consumer marketplaces.', insights: 'Marketplace expertise.', isPrimary: true },
    { firmId: 151, name: 'Maha Ibrahim', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Consumer marketplace.', insights: 'The RealReal investor.', isPrimary: true },
    { firmId: 152, name: 'Chris Sacca', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Tech-enabled consumer.', insights: 'Fitbit, Uber backer.', isPrimary: true },
    { firmId: 153, name: 'Renata Quintini', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Hardware and consumer.', insights: 'Hardware expertise.', isPrimary: true },
    { firmId: 154, name: 'Aaron Jacobson', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Infrastructure and security.', insights: 'Defensible business focus.', isPrimary: true },
    { firmId: 155, name: 'Manuel Medina', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Fintech commerce.', insights: 'Santander network.', isPrimary: true },
    // More general
    { firmId: 181, name: 'Mike Volpi', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'AI knowledge platforms.', insights: 'Active HR tech AI investor.', isPrimary: true },
    { firmId: 182, name: 'Neeraj Agrawal', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Enterprise software.', insights: 'B2B SaaS expertise.', isPrimary: true },
    { firmId: 183, name: 'Chamath Palihapitiya', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Data-driven approach.', insights: 'Enterprise interest.', isPrimary: true },
    { firmId: 184, name: 'Josh Kopelman', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Premier seed fund.', insights: 'Strong founder support.', isPrimary: true },
    { firmId: 185, name: 'Jon Callaghan', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Founder-focused.', insights: 'Consumer expertise.', isPrimary: true },
    { firmId: 186, name: 'Garry Tan', title: 'President & CEO', email: '', phone: '', linkedin: '', notes: 'YC President.', insights: 'Strong founder network.', isPrimary: true },
    { firmId: 187, name: 'Ann Miura-Ko', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Thunder Lizard thesis.', insights: 'Category-creating focus.', isPrimary: true },
    { firmId: 188, name: 'John Vrionis', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Enterprise GTM support.', insights: 'Go-to-market expertise.', isPrimary: true },
    { firmId: 189, name: 'Jeff Clavier', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Consumer and enterprise.', insights: 'Balanced portfolio.', isPrimary: true },
    { firmId: 191, name: 'Matt Cohler', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'Deep founder support.', insights: 'Tier 1 with equal partnership.', isPrimary: true },
    { firmId: 192, name: 'Fred Wilson', title: 'Partner', email: '', phone: '', linkedin: '', notes: 'Network effects thesis.', insights: 'Twitter, Etsy backer.', isPrimary: true },
    { firmId: 193, name: 'Meyer Malka', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Fintech specialist.', insights: 'Payment features expertise.', isPrimary: true },
    { firmId: 194, name: 'Greg Sands', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Data and AI enterprise.', insights: 'Enterprise AI focus.', isPrimary: true },
    { firmId: 195, name: 'Aydin Senkut', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'AI/ML + consumer.', insights: 'Shopify, Gusto backer.', isPrimary: true },
    { firmId: 196, name: 'Mike Brown', title: 'General Partner', email: '', phone: '', linkedin: '', notes: 'B2B software.', insights: 'Sales support.', isPrimary: true },
    { firmId: 197, name: 'Ed Sim', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'Enterprise-first.', insights: 'Technical founder focus.', isPrimary: true },
    { firmId: 198, name: 'David Siegel', title: 'Co-Founder', email: '', phone: '', linkedin: '', notes: 'Data-driven co-investor.', insights: 'Fast decisions.', isPrimary: true },
    { firmId: 199, name: 'Masha Drokova', title: 'Founder', email: '', phone: '', linkedin: '', notes: 'HR tech and productivity.', insights: 'PR support included.', isPrimary: true },
  ];

  // Create contacts with IDs and proper firm references (skip contacts with invalid firmId)
  data.contacts = contactsData
    .filter(contact => contact.firmId >= 0 && contact.firmId < data.firms.length)
    .map(contact => ({
      id: uuidv4(),
      firmId: data.firms[contact.firmId].id,
      name: contact.name,
      title: contact.title,
      email: contact.email,
      phone: contact.phone,
      linkedin: contact.linkedin,
      notes: contact.notes,
      insights: contact.insights,
      isPrimary: contact.isPrimary,
      createdAt: new Date()
    }));

  // Initialize empty conversations - no fake data
  // Conversations should be added by users as they happen
  data.conversations = [];

  // Initialize empty tasks - no fake data
  // Tasks should be added by users as needed
  data.tasks = [];
};

seedData();

// Auth Routes
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = uuidv4();
  sessions.set(token, { userId: user.id, createdAt: new Date() });

  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name }
  });
});

app.post('/api/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) {
    sessions.delete(token);
  }
  res.json({ success: true });
});

app.get('/api/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const session = sessions.get(token);

  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const user = users.find(u => u.id === session.userId);
  res.json({ id: user.id, email: user.email, name: user.name });
});

// API Routes

// Users (for owner dropdown)
app.get('/api/users', (req, res) => {
  res.json(users.map(u => ({ id: u.id, name: u.name, email: u.email })));
});

// ============ FIRMS ============
app.get('/api/firms', (req, res) => {
  // Include contact count for each firm
  const firmsWithContacts = data.firms.map(firm => ({
    ...firm,
    contactCount: data.contacts.filter(c => c.firmId === firm.id).length,
    primaryContact: data.contacts.find(c => c.firmId === firm.id && c.isPrimary)
  }));
  res.json(firmsWithContacts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/firms/:id', (req, res) => {
  const firm = data.firms.find(f => f.id === req.params.id);
  if (!firm) return res.status(404).json({ error: 'Firm not found' });

  // Include contacts for this firm
  const contacts = data.contacts.filter(c => c.firmId === firm.id);
  res.json({ ...firm, contacts });
});

app.post('/api/firms', (req, res) => {
  const firm = {
    id: uuidv4(),
    ...req.body,
    createdAt: new Date()
  };
  data.firms.push(firm);
  res.status(201).json(firm);
});

app.put('/api/firms/:id', (req, res) => {
  const index = data.firms.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Firm not found' });
  data.firms[index] = { ...data.firms[index], ...req.body };
  res.json(data.firms[index]);
});

// PATCH for inline field editing on firms
app.patch('/api/firms/:id', (req, res) => {
  const index = data.firms.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Firm not found' });

  // Only update the specific field(s) sent
  Object.keys(req.body).forEach(key => {
    data.firms[index][key] = req.body[key];
  });
  data.firms[index].updatedAt = new Date();

  res.json(data.firms[index]);
});

app.delete('/api/firms/:id', (req, res) => {
  const index = data.firms.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Firm not found' });

  // Also delete related contacts, conversations, and tasks
  const firmId = req.params.id;
  data.contacts = data.contacts.filter(c => c.firmId !== firmId);
  data.conversations = data.conversations.filter(c => c.firmId !== firmId);
  data.tasks = data.tasks.filter(t => t.firmId !== firmId);
  data.firms.splice(index, 1);

  res.status(204).send();
});

// ============ CONTACTS ============
app.get('/api/contacts', (req, res) => {
  const { firmId } = req.query;
  let contacts = data.contacts;

  if (firmId) {
    contacts = contacts.filter(c => c.firmId === firmId);
  }

  // Include firm info for each contact
  const contactsWithFirms = contacts.map(contact => ({
    ...contact,
    firm: data.firms.find(f => f.id === contact.firmId)
  }));

  res.json(contactsWithFirms.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/contacts/:id', (req, res) => {
  const contact = data.contacts.find(c => c.id === req.params.id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });

  const firm = data.firms.find(f => f.id === contact.firmId);
  res.json({ ...contact, firm });
});

app.post('/api/contacts', (req, res) => {
  const contact = {
    id: uuidv4(),
    ...req.body,
    createdAt: new Date()
  };
  data.contacts.push(contact);
  res.status(201).json(contact);
});

app.put('/api/contacts/:id', (req, res) => {
  const index = data.contacts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Contact not found' });
  data.contacts[index] = { ...data.contacts[index], ...req.body };
  res.json(data.contacts[index]);
});

// PATCH for inline field editing on contacts
app.patch('/api/contacts/:id', (req, res) => {
  const index = data.contacts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Contact not found' });

  // Only update the specific field(s) sent
  Object.keys(req.body).forEach(key => {
    data.contacts[index][key] = req.body[key];
  });
  data.contacts[index].updatedAt = new Date();

  res.json(data.contacts[index]);
});

app.delete('/api/contacts/:id', (req, res) => {
  const index = data.contacts.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Contact not found' });

  // Also delete related conversations and tasks
  const contactId = req.params.id;
  data.conversations = data.conversations.filter(c => c.contactId !== contactId);
  data.tasks = data.tasks.filter(t => t.contactId !== contactId);
  data.contacts.splice(index, 1);

  res.status(204).send();
});

// ============ LEGACY INVESTORS ENDPOINT (for backward compatibility) ============
// Returns combined firm+contact data in the old format
app.get('/api/investors', (req, res) => {
  const investors = data.firms.map(firm => {
    const primaryContact = data.contacts.find(c => c.firmId === firm.id && c.isPrimary);
    const allContacts = data.contacts.filter(c => c.firmId === firm.id);

    return {
      id: firm.id,
      firmId: firm.id,
      // Firm fields
      firm: firm.name,
      stage: firm.stage,
      focus: firm.focus,
      fundSize: firm.fundSize,
      chequeSize: firm.chequeSize,
      potentialChequeSize: firm.potentialChequeSize || 0,
      roundId: firm.roundId || '',
      status: firm.status,
      ownerId: firm.ownerId,
      createdAt: firm.createdAt,
      // Contact fields (from primary contact or first contact)
      name: primaryContact?.name || allContacts[0]?.name || '',
      title: primaryContact?.title || allContacts[0]?.title || '',
      email: primaryContact?.email || allContacts[0]?.email || '',
      phone: primaryContact?.phone || allContacts[0]?.phone || '',
      linkedin: primaryContact?.linkedin || allContacts[0]?.linkedin || '',
      notes: firm.notes || primaryContact?.notes || '',
      insights: firm.insights || primaryContact?.insights || '',
      // Additional metadata
      contactCount: allContacts.length,
      contacts: allContacts
    };
  });

  res.json(investors.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.get('/api/investors/:id', (req, res) => {
  const firm = data.firms.find(f => f.id === req.params.id);
  if (!firm) return res.status(404).json({ error: 'Investor not found' });

  const primaryContact = data.contacts.find(c => c.firmId === firm.id && c.isPrimary);
  const allContacts = data.contacts.filter(c => c.firmId === firm.id);

  res.json({
    id: firm.id,
    firmId: firm.id,
    firm: firm.name,
    stage: firm.stage,
    focus: firm.focus,
    fundSize: firm.fundSize,
    chequeSize: firm.chequeSize,
    potentialChequeSize: firm.potentialChequeSize || 0,
    roundId: firm.roundId || '',
    status: firm.status,
    ownerId: firm.ownerId,
    createdAt: firm.createdAt,
    name: primaryContact?.name || allContacts[0]?.name || '',
    title: primaryContact?.title || allContacts[0]?.title || '',
    email: primaryContact?.email || allContacts[0]?.email || '',
    phone: primaryContact?.phone || allContacts[0]?.phone || '',
    linkedin: primaryContact?.linkedin || allContacts[0]?.linkedin || '',
    notes: firm.notes || primaryContact?.notes || '',
    insights: firm.insights || primaryContact?.insights || '',
    contactCount: allContacts.length,
    contacts: allContacts
  });
});

app.post('/api/investors', (req, res) => {
  // Create firm first
  const firm = {
    id: uuidv4(),
    name: req.body.firm,
    stage: req.body.stage || '',
    focus: req.body.focus || '',
    fundSize: req.body.fundSize || '',
    chequeSize: req.body.chequeSize || '',
    status: req.body.status || 'Target',
    ownerId: req.body.ownerId || '',
    notes: req.body.notes || '',
    insights: req.body.insights || '',
    createdAt: new Date()
  };
  data.firms.push(firm);

  // Create contact if name provided
  if (req.body.name) {
    const contact = {
      id: uuidv4(),
      firmId: firm.id,
      name: req.body.name,
      title: req.body.title || '',
      email: req.body.email || '',
      phone: req.body.phone || '',
      linkedin: req.body.linkedin || '',
      notes: '',
      insights: '',
      isPrimary: true,
      createdAt: new Date()
    };
    data.contacts.push(contact);
  }

  res.status(201).json({ id: firm.id, ...req.body });
});

app.put('/api/investors/:id', (req, res) => {
  const firmIndex = data.firms.findIndex(f => f.id === req.params.id);
  if (firmIndex === -1) return res.status(404).json({ error: 'Investor not found' });

  // Update firm fields
  const firmFields = ['stage', 'focus', 'fundSize', 'chequeSize', 'potentialChequeSize', 'roundId', 'status', 'ownerId', 'notes', 'insights'];
  firmFields.forEach(field => {
    if (req.body[field] !== undefined) {
      data.firms[firmIndex][field] = req.body[field];
    }
  });
  if (req.body.firm) {
    data.firms[firmIndex].name = req.body.firm;
  }

  // Update or create primary contact
  const contactFields = ['name', 'title', 'email', 'phone', 'linkedin'];
  const hasContactUpdate = contactFields.some(f => req.body[f] !== undefined);

  if (hasContactUpdate) {
    let primaryContact = data.contacts.find(c => c.firmId === req.params.id && c.isPrimary);

    if (primaryContact) {
      const contactIndex = data.contacts.findIndex(c => c.id === primaryContact.id);
      contactFields.forEach(field => {
        if (req.body[field] !== undefined) {
          data.contacts[contactIndex][field] = req.body[field];
        }
      });
    } else if (req.body.name) {
      // Create new primary contact
      const contact = {
        id: uuidv4(),
        firmId: req.params.id,
        name: req.body.name,
        title: req.body.title || '',
        email: req.body.email || '',
        phone: req.body.phone || '',
        linkedin: req.body.linkedin || '',
        notes: '',
        insights: '',
        isPrimary: true,
        createdAt: new Date()
      };
      data.contacts.push(contact);
    }
  }

  res.json({ id: req.params.id, ...req.body });
});

// PATCH for inline field editing (works on both firm and contact)
app.patch('/api/investors/:id', (req, res) => {
  const firmIndex = data.firms.findIndex(f => f.id === req.params.id);
  if (firmIndex === -1) return res.status(404).json({ error: 'Investor not found' });

  const firmFields = ['stage', 'focus', 'fundSize', 'chequeSize', 'potentialChequeSize', 'roundId', 'status', 'ownerId', 'notes', 'insights'];
  const contactFields = ['name', 'title', 'email', 'phone', 'linkedin'];

  // Update firm fields
  Object.keys(req.body).forEach(key => {
    if (key === 'firm') {
      data.firms[firmIndex].name = req.body[key];
    } else if (firmFields.includes(key)) {
      data.firms[firmIndex][key] = req.body[key];
    }
  });
  data.firms[firmIndex].updatedAt = new Date();

  // Update contact fields
  const hasContactUpdate = Object.keys(req.body).some(k => contactFields.includes(k));
  if (hasContactUpdate) {
    let primaryContact = data.contacts.find(c => c.firmId === req.params.id && c.isPrimary);

    if (primaryContact) {
      const contactIndex = data.contacts.findIndex(c => c.id === primaryContact.id);
      Object.keys(req.body).forEach(key => {
        if (contactFields.includes(key)) {
          data.contacts[contactIndex][key] = req.body[key];
        }
      });
      data.contacts[contactIndex].updatedAt = new Date();
    } else if (req.body.name) {
      // Create new primary contact
      const contact = {
        id: uuidv4(),
        firmId: req.params.id,
        name: req.body.name || '',
        title: req.body.title || '',
        email: req.body.email || '',
        phone: req.body.phone || '',
        linkedin: req.body.linkedin || '',
        notes: '',
        insights: '',
        isPrimary: true,
        createdAt: new Date()
      };
      data.contacts.push(contact);
    }
  }

  // Return updated investor
  const firm = data.firms[firmIndex];
  const primaryContact = data.contacts.find(c => c.firmId === firm.id && c.isPrimary);
  const allContacts = data.contacts.filter(c => c.firmId === firm.id);

  res.json({
    id: firm.id,
    firmId: firm.id,
    firm: firm.name,
    stage: firm.stage,
    focus: firm.focus,
    fundSize: firm.fundSize,
    chequeSize: firm.chequeSize,
    potentialChequeSize: firm.potentialChequeSize || 0,
    roundId: firm.roundId || '',
    status: firm.status,
    ownerId: firm.ownerId,
    notes: firm.notes,
    insights: firm.insights,
    name: primaryContact?.name || '',
    title: primaryContact?.title || '',
    email: primaryContact?.email || '',
    phone: primaryContact?.phone || '',
    linkedin: primaryContact?.linkedin || '',
    contactCount: allContacts.length,
    contacts: allContacts
  });
});

app.delete('/api/investors/:id', (req, res) => {
  const index = data.firms.findIndex(f => f.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Investor not found' });

  const firmId = req.params.id;
  data.contacts = data.contacts.filter(c => c.firmId !== firmId);
  data.conversations = data.conversations.filter(c => c.firmId !== firmId);
  data.tasks = data.tasks.filter(t => t.firmId !== firmId);
  data.firms.splice(index, 1);

  res.status(204).send();
});

// ============ CONVERSATIONS ============
app.get('/api/conversations', (req, res) => {
  const { investorId, firmId, contactId } = req.query;
  let convos = data.conversations;

  if (investorId || firmId) {
    convos = convos.filter(c => c.firmId === (investorId || firmId));
  }
  if (contactId) {
    convos = convos.filter(c => c.contactId === contactId);
  }

  res.json(convos.sort((a, b) => new Date(b.date) - new Date(a.date)));
});

app.post('/api/conversations', (req, res) => {
  const conversation = {
    id: uuidv4(),
    ...req.body,
    firmId: req.body.firmId || req.body.investorId,
    createdAt: new Date()
  };
  data.conversations.push(conversation);
  res.status(201).json(conversation);
});

app.put('/api/conversations/:id', (req, res) => {
  const index = data.conversations.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Conversation not found' });
  data.conversations[index] = { ...data.conversations[index], ...req.body };
  res.json(data.conversations[index]);
});

app.delete('/api/conversations/:id', (req, res) => {
  const index = data.conversations.findIndex(c => c.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Conversation not found' });
  data.conversations.splice(index, 1);
  res.status(204).send();
});

// ============ TASKS ============
app.get('/api/tasks', (req, res) => {
  const { investorId, firmId, contactId, completed } = req.query;
  let tasks = data.tasks;

  if (investorId || firmId) {
    tasks = tasks.filter(t => t.firmId === (investorId || firmId));
  }
  if (contactId) {
    tasks = tasks.filter(t => t.contactId === contactId);
  }
  if (completed !== undefined) {
    tasks = tasks.filter(t => t.completed === (completed === 'true'));
  }

  res.json(tasks.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)));
});

app.post('/api/tasks', (req, res) => {
  const task = {
    id: uuidv4(),
    ...req.body,
    firmId: req.body.firmId || req.body.investorId,
    completed: false,
    createdAt: new Date()
  };
  data.tasks.push(task);
  res.status(201).json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  const index = data.tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Task not found' });
  data.tasks[index] = { ...data.tasks[index], ...req.body };
  res.json(data.tasks[index]);
});

app.delete('/api/tasks/:id', (req, res) => {
  const index = data.tasks.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Task not found' });
  data.tasks.splice(index, 1);
  res.status(204).send();
});

// ============ ROUNDS ============
app.get('/api/rounds', (req, res) => {
  // Include computed stats for each round
  const roundsWithStats = data.rounds.map(round => {
    const firmsInRound = data.firms.filter(f => f.roundId === round.id);

    // Calculate amounts by status
    const committed = firmsInRound.filter(f => f.status === 'Active').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const inDiscussion = firmsInRound.filter(f => f.status === 'In Discussion').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const followUp = firmsInRound.filter(f => f.status === 'Follow Up').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const passed = firmsInRound.filter(f => ['Passed', 'Not a Fit', 'Bounced'].includes(f.status)).reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const targets = firmsInRound.filter(f => ['Target', 'Contacted'].includes(f.status)).reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);

    const totalPotential = committed + inDiscussion + followUp;

    return {
      ...round,
      stats: {
        firmCount: firmsInRound.length,
        committed,
        inDiscussion,
        followUp,
        passed,
        targets,
        totalPotential,
        percentageOfTarget: round.targetAmount > 0 ? Math.round((totalPotential / round.targetAmount) * 100) : 0,
        byStatus: {
          'Active': { count: firmsInRound.filter(f => f.status === 'Active').length, amount: committed },
          'In Discussion': { count: firmsInRound.filter(f => f.status === 'In Discussion').length, amount: inDiscussion },
          'Follow Up': { count: firmsInRound.filter(f => f.status === 'Follow Up').length, amount: followUp },
          'Passed': { count: firmsInRound.filter(f => f.status === 'Passed').length, amount: firmsInRound.filter(f => f.status === 'Passed').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0) },
          'Not a Fit': { count: firmsInRound.filter(f => f.status === 'Not a Fit').length, amount: firmsInRound.filter(f => f.status === 'Not a Fit').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0) },
          'Target': { count: firmsInRound.filter(f => f.status === 'Target').length, amount: firmsInRound.filter(f => f.status === 'Target').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0) },
          'Contacted': { count: firmsInRound.filter(f => f.status === 'Contacted').length, amount: firmsInRound.filter(f => f.status === 'Contacted').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0) },
          'Bounced': { count: firmsInRound.filter(f => f.status === 'Bounced').length, amount: firmsInRound.filter(f => f.status === 'Bounced').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0) },
        }
      }
    };
  });

  res.json(roundsWithStats);
});

app.get('/api/rounds/:id', (req, res) => {
  const round = data.rounds.find(r => r.id === req.params.id);
  if (!round) return res.status(404).json({ error: 'Round not found' });

  const firmsInRound = data.firms.filter(f => f.roundId === round.id);

  // Calculate amounts by status
  const committed = firmsInRound.filter(f => f.status === 'Active').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
  const inDiscussion = firmsInRound.filter(f => f.status === 'In Discussion').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
  const followUp = firmsInRound.filter(f => f.status === 'Follow Up').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);

  res.json({
    ...round,
    firms: firmsInRound,
    stats: {
      firmCount: firmsInRound.length,
      committed,
      inDiscussion,
      followUp,
      totalPotential: committed + inDiscussion + followUp,
      percentageOfTarget: round.targetAmount > 0 ? Math.round(((committed + inDiscussion + followUp) / round.targetAmount) * 100) : 0
    }
  });
});

app.post('/api/rounds', (req, res) => {
  const round = {
    id: uuidv4(),
    ...req.body,
    createdAt: new Date()
  };
  data.rounds.push(round);
  res.status(201).json(round);
});

app.put('/api/rounds/:id', (req, res) => {
  const index = data.rounds.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Round not found' });
  data.rounds[index] = { ...data.rounds[index], ...req.body };
  res.json(data.rounds[index]);
});

app.delete('/api/rounds/:id', (req, res) => {
  const index = data.rounds.findIndex(r => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Round not found' });

  // Remove round reference from firms
  data.firms.forEach(firm => {
    if (firm.roundId === req.params.id) {
      firm.roundId = '';
    }
  });

  data.rounds.splice(index, 1);
  res.status(204).send();
});

// ============ DASHBOARD STATS ============
app.get('/api/stats', (req, res) => {
  // Get active round
  const activeRound = data.rounds.find(r => r.status === 'Active');

  // Calculate round progress if active round exists
  let roundStats = null;
  if (activeRound) {
    const firmsInRound = data.firms.filter(f => f.roundId === activeRound.id);
    const committed = firmsInRound.filter(f => f.status === 'Active').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const inDiscussion = firmsInRound.filter(f => f.status === 'In Discussion').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);
    const followUp = firmsInRound.filter(f => f.status === 'Follow Up').reduce((sum, f) => sum + (f.potentialChequeSize || 0), 0);

    roundStats = {
      roundId: activeRound.id,
      roundName: activeRound.name,
      targetAmount: activeRound.targetAmount,
      currency: activeRound.currency,
      committed,
      inDiscussion,
      followUp,
      totalPotential: committed + inDiscussion + followUp,
      remaining: activeRound.targetAmount - (committed + inDiscussion + followUp),
      percentageOfTarget: activeRound.targetAmount > 0 ? Math.round(((committed + inDiscussion + followUp) / activeRound.targetAmount) * 100) : 0
    };
  }

  const stats = {
    totalInvestors: data.firms.length,
    totalFirms: data.firms.length,
    totalContacts: data.contacts.length,
    activeConversations: data.firms.filter(f => ['Active', 'In Discussion'].includes(f.status)).length,
    pendingTasks: data.tasks.filter(t => !t.completed).length,
    recentConversations: data.conversations.filter(c =>
      new Date(c.date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    ).length,
    roundStats
  };
  res.json(stats);
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
