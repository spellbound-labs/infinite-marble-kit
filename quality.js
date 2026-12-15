// DPR and total pixel limits cover both phone screens and large monitors.
export const tiers={
  low:      {layers:2,segments:44,dpr:1,pixels:900000, samples:0,steps:36},
  balanced: {layers:4,segments:80,dpr:1.5,pixels:1800000,samples:2,steps:56},
  high:     {layers:5,segments:128,dpr:2,pixels:3100000,samples:4,steps:72}
}
const key='eternal.graphics.1'
export function preference(){
  try{
    const saved=localStorage.getItem(key)
    if(Object.hasOwn(tiers,saved))return saved
  }catch{}
  return 'balanced'
}
export function qualitySelector(onChange){
  const select=document.getElementById('quality')
  const label=()=>select.parentElement.dataset.tier=select.selectedOptions[0].text
  select.value=preference()
  label()
  select.onchange=()=>{
    label()
    try{localStorage.setItem(key,select.value)}catch{}
    onChange(tiers[select.value])
  }
}
