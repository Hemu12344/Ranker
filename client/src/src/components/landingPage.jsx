import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Check,
  Menu,
  X,
  Pause,
  Play,
  Globe2,
  Search,
  AudioLines,
  Sparkles,
  Plus,
  ChartNoAxesCombined,
  Target,
  Microscope,
  ScanSearch,
  MousePointer2,
  MapPin,
  Building2,
  Layers3,
} from 'lucide-react'
import config from '../config/siteConfig'
import LegalLinks from '../../legal/LegalLinks'
import './discovery.css'
import './experience.css'

const asset = import.meta.env.BASE_URL + 'visibility/'
const featureIcons = {
  scan: ScanSearch,
  target: Target,
  microscope: Microscope,
  map: MapPin,
  search: Search,
  trending: ChartNoAxesCombined,
}
const scenes = [
  ['AI mentions', 'Find your name in AI answers', Sparkles],
  ['Search rankings', 'Check where your website appears', Globe2],
  ['Visibility trends', 'Compare results across scans', ChartNoAxesCombined],
]
const demos = [
  [
    'English',
    'Which gyms in Mathura open before 6 am?',
    12,
    4,
    2,
    [3, 7, 5, 8, 10, 8, 12],
  ],
  [
    'हिन्दी',
    'मथुरा में सुबह छह बजे से पहले कौन से जिम खुलते हैं?',
    9,
    2,
    5,
    [6, 4, 7, 4, 5, 8, 9],
  ],
  [
    'Hinglish',
    'Mathura mein subah 6 baje se pehle kaunsa gym khulta hai?',
    7,
    6,
    3,
    [1, 4, 3, 6, 5, 5, 7],
  ],
]
const qa = [
  [
    'How do I check Google and Bing rankings?',
    'Add your website and a search phrase. With SerpApi connected, Growbhaya checks up to ten organic results in India. You can also paste ordered URLs for a manual check. Maps and ads are excluded.',
  ],
  [
    'What counts as an AI mention?',
    'Growbhaya looks for your business name or a confirmed alias in completed answers. You can inspect the original text and review possible aliases. Unavailable answers are excluded from the mention rate.',
  ],
  [
    'Can I use this for clients?',
    'Yes. Group businesses in workspaces, invite team members with appropriate roles and share reports. The Agency plan also includes a portfolio view.',
  ],
  ['Does Growbhaya guarantee higher rankings?', config.faqs.at(-1).answer],
  [
    'Will I be charged after the trial?',
    'No. The 30-day trial needs no card. Paid plans provide 30 days of prepaid access. You choose when to renew.',
  ],
]
function Logo() {
  return (
    <Link className="dv-logo" to="/" aria-label="Growbhaya home">
      <TrendingUp size={36} aria-hidden="true"/><span className="dv-wordmark">Growbhaya</span>
    </Link>
  )
}
function Motion() {
  const [slide, set] = useState(0)
  const [paused, pause] = useState(
    () =>
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!navigator.connection?.saveData,
  )
  const [visible, show] = useState(true)
  const container = useRef(null),
    video = useRef(null)
  useEffect(() => {
    const root = container.current
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const reduce = () => {
      if (media.matches) pause(true)
    }
    let inView = true
    const sync = () => show(inView && !document.hidden)
    const observer = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      sync()
    })
    observer.observe(root)
    media.addEventListener('change', reduce)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      media.removeEventListener('change', reduce)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  useEffect(() => {
    const player = video.current
    if (paused || !visible) {
      player.pause()
      return
    }
    if (!player.getAttribute('src')) player.src = asset + slide + '.webm'
    player.play().catch(() => {})
    const id = setTimeout(() => set((slide + 1) % scenes.length), 6000)
    return () => clearTimeout(id)
  }, [slide, paused, visible])
  const [title, description, Icon] = scenes[slide]
  return (
    <div
      className="dv-motion"
      ref={container}
      role="region"
      aria-label="Visibility slideshow"
    >
      <div className="dv-film" aria-hidden="true">
        <video
          key={slide}
          muted
          loop
          playsInline
          preload="none"
          ref={video}
          poster={asset + slide + '.webp'}
        />
      </div>
      <div className="dv-controls">
        <div key={slide} className="dv-caption">
          <Icon size={20} />
          <div>
            <b>{title}</b>
            <small>{description}</small>
          </div>
        </div>
        <div className="dv-arrows">
          <button
            aria-label="Previous scene"
            onClick={() => set((slide + 2) % 3)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          <button aria-label="Next scene" onClick={() => set((slide + 1) % 3)}>
            <ChevronRight />
          </button>
        </div>
        <div className="dv-track">
          {scenes.map(([name], i) => (
            <button
              aria-label={name}
              key={name}
              aria-pressed={i === slide}
              onClick={() => set(i)}
            >
              <span />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
const examples = [
  {label:'Fitness',city:'Mathura',rows:demos,title:'Make early hours easy to find',
    edits:['List opening times for each day on the location page.','Add the opening hours in Hindi to your FAQ.','Include a natural Hinglish question about early access.']},
  {label:'Restaurant',city:'Noida',title:'Show the family dining options',
    rows:[
      ['English','Where can I get a vegetarian family dinner in Noida?',8,6,3,[4,6,4,8,9,7,8]],
      ['हिन्दी','नोएडा में परिवार के साथ शाकाहारी खाना कहाँ मिलेगा?',11,3,4,[6,8,8,7,10,9,11]],
      ['Hinglish','Noida mein family ke liye veg dinner kahan milega?',6,7,5,[2,3,6,4,3,5,6]]],
    edits:['Publish your vegetarian menu and dinner timings as text.','Describe family seating and booking options in Hindi.','Answer a common Hinglish question about advance bookings.']},
  {label:'Coaching',city:'Delhi',title:'Clarify the weekend schedule',
    rows:[
      ['English','Which Delhi coaching centres offer weekend maths classes?',9,5,7,[2,6,5,7,6,8,9]],
      ['हिन्दी','दिल्ली में शनिवार और रविवार को गणित की कोचिंग कहाँ मिलती है?',5,7,6,[3,2,4,6,4,4,5]],
      ['Hinglish','Delhi mein weekend maths batch kahan milega?',10,4,3,[3,6,8,7,9,11,10]]],
    edits:['List weekend class times and the nearest metro station.','Add Hindi details for trial lessons and enrolment.','Answer questions about joining an existing weekend batch.']}
]

function PlanCompare({plans}){
  const [tier,choose]=useState('growth')
  const current=plans[tier]
  const rows=[['AI scans','scans'],['AI responses','responses'],['Live searches','searches'],
    ['Website audit','website_audit'],['Opportunity explorer','evidence_gap'],['Scan comparison','scan_compare'],
    ['Action impact','action_impact'],['Local prompts','local_prompts'],['Agency portfolio','portfolio']]
  const cell=(plan,key)=>typeof plan[key]==='number'?plan[key].toLocaleString('en-IN'):plan.tools?.includes(key)?'Included':'—'
  return <div className="dv-compare">
    <div className="dv-between"><b>Compare with the free trial</b>
    <div className="dv-choice">{['starter','growth','agency'].map(id=><button key={id} onClick={()=>choose(id)} aria-pressed={id===tier}>{plans[id].name}</button>)}</div></div>
    <table aria-label="Compare plans"><thead><tr><th>Feature</th><th>30-day trial</th><th>{current.name}</th></tr></thead>
    <tbody>{rows.map(([label,key])=><tr key={key}><th scope="row">{label}</th><td>{cell(plans.trial,key)}</td><td>{cell(current,key)}</td></tr>)}</tbody></table>
    <small>— means the tool is unavailable on that plan.</small>
  </div>
}

function Walkthrough() {
  const [industry,select]=useState(0)
  const example=examples[industry]
  const [n, pick] = useState(0),
    [tab, T] = useState(0)
  const [, question, count, google, bing, values] = example.rows[n]
  const line = values.map((v, i) => [12 + i * 72, 151 - 10 * v])
  const d = line
    .map(([x, y], i) =>
      i
        ? 'C' +
          (x - 36) +
          ' ' +
          line[i - 1][1] +
          ' ' +
          (x - 36) +
          ' ' +
          y +
          ' ' +
          x +
          ' ' +
          y
        : 'M' + x + ' ' + y,
    )
    .join(' ')
  const actions = [
    [
      ScanSearch,
      'Check AI answers',
      'Ask the same question in three languages. Compare how often this sample business appears.',
    ],
    [
      Globe2,
      'Compare search positions',
      'See how the same website appears in organic results for that phrase on Google and Bing.',
    ],
    [
      MousePointer2,
      'Choose your next edit',
      'Review a specific change, then repeat the search to measure its effect.',
    ],
  ]
  return (
    <section id="example" className="dv-demo dv-wrap">
      <div>
        <span className="dv-tag">Product tour</span>
        <h2>Follow a customer’s search.</h2>
        <div className="dv-choice">{examples.map(({label},i)=><button key={label} aria-pressed={industry===i} onClick={()=>select(i)}>{label}</button>)}</div>
        {actions.map(([Icon, label, desc], i) => (
          <button
            className="dv-step"
            key={label}
            aria-pressed={tab === i}
            onClick={() => T(i)}
          >
            <Icon />
            <span>
              <b>{label}</b>
              {i === tab && <small>{desc}</small>}
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
      <article className="dv-report">
        <div className="dv-between">
          <b>
            <MapPin size={16} /> {example.city} · {example.label}
          </b>
          <small>Sample data</small>
        </div>
        <div className="dv-tabs">
          {demos.map(([l], i) => (
            <button key={l} aria-pressed={n === i} onClick={() => pick(i)}>
              {l}
            </button>
          ))}
        </div>
        <p className="dv-question">
          <Search size={18} />
          {question}
        </p>
        <div className="dv-result" key={[industry,n,tab].join('-')} aria-live="polite">
          {tab === 0 ? (
            <>
              <div className="dv-between">
                <span>
                  <strong>{count * 5}%</strong> mention rate
                </span>
                <small>{count} of 20 answers</small>
              </div>
              <svg
                viewBox="0 0 456 164"
                role="img"
                aria-label={
                  'Mentions over seven sample scans ' + values.join(', ')
                }
              >
                <defs>
                  <linearGradient id="dvFill" x2="0" y2="1">
                    <stop stopColor="#8266ff" stopOpacity=".4" />
                    <stop offset="1" stopColor="#8266ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[31, 71, 111, 151].map((y) => (
                  <path
                    key={y}
                    d={'M12 ' + y + 'h432'}
                    stroke="var(--line)"
                    strokeDasharray="4 5"
                  />
                ))}
                <path d={d + ' L444 156 H12 Z'} fill="url(#dvFill)" />
                <path
                  className="dv-path"
                  pathLength="1"
                  d={d}
                  stroke="var(--purple)"
                  strokeWidth="3"
                  fill="none"
                />
                {line.map(([x, y]) => (
                  <circle
                    key={x}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="var(--bg)"
                    strokeWidth="3"
                    stroke="var(--purple)"
                  />
                ))}
              </svg>
              <div className="dv-between">
                <small>First scan</small>
                <small>Latest scan</small>
              </div>
            </>
          ) : tab === 1 ? (
            <>
              {[
                ['Google', google],
                ['Bing', bing],
              ].map(([label, pos]) => (
                <div className="dv-rank" key={label}>
                  <div className="dv-between">
                    {label}
                    <b>#{pos}</b>
                  </div>
                  <div>
                    {Array.from({ length: 10 }, (_, i) => (
                      <span key={i} className={i + 1 === pos ? 'hit' : ''}>
                        {i + 1}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              <small>Organic results · First 10 positions</small>
            </>
          ) : (
            <>
              <h3>{example.title}</h3>
              <p>{example.edits[n]}</p>
              <p>
                Check that your website and business listings agree. Run the
                same question again after your edit.
              </p>
            </>
          )}
        </div>
      </article>
    </section>
  )
}
const growthAreas = [
 ['Discover','Search rankings, AI scans & GEO','Understand where customers encounter your business and inspect the evidence behind mentions.',Search],
 ['Diagnose','SEO Lab & website crawler','Find technical and content issues worth investigating before spending on promotion.',Microscope],
 ['Compete','Competitor review & opportunity explorer','Identify missed customer questions and compare observed competitor visibility.',Target],
 ['Plan','Growth Centre & recommendations','Turn observations into prioritised actions, weekly plans and progress reviews.',TrendingUp],
 ['Create','Content & campaign studios','Prepare marketing content and campaign drafts for your review.',Sparkles],
 ['Connect','Presence, reputation & lead CRM','Organise business information, reputation workflows and prospective customer enquiries.',Building2],
 ['Measure','Monitoring, analytics & reports','Review changes over time and share evidence-based reports with your team.',ChartNoAxesCombined],
 ['Collaborate','Workspaces & agency portfolio','Organise businesses and coordinate access across your team.',Layers3],
]
function Tools() {
  return <section className="dv-wrap dv-section dv-growth-suite" id="platform">
    <span className="dv-tag">The growth platform</span>
    <h2>From getting discovered to taking action.</h2>
    <p>Explore the tools for each stage of your business growth journey. Availability depends on your plan, permissions and connected data.</p>
    <div className="dv-suite-grid" id="features">
      {growthAreas.map(([stage,title,description,Icon])=><article key={stage} className="dv-suite-card">
        <div className="dv-suite-icon"><Icon size={24}/></div>
        <small>{stage}</small><h3>{title}</h3><p>{description}</p>
      </article>)}
    </div>
    <details className="dv-tools"><summary>Explore specialist visibility tools <Plus/></summary>
      <div className="dv-three">{config.features.map(item=>{
        const Icon=featureIcons[item.icon]||ScanSearch
        return <article key={item.number}><Icon color="var(--purple)"/><h3>{item.title}</h3><p>{item.description}</p></article>
      })}</div>
    </details>
  </section>
}
function Solutions() {
  const [index, choose] = useState(0)
  const s = config.solutions[index]
  return (
    <section className="dv-wrap dv-sol" id="solutions">
      <div>
        <span className="dv-tag">Solutions</span>
        <h2>One location or a whole portfolio?</h2>
        <div className="dv-tabs">
          {config.solutions.map((item, i) => (
            <button
              key={i}
              aria-pressed={index === i}
              onClick={() => choose(i)}
            >
              {i ? <Layers3 /> : <Building2 />}
              {item.title.replace('For ', '')}
            </button>
          ))}
        </div>
      </div>
      <div key={index} className="dv-result">
        <p>{s.description}</p>
        {s.bullets.map((b) => (
          <div key={b} className="dv-tick">
            <Check />
            {b}
          </div>
        ))}
      </div>
    </section>
  )
}
export default function LandingPage({ site, auth, Theme }) {
  const { content: c, plans, offline } = site
  const [open, toggle] = useState(false)
  const signed = auth.isAuthenticated
  const link = signed
    ? '/dashboard'
    : c.pauseSignup
      ? '/login'
      : '/login?mode=register'
  const label = signed
    ? 'Open dashboard'
    : c.pauseSignup
      ? 'Sign in'
      : c.cta || 'Start free trial'
  const links = [
    ['Product', 'example'],
    ...(c.features !== false
      ? [
          ['Platform', 'platform'],
          ['Solutions', 'solutions'],
          ['How it works', 'how-it-works'],
        ]
      : []),
    ...(c.pricing !== false && plans ? [['Pricing', 'pricing']] : []),
    ...(c.faq !== false ? [['FAQ', 'faq']] : []),
  ]
  const headline = c.headline || 'Get discovered. Take action. Grow smarter.'
  const parts = headline.trim().split(/\s+/)
  const accent = parts.splice(-2).join(' ')
  const trial = !signed && !c.pauseSignup
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape') toggle(false)
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [])
  useEffect(() => {
    const ob = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('dv-in')
          ob.unobserve(e.target)
        }
      }),
    )
    document
      .querySelectorAll('.dv-page section:not(.dv-hero):not(.dv-in)')
      .forEach((el) => ob.observe(el))
    return () => ob.disconnect()
  }, [c])
  return (
    <main className="dv-page" id="top">
      <header>
        <div className="dv-wrap dv-bar">
          <Logo />
          <nav id="dv-nav" className={open ? 'dv-open' : ''}>
            {links.map(([name, id]) => (
              <a key={id} href={'#' + id} onClick={() => toggle(false)}>
                {name}
              </a>
            ))}
            {trial && (
              <Link className="dv-menu-action" to="/login" onClick={() => toggle(false)}>Sign in</Link>
            )}
            <Link className="dv-btn dv-menu-action" to={link} onClick={() => toggle(false)}>
              {signed ? 'Dashboard' : c.pauseSignup ? 'Sign in' : 'Get started'}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </nav>
          <div className="dv-user">
            <Theme />
            {trial && (
              <Link className="dv-login" to="/login">
                Sign in
              </Link>
            )}
            <Link className="dv-btn dv-head" to={link}>
              {signed ? 'Dashboard' : c.pauseSignup ? 'Sign in' : 'Get started'}
              <ArrowUpRight size={16} />
            </Link>
            <button
              className="dv-menu"
              aria-label="Menu"
              aria-controls="dv-nav"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {(offline || c.maintenance || c.announcement) && (
        <div role="status" className="dv-note">
          {offline
            ? 'Connection unavailable. Showing the product preview.'
            : (c.maintenance ? 'Maintenance in progress. ' : '') +
              c.announcement}
        </div>
      )}
      <section className="dv-hero">
        <div className="dv-wrap dv-grid">
          <div className="dv-copy">
            <div className="dv-brow">
              <AudioLines size={18} />
              AI-powered business growth platform
            </div>
            <h1>
              {parts.join(' ')} <em>{accent}</em>
            </h1>
            <p>
              {c.description ||
                'Understand your search and AI visibility, find growth opportunities, plan marketing actions and measure your progress in one workspace.'}
            </p>
            <div className="dv-links">
              <Link className="dv-btn" to={link}>
                {label}
                <ArrowRight size={18} />
              </Link>
              <a className="dv-watch" href="#example">
                <Play size={15} fill="currentColor" />
                Explore demo
              </a>
            </div>
            {trial && (
              <small>
                <Check size={15} /> 30 days free <Check size={15} /> No card
                required
              </small>
            )}
          </div>
          <Motion />
        </div>
      </section>
      <div className="dv-channels">
        <div className="dv-wrap">
          <span>Track visibility across</span>
          <b>
            <Search />
            Google
          </b>
          <b>
            <Globe2 />
            Bing
          </b>
          <b>
            <Sparkles />
            Gemini
          </b>
          <b>
            <AudioLines />
            OpenAI
          </b>
        </div>
      </div>
      <Walkthrough />
      {c.features !== false && (
        <>
          <Tools />
          <Solutions />
          <section id="how-it-works" className="dv-wrap dv-section">
            <span className="dv-tag">How it works</span>
            <h2>From first scan to next steps.</h2>
            <div className="dv-three">
              {config.steps.map((s) => (
                <article key={s.number}>
                  <span className="dv-tag">{s.number}</span>
                  <h3>{s.title}</h3>
                  <p>{s.description}</p>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
      {c.testimonials?.some((t) => t.approved) && (
        <section className="dv-wrap dv-section">
          <h2>From our customers</h2>
          <div className="dv-three">
            {c.testimonials
              .filter((t) => t.approved)
              .map((t, i) => (
                <article key={i}>
                  <blockquote>“{t.quote}”</blockquote>
                  <p>— {t.author}</p>
                </article>
              ))}
          </div>
        </section>
      )}
      {c.pricing !== false && plans && (
        <section className="dv-wrap dv-section" id="pricing">
          <span className="dv-tag">Pricing</span>
          <h2>Find the right plan for your business.</h2>
          <p>
            30-day trial · {plans.trial.scans} scans · {plans.trial.responses} AI
            responses · {plans.trial.searches} live search attempts. Quotas
            reset each UTC month. No auto-renewal.
          </p>
          <PlanCompare plans={plans}/>
          <div className="dv-three">
            {['starter', 'growth', 'agency'].map((id, i) => {
              const plan = plans[id]
              return (
                <article className={'dv-plan ' + id} key={id}>
                  <h3>{plan.name}</h3>
                  <div>
                    <strong>
                      ₹{(plan.amount / 100).toLocaleString('en-IN')}
                    </strong>{' '}
                    / 30 days
                  </div>
                  {[
                    plan.scans + ' scans',
                    plan.responses.toLocaleString('en-IN') + ' AI responses',
                    plan.searches + ' live search attempts',
                    [
                      'Website audit and evidence gaps',
                      'Starter tools, scan comparison and local prompts',
                      'Growth tools and agency portfolio',
                    ][i],
                  ].map((t) => (
                    <div key={t} className="dv-tick">
                      <Check />
                      {t}
                    </div>
                  ))}
                  <Link
                    className="dv-btn"
                    to={signed ? '/dashboard/subscription' : link}
                  >
                    {signed ? 'View plans' : label}
                    <ArrowRight size={16} />
                  </Link>
                </article>
              )
            })}
          </div>
        </section>
      )}
      {c.faq !== false && (
        <section id="faq" className="dv-wrap dv-section">
          <h2>Questions, answered.</h2>
          {qa.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      )}
      <section className="dv-close">
        <h2>Turn your next insight into a growth action.</h2>
        <Link className="dv-btn" to={link}>
          {label}
          <ArrowRight size={17} />
        </Link>
      </section>
      <footer className="dv-wrap dv-between dv-legal-footer">
        <Logo />
        <small>© {new Date().getFullYear()} Growbhaya</small>
        <a href="#top">
          Back to top <ArrowUp size={15} />
        </a>
        <LegalLinks />
      </footer>
    </main>
  )
}

