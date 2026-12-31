import {Apple,BookOpen,ChefHat,HeartPulse,Leaf,Scissors,ShoppingBasket,Shirt,Store,Sun,Utensils,Wrench} from 'lucide-react'

// A decorative mark in place of a stock photograph. It never represents a real customer or product.
const marks={retail:ShoppingBasket,food:ChefHat,fashion:Shirt,beauty:Scissors,care:HeartPulse,learn:BookOpen,fitness:Sun,service:Wrench}
export default function IndustryMark({kind}){
  const Icon=marks[kind]||Store
  const Accent=kind==='retail'?Apple:kind==='food'?Utensils:Leaf
  return <div className="gs-art" data-industry={kind} aria-hidden="true">
    <div className="gs-shape"><Icon strokeWidth={1.25}/></div>
    <div className="gs-seal"><Accent strokeWidth={1.65}/></div>
  </div>
}
