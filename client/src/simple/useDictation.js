import {useEffect,useRef,useState} from 'react'
import {sameSession} from '../sessionPolicy.mjs'

export default function useDictation({language,session,t,write,warn}){
  const [listening,hear]=useState(false)
  const mic=useRef(null)
  useEffect(()=>()=>{const old=mic.current;mic.current=null;old?.abort()},[])
  function speak() {
    if(mic.current){mic.current.stop();return}
    if(!sameSession(session,localStorage.getItem('rankai_token')))return warn(t.expired)
    const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Recognizer)return warn(t.noMic)
    if(!confirm(t.micConsent))return
    try {
      const speech=new Recognizer()
      mic.current=speech
      speech.lang=language==='en'?'en-IN':'hi-IN'
      speech.interimResults=false
      speech.onresult=e=>{
        if(mic.current!==speech||!sameSession(session,localStorage.getItem('rankai_token')))return
        const value=e.results[0][0].transcript.trim()
        if(value.length>480||/(?:\p{N}[\s-]*){10,}/u.test(value))return warn(t.sensitive)
        write(value)
      }
      speech.onerror=()=>{if(mic.current===speech)warn(t.noMic)}
      speech.onend=()=>{if(mic.current===speech){mic.current=null;hear(false)}}
      warn('');hear(true);speech.start()
    } catch {mic.current=null;hear(false);warn(t.noMic)}
  }
  return {listening,speak}
}
