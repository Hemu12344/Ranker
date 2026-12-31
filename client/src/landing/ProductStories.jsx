import {useCallback, useEffect, useRef, useState} from 'react'
import {Globe2, Store, UsersRound} from 'lucide-react'
import {audiences, playlist, stories} from './stories.mjs'
import {useDemoMotion, useDemoPreference, setStaticExamples} from './useDemoMotion'
import './productStories.css'

const icons = {local: Store, web: Globe2, team: UsersRound}
const translator = language => line => line[{en:0, hi:1, hinglish:2}[language] ?? 0]

export function DemoPreference({language}) {
  const mode = useDemoPreference()
  if (mode === 'system') return null
  return <label className="gb-demo-preference">
    <input type="checkbox" checked={mode === 'static'} onChange={e => setStaticExamples(e.target.checked)}/>
    {translator(language)(['Reduce motion', 'कम एनीमेशन', 'Animation kam karein'])}
  </label>
}

function Clip({id, active, advance}) {
  const player = useRef(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const video = player.current
    if (!active || !video) return
    // Use natural media endings. A blocked codec, stalled connection or
    // autoplay refusal leaves the poster in place until the next example.
    let timer
    let disposed = false
    const next = () => {
      if (disposed) return
      disposed = true
      clearTimeout(timer)
      advance()
    }
    const fallback = () => {
      if (disposed) return
      clearTimeout(timer)
      timer = setTimeout(next, 8000)
    }
    timer = setTimeout(next, 18000)
    video.addEventListener('ended', next)
    video.addEventListener('error', fallback)
    video.play().catch(fallback)
    return () => {
      disposed = true
      clearTimeout(timer)
      video.removeEventListener('ended', next)
      video.removeEventListener('error', fallback)
      video.pause()
    }
  }, [active, advance])
  return <>
    <img className="gb-poster" width="960" height="720" src={'/tours/'+id+'.webp'} loading="lazy" alt=""/>
    {active && <video ref={player} src={'/tours/'+id+'.mp4'} width="960" height="720" muted playsInline
      aria-hidden="true" tabIndex={-1} disablePictureInPicture disableRemotePlayback
      onPlaying={() => setPlaying(true)} onError={() => setPlaying(false)} data-playing={playing}/>}
  </>
}

function Reel({story, advance, t}) {
  const ref = useRef(null)
  const active = useDemoMotion(ref)
  return <div ref={ref} className="gb-reel" role="img" aria-label={t(story.title)+' · '+t(story.detail)}
    data-story={story.id} data-audience={story.intent}>
    <Clip key={story.id+(active?'on':'off')} id={story.id} active={active} advance={advance}/>
  </div>
}

export function ProductStories({start='local', language, placement='tour', children}) {
  const mixed = placement !== 'tour'
  const t = translator(language)
  // Callers key this component by starting audience. Rotation never changes
  // the selected signup path, form state, cookie or URL.
  const list = playlist(start, mixed, placement === 'solutions' ? 1 : 0)
  const [position, setPosition] = useState(0)
  const story = list[position]
  const advance = useCallback(() => setPosition(i => (i + 1) % list.length), [list.length])
  const reel = <Reel story={story} advance={advance} t={t}/>
  if (!mixed) return <div className="gb-film-grid">
    <div className="gb-film">{reel}</div>
    <div className="gb-chapters">
      <h2>{t({
        local: ['From shop to doorstep', 'दुकान से दरवाज़े तक', 'Dukaan se ghar tak'],
        web: ['From search to enquiry', 'खोज से पूछताछ तक', 'Search se enquiry tak'],
        team: ['One view for every client', 'हर क्लाइंट का अलग हिसाब', 'Har client ka alag hisaab'],
      }[start])}</h2>
      <ol className="gb-topics">{stories[start].map(([id,title,detail],i) =>
        <li key={id} className="gb-chapter" aria-current={story.index===i?'step':undefined}>
          <span>{i+1}</span><span><b>{t(title)}</b><small>{t(detail)}</small></span>
        </li>)}</ol>
      {children}
    </div>
  </div>
  return <figure className={'gb-showcase gb-showcase-'+placement}>
    <div className="gb-audiences">
      {Object.entries(audiences).map(([key, label]) => {
        const Icon=icons[key]
        return <span key={key} data-current={story.intent===key}>
          <Icon size={17} aria-hidden="true"/>{t(label)}
        </span>
      })}
    </div>
    {reel}
    <figcaption>
      <span>{t(['Sample demo','उदाहरण','Sample demo'])}</span>
      <strong>{t(story.title)}</strong>
      <span>{t(story.detail)}</span>
    </figcaption>
  </figure>
}
