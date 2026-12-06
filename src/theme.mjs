// Explicit browser-local appearance only; no calculator code or network.
const control=document.querySelector("#site-theme");
const media=window.matchMedia("(prefers-color-scheme: dark)");
const allowed=new Set(["light","dark","system"]);
let preference="light";
try{const value=localStorage.getItem("woodlayout-appearance");if(allowed.has(value))preference=value}catch{}
const apply=()=>{
  document.documentElement.dataset.appearance=preference==="system"?(media.matches?"dark":"light"):preference;
  if(control)control.value=preference;
};
apply();
control?.addEventListener("change",()=>{
  if(!allowed.has(control.value))return;
  preference=control.value;
  try{localStorage.setItem("woodlayout-appearance",preference)}catch{}
  apply();
});
media.addEventListener("change",()=>{if(preference==="system")apply()});
