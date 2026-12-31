// Only public presentation choices belong here. Never forward arbitrary query
// parameters to account creation, authentication or a new browser session.
const intents=['local','web','team']
const languages=['en','hi','hinglish']

export function validChoice(intent,language){
  return intents.includes(intent)&&languages.includes(language)
}

export function readChoice(search){
  const params=new URLSearchParams(search)
  const intent=params.get('start')
  const language=params.get('lang')
  return validChoice(intent,language)?{intent,language}:null
}

export function initialChoice(search,locale){
  return readChoice(search)||{intent:'local',language:/^hi\b/i.test(locale)?'hi':'en'}
}

export function publicRollout(value){
  return value===undefined||value===''||value==='true'
}

// Standard onboarding stays editable. No subscription or dashboard permissions
// come from a public link, including links copied between phones.
export function setupSuggestion(search,pending){
  const choice=pending&&readChoice(search)
  if(!choice)return {}
  return {
    businessType:{local:'small',web:'medium',team:'agency'}[choice.intent],
    language:choice.language,
    goal:choice.intent==='web'?'visibility':'customers',
  }
}
