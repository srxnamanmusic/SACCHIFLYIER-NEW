/* SACCHI FLYIER — TEST CHECKOUT
   No order is created and no payment is collected.
*/
(() => {
 "use strict";
 const api=window.SacchiCart,form=document.getElementById("checkout-form");
 const countrySelect=document.getElementById("country"),itemsBox=document.getElementById("checkout-items");
 const phoneCodeSelect=document.getElementById("phoneCode"),phoneNumberInput=document.getElementById("phoneNumber");
 // ISO country/territory calling codes. India (IN) is intentionally excluded.
 const phoneCodes=Object.fromEntries(` AL:355 DZ:213 AS:1684 AD:376 AO:244 AI:1264 AQ:672 AG:1268 AR:54 AM:374 AW:297 AU:61 AT:43 AZ:994 BS:1242 BH:973 BD:880 BB:1246 BY:375 BE:32 BZ:501 BJ:229 BM:1441 BT:975 BO:591 BQ:599 BA:387 BW:267 BR:55 IO:246 VG:1284 BN:673 BG:359  BI:257 KH:855  CA:1 CV:238 KY:1345   CL:56 CN:86 CX:61 CC:61 CO:57 KM:269 CG:242  CK:682 CR:506 CI:225 HR:385 CU:53 CW:599 CY:357 CZ:420 DK:45 DJ:253 DM:1767 DO:1809 EC:593 EG:20 SV:503 GQ:240 ER:291 EE:372 SZ:268  FK:500 FO:298 FJ:679 FI:358 FR:33 GF:594 PF:689 GA:241 GM:220 GE:995 DE:49 GH:233 GI:350 GR:30 GL:299 GD:1473 GP:590 GU:1671 GT:502 GG:441481 GN:224 GW:245 GY:592  HN:504 HK:852 HU:36 IS:354 ID:62 IQ:964 IE:353 IM:441624 IT:39 JM:1876 JP:81 JE:441534 JO:962 KZ:7 KE:254 KI:686 XK:383 KW:965 KG:996 LA:856 LV:371  LS:266 LR:231 LY:218 LI:423 LT:370 LU:352 MO:853 MG:261 MW:265 MY:60 MV:960  MT:356 MH:692 MQ:596 MR:222 MU:230 YT:262 MX:52 FM:691 MD:373 MC:377 MN:976 ME:382 MS:1664 MA:212 MZ:258  NA:264 NR:674 NP:977 NL:31 NC:687 NZ:64 NI:505   NU:683 NF:672 KP:850 MK:389 MP:1670 NO:47 OM:968  PW:680 PS:970 PA:507 PG:675 PY:595 PE:51 PH:63 PL:48 PT:351 PR:1787 QA:974 RE:262 RO:40 RU:7 RW:250 BL:590 SH:290 KN:1869 LC:1758 MF:590 PM:508 VC:1784 WS:685 SM:378 ST:239 SA:966 SN:221 RS:381 SC:248 SL:232 SG:65 SX:1721 SK:421 SI:386 SB:677  ZA:27 KR:82  ES:34 LK:94  SR:597 SJ:47 SE:46 CH:41 SY:963 TW:886 TJ:992 TZ:255 TH:66 TL:670 TG:228 TK:690 TO:676 TT:1868 TN:216 TR:90 TM:993 TC:1649 TV:688 UG:256  AE:971 GB:44 US:1 UY:598 UZ:998 VU:678 VA:379 VE:58 VN:84 VI:1340 WF:681 EH:212  ZM:260 ZW:263 AX:358`.trim().split(/\s+/).map(entry=>{const [iso,dial]=entry.split(":");return [iso,"+"+dial]}));
 const regionNames=new Intl.DisplayNames(["en"],{type:"region"});
 function populatePhoneCodes(){
  if(!phoneCodeSelect)return;
  const selected=phoneCodeSelect.value;
  phoneCodeSelect.innerHTML='<option value="">Select country code</option>';
  Object.entries(phoneCodes).filter(([iso])=>iso!=="IN"&&iso!=="IR"&&iso!=="IL"&&iso!=="AF"&&iso!=="BF"&&iso!=="CM"&&iso!=="CF"&&iso!=="TD"&&iso!=="CD"&&iso!=="ET"&&iso!=="HT"&&iso!=="LB"&&iso!=="ML"&&iso!=="MM"&&iso!=="NE"&&iso!=="NG"&&iso!=="PK"&&iso!=="SO"&&iso!=="SS"&&iso!=="SD"&&iso!=="UA"&&iso!=="YE").map(([iso,dial])=>({iso,dial,name:regionNames.of(iso)||iso})).sort((a,b)=>a.name.localeCompare(b.name)).forEach(({iso,dial,name})=>{
   const option=document.createElement("option");option.value=dial;option.textContent=name+" ("+dial+")";option.dataset.country=iso;phoneCodeSelect.appendChild(option);
  });
  if(selected)phoneCodeSelect.value=selected;
 }
 const quantityEl=document.getElementById("checkout-quantity"),quantitySummary=document.getElementById("checkout-quantity-summary"),subtotalEl=document.getElementById("checkout-subtotal");
 const currencyNote=document.getElementById("checkout-currency-note"),rateDateEl=document.getElementById("checkout-rate-date");
 const shippingEl=document.getElementById("checkout-shipping"),totalEl=document.getElementById("checkout-total");
 const message=document.getElementById("checkout-message"),submit=document.getElementById("place-order-button");
 if(!api||!form)return;
 let items=[],currency="USD";
 const say=(s,type="info")=>{if(message){message.textContent=s;message.className="checkout-message show "+type;message.setAttribute("role","alert")}};
 const clear=()=>{if(message){message.textContent="";message.className="checkout-message"}};
 function populate(){
  const list=api.COUNTRIES;
  populatePhoneCodes();
  const cartItems=api.getCheckoutItems();
  const destinations=[...new Set(cartItems.map(item=>item.country).filter(Boolean))];
  const selected=destinations.length===1?destinations[0]:api.getCountry();
  countrySelect.innerHTML='<option value="">Select your country</option>';
  Object.entries(list).sort((a,b)=>a[1].name.localeCompare(b[1].name)).forEach(([code,c])=>{
   if(code==="IN")return;const o=document.createElement("option");o.value=code;o.textContent=c.name+" ("+c.currency+")";countrySelect.appendChild(o);
  });
  if(list[selected])countrySelect.value=selected;
  if(phoneCodes[selected]&&phoneCodeSelect)phoneCodeSelect.value=phoneCodes[selected];
 }
 function render(){
  items=api.getCheckoutItems();
  if(!items.length){itemsBox.textContent="Your checkout is empty.";quantityEl.textContent="0";if(quantitySummary)quantitySummary.textContent="0";subtotalEl.textContent="—";shippingEl.textContent="Not calculated";totalEl.textContent="Not calculated";submit.disabled=true;say("Your cart is empty. Add a product before checkout.","error");return}
  itemsBox.replaceChildren();
  items.forEach(item=>{
   const article=document.createElement("article");article.className="checkout-item";
   if(item.image){const img=document.createElement("img");img.src=item.image;img.alt=item.name||"Product";img.loading="lazy";img.onerror=()=>img.style.display="none";article.appendChild(img)}
   const details=document.createElement("div");details.className="checkout-item-details";
   const name=document.createElement("h3");name.textContent=item.name||"Product";
   const meta=document.createElement("p");meta.textContent=["Quantity: "+item.quantity,item.color?"Colour: "+item.color:"",item.model?"Model: "+item.model:""].filter(Boolean).join(" · ");
   details.append(name,meta);
   const price=document.createElement("div");price.className="checkout-item-price";price.textContent=api.formatMoney(Number(item.unitPriceUSD)*Number(item.quantity),"USD");
   article.append(details,price);itemsBox.appendChild(article);
  });
  quantityEl.textContent=String(api.getTotalQuantity(items));if(quantitySummary)quantitySummary.textContent=String(api.getTotalQuantity(items));
  subtotalEl.textContent=api.formatMoney(api.getSubtotalUSD(items),"USD");
  shippingEl.textContent="Included in the product prices shown on product pages";
  totalEl.textContent=api.formatMoney(api.getSubtotalUSD(items),"USD");
  submit.disabled=false;
 }
 async function renderLocal(){
  await api.refreshCurrencyData();
  const code=countrySelect.value||api.getCountry(),c=api.COUNTRIES[code];
  if(!c)return;
  const destinations=items.map(x=>x.country);
  if(destinations.some(x=>!x)||destinations.some(x=>x!==code)){
   submit.disabled=true;
   say("Your selected delivery country must match the country used for shipping calculations on every product. Return to the product page and choose the same destination, or start a new cart.","error");
   return;
  }
  currency=c.currency;
  if(currencyNote)currencyNote.textContent="Prices are displayed in "+currency+" when a current or cached reference rate is available.";
  if(rateDateEl)rateDateEl.textContent=api.rateDate?"Reference exchange-rate date: "+api.rateDate+".":"Exchange-rate date unavailable; converted prices may be unavailable.";
  const totalUSD=api.getSubtotalUSD(items),local=api.convertUSD(totalUSD,currency);
  if(local===null){submit.disabled=true;subtotalEl.textContent="Currency not supported";totalEl.textContent="Currency not supported";say("Reference conversion for "+currency+" is unavailable. Please select a supported currency or try again later.","error");return}
  submit.disabled=false;
  subtotalEl.textContent=api.formatMoney(local,currency);
  totalEl.textContent=api.formatMoney(local,currency);
  itemsBox.querySelectorAll(".checkout-item").forEach((article,i)=>{
   const item=items[i],converted=api.convertUSD(Number(item.unitPriceUSD)*Number(item.quantity),currency);
   const price=article.querySelector(".checkout-item-price");
   price.textContent=converted===null?"Price unavailable":api.formatMoney(converted,currency);
  });
  if(api.rateDate)say("Prices shown in "+currency+". Reference exchange rate date: "+api.rateDate+". Shipping is included in each product price.","info");
 }
 function validate(){
  if(!countrySelect.value||countrySelect.value==="IN"||!api.COUNTRIES[countrySelect.value]){say("Please select a valid delivery country outside India.","error");return false}
  if(!items.length){say("Your checkout is empty.","error");return false}
  if(items.some(x=>!x.country)){say("A product is missing its delivery-country selection. Please return to the product page and add it again.","error");return false}
  if(new Set(items.map(x=>x.country)).size>1){say("Your cart contains different delivery countries. Please use one destination per checkout.","error");return false}
  if(items.some(x=>x.country!==countrySelect.value)){say("The checkout country must match the delivery country selected on the product page. Please return and select the same destination.","error");return false}
  return true;
 }
 countrySelect.addEventListener("change",async()=>{clear();if(phoneCodes[countrySelect.value]&&phoneCodeSelect)phoneCodeSelect.value=phoneCodes[countrySelect.value];try{api.setCountry(countrySelect.value);await renderLocal()}catch(e){say(e.message,"error")}});
 form.addEventListener("submit",async e=>{
  e.preventDefault();clear();if(!form.checkValidity()){form.reportValidity();return}
  if(!validate())return;
  await renderLocal();
  if(submit.disabled)return;
  submit.disabled=true;
  const originalLabel=submit.querySelector("span");
  if(originalLabel)originalLabel.textContent="SENDING REQUEST…";
  const fields=Object.fromEntries(new FormData(form).entries());
  const completePhone=(fields.phoneCode+" "+fields.phoneNumber).trim();
  const payload={...fields,phone:completePhone,currency,displayedTotal:totalEl.textContent,items:items.map(item=>({name:item.name,sku:item.sku||"",quantity:Number(item.quantity),unitPriceUSD:Number(item.unitPriceUSD),color:item.color||"",model:item.model||""}))};
  delete payload.phoneCode;
  delete payload.phoneNumber;
  try{
   const response=await fetch("https://sacchiflyier-admin.amansransran3.workers.dev/api/order-notification",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.success)throw new Error(data.error||"We could not send your checkout request. Please try again.");
   say("Your checkout request has been emailed successfully. Reference: "+data.reference+". No payment has been collected and your order is not confirmed until Sacchi Flyier contacts you.","success");
   if(originalLabel)originalLabel.textContent="REQUEST SENT";
  }catch(error){
   submit.disabled=false;
   if(originalLabel)originalLabel.textContent="SEND ORDER REQUEST";
   say(error.message||"Unable to send your request. Please try again.","error");
  }
 });
 (async()=>{await api.refreshCurrencyData();populate();render();await renderLocal()})();
 window.addEventListener("sacchi:cart-updated",render);
})();
