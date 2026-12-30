import { useState } from 'react'
import { ChevronRight, Globe2, MapPin, MousePointer2, ScanSearch, Search } from 'lucide-react'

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

export default function SearchTour() {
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
                    <stop stopColor="#2666ff" stopOpacity=".4" />
                    <stop offset="1" stopColor="#2666ff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[31, 71, 111, 151].map((y) => (
                  <path
                    key={y}
                    d={'M12 ' + y + 'h432'}
                    stroke="var(--edge)"
                    strokeDasharray="4 5"
                  />
                ))}
                <path d={d + ' L444 156 H12 Z'} fill="url(#dvFill)" />
                <path
                  className="dv-path"
                  pathLength="1"
                  d={d}
                  stroke="var(--blue)"
                  strokeWidth="3"
                  fill="none"
                />
                {line.map(([x, y]) => (
                  <circle
                    key={x}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="var(--card)"
                    strokeWidth="3"
                    stroke="var(--blue)"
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
